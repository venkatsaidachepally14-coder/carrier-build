import type {
  CareerRecommendationItem,
  CareerRoadmapData,
  ChatMessageItem,
  StudentProfile,
  StudentState,
} from '../types.ts';

let sessionBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  sessionBearerToken = token;
}

export function getAuthToken(): string | null {
  return sessionBearerToken;
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionBearerToken) {
    headers.Authorization = `Bearer ${sessionBearerToken}`;
  }
  return headers;
}

export interface AiResponse<T> {
  source: 'gemini' | 'demo';
  message?: string;
  data: T;
}

export async function registerStudentApi(
  name: string,
  email: string,
  password: string
): Promise<{ token: string; state: StudentState }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed.');
  setAuthToken(data.token);
  return data;
}

export async function loginStudentApi(
  email: string,
  password: string
): Promise<{ token: string; state: StudentState }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Sign in failed.');
  setAuthToken(data.token);
  return data;
}

export async function loginDemoApi(): Promise<{ token: string; state: StudentState }> {
  const res = await fetch('/api/auth/demo', { method: 'POST' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Demo sign in failed.');
  setAuthToken(data.token);
  return data;
}

export async function saveProfileApi(profile: StudentProfile): Promise<void> {
  if (!sessionBearerToken) return;
  const res = await fetch('/api/student/profile', {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify({ profile }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not save profile.');
  }
}

export async function toggleSavedCareerApi(
  career: CareerRecommendationItem,
  saved: boolean
): Promise<void> {
  if (!sessionBearerToken) return;
  const res = await fetch('/api/student/save-career', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ career, saved }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not update saved career.');
  }
}

export async function toggleMilestoneApi(milestoneId: string, completed: boolean): Promise<void> {
  if (!sessionBearerToken) return;
  const res = await fetch(`/api/student/milestones/${encodeURIComponent(milestoneId)}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ completed }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not update milestone.');
  }
}

export async function discoverCareersApi(
  profile: StudentProfile,
  answers: Record<string, string>
): Promise<AiResponse<CareerRecommendationItem[]>> {
  const res = await fetch('/api/ai/discover', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ profile, answers }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Career discovery failed.');
  return data;
}

export async function generateRoadmapApi(
  profile: StudentProfile,
  goal: string
): Promise<AiResponse<CareerRoadmapData>> {
  const res = await fetch('/api/ai/roadmap', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ profile, goal }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Roadmap generation failed.');
  return data;
}

export async function askChatbotApi(
  profile: StudentProfile,
  roadmap: CareerRoadmapData,
  history: ChatMessageItem[],
  question: string
): Promise<AiResponse<string>> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ profile, roadmap, history, question }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'AI Chatbot request failed.');
  return data;
}
