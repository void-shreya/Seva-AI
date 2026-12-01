import { useState } from 'react';
import {
  MessageSquareHeart,
  X,
  Send,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { chatApi } from '../services/api';
import HowToUseButton from './HowToUseButton';

const STARTER_CHIPS = [
  { label: 'MP Scholarship (Hinglish)', text: 'Mujhe Madhya Pradesh mein college scholarship chahiye' },
  { label: 'PM-KISAN (English)', text: 'Tell me about PM-KISAN eligibility and documents' },
  { label: 'आवास योजना (हिन्दी)', text: 'मुझे प्रधानमंत्री आवास योजना के बारे में बताइए' },
];

export default function SevaChatbot() {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Namaste! Main SEVA AI Sahayak hoon. Ask me about Indian government schemes in English, Hinglish, or हिन्दी. I use stored scheme records and link to official portals; please confirm current rules there.',
      citations: [],
      detectedLanguage: 'en',
    },
  ]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    const userMsg = { role: 'user', content: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await chatApi.send({
        message: clean,
        language,
        history: nextHistory
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content })),
      });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          citations: data.citations || [],
          detectedLanguage: data.detected_language,
          disclaimer: data.disclaimer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err.response?.data?.message ||
            'Chat service could not be reached right now. Please make sure the backend and agent service are running.',
          citations: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-navy-900 px-4 py-3 text-sm font-semibold text-white shadow-xl ring-4 ring-teal-500/20 hover:bg-navy-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 transition-all"
          aria-label="Open SEVA AI Multilingual Chatbot"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500 text-white">
            <MessageSquareHeart className="h-4 w-4" />
          </span>
          <span>Ask SEVA Sahayak</span>
          <span className="hidden sm:inline rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-teal-200">
            EN • Hinglish • हिन्दी
          </span>
        </button>
      ) : (
        <div className="flex h-[540px] max-h-[82vh] w-[92vw] max-w-[400px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-900 to-navy-800 dark:from-slate-900 dark:to-indigo-950 px-4 py-3.5 text-white border-b border-white/10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">SEVA Sahayak Chat</h3>
                  <p className="text-[11px] text-teal-200">
                    Grounded • English / Hinglish / हिन्दी
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <HowToUseButton
                  variant="dark"
                  buttonLabel="How to use"
                  featureTitle="SEVA Sahayak Multilingual Chatbot"
                  purpose="Chat naturally in English, Hinglish, or Hindi to explore stored scheme information and official links. Confirm current eligibility with the department."
                  steps={[
                    'Choose Auto or pick English, Hinglish, or हिन्दी at the top.',
                    'Type your question (e.g., "Mujhe MP mein scholarship chahiye").',
                    'Click any official portal link in the reply to verify rules or apply.',
                  ]}
                  tip="The scheme directory is limited and may not include every current program. Check your state portal if a match is missing."
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Close chatbot"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Language Selector */}
            <div className="mt-2.5 flex items-center gap-1 rounded-lg bg-white/10 p-1 text-[11px]">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'en', label: 'English' },
                { id: 'hinglish', label: 'Hinglish' },
                { id: 'hi', label: 'हिन्दी' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLanguage(item.id)}
                  className={`flex-1 rounded-md py-1 font-semibold transition-colors ${
                    language === item.id
                      ? 'bg-teal-500 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 bg-ivory-50 dark:bg-slate-950 p-3.5">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-navy-800 dark:bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-sm rounded-bl-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'assistant' && msg.disclaimer && (
                  <p className="mt-1 max-w-[88%] px-1 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {msg.disclaimer}
                  </p>
                )}

                {msg.role === 'assistant' && msg.citations?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[88%]">
                    {msg.citations.map((c, ci) => (
                      <a
                        key={ci}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300 dark:hover:bg-teal-900"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        <span>{c.label}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 dark:text-teal-400" />
                <span>Checking scheme records and official portal links...</span>
              </div>
            )}
          </div>

          {/* Quick Starter Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => sendMessage(chip.text)}
                className="shrink-0 rounded-full border border-slate-200 bg-ivory-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-navy-300 hover:bg-navy-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <input
              aria-label="Ask SEVA Sahayak a question"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, Hinglish, or हिन्दी..."
              className="input-field py-2 text-xs flex-1"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="btn-teal p-2.5"
              aria-label="Send chat message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          <p className="bg-white px-3 pb-2 text-[10px] text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            Messages may be processed by the configured AI service. Do not share identity or bank numbers.
          </p>
        </div>
      )}
    </div>
  );
}
