import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  Globe,
  Layers,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import QuickEligibilityFinder from '../components/QuickEligibilityFinder';
import HowToUseButton from '../components/HowToUseButton';
import { useAuth } from '../context/AuthContext';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Describe Your Goal',
    desc: 'Write naturally in English, Hinglish, or Hindi — whether you are a student, farmer, or family.',
    icon: Sparkles,
  },
  {
    step: '02',
    title: 'Multi-Agent Discovery',
    desc: 'Specialist agents clarify missing details, search official portals, and verify scheme rules.',
    icon: Bot,
  },
  {
    step: '03',
    title: 'PDF Document Check',
    desc: 'Upload PDF certificates privately to spot what is ready and what is still missing.',
    icon: FileSearch,
  },
  {
    step: '04',
    title: 'Readiness Report',
    desc: 'Get a printable action checklist with preliminary eligibility and direct official portal links.',
    icon: CheckCircle2,
  },
];

const SPECIALIST_AGENTS = [
  {
    id: 'coordinator',
    name: 'Coordinator Agent',
    badge: 'Orchestrator',
    summary: 'Interprets your goal, generates an editable execution plan, manages retries, and pauses for approvals.',
    tools: ['Plan Generator', 'Approval Gatekeeper'],
    safeguard: 'Never submits applications externally without your explicit confirmation.',
  },
  {
    id: 'profile',
    name: 'User Profile Agent',
    badge: 'Intake',
    summary: 'Identifies only the minimal demographic details needed (state, education, income bracket) before checks.',
    tools: ['Structured Profile Extractor'],
    safeguard: 'Never asks unnecessarily for sensitive identifiers like Aadhaar or bank numbers.',
  },
  {
    id: 'research',
    name: 'Scheme Research Agent',
    badge: 'Discovery',
    summary: 'Searches curated scheme records and checks whether listed official-domain portals can be reached.',
    tools: ['search_government_schemes', 'Official Portal Verifier'],
    safeguard: 'Never fabricates scheme names, benefit figures, deadlines, or URLs.',
  },
  {
    id: 'eligibility',
    name: 'Eligibility Assessment Agent',
    badge: 'Deterministic Rules',
    summary: 'Compares your profile against stored scheme criteria and separates satisfied, unmet, and unknown items.',
    tools: ['check_eligibility'],
    safeguard: 'Uses deterministic rule checks and labels assessments strictly as preliminary.',
  },
  {
    id: 'document',
    name: 'Document Verification Agent',
    badge: 'PDF Readiness',
    summary: 'Reads uploaded PDF certificates securely and builds a scheme-specific readiness checklist.',
    tools: ['analyze_documents', 'PDF Parser'],
    safeguard: 'Treats uploaded file text as untrusted data and never claims official authenticity.',
  },
  {
    id: 'report',
    name: 'Report Generation Agent',
    badge: 'Citizen Summary',
    summary: 'Synthesizes findings into an understandable bilingual report with citations and next steps.',
    tools: ['Readiness Report Builder'],
    safeguard: 'Includes source retrieval timestamps and official government portal links.',
  },
];

const FAQS = [
  {
    q: 'Does SEVA AI guarantee government scheme approval?',
    a: 'No. SEVA AI provides transparent, AI-assisted preliminary eligibility checks and document checklists based on publicly documented criteria. Official eligibility and approval rest solely with the administering government department.',
  },
  {
    q: 'Can I chat in Hinglish or Hindi?',
    a: 'Yes! Both the bottom-right SEVA Sahayak Chatbot and the AI Assistant understand English, Hinglish (e.g., "Mujhe MP mein scholarship chahiye"), and Devanagari Hindi, and strictly avoid guessing unverified rules.',
  },
  {
    q: 'Are my uploaded PDF documents kept private?',
    a: 'Yes. Uploaded PDFs are stored in a private bucket isolated per authenticated user with Row Level Security and accessed only through short-lived backend-signed URLs.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [lang, setLang] = useState('en');
  const [activeAgent, setActiveAgent] = useState(SPECIALIST_AGENTS[0]);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-ivory-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <Navbar isPublic />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-ivory-200 dark:border-slate-800 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-saffron-400/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1 text-xs font-medium text-teal-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
                  <span>Citizen-First Benefits Discovery Platform</span>
                </div>
                <div className="inline-flex rounded-full border border-white/15 bg-white/5 p-0.5 text-xs" role="group" aria-label="Homepage hero language">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    aria-pressed={lang === 'en'}
                    className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                      lang === 'en' ? 'bg-teal-500 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('hi')}
                    aria-pressed={lang === 'hi'}
                    className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                      lang === 'hi' ? 'bg-teal-500 text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    हिन्दी
                  </button>
                </div>
              </div>
              {lang === 'hi' && (
                <p className="-mt-4 mb-4 text-xs text-slate-300" role="status">
                  Hindi currently applies to this homepage banner only. Other screens are in English.
                </p>
              )}

              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl leading-[1.12]">
                {lang === 'hi'
                  ? 'सरकारी योजनाओं का लाभ, अब सबके लिए सुलभ।'
                  : 'Government Benefits, Made Accessible.'}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed">
                {lang === 'hi'
                  ? 'अपनी आवश्यकता सरल हिंदी, Hinglish या English में लिखें। SEVA AI सत्यापित पोर्टल्स से योजनाएँ खोजता है, प्रारंभिक पात्रता जांचता है और दस्तावेज़ तैयार करने में मदद करता है।'
                  : 'Discover government welfare schemes, check preliminary eligibility using official criteria, and prepare your PDF documents with a transparent, citizen-friendly assistant.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/register" className="btn-teal px-6 py-3 text-base">
                  <span>{lang === 'hi' ? 'निःशुल्क शुरुआत करें' : 'Start Free Discovery'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-base font-medium text-white hover:bg-white/15 transition-colors"
                >
                  {lang === 'hi' ? 'यह कैसे काम करता है' : 'See How It Works'}
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-5 text-xs text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-teal-300" />
                  English, Hinglish &amp; हिन्दी
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-teal-300" />
                  Private PDF Vault
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="h-4 w-4 text-teal-300" />
                  Official Portal Citations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquareHeart className="h-4 w-4 text-saffron-400" />
                  Live Sahayak Chatbot
                </span>
              </div>
            </div>

            {/* Right Interactive 3-Step Benefit Finder */}
            <div className="lg:col-span-6 text-slate-900 dark:text-slate-100">
              <QuickEligibilityFinder isAuthenticated={Boolean(user)} />
            </div>
          </div>
        </div>
      </section>

      {/* Why SEVA AI */}
      <section id="why-seva" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Why SEVA AI Exists
              </p>
              <HowToUseButton
                featureTitle="SEVA AI Platform Overview"
                purpose="Helps Indian citizens find eligible government schemes, understand required paperwork, and reach the official application portal with zero guesswork."
                steps={[
                  'Try the Quick Benefit Finder on the top right for instant matches.',
                  'Or click "Ask SEVA Sahayak" at the bottom-right to chat in English, Hinglish, or Hindi.',
                  'Create a free account to run full multi-agent discovery, upload PDFs, and print reports.',
                ]}
              />
            </div>
            <h2 className="mt-2 text-2xl font-bold text-navy-950 dark:text-white sm:text-3xl">
              Simple for citizens, transparent under the hood
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              Millions of eligible students, farmers, and families miss critical scholarships,
              housing subsidies, and healthcare benefits simply because rules are scattered across
              portals.
            </p>
            <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed">
              SEVA AI does not guarantee approval. Its preliminary checks use stored scheme records;
              confirm current rules and deadlines on the linked government portal. Every tool has a
              clickable <strong>How to use</strong> guide.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="card-interactive p-5">
              <Layers className="h-5 w-5 text-navy-700 dark:text-indigo-400 mb-2.5" />
              <h3 className="font-semibold text-slate-900 dark:text-white">Transparent Execution</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Review agent handoffs and tool events after each workflow response is recorded.
              </p>
            </div>
            <div className="card-interactive p-5">
              <UserCheck className="h-5 w-5 text-teal-600 dark:text-teal-400 mb-2.5" />
              <h3 className="font-semibold text-slate-900 dark:text-white">Human-in-the-Loop</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Agents pause and ask explicit approval before consequential or external actions.
              </p>
            </div>
            <div className="card-interactive p-5">
              <FileSearch className="h-5 w-5 text-navy-700 dark:text-indigo-400 mb-2.5" />
              <h3 className="font-semibold text-slate-900 dark:text-white">Private PDF Analysis</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Analyze income, domicile, or academic PDFs privately to spot missing paperwork early.
              </p>
            </div>
            <div className="card-interactive p-5">
              <Globe className="h-5 w-5 text-teal-600 dark:text-teal-400 mb-2.5" />
              <h3 className="font-semibold text-slate-900 dark:text-white">
                English, Hinglish &amp; Hindi
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Chat in your preferred language and confirm scheme details with the linked department.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-ivory-200 bg-ivory-100/70 dark:border-slate-800 dark:bg-slate-900/50 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <div className="flex items-center justify-center gap-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                How It Works
              </p>
              <HowToUseButton
                featureTitle="4-Step Discovery Workflow"
                purpose="Explains how SEVA AI takes you from a simple question to a preliminary readiness checklist."
                steps={[
                  'Enter your need in English, Hinglish, or Hindi.',
                  'Approve or edit the agent plan and answer any brief follow-up question.',
                  'Upload PDF certificates in Document Center if you want readiness checked.',
                  'Download or print your Readiness Report with official application links.',
                ]}
              />
            </div>
            <h2 className="mt-2 text-2xl font-bold text-navy-950 dark:text-white sm:text-3xl">
              From simple question to application readiness
            </h2>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="card-interactive p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold text-amber-800 bg-saffron-100 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-1 rounded-md">
                    STEP {item.step}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-800 dark:bg-indigo-950 dark:text-indigo-300">
                    <item.icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Specialist Agents Explorer */}
      <section id="agents" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Collaborative AI Team
            </p>
            <h2 className="mt-2 text-2xl font-bold text-navy-950 dark:text-white sm:text-3xl">
              Six specialist agents working together for you
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Click any agent below to see its exact role, tools, and built-in safeguards.
            </p>
          </div>
          <HowToUseButton
            featureTitle="AI Specialist Explorer"
            purpose="Shows how SEVA AI splits work across 6 dedicated specialists instead of guessing in a single chat prompt."
            steps={[
              'Click any agent button on the left column.',
              'Read its responsibilities, real tools, and built-in safeguard on the right.',
            ]}
          />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-2">
            {SPECIALIST_AGENTS.map((agent) => {
              const selected = activeAgent.id === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setActiveAgent(agent)}
                  className={`w-full flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                    selected
                      ? 'border-navy-800 bg-navy-900 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-600'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-navy-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        selected ? 'bg-teal-400' : 'bg-teal-600 dark:bg-teal-400'
                      }`}
                    />
                    <span className="text-sm font-semibold">{agent.name}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      selected
                        ? 'bg-white/15 text-teal-200'
                        : 'bg-ivory-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {agent.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <div className="card p-6 sm:p-8 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:border-teal-800 dark:text-teal-300">
                    {activeAgent.badge}
                  </span>
                  <Bot className="h-5 w-5 text-navy-700 dark:text-indigo-400" />
                </div>
                <h3 className="mt-4 text-xl font-bold text-navy-950 dark:text-white">
                  {activeAgent.name}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeAgent.summary}
                </p>

                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Assigned Capabilities &amp; Tools
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeAgent.tools.map((t) => (
                      <code
                        key={t}
                        className="rounded-lg border border-slate-200 bg-ivory-50 px-3 py-1.5 text-xs font-medium text-navy-800 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300"
                      >
                        {t}
                      </code>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-slate-700 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-slate-200">
                <span className="font-bold text-navy-900 dark:text-teal-300">
                  Built-In Safeguard:{' '}
                </span>
                {activeAgent.safeguard}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Citizen Trust & Interactive FAQ */}
      <section
        id="trust"
        className="border-t border-ivory-200 bg-ivory-100/70 dark:border-slate-800 dark:bg-slate-900/50 py-16"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Trust &amp; Transparency
            </p>
            <h2 className="mt-2 text-2xl font-bold text-navy-950 dark:text-white sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-navy-950 dark:text-white">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-3.5 text-sm text-slate-600 leading-relaxed bg-ivory-50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 card p-6 sm:p-8 bg-gradient-to-r from-navy-900 to-navy-800 text-white border-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold">Ready to discover schemes tailored to you?</h3>
              <p className="text-sm text-slate-200 mt-1">
                Create a free account to start your guided eligibility &amp; document readiness check.
              </p>
            </div>
            <Link to="/register" className="btn-teal shrink-0 px-5 py-2.5">
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-bold text-white">SEVA AI</p>
            <p className="text-xs text-slate-400 mt-1">
              Making Government Benefits Accessible to Everyone.
            </p>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            Disclaimer: SEVA AI is an AI-assisted discovery &amp; readiness platform. Official
            eligibility and benefit disbursal are determined exclusively by government authorities.
          </p>
        </div>
      </footer>
    </div>
  );
}
