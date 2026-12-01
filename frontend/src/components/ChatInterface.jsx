import { useState } from 'react';
import { Send } from 'lucide-react';
import ChatMessage from './ChatMessage';

export default function ChatInterface({
  messages = [],
  onSendFollowUp,
  sending = false,
  clarificationPrompt = '',
  disabled = false,
}) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || sending || disabled) return;
    onSendFollowUp(text.trim());
    setText('');
  };

  return (
    <div className="flex flex-col space-y-4">
      <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
        {messages.map((msg, idx) => (
          <ChatMessage key={msg.id || idx} message={msg} />
        ))}
      </div>

      {clarificationPrompt && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <span className="font-semibold">Clarification Needed: </span>
          <span>{clarificationPrompt}</span>
        </div>
      )}

      {onSendFollowUp && (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2 border-t border-slate-200">
          <input
            aria-label="Reply to the SEVA AI assistant"
            type="text"
            className="input-field flex-1"
            placeholder={
              clarificationPrompt
                ? 'Reply with the requested details (e.g., Undergraduate, Bhopal, ₹2.5 lakh)...'
                : 'Ask a follow-up question or provide additional context...'
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={sending || disabled}
          />
          <button
            type="submit"
            disabled={!text.trim() || sending || disabled}
            className="btn-primary shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
