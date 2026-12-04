import { useState } from 'react';
import { AuthModal } from './components/AuthModal.tsx';
import { CareerRoadmapPage } from './components/CareerRoadmapPage.tsx';
import { ChatbotPage } from './components/ChatbotPage.tsx';
import { DashboardPage } from './components/DashboardPage.tsx';
import { DiscoverCareerPage } from './components/DiscoverCareerPage.tsx';
import { Navbar } from './components/Navbar.tsx';
import { WelcomeScreen } from './components/WelcomeScreen.tsx';
import { createDefaultStudentState } from './data/careerCatalog.ts';
import {
  askChatbotApi,
  discoverCareersApi,
  generateRoadmapApi,
  loginDemoApi,
  loginStudentApi,
  registerStudentApi,
  saveProfileApi,
  setAuthToken,
  toggleMilestoneApi,
  toggleSavedCareerApi,
} from './services/careerApi.ts';
import type {
  CareerRecommendationItem,
  NavPage,
  StudentProfile,
  StudentState,
  WelcomeIntent,
} from './types.ts';

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('welcome');
  const [studentState, setStudentState] = useState<StudentState>(() => createDefaultStudentState());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [welcomeIntent, setWelcomeIntent] = useState<WelcomeIntent | null>(null);
  const [welcomeQuestion, setWelcomeQuestion] = useState('');
  const [welcomeAiAnswer, setWelcomeAiAnswer] = useState<{
    question: string;
    answer: string;
    source: 'gemini' | 'demo';
  } | null>(null);
  const [welcomeAiLoading, setWelcomeAiLoading] = useState(false);

  const handleStartJourney = async (intent: WelcomeIntent, question: string) => {
    setWelcomeIntent(intent);
    setWelcomeQuestion(question);
    setActivePage(intent === 'discover' ? 'discover' : 'roadmap');

    if (question) {
      setWelcomeAiLoading(true);
      const userMsgId = `msg-u-${Date.now()}`;
      setStudentState((prev) => ({
        ...prev,
        chatMessages: [
          ...prev.chatMessages,
          {
            id: userMsgId,
            role: 'user',
            content: question,
            createdAt: new Date().toISOString(),
          },
        ],
      }));

      try {
        const res = await askChatbotApi(
          studentState.profile,
          studentState.roadmap,
          studentState.chatMessages,
          question
        );
        setWelcomeAiAnswer({
          question,
          answer: res.data,
          source: res.source,
        });
        setStudentState((prev) => ({
          ...prev,
          chatMessages: [
            ...prev.chatMessages,
            {
              id: `msg-a-${Date.now()}`,
              role: 'assistant',
              source: res.source,
              content: res.data,
              createdAt: new Date().toISOString(),
            },
          ],
        }));
      } catch {
        setWelcomeAiAnswer({
          question,
          answer:
            'We navigated you to your workspace. Open the AI Chatbot tab anytime to continue exploring this question.',
          source: 'demo',
        });
      } finally {
        setWelcomeAiLoading(false);
      }
    } else {
      setWelcomeAiAnswer(null);
    }
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    const res = await registerStudentApi(name, email, password);
    setStudentState(res.state);
  };

  const handleLogin = async (email: string, password: string) => {
    const res = await loginStudentApi(email, password);
    setStudentState(res.state);
  };

  const handleDemoLogin = async () => {
    const res = await loginDemoApi();
    setStudentState(res.state);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setStudentState(createDefaultStudentState());
  };

  const handleDiscover = async (
    updatedProfile: StudentProfile,
    answers: Record<string, string>
  ) => {
    const res = await discoverCareersApi(updatedProfile, answers);
    const savedIds = new Set(studentState.savedCareers.map((s) => s.id));
    const merged = res.data.map((item) => ({
      ...item,
      saved: savedIds.has(item.id),
    }));
    setStudentState((prev) => ({
      ...prev,
      profile: updatedProfile,
      recommendations: merged,
    }));
    return { source: res.source, message: res.message };
  };

  const handleToggleSaveCareer = async (career: CareerRecommendationItem) => {
    const nextSaved = !career.saved;
    setStudentState((prev) => {
      const updatedRecs = prev.recommendations.map((r) =>
        r.id === career.id ? { ...r, saved: nextSaved } : r
      );
      const updatedSaved = nextSaved
        ? [...prev.savedCareers.filter((s) => s.id !== career.id), { ...career, saved: true }]
        : prev.savedCareers.filter((s) => s.id !== career.id);
      return {
        ...prev,
        recommendations: updatedRecs,
        savedCareers: updatedSaved,
      };
    });
    await toggleSavedCareerApi(career, nextSaved).catch(() => {});
  };

  const handleGenerateRoadmap = async (goal: string) => {
    const res = await generateRoadmapApi(studentState.profile, goal);
    setStudentState((prev) => ({
      ...prev,
      profile: { ...prev.profile, selectedCareerGoal: res.data.goal },
      roadmap: res.data,
    }));
    return { source: res.source, message: res.message };
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    let nextCompleted = false;
    setStudentState((prev) => ({
      ...prev,
      roadmap: {
        ...prev.roadmap,
        milestones: prev.roadmap.milestones.map((m) => {
          if (m.id === milestoneId) {
            nextCompleted = !m.completed;
            return { ...m, completed: nextCompleted };
          }
          return m;
        }),
      },
    }));
    await toggleMilestoneApi(milestoneId, nextCompleted).catch(() => {});
  };

  const handleSendChat = async (question: string) => {
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      content: question,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...studentState.chatMessages, userMsg];
    setStudentState((prev) => ({ ...prev, chatMessages: nextHistory }));

    const res = await askChatbotApi(
      studentState.profile,
      studentState.roadmap,
      nextHistory,
      question
    );
    setStudentState((prev) => ({
      ...prev,
      chatMessages: [
        ...prev.chatMessages,
        {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          source: res.source,
          content: res.data,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7FB] text-slate-900">
      <Navbar
        activePage={activePage}
        user={studentState.user}
        onNavigate={setActivePage}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {activePage === 'welcome' && (
          <WelcomeScreen
            initialIntent={welcomeIntent}
            initialQuestion={welcomeQuestion}
            onStartJourney={handleStartJourney}
          />
        )}

        {activePage === 'discover' && (
          <DiscoverCareerPage
            profile={studentState.profile}
            recommendations={studentState.recommendations}
            welcomeAiAnswer={welcomeAiAnswer}
            welcomeAiLoading={welcomeAiLoading}
            onDiscover={handleDiscover}
            onToggleSaveCareer={handleToggleSaveCareer}
            onBuildRoadmapForCareer={async (careerTitle) => {
              await handleGenerateRoadmap(careerTitle);
              setActivePage('roadmap');
            }}
            onOpenChatbot={() => setActivePage('chatbot')}
          />
        )}

        {activePage === 'roadmap' && (
          <CareerRoadmapPage
            profile={studentState.profile}
            roadmap={studentState.roadmap}
            welcomeAiAnswer={welcomeAiAnswer}
            welcomeAiLoading={welcomeAiLoading}
            onGenerateRoadmap={handleGenerateRoadmap}
            onToggleMilestone={handleToggleMilestone}
            onOpenChatbot={() => setActivePage('chatbot')}
          />
        )}

        {activePage === 'chatbot' && (
          <ChatbotPage
            profile={studentState.profile}
            roadmap={studentState.roadmap}
            messages={studentState.chatMessages}
            onSendMessage={handleSendChat}
          />
        )}

        {activePage === 'dashboard' && (
          <DashboardPage
            user={studentState.user}
            profile={studentState.profile}
            recommendations={studentState.recommendations}
            savedCareers={studentState.savedCareers}
            roadmap={studentState.roadmap}
            onSaveProfile={async (updated) => {
              setStudentState((prev) => ({ ...prev, profile: updated }));
              await saveProfileApi(updated).catch(() => {});
            }}
            onToggleMilestone={handleToggleMilestone}
            onRemoveSavedCareer={handleToggleSaveCareer}
            onBuildRoadmap={async (goal) => {
              await handleGenerateRoadmap(goal);
              setActivePage('roadmap');
            }}
            onNavigate={setActivePage}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            <span className="font-bold text-slate-900">CareerAI</span> · Your Personal AI Career
            Companion
          </p>
          <p>Discover your passion. Explore your possibilities. Build your future with AI.</p>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        user={studentState.user}
        onClose={() => setAuthModalOpen(false)}
        onRegister={handleRegister}
        onLogin={handleLogin}
        onDemoLogin={handleDemoLogin}
        onLogout={handleLogout}
      />
    </div>
  );
}
