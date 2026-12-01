import { Bot, User } from 'lucide-react';

export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          isUser ? 'bg-navy-900 dark:bg-indigo-600 text-white' : 'bg-teal-600 text-white'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-navy-900 dark:bg-indigo-600 text-white'
            : 'bg-white border border-slate-200 text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
        }`}
      >
        {message.agentName && !isUser && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1">
            {message.agentName}
          </p>
        )}
        <div className="whitespace-pre-wrap">{message.content}</div>
        {message.timestamp && (
          <p className={`mt-1.5 text-[10px] ${isUser ? 'text-slate-300' : 'text-slate-400'}`}>
            {new Date(message.timestamp).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        )}
      </div>
    </div>
  );
}
