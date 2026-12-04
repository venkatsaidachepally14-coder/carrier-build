import { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Circle,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AuthUser,
  CareerRecommendationItem,
  CareerRoadmapData,
  EducationStage,
  NavPage,
  StudentProfile,
} from '../types.ts';

interface DashboardPageProps {
  user: AuthUser | null;
  profile: StudentProfile;
  recommendations: CareerRecommendationItem[];
  savedCareers: CareerRecommendationItem[];
  roadmap: CareerRoadmapData;
  onSaveProfile: (updated: StudentProfile) => Promise<void>;
  onToggleMilestone: (id: string) => Promise<void>;
  onRemoveSavedCareer: (career: CareerRecommendationItem) => Promise<void>;
  onBuildRoadmap: (goal: string) => Promise<void>;
  onNavigate: (page: NavPage) => void;
  onOpenAuth: () => void;
}

const EDUCATION_LEVELS: EducationStage[] = [
  'Class 10',
  'Intermediate (11th-12th)',
  'Diploma',
  'Undergraduate / Graduation',
  'Postgraduate / Job Seeker',
];

export function DashboardPage({
  user,
  profile,
  recommendations,
  savedCareers,
  roadmap,
  onSaveProfile,
  onToggleMilestone,
  onRemoveSavedCareer,
  onBuildRoadmap,
  onNavigate,
  onOpenAuth,
}: DashboardPageProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftProfile, setDraftProfile] = useState<StudentProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const totalMilestones = roadmap.milestones.length;
  const completedMilestones = roadmap.milestones.filter((m) => m.completed).length;
  const progressPct = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const horizonChartData = (['Short-Term', 'Mid-Term', 'Long-Term'] as const).map((h) => {
    const group = roadmap.milestones.filter((m) => m.horizon === h);
    const done = group.filter((m) => m.completed).length;
    return {
      horizon: h,
      Completed: done,
      Remaining: Math.max(group.length - done, 0),
    };
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    try {
      await onSaveProfile({ ...draftProfile, updatedAt: new Date().toISOString() });
      setEditingProfile(false);
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold text-violet-700">
            {user ? `Signed in as ${user.name}` : 'Guest Session (Sign in to persist across sessions)'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">
            Student Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Selected Career Goal:{' '}
            <span className="font-semibold text-slate-900">{roadmap.goal}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100"
            >
              Sign In / Register to Save Progress
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Discover Careers
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Open Full Roadmap
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          <Check className="h-4 w-4" />
          <span>Student profile updated.</span>
        </div>
      )}

      {/* 4 Key Metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs text-slate-500">Education Stage</p>
          <p className="mt-1.5 text-lg font-bold text-slate-900">{profile.educationLevel}</p>
          <p className="mt-1 text-xs text-slate-500 truncate">{profile.stream}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs text-slate-500">Roadmap Progress</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-violet-700">
            {progressPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {completedMilestones}/{totalMilestones} milestones completed
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs text-slate-500">Recommended Careers</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-blue-700">
            {recommendations.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tailored to your profile</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs text-slate-500">Saved Career Options</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {savedCareers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Bookmarked for comparison</p>
        </div>
      </section>

      {/* Student Profile & Progress Chart */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Student Profile & Education</h2>
            <button
              type="button"
              onClick={() => {
                setDraftProfile(profile);
                setEditingProfile((v) => !v);
              }}
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              {editingProfile ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {editingProfile ? (
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Education Level</label>
                  <select
                    value={draftProfile.educationLevel}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        educationLevel: e.target.value as EducationStage,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  >
                    {EDUCATION_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Stream / Degree</label>
                  <input
                    type="text"
                    value={draftProfile.stream}
                    onChange={(e) => setDraftProfile({ ...draftProfile, stream: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Location</label>
                  <input
                    type="text"
                    value={draftProfile.location}
                    onChange={(e) => setDraftProfile({ ...draftProfile, location: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Career Goal</label>
                  <input
                    type="text"
                    value={draftProfile.selectedCareerGoal}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, selectedCareerGoal: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </form>
          ) : (
            <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-500">Education Level</dt>
                <dd className="mt-1 font-semibold text-slate-900">{profile.educationLevel}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-500">Stream / Focus</dt>
                <dd className="mt-1 font-semibold text-slate-900">{profile.stream}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-500">Favourite Subjects</dt>
                <dd className="mt-1 font-medium text-slate-800">
                  {profile.favouriteSubjects.join(', ') || 'None added'}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-slate-500">Interests & Location</dt>
                <dd className="mt-1 font-medium text-slate-800">
                  {profile.interests.slice(0, 2).join(', ')} · {profile.location}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 className="text-base font-bold text-slate-900">Milestone Completion Chart</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Completed vs remaining steps across your Short, Mid, and Long-Term goals
          </p>
          <div className="mt-4 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={horizonChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="horizon" tick={{ fill: '#475569', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Completed" stackId="a" fill="#7C3AED" />
                <Bar dataKey="Remaining" stackId="a" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Personalised Roadmap Checklist + Saved Careers */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Personalised Roadmap Milestones
            </h2>
            <span className="font-mono text-xs font-semibold tabular-nums text-violet-700">
              {completedMilestones}/{totalMilestones} done
            </span>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {roadmap.milestones.map((ms) => (
              <button
                key={ms.id}
                type="button"
                onClick={() => onToggleMilestone(ms.id)}
                className="flex w-full items-start gap-3 py-3 text-left hover:bg-slate-50/70 rounded-lg px-2 transition-colors"
              >
                {ms.completed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div>
                  <p className="text-xs text-slate-500">
                    Step {ms.stepOrder} · {ms.horizon}
                  </p>
                  <p
                    className={`text-sm font-semibold ${
                      ms.completed ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {ms.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Saved Career Options */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 text-violet-600" />
              <h2 className="text-base font-bold text-slate-900">Saved Career Options</h2>
            </div>

            <div className="mt-4 space-y-3">
              {savedCareers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No careers saved yet. Save options from Discover Your Career to compare them here.
                </p>
              ) : (
                savedCareers.map((career) => (
                  <div
                    key={career.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          {career.category} ·{' '}
                          <span className="font-mono tabular-nums text-violet-700">
                            {career.matchScore}%
                          </span>
                        </p>
                        <p className="text-sm font-bold text-slate-900">{career.title}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove saved career ${career.title}`}
                        onClick={() => onRemoveSavedCareer(career)}
                        className="rounded p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuildRoadmap(career.title)}
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <span>Build Roadmap</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Recommended Careers */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Top Recommended Careers</h2>
            <div className="mt-3 space-y-2.5">
              {recommendations.slice(0, 3).map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0 text-xs"
                >
                  <span className="font-semibold text-slate-800">{rec.title}</span>
                  <span className="font-mono font-semibold tabular-nums text-violet-700">
                    {rec.matchScore}% match
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
