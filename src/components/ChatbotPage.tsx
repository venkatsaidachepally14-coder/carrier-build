import { useState } from 'react';
import { Bot, Send } from 'lucide-react';
import type { CareerRoadmapData, ChatMessageItem, StudentProfile } from '../types.ts';

interface ChatbotPageProps {
  profile: StudentProfile;
  roadmap: CareerRoadmapData;
  messages: ChatMessageItem[];
  onSendMessage: (question: string) => Promise<void>;
}

const STARTER_CHIPS = [
  'I completed Class 10. Which stream should I choose between MPC, BiPC, and MEC?',
  'Explain Data Structures and Algorithms in simple words for a beginner',
  'Compare Software Developer vs Data Scientist for Indian students',
  'Suggest free courses and skills I need for my goal',
  'Generate a personalised 4-week learning plan for me',
  'Suggest alternative career paths if I do not take B.Tech',
];

export function ChatbotPage({
  profile,
  roadmap,
  messages,
  onSendMessage,
}: ChatbotPageProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setError(null);
    setInput('');
    setSending(true);
    try {
      await onSendMessage(clean);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-semibold text-violet-700">Personalised AI Career Mentor</p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">
          AI Career Chatbot
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Ask career questions, simplify complex topics, compare paths, or request a personalised
          study plan grounded in your {profile.educationLevel} profile.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mentor Prompt Sidebar */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 lg:col-span-4 h-fit">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-violet-600" />
            <h2 className="text-sm font-bold text-slate-900">Your Mentor Context</h2>
          </div>

          <div className="space-y-2 border-b border-slate-100 pb-4 text-xs">
            <p className="text-slate-600">
              <span className="font-semibold text-slate-900">Stage:</span> {profile.educationLevel}
            </p>
            <p className="text-slate-600">
              <span className="font-semibold text-slate-900">Goal:</span> {roadmap.goal}
            </p>
            <p className="text-slate-600">
              <span className="font-semibold text-slate-900">Subjects:</span>{' '}
              {profile.favouriteSubjects.join(', ') || 'Not specified yet'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800">Try Asking CareerAI</p>
            {STARTER_CHIPS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => handleSend(prompt)}
                className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-900 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </aside>

        {/* Conversation Panel */}
        <section className="flex min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {msg.role === 'assistant' && msg.source && (
                    <p className="mb-1 text-[11px] font-semibold text-violet-700">
                      {msg.source === 'gemini' ? 'CareerAI · Gemini Mentor' : 'CareerAI · Demo Mentor'}
                    </p>
                  )}
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            ))}

            {sending && (
              <p className="text-xs font-medium text-slate-500">CareerAI is writing a response...</p>
            )}
          </div>

          {error && (
            <div className="mx-6 mb-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex gap-2.5 border-t border-slate-100 p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask any career, stream, degree, skill, or learning plan question..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:opacity-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Ask AI</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
