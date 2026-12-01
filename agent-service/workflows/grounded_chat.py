import json
import re
import uuid
from typing import Any, Literal, Optional
from google.adk.agents import LlmAgent
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types
from pydantic import BaseModel, Field
from services.database_service import db_service
from services.gemini_service import get_gemini_model, is_gemini_configured

_chat_session_service = InMemorySessionService()

# Small offline snapshot matching the initial seed. It is a fallback, not a live source.
VERIFIED_SCHEME_KNOWLEDGE = [
    {
        "slug": "nsp-central-sector-scholarship",
        "name": "Central Sector Scheme of Scholarship for College and University Students (CSSS)",
        "category": "Education & Scholarships",
        "state_applicability": "All India",
        "benefits_summary": "₹12,000/year (UG first 3 years) and ₹20,000/year (PG / 4th-5th year professional courses).",
        "eligibility": "Regular UG/PG students above 80th percentile in Class 12 with gross annual family income up to ₹4.50 lakh.",
        "required_documents": ["Identity Proof", "Income Certificate", "Academic Marksheet", "Bonafide Certificate", "Bank Passbook"],
        "official_url": "https://scholarships.gov.in/",
        "source_portal": "National Scholarship Portal (NSP)",
    },
    {
        "slug": "mp-post-matric-scholarship-sc",
        "name": "Post Matric Scholarship Scheme for SC Students – Madhya Pradesh",
        "category": "Education & Scholarships",
        "state_applicability": "Madhya Pradesh",
        "benefits_summary": "Tuition fee reimbursement and maintenance allowance (100% fee coverage up to ₹6.00 lakh annual family income).",
        "eligibility": "SC category students domiciled in Madhya Pradesh enrolled in post-matriculation courses.",
        "required_documents": ["Identity Proof", "Domicile Certificate", "Caste Certificate", "Income Certificate", "Marksheet", "Bank Passbook"],
        "official_url": "https://scholarshipportal.mp.gov.in/",
        "source_portal": "MP Scholarship Portal 2.0",
    },
    {
        "slug": "mp-post-matric-scholarship-obc",
        "name": "Post Matric Scholarship Scheme for OBC Students – Madhya Pradesh",
        "category": "Education & Scholarships",
        "state_applicability": "Madhya Pradesh",
        "benefits_summary": "Reimbursement of prescribed non-refundable fees and maintenance allowance.",
        "eligibility": "OBC category students domiciled in Madhya Pradesh with annual family income up to ₹3.00 lakh.",
        "required_documents": ["Identity Proof", "Domicile Certificate", "Caste Certificate", "Income Certificate", "Marksheet", "Bank Passbook"],
        "official_url": "https://scholarshipportal.mp.gov.in/",
        "source_portal": "MP Scholarship Portal 2.0",
    },
    {
        "slug": "mp-post-matric-scholarship-st-mptaas",
        "name": "Post Matric Scholarship Scheme for ST Students (MPTAAS) – Madhya Pradesh",
        "category": "Education & Scholarships",
        "state_applicability": "Madhya Pradesh",
        "benefits_summary": "Full compulsory fee reimbursement and maintenance allowance via DBT.",
        "eligibility": "ST category students domiciled in Madhya Pradesh with annual family income up to ₹2.50 lakh.",
        "required_documents": ["Identity Proof", "Domicile Certificate", "Caste Certificate", "Income Certificate", "Marksheet", "Bank Passbook"],
        "official_url": "https://www.tribal.mp.gov.in/MPTAAS",
        "source_portal": "MPTAAS Portal (MP Tribal Affairs)",
    },
    {
        "slug": "pm-kisan-samman-nidhi",
        "name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
        "category": "Agriculture & Farmers",
        "state_applicability": "All India",
        "benefits_summary": "₹6,000 per year in three equal 4-monthly installments of ₹2,000 via Direct Benefit Transfer.",
        "eligibility": "Landholding farmer families owning cultivable land (excluding income-tax payers and regular government officers).",
        "required_documents": ["Identity Proof (Aadhaar)", "Land Record (Khatauni)", "Bank Passbook"],
        "official_url": "https://pmkisan.gov.in/",
        "source_portal": "PM-KISAN Official Portal",
    },
    {
        "slug": "pmay-urban",
        "name": "Pradhan Mantri Awas Yojana – Urban (PMAY-U)",
        "category": "Housing & Shelter",
        "state_applicability": "All India",
        "benefits_summary": "Central assistance / interest subsidy for EWS (up to ₹3L), LIG (₹3–6L), and MIG (₹6–9L) urban families.",
        "eligibility": "Urban adult households without a pucca house anywhere in India.",
        "required_documents": ["Identity Proof", "Income Certificate", "Domicile Certificate", "Bank Passbook"],
        "official_url": "https://pmaymis.gov.in/",
        "source_portal": "PMAY-Urban Official Portal",
    },
    {
        "slug": "pmay-gramin",
        "name": "Pradhan Mantri Awas Yojana – Gramin (PMAY-G)",
        "category": "Housing & Shelter",
        "state_applicability": "All India",
        "benefits_summary": "₹1.20 lakh in plain areas and ₹1.30 lakh in hilly/difficult areas for rural pucca house construction.",
        "eligibility": "Rural households listed under SECC 2011 / Awaas+ housing deprivation parameters.",
        "required_documents": ["Identity Proof", "BPL / Ration Card", "Domicile Certificate", "Bank Passbook"],
        "official_url": "https://pmayg.nic.in/",
        "source_portal": "PMAY-Gramin Official Portal",
    },
    {
        "slug": "ayushman-bharat-pmjay",
        "name": "Ayushman Bharat – PM-JAY",
        "category": "Healthcare & Insurance",
        "state_applicability": "All India",
        "benefits_summary": "Cashless hospitalization cover up to ₹5 lakh per family per year at empanelled hospitals.",
        "eligibility": "Eligible SECC 2011 / BPL / Antyodaya / state-extended families.",
        "required_documents": ["Identity Proof", "Ration / BPL Card", "Domicile Certificate"],
        "official_url": "https://pmjay.gov.in/",
        "source_portal": "National Health Authority (PM-JAY)",
    },
]

HINGLISH_MARKERS = {
    "mujhe", "kya", "kaise", "hai", "hain", "ke", "ka", "ki", "liye", "chahiye",
    "batao", "bataiye", "yojana", "sarkari", "madad", "kisan", "paisa", "garib",
    "ghar", "padhai", "mein", "hum", "aap", "mera", "meri", "kaun", "milega", "hogaa", "hoga",
}


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1200)
    language: Literal["auto", "en", "hinglish", "hi"] = "auto"
    history: list[dict[str, str]] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    detected_language: Literal["en", "hinglish", "hi"]
    citations: list[dict[str, str]] = Field(default_factory=list)
    grounded: bool = True
    disclaimer: str


def detect_language(text: str, requested: str = "auto") -> Literal["en", "hinglish", "hi"]:
    if requested in ("en", "hinglish", "hi"):
        return requested  # type: ignore[return-value]
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    words = set(re.findall(r"[a-zA-Z]+", text.lower()))
    if len(words.intersection(HINGLISH_MARKERS)) >= 1:
        return "hinglish"
    return "en"


def _find_matching_schemes(query: str) -> list[dict[str, Any]]:
    q = query.lower()
    keywords_map = {
        "Education & Scholarships": [
            "scholarship", "student", "college", "education", "study", "padhai", "chhatravritti",
            "school", "ug", "pg", "obc", "sc", "st", "छात्रवृत्ति", "छात्र", "शिक्षा", "पढ़ाई", "कॉलेज",
        ],
        "Agriculture & Farmers": [
            "farmer", "kisan", "agriculture", "kheti", "land", "crop", "fasal",
            "किसान", "खेती", "फसल", "कृषि",
        ],
        "Housing & Shelter": [
            "house", "housing", "home", "awas", "ghar", "makan", "pmay",
            "आवास", "घर", "मकान",
        ],
        "Healthcare & Insurance": [
            "health", "hospital", "medical", "ayushman", "treatment", "ilaj", "bima", "insurance",
            "स्वास्थ्य", "अस्पताल", "आयुष्मान", "इलाज", "बीमा",
        ],
    }

    def _kw_in_query(kw: str) -> bool:
        if re.fullmatch(r"[a-z0-9]+", kw) and len(kw) <= 4:
            return bool(re.search(rf"\b{re.escape(kw)}\b", q))
        return kw in q

    matched_categories = {
        cat for cat, kws in keywords_map.items() if any(_kw_in_query(kw) for kw in kws)
    }

    pool = list(VERIFIED_SCHEME_KNOWLEDGE)
    if db_service.is_configured():
        try:
            db_rows = db_service.query_schemes(limit=25)
            if db_rows:
                pool = [
                    {
                        "slug": r.get("slug"),
                        "name": r.get("name"),
                        "category": r.get("category"),
                        "state_applicability": r.get("state_applicability"),
                        "benefits_summary": r.get("benefits_summary"),
                        "eligibility": r.get("target_beneficiaries"),
                        "required_documents": r.get("required_documents", []),
                        "official_url": r.get("official_url"),
                        "source_portal": r.get("source_portal"),
                    }
                    for r in db_rows
                ]
        except Exception:
            pass

    stopwords = {
        "tell", "about", "scheme", "schemes", "yojana", "for", "the", "and", "with",
        "india", "indian", "government", "sarkari", "give", "find", "please", "want",
        "need", "chahiye", "batao", "bataiye", "mein", "liye", "kya", "hai", "hain",
        "mujhe", "meri", "mera", "what", "how", "which", "can", "you", "are", "subsidy",
    }
    meaningful_tokens = [
        w for w in re.findall(r"[a-zA-Z0-9]{3,}", q) if w not in stopwords
    ]

    results = []
    for item in pool:
        hay = f"{item.get('name','')} {item.get('category','')} {item.get('state_applicability','')} {item.get('benefits_summary','')}".lower()
        cat_match = item.get("category") in matched_categories
        token_match = any(w in hay for w in meaningful_tokens)
        if cat_match or token_match:
            if "madhya pradesh" in q or "mp " in q or " mp" in q or "मध्य प्रदेश" in query:
                if item.get("state_applicability") in ("Madhya Pradesh", "All India"):
                    results.append(item)
            else:
                results.append(item)

    return results[:4]


def _format_grounded_fallback(
    message: str,
    lang: Literal["en", "hinglish", "hi"],
    matches: list[dict[str, Any]],
) -> tuple[str, list[dict[str, str]]]:
    lower = message.lower().strip()
    citations = [
        {"label": m["source_portal"], "url": m["official_url"]}
        for m in matches
        if m.get("official_url")
    ]

    # Simple greetings
    if re.fullmatch(r"(hi|hello|hey|namaste|namaskar|hlo|kaise ho|kya haal)[!.? ]*", lower):
        if lang == "hi":
            return (
                "नमस्ते! मैं SEVA AI सहायक हूँ। आप मुझसे सरकारी योजनाओं (छात्रवृत्ति, किसान सहायता, आवास, स्वास्थ्य), "
                "प्रारंभिक पात्रता या आवश्यक दस्तावेजों के बारे में हिंदी, Hinglish या English में पूछ सकते हैं।",
                [{"label": "myScheme Official Portal", "url": "https://www.myscheme.gov.in/"}],
            )
        if lang == "hinglish":
            return (
                "Namaste! Main SEVA AI assistant hoon. Aap mujhse sarkari yojanaon (scholarships, PM-KISAN, "
                "housing PMAY, Ayushman Bharat), eligibility ya required documents ke baare mein Hinglish, Hindi ya English mein pooch sakte hain!",
                [{"label": "myScheme Official Portal", "url": "https://www.myscheme.gov.in/"}],
            )
        return (
            "Namaste! I am the SEVA AI assistant. Ask me in English, Hinglish, or Hindi about Indian "
            "government schemes (scholarships, farmer support, housing, healthcare), preliminary eligibility, or required documents.",
            [{"label": "myScheme Official Portal", "url": "https://www.myscheme.gov.in/"}],
        )

    # Asking about how to use SEVA AI
    if any(k in lower for k in ["how to use", "kaise use", "use kaise", "madad", "help"]):
        if lang == "hi":
            return (
                "SEVA AI उपयोग करने के 3 आसान चरण हैं:\n"
                "1. Register/Login करें या Landing Page पर Quick Benefit Finder उपयोग करें।\n"
                "2. AI Assistant में अपनी जरूरत लिखें (जैसे 'मध्य प्रदेश कॉलेज छात्रवृत्ति')।\n"
                "3. Document Center में PDF अपलोड करके अपनी तैयारियों की रिपोर्ट देखें।",
                [],
            )
        if lang == "hinglish":
            return (
                "SEVA AI use karna bahut aasan hai:\n"
                "1. Account banayein ya Dashboard par apna goal likhein (jaise 'MP college scholarship chahiye').\n"
                "2. AI Assistant aapse zaroori basic sawal pooch kar verified schemes aur eligibility dikhayega.\n"
                "3. Document Center mein PDF upload karke apni final readiness report download/print karein.",
                [],
            )
        return (
            "Using SEVA AI is simple:\n"
            "1. Sign up and enter your goal in the AI Assistant (e.g., 'Find scholarships in Madhya Pradesh').\n"
            "2. Answer any quick clarification questions so we can run deterministic eligibility checks.\n"
            "3. Upload supporting PDFs in the Document Center and review your Readiness Report with official portal links.",
            [],
        )

    # No matching stored record found -> honest anti-hallucination response
    if not matches:
        fallback_cite = [{"label": "myScheme (Official GOI Portal)", "url": "https://www.myscheme.gov.in/"}]
        if lang == "hi":
            return (
                "मेरे सत्यापित डेटाबेस में आपके प्रश्न से जुड़ी सटीक योजना की पुष्टि नहीं हो सकी। "
                "मैं कोई गलत जानकारी या अनुमानित नियम नहीं बताऊँगा। कृपया सही राज्य और श्रेणी (छात्र, किसान, आवास, स्वास्थ्य) बताएं "
                "या आधिकारिक myScheme पोर्टल देखें।",
                fallback_cite,
            )
        if lang == "hinglish":
            return (
                "Mere limited stored records mein aapke sawal se milti-julti scheme nahi mili — "
                "aur main koi bhi jhoothi ya guessed jaankari nahi doonga. Kripya apna state aur category "
                "(student, farmer, housing, health) batayein ya official myScheme portal check karein.",
                fallback_cite,
            )
        return (
            "I could not find a matching scheme in the limited records available to me, and I will not guess or invent rules. "
            "Please share your state and category (education, farmer, housing, or healthcare), or check the official myScheme portal directly.",
            fallback_cite,
        )

    # Format candidate records and clearly direct users to confirm current rules.
    lines = []
    for idx, m in enumerate(matches, 1):
        docs_text = ", ".join(str(d).replace("_", " ") for d in (m.get("required_documents") or [])[:4])
        if lang == "hi":
            lines.append(
                f"{idx}. {m['name']} ({m['state_applicability']})\n"
                f"   • लाभ: {m['benefits_summary']}\n"
                f"   • पात्रता: {m['eligibility']}\n"
                f"   • मुख्य दस्तावेज: {docs_text}\n"
                f"   • आधिकारिक पोर्टल: {m['official_url']}"
            )
        elif lang == "hinglish":
            lines.append(
                f"{idx}. {m['name']} ({m['state_applicability']})\n"
                f"   • Fayda: {m['benefits_summary']}\n"
                f"   • Eligibility: {m['eligibility']}\n"
                f"   • Zaroori Documents: {docs_text}\n"
                f"   • Official Portal: {m['official_url']}"
            )
        else:
            lines.append(
                f"{idx}. {m['name']} ({m['state_applicability']})\n"
                f"   • Benefit: {m['benefits_summary']}\n"
                f"   • Eligibility: {m['eligibility']}\n"
                f"   • Key Documents: {docs_text}\n"
                f"   • Official Portal: {m['official_url']}"
            )

    if lang == "hi":
        header = "सत्यापित सरकारी स्रोतों के आधार पर ये योजनाएँ मिली हैं:\n\n"
        footer = "\n\nनोट: यह प्रारंभिक जानकारी है। अंतिम पात्रता और आवेदन नियम आधिकारिक पोर्टल पर ही मान्य होंगे।"
    elif lang == "hinglish":
        header = "Aapke topic se jude scheme records yeh hain; current rules portal par confirm karein:\n\n"
        footer = "\n\nNote: Yeh preliminary jaankari hai. Final eligibility aur apply karne ke rules sirf official portal par confirm hote hain."
    else:
        header = "Here are scheme records related to your topic; confirm current rules on the linked portals:\n\n"
        footer = "\n\nNote: This is preliminary guidance only. Always verify final rules and deadlines on the official portal."

    return header + "\n\n".join(lines) + footer, citations


async def run_grounded_chat(req: ChatRequest) -> ChatResponse:
    lang = detect_language(req.message, req.language)
    matches = _find_matching_schemes(req.message)

    disclaimer_map = {
        "en": "Based on a limited stored scheme directory. Confirm current rules and deadlines on the official portal; this is not an approval guarantee.",
        "hinglish": "Yeh limited stored scheme directory par based hai. Current rules aur deadlines official portal par confirm karein; approval guarantee nahi hai.",
        "hi": "सत्यापित आधिकारिक पोर्टल जानकारी पर आधारित। यह सरकारी स्वीकृति की गारंटी नहीं देता।",
    }

    if is_gemini_configured():
        try:
            chat_agent = LlmAgent(
                name="seva_multilingual_chat_agent",
                model=get_gemini_model(),
                description="Bilingual/trilingual (English, Hinglish, Hindi) anti-hallucination citizen helpdesk agent.",
                instruction=(
                    "You are the SEVA AI Citizen Helpdesk Chatbot.\n"
                    f"Respond strictly in {'Hindi (Devanagari)' if lang == 'hi' else 'natural Hinglish (Hindi words written in Roman English script)' if lang == 'hinglish' else 'clear, simple English'}.\n"
                    "STRICT ANTI-HALLUCINATION RULES:\n"
                    "1. Use only the scheme records and details in the context below. The directory may be incomplete or out of date; state this clearly and tell the citizen to confirm current rules with the department.\n"
                    "2. NEVER invent scheme names, benefit amounts, deadlines, phone numbers, or URLs.\n"
                    "3. If the user asks about a scheme or detail NOT in VERIFIED_CONTEXT, honestly state that you cannot verify it from your records and refer them to https://www.myscheme.gov.in/.\n"
                    "4. Never promise or guarantee official government approval.\n"
                    "5. Keep answers concise, warm, and easy for everyday citizens to understand."
                ),
            )
            sid = f"chat-{uuid.uuid4().hex[:8]}"
            await _chat_session_service.create_session(
                app_name="seva_chat", user_id="citizen", session_id=sid
            )
            runner = Runner(
                app_name="seva_chat",
                agent=chat_agent,
                session_service=_chat_session_service,
            )
            context_prompt = (
                f"VERIFIED_CONTEXT:\n{json.dumps(matches, ensure_ascii=False)}\n\n"
                f"RECENT_CHAT:\n{json.dumps(req.history[-4:], ensure_ascii=False)}\n\n"
                f"USER_MESSAGE:\n{req.message}"
            )
            content = types.Content(role="user", parts=[types.Part(text=context_prompt)])
            reply_text = ""
            for ev in runner.run(user_id="citizen", session_id=sid, new_message=content):
                if ev.is_final_response() and ev.content and ev.content.parts:
                    reply_text = ev.content.parts[0].text or ""

            if reply_text.strip():
                citations = [
                    {"label": m["source_portal"], "url": m["official_url"]}
                    for m in matches
                    if m.get("official_url")
                ]
                return ChatResponse(
                    reply=reply_text.strip(),
                    detected_language=lang,
                    citations=citations,
                    grounded=True,
                    disclaimer=disclaimer_map[lang],
                )
        except Exception:
            pass

    reply_text, citations = _format_grounded_fallback(req.message, lang, matches)
    return ChatResponse(
        reply=reply_text,
        detected_language=lang,
        citations=citations,
        grounded=True,
        disclaimer=disclaimer_map[lang],
    )
