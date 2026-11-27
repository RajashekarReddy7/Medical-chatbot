import os, json, time, random, requests, secrets
from datetime import datetime, timedelta
from pathlib import Path
from bson import ObjectId
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from passlib.context import CryptContext
from jose import jwt, JWTError
from pydantic import BaseModel, Field
import motor.motor_asyncio
from dotenv import load_dotenv
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

# Import AI + utility modules
from app.agents.doctor_agent import doctor_reply
from app.agents.symptom_extractor import extract_structured
from app.agents.summary_agent import generate_summary
from app.agents.differential_diagnosis import generate_differential_diagnosis
from app.agents.health_planner import generate_health_plan
from app.agents.llm import LLMError
from app.triage.triage_engine import evaluate_triage
from app.triage.guideline_verifier import verify, mentioned_conditions
from app.utils import log_session, language_name
from rag.models import VerifyRequest

STATIC_DIR = Path(__file__).resolve().parent / "static"  # legacy HTML UI, independent of the cwd

# ----------------------------------------
# FastAPI Setup
# ----------------------------------------
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Frontend (Vite)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

load_dotenv()
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# ----------------------------------------
# MongoDB Setup
# ----------------------------------------
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = motor.motor_asyncio.AsyncIOMotorClient(MONGO_URL)
db = client["carecompanion"]
users = db["users"]
sessions = db["sessions"]  # one document per (user_email, session_id): the conversation so far
summaries = db["summaries"]
diagnoses = db["diagnoses"]
health_plans = db["health_plans"]

# ----------------------------------------
# JWT & Password Hashing
# ----------------------------------------
SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    # Never fall back to a key that is published in the source code: anyone could sign their own tokens.
    SECRET_KEY = secrets.token_urlsafe(32)
    print("WARNING: SECRET_KEY is not set, so a random key is used for this run. "
          "Everyone is logged out when the server restarts. Set SECRET_KEY in .env to keep logins.")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60))
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def hash_password(password: str): return pwd_context.hash(password)
def verify_password(password, hashed): return pwd_context.verify(password, hashed)

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await users.find_one({"email": email})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ----------------------------------------
# Pydantic Models
# ----------------------------------------
class User(BaseModel):
    email: str
    password: str

class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")  # also used in a log file name
    message: str
    language: str = "en"
    verify_guidelines: bool = False  # opt-in: check the doctor's advice against the indexed guidelines (slower)

# ----------------------------------------
# Auth Routes
# ----------------------------------------
@app.post("/register")
async def register(user: User):
    if await users.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_pw = hash_password(user.password)
    await users.insert_one({"email": user.email, "password": hashed_pw})
    return {"message": "User registered successfully"}

@app.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await users.find_one({"email": form_data.username})
    if not user or not verify_password(form_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": user["email"]})
    return {"access_token": token, "token_type": "bearer"}

# ----------------------------------------
# Static Routes
# ----------------------------------------
@app.get("/")
def serve_home():
    return FileResponse(STATIC_DIR / "login.html")

@app.get("/chat")
def serve_chat():
    return FileResponse(STATIC_DIR / "index.html")

# ----------------------------------------
# Chat Route
# ----------------------------------------
@app.post("/api/chat")
async def chat(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    sid = req.session_id
    session_key = {"user_email": current_user["email"], "session_id": sid}

    # The conversation lives in MongoDB, per user and per session, so it survives a restart
    # and one patient's messages can never end up in another patient's summary.
    stored = await sessions.find_one(session_key)
    history = list(stored["messages"]) if stored else []
    history.append({"role": "user", "content": req.message})

    try:
        result = await run_in_threadpool(doctor_reply, history, None, language_name(req.language))
        reply, severity_flag = result if isinstance(result, tuple) else (result, False)
    except Exception as e:
        print(f"❌ Doctor agent error: {e}")
        raise HTTPException(status_code=500, detail=f"Doctor agent error: {e}")

    history.append({"role": "assistant", "content": reply})

    conv_text = "\n".join([f"{m['role']}: {m.get('content', '')}" for m in history])
    structured = await run_in_threadpool(extract_structured, conv_text)
    raw_triage = await run_in_threadpool(evaluate_triage, structured)
    verified = verify(raw_triage, mentioned_conditions(conv_text))

    triage_display = {
        "Emergency": {"color": "#e63946", "status": "🔴 Emergency — Immediate care required!"},
        "Urgent": {"color": "#ff8800", "status": "🟠 Urgent — Needs prompt medical attention."},
        "Routine": {"color": "#2a9d8f", "status": "🟢 Routine — Non-urgent."},
        "Normal": {"color": "#2a9d8f", "status": "🟢 Normal — Stable condition."}
    }

    level = verified.get("level", "Routine")
    triage_info = {
        "level": level,
        "reason": verified.get("reason", "No red flags found."),
        "color": triage_display.get(level, {}).get("color", "#2a9d8f"),
        "status": triage_display.get(level, {}).get("status", "🟢 Routine condition"),
        "severity_flag": severity_flag
    }

    await sessions.update_one(
        session_key,
        {"$push": {"messages": {"$each": history[-2:]}},  # append only this turn; never rewrite the whole list
         "$set": {"structured": structured, "triage": triage_info, "updated_at": datetime.utcnow()}},
        upsert=True)
    log_session(sid, {"session": history, "structured": structured, "triage": triage_info, "ts": time.time()})
    response = {"reply": reply, "triage": triage_info, "structured": structured}
    if req.verify_guidelines:
        # Never lets a verification problem break the chat: failures are reported inside the payload.
        response["verification"] = await run_in_threadpool(_verify_reply, reply, structured, triage_info)
    return response

def _verify_reply(reply: str, structured: dict, triage_info: dict) -> dict:
    """Run guideline verification on the doctor's advice sentences (patient age etc. are unknown here)."""
    try:
        from rag.models import PatientContext
        from rag.text_utils import split_recommendations
        from rag.verifier import get_verifier
        recs = split_recommendations(reply)
        if not recs:
            return {"skipped": "The reply contained no verifiable recommendations."}
        symptoms = [s for s in [structured.get("chief_complaint", "")[:80], *(structured.get("associated_symptoms") or [])] if s]
        patient = PatientContext(symptoms=symptoms, duration=structured.get("onset") or None, assessment=reply,
                                 vitals={k: str(v) for k, v in (structured.get("vitals") or {}).items()})
        return get_verifier().verify(patient, recs, {"level": triage_info.get("level"), "reason": triage_info.get("reason")}).model_dump()
    except Exception as e:  # keep the chat alive; do not leak internals
        print(f"⚠️ Guideline verification failed: {type(e).__name__}")
        return {"error": "Guideline verification is unavailable right now."}

# ----------------------------------------
# Summaries & Diagnosis
# ----------------------------------------
@app.get("/api/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"email": current_user["email"]}

@app.get("/api/summaries")
async def get_user_summaries(current_user: dict = Depends(get_current_user)):
    email = current_user["email"]
    cursor = summaries.find({"user_email": email}).sort("timestamp", -1)
    history = []
    async for doc in cursor:
        history.append({
            "_id": str(doc["_id"]),
            "summary_text": doc.get("summary_text", "No summary"),
            "timestamp": doc.get("timestamp")
        })
    return {"history": history}

@app.get("/api/summaries/{summary_id}")
async def get_single_summary(summary_id: str, current_user: dict = Depends(get_current_user)):
    # Filtering on user_email means another user's summary looks exactly like a missing one.
    doc = None
    if ObjectId.is_valid(summary_id):
        doc = await summaries.find_one({"_id": ObjectId(summary_id), "user_email": current_user["email"]})
    if not doc:
        raise HTTPException(status_code=404, detail="Summary not found")
    doc["_id"] = str(doc["_id"])
    return doc

async def _session_for_report(email: str, session_id: str | None):
    """The user's own session (the most recent one when no id is given), with its conversation in
    the patient/doctor form the report agents and saved documents use. None if there is too little to report on."""
    query = {"user_email": email}
    if session_id:
        query["session_id"] = session_id
    doc = await sessions.find_one(query, sort=[("updated_at", -1)])
    messages = (doc or {}).get("messages", [])
    if len(messages) < 2:
        return None
    doc["conversation"] = [{"role": "patient" if m["role"] == "user" else "doctor", "message": m["content"]}
                           for m in messages]
    return doc

async def _run_agent(agent, *args) -> str:
    """Run a blocking report agent off the event loop. A model failure becomes a 503 and nothing is saved."""
    try:
        return await run_in_threadpool(agent, *args)
    except LLMError as e:
        print(f"Report agent error: {e}")  # no patient data in logs
        raise HTTPException(status_code=503, detail="The AI model is not available right now. Is Ollama running?")

@app.post("/api/generate_summary")
async def generate_summary_api(language: str = "en", session_id: str | None = None,
                               current_user: dict = Depends(get_current_user)):
    session = await _session_for_report(current_user["email"], session_id)
    if not session:
        return {"summary": "No conversation found yet."}
    summary_text = await _run_agent(generate_summary, session["conversation"], language_name(language))
    result = await summaries.insert_one({
        "user_email": current_user["email"],
        "timestamp": datetime.utcnow(),
        "summary_text": summary_text,
        "conversation": session["conversation"]
    })
    return {"summary": summary_text, "saved": True, "id": str(result.inserted_id)}

@app.post("/api/generate_diagnosis")
async def generate_differential_diagnosis_api(language: str = "en", session_id: str | None = None,
                                              current_user: dict = Depends(get_current_user)):
    session = await _session_for_report(current_user["email"], session_id)
    if not session:
        return {"diagnosis": "⚠ Please have a conversation first."}
    diagnosis_text = await _run_agent(generate_differential_diagnosis, session["conversation"], language_name(language))
    await diagnoses.insert_one({
        "user_email": current_user["email"],
        "timestamp": datetime.utcnow(),
        "diagnosis_text": diagnosis_text,
        "conversation": session["conversation"]
    })
    return {"diagnosis": diagnosis_text, "saved": True}

@app.post("/api/generate_plan")
async def generate_health_plan_api(language: str = "en", session_id: str | None = None,
                                   current_user: dict = Depends(get_current_user)):
    """Personal health plan for one consultation. The stored triage level steers how urgent the plan is."""
    session = await _session_for_report(current_user["email"], session_id)
    if not session:
        return {"plan": "⚠ Please have a conversation first."}
    triage_level = (session.get("triage") or {}).get("level")
    plan_text = await _run_agent(generate_health_plan, session["conversation"], language_name(language), triage_level)
    await health_plans.insert_one({
        "user_email": current_user["email"],
        "timestamp": datetime.utcnow(),
        "plan_text": plan_text,
        "triage_level": triage_level,
        "conversation": session["conversation"]
    })
    return {"plan": plan_text, "saved": True}

# ----------------------------------------

# ----------------------------------------
# RAG guideline verification
# ----------------------------------------
@app.post("/api/verify-guideline")
@app.post("/verify-guideline")
async def verify_guideline(req: VerifyRequest, current_user: dict = Depends(get_current_user)):
    """Check proposed recommendations against the indexed guideline PDFs.

    Returns per-recommendation status, real citations, missing information and safety escalation.
    This is an educational prototype, not clinical decision support.
    """
    from rag.verifier import get_verifier
    try:
        result = await run_in_threadpool(
            get_verifier().verify, req.patient_context, req.recommendations, req.triage)
    except Exception as e:
        print(f"❌ Guideline verification error: {type(e).__name__}")  # no patient data in logs
        raise HTTPException(status_code=500, detail="Guideline verification failed. Please try again.")
    return result

@app.get("/api/guidelines/status")
async def guidelines_status(current_user: dict = Depends(get_current_user)):
    """Which guideline documents are indexed (for troubleshooting)."""
    from rag.verifier import get_verifier
    return await run_in_threadpool(get_verifier().retriever.status)
