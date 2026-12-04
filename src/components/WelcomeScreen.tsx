import { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Map, MessageSquare } from 'lucide-react';
import { WELCOME_QUESTION_EXAMPLES } from '../data/careerCatalog.ts';
import type { WelcomeIntent } from '../types.ts';

interface WelcomeScreenProps {
  initialIntent: WelcomeIntent | null;
  initialQuestion: string;
  onStartJourney: (intent: WelcomeIntent, question: string) => Promise<void>;
}

export function WelcomeScreen({
  initialIntent,
  initialQuestion,
  onStartJourney,
}: WelcomeScreenProps) {
  const [intent, setIntent] = useState<WelcomeIntent | null>(initialIntent);
  const [question, setQuestion] = useState(initialQuestion);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!intent) {
      setError('Please answer Question 1 by selecting Discover Your Career or Build Your Career Roadmap.');
      return;
    }
    setSubmitting(true);
    try {
      await onStartJourney(intent, question.trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-gradient-to-b from-violet-100/70 via-blue-50/50 to-transparent"
      />

      <div className="relative mx-auto max-w-4xl px-6 py-12 md:py-16">
        {/* Hero Heading */}
        <div className="text-center">
          <p className="text-sm font-semibold text-violet-700">
            Personal AI Career Companion for Students
          </p>
          <h1
            className="mt-3 font-bold tracking-tight text-slate-950 text-balance"
            style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.5rem)', lineHeight: 1.08 }}
          >
            Your Future Starts Here.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">
            Discover your passion. Explore your possibilities. Build your future with AI.
          </p>
        </div>

        {/* Guided Welcome Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8 space-y-8"
        >
          {/* Question 1 */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Question 1: Why are you using CareerAI?
              </h2>
              <span className="text-xs font-medium text-slate-500">Required</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setIntent('discover');
                  setError(null);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                  intent === 'discover'
                    ? 'border-violet-600 bg-violet-50/70 ring-2 ring-violet-600/20'
                    : 'border-slate-200 bg-white hover:border-violet-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <Compass className="h-5 w-5" />
                  </div>
                  {intent === 'discover' && (
                    <CheckCircle2 className="h-5 w-5 text-violet-600 shrink-0" />
                  )}
                </div>
                <div className="mt-4">
                  <p className="text-base font-bold text-slate-900">
                    Discover Your Career – Where should I start?
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Explore Class 10 & Intermediate streams (MPC, BiPC, MEC, CEC, HEC), degree
                    options, and AI interest & aptitude matches.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIntent('roadmap');
                  setError(null);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-6 text-left transition-all ${
                  intent === 'roadmap'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Map className="h-5 w-5" />
                  </div>
                  {intent === 'roadmap' && (
                    <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />
                  )}
                </div>
                <div className="mt-4">
                  <p className="text-base font-bold text-slate-900">
                    Build Your Career Roadmap – What’s next?
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Get a step-by-step career plan with qualifications, degrees, technical skills,
                    projects, and milestone progress tracking.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Question 2 */}
          <div className="border-t border-slate-100 pt-7">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-violet-600" />
              <label
                htmlFor="welcome-ai-question"
                className="text-lg font-bold text-slate-900"
              >
                Question 2: What do you want to ask AI?
              </label>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Ask any question about streams, degrees, career confusion, or skills—or click an
              example below.
            </p>

            <textarea
              id="welcome-ai-question"
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. I completed Class 10 and enjoy Mathematics and Computers. Which stream and career path should I choose?"
              className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {WELCOME_QUESTION_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setQuestion(example)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800 transition-colors text-left"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
            <p className="text-xs text-slate-500">
              Instant guidance in guest mode · Sign in anytime to save roadmaps permanently
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60 sm:w-auto whitespace-nowrap"
            >
              <span>{submitting ? 'Preparing Your Path...' : 'Start My Career Journey'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
