export type NavPage = 'welcome' | 'discover' | 'roadmap' | 'chatbot' | 'dashboard';

export type WelcomeIntent = 'discover' | 'roadmap';

export type EducationStage =
  | 'Class 10'
  | 'Intermediate (11th-12th)'
  | 'Diploma'
  | 'Undergraduate / Graduation'
  | 'Postgraduate / Job Seeker';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  isDemo?: boolean;
}

export interface StudentProfile {
  educationLevel: EducationStage;
  stream: string;
  favouriteSubjects: string[];
  interests: string[];
  strengths: string[];
  careerPreferences: string[];
  selectedCareerGoal: string;
  location: string;
  updatedAt: string;
}

export interface CareerRecommendationItem {
  id: string;
  title: string;
  category: string;
  matchScore: number;
  explanation: string;
  eligibility: string;
  courseOptions: string[];
  opportunities: string[];
  skillsNeeded: string[];
  saved?: boolean;
}

export interface RoadmapResource {
  title: string;
  provider: string;
  url: string;
}

export interface RoadmapMilestoneItem {
  id: string;
  stepOrder: number;
  horizon: 'Short-Term' | 'Mid-Term' | 'Long-Term';
  title: string;
  description: string;
  completed: boolean;
}

export interface CareerRoadmapData {
  id: string;
  goal: string;
  summary: string;
  requiredQualifications: string[];
  recommendedDegreesAndCerts: string[];
  technicalSkills: string[];
  softSkills: string[];
  learningResources: RoadmapResource[];
  projectsToBuild: string[];
  shortTermGoals: string[];
  longTermGoals: string[];
  alternativePathways: string[];
  milestones: RoadmapMilestoneItem[];
  updatedAt: string;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'gemini' | 'demo';
  createdAt: string;
}

export interface StudentState {
  user: AuthUser | null;
  profile: StudentProfile;
  recommendations: CareerRecommendationItem[];
  savedCareers: CareerRecommendationItem[];
  roadmap: CareerRoadmapData;
  chatMessages: ChatMessageItem[];
}
