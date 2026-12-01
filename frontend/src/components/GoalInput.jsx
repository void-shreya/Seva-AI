import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';

const SAMPLE_PROMPTS = [
  'Find scholarships for students in Madhya Pradesh.',
  'Mujhe MP mein college scholarship ke baare mein batayein.',
  'Find government support schemes for small farmers.',
  'मुझे मध्य प्रदेश में शिक्षा के लिए छात्रवृत्ति खोजने में मदद करें।',
];

export default function GoalInput({
  onSubmit,
  loading = false,
  placeholder = 'Describe your need in English, Hinglish, or Hindi (e.g., "Mujhe Madhya Pradesh mein scholarship chahiye")...',
  showSuggestions = true,
}) {
  const [goal, setGoal] = useState('');
  const [language, setLanguage] = useState('en');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!goal.trim() || loading) return;
    onSubmit({ goal: goal.trim(), language });
    setGoal('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="relative">
        <textarea
          aria-label="Describe the government benefit you need"
          rows={3}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder={placeholder}
          className="input-field resize-none pr-4 pb-12"
        />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Goal language"
            className="rounded-lg border border-slate-200 bg-ivory-50 px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="en">English / Hinglish</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>

          <button
            type="submit"
            disabled={!goal.trim() || loading}
            className="btn-teal py-1.5 px-4 text-xs"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{loading ? 'Starting Agents...' : 'Start Discovery'}</span>
          </button>
        </div>
      </div>

      {showSuggestions && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            Try:
          </span>
          {SAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => {
                setGoal(prompt);
                if (/[\u0900-\u097F]/.test(prompt)) setLanguage('hi');
              }}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:border-navy-300 hover:bg-navy-50 transition-colors text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
