import { createContext, useContext, useEffect, useMemo, useState } from "react";

export const LANGUAGES = [
  { code: "en", label: "English", native: "English", speech: "en-US" },
  { code: "hi", label: "Hindi", native: "हिन्दी", speech: "hi-IN" },
  { code: "te", label: "Telugu", native: "తెలుగు", speech: "te-IN" },
];

/* English is the source of truth; other languages fall back to it per key. */
const en = {
  signIn: "Sign in", openChat: "Open chat", back: "Back", language: "Language",
  "home.badge": "AI-powered medical assistant",
  "home.title1": "Clear answers about your health,", "home.title2": "right when you need them.",
  "home.text": "Describe your symptoms in plain language. Care Companion asks the right follow-up questions, assesses urgency, and prepares a summary you can take to your doctor.",
  "home.cta": "Start a conversation",
  "home.p1": "Free to use", "home.p2": "Private & secure", "home.p3": "No appointment needed",
  "home.floatTitle": "Triage: Urgent", "home.floatSub": "Seek care within 24 hours",
  "home.floatTitle2": "Doctors near you", "home.floatSub2": "Found on Google Maps",
  "home.featuresTitle": "Everything you need for a first consultation",
  "home.f1t": "Smart triage", "home.f1d": "Every conversation is classified as Emergency, Urgent or Routine, with the reasoning shown.",
  "home.f2t": "Differential diagnosis", "home.f2d": "Get a ranked list of possible conditions based on the symptoms you describe.",
  "home.f3t": "Nearby doctors", "home.f3d": "We match the most likely condition to the right specialist and show clinics near you on Google Maps.",
  "home.f4t": "Your language", "home.f4d": "Talk to Dr. Cura in English, Hindi or Telugu.",
  "home.f5t": "Case summaries", "home.f5d": "Save a clear summary of your consultation to share with your doctor.",
  "home.f6t": "Available 24/7", "home.f6d": "Guidance whenever you need it, with no waiting room.",
  "home.discStrong": "Not a substitute for professional care.",
  "home.disc": "Care Companion provides general information only. In an emergency, call your local emergency number immediately.",
  "home.footer": "Your digital health assistant",
  "login.welcome": "Welcome back", "login.create": "Create your account",
  "login.subIn": "Sign in to continue your consultation.", "login.subUp": "It takes less than a minute.",
  "login.email": "Email", "login.password": "Password", "login.passPh": "Enter your password",
  "login.submitUp": "Create account", "login.newTo": "New to Care Companion?", "login.haveAcc": "Already have an account?",
  "login.createLink": "Create an account", "login.demo": "Try the demo account", "login.autofill": "Autofill",
  "login.errPass": "Password must be at least 6 characters.", "login.errNet": "Cannot reach the server. Please try again.",
  "login.created": "Account created. Please sign in.",
  "login.tag1": "Healthcare guidance,", "login.tag2": "on your terms.",
  "login.tagText": "Describe your symptoms, understand the urgency, and walk into your appointment prepared.",
  "chat.new": "New consultation", "chat.saved": "Saved summaries", "chat.none": "No summaries yet. Generate one after a consultation.",
  "chat.demoAcc": "Demo account", "chat.patient": "Patient", "chat.logout": "Log out",
  "chat.assistant": "AI healthcare assistant", "chat.summary": "Summary", "chat.diagnosis": "Diagnosis",
  "chat.download": "Download transcript", "chat.insights": "Live insights",
  "chat.hello": "Hello, I'm Dr. Cura",
  "chat.helloText": "Tell me what you're experiencing and I'll help assess how urgent it is and what might be going on.",
  "chat.s1": "I've had a headache and fever for two days", "chat.s2": "I have a sore throat and a dry cough",
  "chat.s3": "My lower back hurts when I stand up", "chat.s4": "I feel dizzy and tired lately",
  "chat.placeholder": "Describe your symptoms…", "chat.listening": "Listening… speak now",
  "chat.fine": "Care Companion offers general information, not a medical diagnosis. In an emergency, call your local emergency number.",
  "chat.voice": "Voice input", "chat.send": "Send message",
  "chat.triage": "Triage assessment", "chat.caseSummary": "Case summary", "chat.possible": "Possible diagnoses",
  "chat.errSend": "Sorry, I couldn't process that. Please try again.", "chat.errGen": "Failed to generate the report. Please try again.",
  "chat.describeFirst": "Describe your symptoms first, then generate a report.",
  "chat.savedToast": "Summary saved to your history", "chat.dxToast": "Diagnosis generated",
  "chat.plan": "Health plan", "chat.planTitle": "Your health plan", "chat.planToast": "Health plan ready",
  "chat.nothing": "Nothing to export yet.", "chat.micErr": "Microphone unavailable. Check browser permissions.",
  "chat.you": "You", "chat.copy": "Copy",
  "ins.urgency": "Urgency", "ins.waiting": "Waiting for your symptoms…", "ins.details": "Reported details",
  "ins.complaint": "Main complaint", "ins.started": "Started", "ins.severity": "Severity",
  "ins.symptoms": "Symptoms detected", "ins.noneYet": "None yet", "ins.msgs": "{n} messages sent", "ins.demo": "demo mode",
  "em.title": "This may be a medical emergency.", "em.text": "Call your local emergency number or go to the nearest emergency department now.", "em.call": "Call 911",
  "level.Emergency": "Emergency", "level.Urgent": "Urgent", "level.Routine": "Routine", "level.Normal": "Normal",
  "sev.mild": "mild", "sev.moderate": "moderate", "sev.severe": "severe",
  "doc.title": "Doctors near you", "doc.sub": "Based on the most likely condition",
  "doc.mostLikely": "Most likely", "doc.specialist": "Recommended specialist",
  "doc.useLoc": "Use my location", "doc.orCity": "or enter a city / area", "doc.search": "Search",
  "doc.locating": "Getting your location…", "doc.denied": "Location access was denied. Enter a city or area instead.",
  "doc.prompt": "Share your location or enter a city to see {spec} near you on the map.",
  "doc.open": "Open in Google Maps", "doc.others": "Other possible conditions",
  "doc.disc": "Map results come from Google Maps. Check reviews and availability before visiting.",
  "spec.General physician": "General physician", "spec.Cardiologist": "Cardiologist", "spec.Pulmonologist": "Pulmonologist",
  "spec.Neurologist": "Neurologist", "spec.Gastroenterologist": "Gastroenterologist", "spec.Dermatologist": "Dermatologist",
  "spec.Urologist": "Urologist", "spec.Orthopedic doctor": "Orthopedic doctor", "spec.Endocrinologist": "Endocrinologist",
  "spec.Psychiatrist": "Psychiatrist", "spec.ENT specialist": "ENT specialist", "spec.Ophthalmologist": "Ophthalmologist",
  "sv.title": "Case summary", "sv.summary": "Summary", "sv.convo": "Conversation", "sv.doctor": "Dr. Cura",
  "sv.notFound": "Summary not found", "sv.notFoundText": "It may have been removed, or you may not have access to it.",
  "sv.backChat": "Back to chat", "sv.note": "This summary is AI-generated and is not a medical diagnosis. Please consult a licensed clinician.",
  "demo.em": "I'm concerned about what you've described. **Please call your local emergency number or go to the nearest emergency department now.** Don't drive yourself.",
  "demo.q1": "Thanks for sharing that. How long have you had these symptoms, and have they been getting better, worse, or staying the same?",
  "demo.q2": "I see. On a scale of 1 to 10, how would you rate the discomfort? Have you noticed any other symptoms, such as fever, nausea or dizziness?",
  "demo.q3": "That helps. Do you have any existing conditions, take regular medication, or have any allergies I should know about?",
  "demo.urgent": "I'd recommend being seen by a clinician within the next day. Rest, drink fluids, and seek help sooner if you get worse. Tap **Diagnosis** to see likely conditions and doctors near you.",
  "demo.routine": "This looks manageable at home for now. Rest, stay hydrated, and book a routine appointment if it persists. Tap **Diagnosis** to see likely conditions and doctors near you.",
  "demo.rEm": "Symptoms described can indicate a life-threatening condition. Seek emergency care immediately.",
  "demo.rUr": "Some symptoms warrant prompt medical attention. Consider seeing a clinician within 24 hours.",
  "demo.rRo": "No red-flag symptoms identified. Monitor and book a routine appointment if it persists.",
  "demo.complaint": "Chief complaint", "demo.onset": "Onset", "demo.sevl": "Reported severity", "demo.assoc": "Associated symptoms", "demo.tri": "Triage level",
  "demo.notSpec": "Not specified", "demo.noneRep": "None reported", "demo.dxNote": "This is not a diagnosis. Please confirm with a clinician.",
  "demo.rank0": "Most likely", "demo.rank1": "Possible", "demo.rank2": "Less likely",
  "demo.plan": "1. **Rest and fluids** — sleep well and drink water regularly.\n2. **Eat light, regular meals** — avoid alcohol and smoking while you recover.\n3. **Track your symptoms** — note any changes, and check your temperature if you feel feverish.\n4. **Get help early** — see a clinician if symptoms get worse, new ones appear, or you are not improving in 2–3 days.",
};

const hi = {
  signIn: "साइन इन करें", openChat: "चैट खोलें", back: "वापस", language: "भाषा",
  "home.badge": "एआई-संचालित चिकित्सा सहायक", "home.title1": "आपके स्वास्थ्य के बारे में स्पष्ट उत्तर,", "home.title2": "ठीक जब आपको ज़रूरत हो।",
  "home.text": "अपने लक्षण सरल भाषा में बताएं। केयर कंपेनियन सही सवाल पूछता है, गंभीरता का आकलन करता है और आपके डॉक्टर के लिए सारांश तैयार करता है।",
  "home.cta": "बातचीत शुरू करें", "home.p1": "उपयोग निःशुल्क", "home.p2": "निजी और सुरक्षित", "home.p3": "अपॉइंटमेंट की ज़रूरत नहीं",
  "home.floatTitle": "ट्राइएज: तत्काल", "home.floatSub": "24 घंटे के भीतर इलाज लें", "home.floatTitle2": "आपके पास डॉक्टर", "home.floatSub2": "Google Maps पर मिले",
  "home.featuresTitle": "पहले परामर्श के लिए ज़रूरी सब कुछ",
  "home.f1t": "स्मार्ट ट्राइएज", "home.f1d": "हर बातचीत को आपातकालीन, तत्काल या सामान्य श्रेणी में रखा जाता है, कारण सहित।",
  "home.f2t": "संभावित रोग-निदान", "home.f2d": "आपके लक्षणों के आधार पर संभावित बीमारियों की क्रमबद्ध सूची पाएं।",
  "home.f3t": "नज़दीकी डॉक्टर", "home.f3d": "सबसे संभावित बीमारी के अनुसार सही विशेषज्ञ चुनकर Google Maps पर आपके पास के क्लिनिक दिखाए जाते हैं।",
  "home.f4t": "आपकी भाषा", "home.f4d": "डॉ. क्यूरा से अंग्रेज़ी, हिन्दी या तेलुगु में बात करें।",
  "home.f5t": "केस सारांश", "home.f5d": "अपने डॉक्टर को दिखाने के लिए परामर्श का स्पष्ट सारांश सहेजें।",
  "home.f6t": "24/7 उपलब्ध", "home.f6d": "जब भी ज़रूरत हो मार्गदर्शन, बिना इंतज़ार के।",
  "home.discStrong": "यह पेशेवर इलाज का विकल्प नहीं है।", "home.disc": "केयर कंपेनियन केवल सामान्य जानकारी देता है। आपातकाल में तुरंत अपने स्थानीय आपातकालीन नंबर पर कॉल करें।",
  "home.footer": "आपका डिजिटल स्वास्थ्य सहायक",
  "login.welcome": "वापसी पर स्वागत है", "login.create": "अपना खाता बनाएं", "login.subIn": "अपना परामर्श जारी रखने के लिए साइन इन करें।", "login.subUp": "इसमें एक मिनट से भी कम लगता है।",
  "login.email": "ईमेल", "login.password": "पासवर्ड", "login.passPh": "अपना पासवर्ड दर्ज करें", "login.submitUp": "खाता बनाएं",
  "login.newTo": "केयर कंपेनियन पर नए हैं?", "login.haveAcc": "पहले से खाता है?", "login.createLink": "खाता बनाएं", "login.demo": "डेमो खाता आज़माएं", "login.autofill": "भरें",
  "login.errPass": "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।", "login.errNet": "सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।", "login.created": "खाता बन गया। कृपया साइन इन करें।",
  "login.tag1": "स्वास्थ्य मार्गदर्शन,", "login.tag2": "आपकी शर्तों पर।", "login.tagText": "अपने लक्षण बताएं, गंभीरता समझें और पूरी तैयारी के साथ अपने अपॉइंटमेंट पर जाएं।",
  "chat.new": "नया परामर्श", "chat.saved": "सहेजे गए सारांश", "chat.none": "अभी कोई सारांश नहीं। परामर्श के बाद एक बनाएं।",
  "chat.demoAcc": "डेमो खाता", "chat.patient": "मरीज़", "chat.logout": "लॉग आउट", "chat.assistant": "एआई स्वास्थ्य सहायक",
  "chat.summary": "सारांश", "chat.diagnosis": "निदान", "chat.download": "बातचीत डाउनलोड करें", "chat.insights": "लाइव जानकारी",
  "chat.hello": "नमस्ते, मैं डॉ. क्यूरा हूँ", "chat.helloText": "बताइए आपको क्या हो रहा है, मैं गंभीरता और संभावित कारण समझने में मदद करूँगा।",
  "chat.s1": "दो दिन से सिरदर्द और बुखार है", "chat.s2": "गला खराब है और सूखी खांसी है", "chat.s3": "खड़े होने पर पीठ के निचले हिस्से में दर्द होता है", "chat.s4": "आजकल चक्कर और थकान महसूस हो रही है",
  "chat.placeholder": "अपने लक्षण बताएं…", "chat.listening": "सुन रहा हूँ… बोलिए",
  "chat.fine": "केयर कंपेनियन सामान्य जानकारी देता है, चिकित्सा निदान नहीं। आपातकाल में अपने स्थानीय आपातकालीन नंबर पर कॉल करें।",
  "chat.voice": "आवाज़ से लिखें", "chat.send": "संदेश भेजें", "chat.triage": "ट्राइएज आकलन", "chat.caseSummary": "केस सारांश", "chat.possible": "संभावित निदान",
  "chat.errSend": "क्षमा करें, मैं इसे प्रोसेस नहीं कर सका। कृपया पुनः प्रयास करें।", "chat.errGen": "रिपोर्ट बनाने में विफल। कृपया पुनः प्रयास करें।",
  "chat.describeFirst": "पहले अपने लक्षण बताएं, फिर रिपोर्ट बनाएं।", "chat.savedToast": "सारांश आपके इतिहास में सहेजा गया", "chat.dxToast": "निदान तैयार हुआ",
  "chat.plan": "स्वास्थ्य योजना", "chat.planTitle": "आपकी स्वास्थ्य योजना", "chat.planToast": "स्वास्थ्य योजना तैयार है",
  "chat.nothing": "अभी निर्यात के लिए कुछ नहीं है।", "chat.micErr": "माइक्रोफ़ोन उपलब्ध नहीं। ब्राउज़र अनुमतियाँ जाँचें।", "chat.you": "आप", "chat.copy": "कॉपी",
  "ins.urgency": "गंभीरता", "ins.waiting": "आपके लक्षणों की प्रतीक्षा…", "ins.details": "बताए गए विवरण", "ins.complaint": "मुख्य शिकायत", "ins.started": "शुरुआत", "ins.severity": "तीव्रता",
  "ins.symptoms": "पहचाने गए लक्षण", "ins.noneYet": "अभी कोई नहीं", "ins.msgs": "{n} संदेश भेजे", "ins.demo": "डेमो मोड",
  "em.title": "यह चिकित्सा आपातकाल हो सकता है।", "em.text": "अपने स्थानीय आपातकालीन नंबर पर कॉल करें या तुरंत नज़दीकी आपातकालीन विभाग जाएं।", "em.call": "911 पर कॉल करें",
  "level.Emergency": "आपातकालीन", "level.Urgent": "तत्काल", "level.Routine": "सामान्य", "level.Normal": "सामान्य",
  "sev.mild": "हल्की", "sev.moderate": "मध्यम", "sev.severe": "गंभीर",
  "doc.title": "आपके पास के डॉक्टर", "doc.sub": "सबसे संभावित बीमारी के आधार पर", "doc.mostLikely": "सबसे संभावित", "doc.specialist": "अनुशंसित विशेषज्ञ",
  "doc.useLoc": "मेरा स्थान उपयोग करें", "doc.orCity": "या शहर / क्षेत्र दर्ज करें", "doc.search": "खोजें", "doc.locating": "आपका स्थान प्राप्त हो रहा है…",
  "doc.denied": "स्थान की अनुमति नहीं मिली। कृपया शहर या क्षेत्र दर्ज करें।", "doc.prompt": "मानचित्र पर अपने पास {spec} देखने के लिए स्थान साझा करें या शहर दर्ज करें।",
  "doc.open": "Google Maps में खोलें", "doc.others": "अन्य संभावित बीमारियाँ", "doc.disc": "मानचित्र के परिणाम Google Maps से हैं। जाने से पहले समीक्षाएँ और उपलब्धता जाँचें।",
  "spec.General physician": "सामान्य चिकित्सक", "spec.Cardiologist": "हृदय रोग विशेषज्ञ", "spec.Pulmonologist": "फेफड़े रोग विशेषज्ञ", "spec.Neurologist": "न्यूरोलॉजिस्ट",
  "spec.Gastroenterologist": "पेट रोग विशेषज्ञ", "spec.Dermatologist": "त्वचा रोग विशेषज्ञ", "spec.Urologist": "मूत्र रोग विशेषज्ञ", "spec.Orthopedic doctor": "हड्डी रोग विशेषज्ञ",
  "spec.Endocrinologist": "एंडोक्राइनोलॉजिस्ट", "spec.Psychiatrist": "मनोचिकित्सक", "spec.ENT specialist": "ईएनटी विशेषज्ञ", "spec.Ophthalmologist": "नेत्र रोग विशेषज्ञ",
  "sv.title": "केस सारांश", "sv.summary": "सारांश", "sv.convo": "बातचीत", "sv.doctor": "डॉ. क्यूरा", "sv.notFound": "सारांश नहीं मिला", "sv.notFoundText": "हो सकता है इसे हटा दिया गया हो, या आपके पास इसकी पहुँच न हो।",
  "sv.backChat": "चैट पर वापस", "sv.note": "यह सारांश एआई द्वारा बनाया गया है और चिकित्सा निदान नहीं है। कृपया लाइसेंस प्राप्त चिकित्सक से सलाह लें।",
  "demo.em": "आपने जो बताया उससे मुझे चिंता है। **कृपया अपने स्थानीय आपातकालीन नंबर पर कॉल करें या तुरंत नज़दीकी आपातकालीन विभाग जाएं।** खुद गाड़ी न चलाएं।",
  "demo.q1": "यह बताने के लिए धन्यवाद। ये लक्षण कब से हैं, और क्या ये बेहतर हो रहे हैं, बिगड़ रहे हैं या वैसे ही हैं?",
  "demo.q2": "समझा। 1 से 10 के पैमाने पर आप तकलीफ़ को कितना आंकेंगे? क्या बुखार, मतली या चक्कर जैसे और लक्षण भी हैं?",
  "demo.q3": "यह मददगार है। क्या आपको कोई पुरानी बीमारी है, नियमित दवा लेते हैं या कोई एलर्जी है?",
  "demo.urgent": "मैं सुझाव दूँगा कि अगले दिन के भीतर डॉक्टर को दिखाएं। आराम करें, तरल पदार्थ लें, और हालत बिगड़े तो जल्दी मदद लें। संभावित बीमारियाँ और पास के डॉक्टर देखने के लिए **निदान** दबाएं।",
  "demo.routine": "अभी यह घर पर संभालने योग्य लगता है। आराम करें, पानी पिएं, और बना रहे तो सामान्य अपॉइंटमेंट लें। संभावित बीमारियाँ और पास के डॉक्टर देखने के लिए **निदान** दबाएं।",
  "demo.rEm": "बताए गए लक्षण जानलेवा स्थिति का संकेत हो सकते हैं। तुरंत आपातकालीन इलाज लें।", "demo.rUr": "कुछ लक्षणों पर जल्द चिकित्सा ध्यान ज़रूरी है। 24 घंटे में डॉक्टर को दिखाने पर विचार करें।",
  "demo.rRo": "कोई गंभीर चेतावनी लक्षण नहीं मिला। निगरानी रखें और बना रहे तो सामान्य अपॉइंटमेंट लें।",
  "demo.complaint": "मुख्य शिकायत", "demo.onset": "शुरुआत", "demo.sevl": "बताई गई तीव्रता", "demo.assoc": "साथ के लक्षण", "demo.tri": "ट्राइएज स्तर", "demo.notSpec": "निर्दिष्ट नहीं", "demo.noneRep": "कोई नहीं बताया",
  "demo.dxNote": "यह निदान नहीं है। कृपया डॉक्टर से पुष्टि करें।", "demo.rank0": "सबसे संभावित", "demo.rank1": "संभव", "demo.rank2": "कम संभावित",
  "demo.plan": "1. **आराम और तरल पदार्थ** — अच्छी नींद लें और नियमित रूप से पानी पिएं।\n2. **हल्का, नियमित भोजन करें** — ठीक होने तक शराब और धूम्रपान से बचें।\n3. **अपने लक्षणों पर नज़र रखें** — कोई भी बदलाव नोट करें, और बुखार लगे तो तापमान जाँचें।\n4. **जल्दी मदद लें** — लक्षण बिगड़ें, नए लक्षण आएं, या 2–3 दिन में सुधार न हो तो डॉक्टर को दिखाएं।",
};

const te = {
  signIn: "సైన్ ఇన్", openChat: "చాట్ తెరవండి", back: "వెనుకకు", language: "భాష",
  "home.badge": "AI ఆధారిత వైద్య సహాయకుడు", "home.title1": "మీ ఆరోగ్యం గురించి స్పష్టమైన సమాధానాలు,", "home.title2": "మీకు అవసరమైనప్పుడే.",
  "home.text": "మీ లక్షణాలను సరళమైన భాషలో వివరించండి. కేర్ కంపానియన్ సరైన ప్రశ్నలు అడిగి, తీవ్రతను అంచనా వేసి, మీ డాక్టర్ కోసం సారాంశం సిద్ధం చేస్తుంది.",
  "home.cta": "సంభాషణ ప్రారంభించండి", "home.p1": "ఉచితంగా వాడండి", "home.p2": "ప్రైవేట్ & సురక్షితం", "home.p3": "అపాయింట్‌మెంట్ అవసరం లేదు",
  "home.floatTitle": "ట్రయేజ్: అత్యవసరం", "home.floatSub": "24 గంటల్లో చికిత్స పొందండి", "home.floatTitle2": "మీ దగ్గరి డాక్టర్లు", "home.floatSub2": "Google Mapsలో కనుగొనబడ్డాయి",
  "home.featuresTitle": "మొదటి సంప్రదింపుకు కావలసినదంతా",
  "home.f1t": "స్మార్ట్ ట్రయేజ్", "home.f1d": "ప్రతి సంభాషణ అత్యవసరం, తక్షణం లేదా సాధారణం అని కారణంతో సహా వర్గీకరించబడుతుంది.",
  "home.f2t": "సంభావ్య వ్యాధి నిర్ధారణ", "home.f2d": "మీ లక్షణాల ఆధారంగా సంభావ్య వ్యాధుల జాబితా పొందండి.",
  "home.f3t": "దగ్గరలోని డాక్టర్లు", "home.f3d": "అత్యంత సంభావ్య వ్యాధికి తగిన నిపుణుడిని ఎంచుకుని, Google Mapsలో మీ దగ్గరి క్లినిక్‌లను చూపిస్తాము.",
  "home.f4t": "మీ భాషలో", "home.f4d": "డా. క్యూరాతో ఇంగ్లీష్, హిందీ లేదా తెలుగులో మాట్లాడండి.",
  "home.f5t": "కేస్ సారాంశాలు", "home.f5d": "మీ డాక్టర్‌కు చూపడానికి సంప్రదింపు సారాంశాన్ని సేవ్ చేయండి.",
  "home.f6t": "24/7 అందుబాటులో", "home.f6d": "అవసరమైనప్పుడు మార్గదర్శనం, నిరీక్షణ లేకుండా.",
  "home.discStrong": "ఇది వృత్తిపరమైన వైద్యానికి ప్రత్యామ్నాయం కాదు.", "home.disc": "కేర్ కంపానియన్ సాధారణ సమాచారం మాత్రమే ఇస్తుంది. అత్యవసర పరిస్థితిలో వెంటనే మీ స్థానిక అత్యవసర నంబర్‌కు కాల్ చేయండి.",
  "home.footer": "మీ డిజిటల్ ఆరోగ్య సహాయకుడు",
  "login.welcome": "తిరిగి స్వాగతం", "login.create": "మీ ఖాతాను సృష్టించండి", "login.subIn": "మీ సంప్రదింపును కొనసాగించడానికి సైన్ ఇన్ చేయండి.", "login.subUp": "ఒక నిమిషం కన్నా తక్కువ సమయం పడుతుంది.",
  "login.email": "ఈమెయిల్", "login.password": "పాస్‌వర్డ్", "login.passPh": "మీ పాస్‌వర్డ్ నమోదు చేయండి", "login.submitUp": "ఖాతా సృష్టించండి",
  "login.newTo": "కేర్ కంపానియన్‌కు కొత్తవారా?", "login.haveAcc": "ఇప్పటికే ఖాతా ఉందా?", "login.createLink": "ఖాతా సృష్టించండి", "login.demo": "డెమో ఖాతా ప్రయత్నించండి", "login.autofill": "నింపండి",
  "login.errPass": "పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.", "login.errNet": "సర్వర్‌ను చేరుకోలేకపోయాం. దయచేసి మళ్ళీ ప్రయత్నించండి.", "login.created": "ఖాతా సృష్టించబడింది. దయచేసి సైన్ ఇన్ చేయండి.",
  "login.tag1": "ఆరోగ్య మార్గదర్శనం,", "login.tag2": "మీ నిబంధనలపై.", "login.tagText": "మీ లక్షణాలను వివరించండి, తీవ్రతను అర్థం చేసుకోండి, సిద్ధంగా అపాయింట్‌మెంట్‌కు వెళ్ళండి.",
  "chat.new": "కొత్త సంప్రదింపు", "chat.saved": "సేవ్ చేసిన సారాంశాలు", "chat.none": "ఇంకా సారాంశాలు లేవు. సంప్రదింపు తర్వాత ఒకటి సృష్టించండి.",
  "chat.demoAcc": "డెమో ఖాతా", "chat.patient": "రోగి", "chat.logout": "లాగ్ అవుట్", "chat.assistant": "AI ఆరోగ్య సహాయకుడు",
  "chat.summary": "సారాంశం", "chat.diagnosis": "నిర్ధారణ", "chat.download": "సంభాషణ డౌన్‌లోడ్", "chat.insights": "లైవ్ అంతర్దృష్టులు",
  "chat.hello": "నమస్కారం, నేను డా. క్యూరా", "chat.helloText": "మీకు ఏమి అనిపిస్తోందో చెప్పండి, తీవ్రత మరియు సంభావ్య కారణాలను అంచనా వేయడంలో సహాయం చేస్తాను.",
  "chat.s1": "రెండు రోజులుగా తలనొప్పి మరియు జ్వరం ఉంది", "chat.s2": "గొంతు నొప్పి మరియు పొడి దగ్గు ఉంది", "chat.s3": "నిలబడినప్పుడు నడుము కింది భాగంలో నొప్పి వస్తోంది", "chat.s4": "ఈ మధ్య తల తిరుగుతోంది, అలసటగా ఉంది",
  "chat.placeholder": "మీ లక్షణాలను వివరించండి…", "chat.listening": "వింటున్నాను… మాట్లాడండి",
  "chat.fine": "కేర్ కంపానియన్ సాధారణ సమాచారం ఇస్తుంది, వైద్య నిర్ధారణ కాదు. అత్యవసర పరిస్థితిలో మీ స్థానిక అత్యవసర నంబర్‌కు కాల్ చేయండి.",
  "chat.voice": "వాయిస్ ఇన్‌పుట్", "chat.send": "సందేశం పంపండి", "chat.triage": "ట్రయేజ్ అంచనా", "chat.caseSummary": "కేస్ సారాంశం", "chat.possible": "సంభావ్య నిర్ధారణలు",
  "chat.errSend": "క్షమించండి, దీన్ని ప్రాసెస్ చేయలేకపోయాను. దయచేసి మళ్ళీ ప్రయత్నించండి.", "chat.errGen": "నివేదిక సృష్టించడం విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.",
  "chat.describeFirst": "ముందు మీ లక్షణాలను వివరించండి, ఆ తర్వాత నివేదిక సృష్టించండి.", "chat.savedToast": "సారాంశం మీ చరిత్రలో సేవ్ చేయబడింది", "chat.dxToast": "నిర్ధారణ సిద్ధమైంది",
  "chat.plan": "ఆరోగ్య ప్రణాళిక", "chat.planTitle": "మీ ఆరోగ్య ప్రణాళిక", "chat.planToast": "ఆరోగ్య ప్రణాళిక సిద్ధంగా ఉంది",
  "chat.nothing": "ఇంకా ఎగుమతి చేయడానికి ఏమీ లేదు.", "chat.micErr": "మైక్రోఫోన్ అందుబాటులో లేదు. బ్రౌజర్ అనుమతులు తనిఖీ చేయండి.", "chat.you": "మీరు", "chat.copy": "కాపీ",
  "ins.urgency": "తీవ్రత", "ins.waiting": "మీ లక్షణాల కోసం ఎదురుచూస్తున్నాను…", "ins.details": "తెలిపిన వివరాలు", "ins.complaint": "ప్రధాన ఫిర్యాదు", "ins.started": "మొదలైంది", "ins.severity": "తీవ్రత స్థాయి",
  "ins.symptoms": "గుర్తించిన లక్షణాలు", "ins.noneYet": "ఇంకా లేవు", "ins.msgs": "{n} సందేశాలు పంపారు", "ins.demo": "డెమో మోడ్",
  "em.title": "ఇది వైద్య అత్యవసర పరిస్థితి కావచ్చు.", "em.text": "మీ స్థానిక అత్యవసర నంబర్‌కు కాల్ చేయండి లేదా వెంటనే సమీప అత్యవసర విభాగానికి వెళ్ళండి.", "em.call": "911కు కాల్ చేయండి",
  "level.Emergency": "అత్యవసరం", "level.Urgent": "తక్షణం", "level.Routine": "సాధారణం", "level.Normal": "సాధారణం",
  "sev.mild": "తేలికపాటి", "sev.moderate": "మధ్యస్థ", "sev.severe": "తీవ్రమైన",
  "doc.title": "మీ దగ్గరి డాక్టర్లు", "doc.sub": "అత్యంత సంభావ్య వ్యాధి ఆధారంగా", "doc.mostLikely": "అత్యంత సంభావ్యం", "doc.specialist": "సిఫార్సు చేసిన నిపుణుడు",
  "doc.useLoc": "నా స్థానాన్ని ఉపయోగించండి", "doc.orCity": "లేదా నగరం / ప్రాంతం నమోదు చేయండి", "doc.search": "వెతకండి", "doc.locating": "మీ స్థానం పొందుతున్నాం…",
  "doc.denied": "స్థాన అనుమతి నిరాకరించబడింది. దయచేసి నగరం లేదా ప్రాంతం నమోదు చేయండి.", "doc.prompt": "మ్యాప్‌లో మీ దగ్గరి {spec}ను చూడటానికి స్థానం పంచుకోండి లేదా నగరం నమోదు చేయండి.",
  "doc.open": "Google Mapsలో తెరవండి", "doc.others": "ఇతర సంభావ్య వ్యాధులు", "doc.disc": "మ్యాప్ ఫలితాలు Google Maps నుండి. వెళ్ళే ముందు రివ్యూలు మరియు లభ్యత తనిఖీ చేయండి.",
  "spec.General physician": "సాధారణ వైద్యుడు", "spec.Cardiologist": "గుండె వైద్య నిపుణుడు", "spec.Pulmonologist": "ఊపిరితిత్తుల నిపుణుడు", "spec.Neurologist": "నరాల వైద్య నిపుణుడు",
  "spec.Gastroenterologist": "జీర్ణకోశ నిపుణుడు", "spec.Dermatologist": "చర్మ వైద్య నిపుణుడు", "spec.Urologist": "మూత్ర వైద్య నిపుణుడు", "spec.Orthopedic doctor": "ఎముకల వైద్యుడు",
  "spec.Endocrinologist": "ఎండోక్రినాలజిస్ట్", "spec.Psychiatrist": "మానసిక వైద్యుడు", "spec.ENT specialist": "ENT నిపుణుడు", "spec.Ophthalmologist": "కంటి వైద్యుడు",
  "sv.title": "కేస్ సారాంశం", "sv.summary": "సారాంశం", "sv.convo": "సంభాషణ", "sv.doctor": "డా. క్యూరా", "sv.notFound": "సారాంశం కనుగొనబడలేదు", "sv.notFoundText": "అది తొలగించబడి ఉండవచ్చు, లేదా మీకు దానికి ప్రాప్యత లేకపోవచ్చు.",
  "sv.backChat": "చాట్‌కు తిరిగి", "sv.note": "ఈ సారాంశం AI ద్వారా రూపొందించబడింది, వైద్య నిర్ధారణ కాదు. దయచేసి లైసెన్స్ పొందిన వైద్యుడిని సంప్రదించండి.",
  "demo.em": "మీరు చెప్పినది నాకు ఆందోళన కలిగిస్తోంది. **దయచేసి మీ స్థానిక అత్యవసర నంబర్‌కు కాల్ చేయండి లేదా వెంటనే సమీప అత్యవసర విభాగానికి వెళ్ళండి.** మీరే వాహనం నడపకండి.",
  "demo.q1": "చెప్పినందుకు ధన్యవాదాలు. ఈ లక్షణాలు ఎంతకాలంగా ఉన్నాయి, అవి మెరుగవుతున్నాయా, తీవ్రమవుతున్నాయా లేదా అలాగే ఉన్నాయా?",
  "demo.q2": "అర్థమైంది. 1 నుండి 10 స్కేల్‌లో అసౌకర్యాన్ని ఎంత అంచనా వేస్తారు? జ్వరం, వికారం లేదా తల తిరగడం వంటి ఇతర లక్షణాలు ఉన్నాయా?",
  "demo.q3": "ఇది సహాయపడుతుంది. మీకు ఇప్పటికే ఏవైనా వ్యాధులు ఉన్నాయా, క్రమం తప్పకుండా మందులు వాడుతున్నారా లేదా అలెర్జీలు ఉన్నాయా?",
  "demo.urgent": "మరుసటి రోజులోపు డాక్టర్‌ను కలవమని సూచిస్తాను. విశ్రాంతి తీసుకోండి, ద్రవాలు తాగండి, పరిస్థితి దిగజారితే త్వరగా సహాయం పొందండి. సంభావ్య వ్యాధులు మరియు దగ్గరి డాక్టర్లను చూడటానికి **నిర్ధారణ** నొక్కండి.",
  "demo.routine": "ప్రస్తుతానికి ఇంట్లోనే నిర్వహించగలిగేలా ఉంది. విశ్రాంతి తీసుకోండి, నీళ్లు తాగండి, కొనసాగితే సాధారణ అపాయింట్‌మెంట్ తీసుకోండి. సంభావ్య వ్యాధులు మరియు దగ్గరి డాక్టర్లను చూడటానికి **నిర్ధారణ** నొక్కండి.",
  "demo.rEm": "వివరించిన లక్షణాలు ప్రాణాంతక పరిస్థితిని సూచించవచ్చు. వెంటనే అత్యవసర చికిత్స పొందండి.", "demo.rUr": "కొన్ని లక్షణాలకు తక్షణ వైద్య దృష్టి అవసరం. 24 గంటల్లో డాక్టర్‌ను కలవడాన్ని పరిగణించండి.",
  "demo.rRo": "ప్రమాద సూచక లక్షణాలు కనిపించలేదు. గమనిస్తూ ఉండండి, కొనసాగితే సాధారణ అపాయింట్‌మెంట్ తీసుకోండి.",
  "demo.complaint": "ప్రధాన ఫిర్యాదు", "demo.onset": "మొదలైంది", "demo.sevl": "తెలిపిన తీవ్రత", "demo.assoc": "అనుబంధ లక్షణాలు", "demo.tri": "ట్రయేజ్ స్థాయి", "demo.notSpec": "పేర్కొనలేదు", "demo.noneRep": "ఏవీ తెలపలేదు",
  "demo.dxNote": "ఇది నిర్ధారణ కాదు. దయచేసి డాక్టర్‌తో నిర్ధారించుకోండి.", "demo.rank0": "అత్యంత సంభావ్యం", "demo.rank1": "సాధ్యం", "demo.rank2": "తక్కువ సంభావ్యం",
  "demo.plan": "1. **విశ్రాంతి మరియు ద్రవాలు** — బాగా నిద్రపోండి, క్రమం తప్పకుండా నీళ్లు తాగండి.\n2. **తేలికైన, క్రమమైన భోజనం చేయండి** — కోలుకునే వరకు మద్యం, ధూమపానం మానండి.\n3. **మీ లక్షణాలను గమనించండి** — ఏవైనా మార్పులు నమోదు చేయండి, జ్వరంగా అనిపిస్తే ఉష్ణోగ్రత చూసుకోండి.\n4. **త్వరగా సహాయం పొందండి** — లక్షణాలు తీవ్రమైతే, కొత్తవి వస్తే, లేదా 2–3 రోజుల్లో మెరుగుపడకపోతే డాక్టర్‌ను కలవండి.",
};

const DICTS = { en, hi, te };

/* Translate outside React (used by the demo backend). */
export const translate = (lang, key, vars) => {
  let s = DICTS[lang]?.[key] ?? en[key] ?? key;
  if (vars) Object.entries(vars).forEach(([k, v]) => (s = s.replace(`{${k}}`, v)));
  return s;
};

export const currentLang = () => localStorage.getItem("lang") || "en";

const Ctx = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem("lang");
    if (saved && DICTS[saved]) return saved;
    const nav = (navigator.language || "en").slice(0, 2);
    return DICTS[nav] ? nav : "en";
  });

  useEffect(() => {
    localStorage.setItem("lang", lang);
    const meta = LANGUAGES.find((l) => l.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = "ltr";
  }, [lang]);

  const value = useMemo(
    () => ({ lang, setLang, meta: LANGUAGES.find((l) => l.code === lang), t: (k, v) => translate(lang, k, v) }),
    [lang]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
