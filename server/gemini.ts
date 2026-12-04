import { GoogleGenAI, Type } from '@google/genai';
import {
  DEFAULT_RECOMMENDATIONS,
  SOFTWARE_DEVELOPER_ROADMAP,
} from '../src/data/careerCatalog.ts';
import type {
  CareerRecommendationItem,
  CareerRoadmapData,
  ChatMessageItem,
  StudentProfile,
} from '../src/types.ts';

export interface AiResult<T> {
  source: 'gemini' | 'demo';
  message?: string;
  data: T;
}

function getClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJson<T>(raw: string | undefined, validate: (v: unknown) => v is T): T | null {
  if (!raw) return null;
  try {
    const clean = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed: unknown = JSON.parse(clean);
    return validate(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function generateDiscoverRecommendations(
  profile: StudentProfile,
  assessmentAnswers: Record<string, string>
): Promise<AiResult<CareerRecommendationItem[]>> {
  const ai = getClient();
  if (!ai) {
    return {
      source: 'demo',
      message: 'GEMINI_API_KEY is not configured. Showing curated Demo Mode recommendations.',
      data: DEFAULT_RECOMMENDATIONS,
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Recommend 4 to 5 personalised career paths for this Indian student.\nProfile: ${JSON.stringify(
        profile
      )}\nAssessment Answers: ${JSON.stringify(assessmentAnswers)}`,
      config: {
        systemInstruction:
          'You are CareerAI, a warm and rigorous Indian career mentor guiding students across Class 10, Intermediate (MPC, BiPC, MEC, CEC, HEC), Diploma, and College Graduation. Output 4-5 tailored career recommendations with realistic Indian eligibility paths, degree/course options, future career roles, and core skills.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              matchScore: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
              eligibility: { type: Type.STRING },
              courseOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
              skillsNeeded: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'id',
              'title',
              'category',
              'matchScore',
              'explanation',
              'eligibility',
              'courseOptions',
              'opportunities',
              'skillsNeeded',
            ],
          },
        },
      },
    });

    const parsed = parseJson<CareerRecommendationItem[]>(
      response.text,
      (v): v is CareerRecommendationItem[] =>
        Array.isArray(v) && v.length > 0 && typeof (v[0] as CareerRecommendationItem).title === 'string'
    );

    if (!parsed) {
      return {
        source: 'demo',
        message: 'Gemini returned an unexpected format. Showing Demo Mode recommendations.',
        data: DEFAULT_RECOMMENDATIONS,
      };
    }

    return {
      source: 'gemini',
      data: parsed.slice(0, 5).map((item, idx) => ({
        ...item,
        id: item.id || `rec-${Date.now()}-${idx}`,
      })),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    return {
      source: 'demo',
      message: `Live Gemini AI unavailable (${msg}). Showing Demo Mode recommendations.`,
      data: DEFAULT_RECOMMENDATIONS,
    };
  }
}

export async function generateCareerRoadmap(
  profile: StudentProfile,
  goal: string
): Promise<AiResult<CareerRoadmapData>> {
  const fallback: CareerRoadmapData = {
    ...SOFTWARE_DEVELOPER_ROADMAP,
    goal: goal || SOFTWARE_DEVELOPER_ROADMAP.goal,
    updatedAt: new Date().toISOString(),
  };

  const ai = getClient();
  if (!ai) {
    return {
      source: 'demo',
      message: 'GEMINI_API_KEY is not configured. Showing Demo Mode career roadmap.',
      data: fallback,
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Build a step-by-step career roadmap for goal: "${goal}".\nStudent Profile: ${JSON.stringify(
        profile
      )}`,
      config: {
        systemInstruction:
          'You are CareerAI. Create a complete, encouraging, realistic career roadmap for an Indian student with 6 to 8 ordered step-by-step milestones across Short-Term, Mid-Term, and Long-Term horizons, plus qualifications, recommended degrees/certifications, technical & soft skills, projects, alternative pathways, and only verified free learning portals (https://cs50.harvard.edu/python/, https://nptel.ac.in/, https://swayam.gov.in/, https://www.freecodecamp.org/, https://www.khanacademy.org/, https://developer.mozilla.org/).',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            goal: { type: Type.STRING },
            summary: { type: Type.STRING },
            requiredQualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedDegreesAndCerts: { type: Type.ARRAY, items: { type: Type.STRING } },
            technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            softSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            learningResources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  provider: { type: Type.STRING },
                  url: { type: Type.STRING },
                },
                required: ['title', 'provider', 'url'],
              },
            },
            projectsToBuild: { type: Type.ARRAY, items: { type: Type.STRING } },
            shortTermGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
            longTermGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
            alternativePathways: { type: Type.ARRAY, items: { type: Type.STRING } },
            milestones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  stepOrder: { type: Type.INTEGER },
                  horizon: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['id', 'stepOrder', 'horizon', 'title', 'description'],
              },
            },
          },
          required: [
            'goal',
            'summary',
            'requiredQualifications',
            'recommendedDegreesAndCerts',
            'technicalSkills',
            'softSkills',
            'learningResources',
            'projectsToBuild',
            'shortTermGoals',
            'longTermGoals',
            'alternativePathways',
            'milestones',
          ],
        },
      },
    });

    const parsed = parseJson<Omit<CareerRoadmapData, 'id' | 'updatedAt'>>(
      response.text,
      (v): v is Omit<CareerRoadmapData, 'id' | 'updatedAt'> =>
        Boolean(v && typeof v === 'object' && Array.isArray((v as CareerRoadmapData).milestones))
    );

    if (!parsed || parsed.milestones.length === 0) {
      return {
        source: 'demo',
        message: 'Gemini returned an incomplete roadmap. Showing Demo Mode roadmap.',
        data: fallback,
      };
    }

    return {
      source: 'gemini',
      data: {
        id: `rm-${Date.now()}`,
        goal: parsed.goal || goal,
        summary: parsed.summary,
        requiredQualifications: parsed.requiredQualifications ?? [],
        recommendedDegreesAndCerts: parsed.recommendedDegreesAndCerts ?? [],
        technicalSkills: parsed.technicalSkills ?? [],
        softSkills: parsed.softSkills ?? [],
        learningResources:
          parsed.learningResources?.length > 0
            ? parsed.learningResources
            : SOFTWARE_DEVELOPER_ROADMAP.learningResources,
        projectsToBuild: parsed.projectsToBuild ?? [],
        shortTermGoals: parsed.shortTermGoals ?? [],
        longTermGoals: parsed.longTermGoals ?? [],
        alternativePathways: parsed.alternativePathways ?? [],
        milestones: parsed.milestones.map((m, idx) => ({
          id: m.id || `ms-${Date.now()}-${idx}`,
          stepOrder: m.stepOrder || idx + 1,
          horizon:
            m.horizon === 'Mid-Term' || m.horizon === 'Long-Term' ? m.horizon : 'Short-Term',
          title: m.title,
          description: m.description,
          completed: false,
        })),
        updatedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    return {
      source: 'demo',
      message: `Live Gemini AI unavailable (${msg}). Showing Demo Mode roadmap.`,
      data: fallback,
    };
  }
}

function buildDemoMentorReply(question: string, profile: StudentProfile): string {
  const q = question.toLowerCase();
  if (q.includes('class 10') || q.includes('stream')) {
    return (
      'After Class 10, match your stream to the subjects you genuinely enjoy:\n' +
      '• MPC (Maths, Physics, Chemistry): Best for Software, AI, Engineering, Architecture, and Data Science.\n' +
      '• BiPC (Biology, Physics, Chemistry): Best for Medicine (MBBS/BDS), Pharmacy, Biotechnology, and Genetics.\n' +
      '• MEC / CEC: Ideal for Chartered Accountancy, Finance, Economics, Management, and Corporate Law.\n' +
      '• HEC: Great for Civil Services (UPSC), Psychology, Public Policy, Journalism, and Design.\n\n' +
      `Given your current profile (${profile.favouriteSubjects.join(', ') || 'Math & Computers'}), MPC or MEC keeps high-growth tech and analytical options open.`
    );
  }
  if (q.includes('intermediate') || q.includes('degree') || q.includes('12')) {
    return (
      'Choosing your degree after Intermediate depends on your stream and career goal:\n' +
      '• MPC students: B.Tech (CS/AI/ECE), B.Arch, BCA, or B.Sc. Data Science / Mathematics.\n' +
      '• BiPC students: MBBS, BDS, B.Pharm, B.Sc. Biotechnology, or Agriculture.\n' +
      '• MEC/CEC/HEC students: B.Com (Hons), BBA, B.A. Economics, Integrated B.A./BBA LL.B, or B.Des.\n' +
      'Whichever degree you choose, start building 2–3 real projects and communication habits from your very first semester.'
    );
  }
  if (q.includes('compare')) {
    return (
      'Here is a quick side-by-side comparison:\n' +
      '1. Software Developer: Focuses on building web/mobile apps & backend systems (Python/Java/JS, DSA, SQL). Strong immediate job volume.\n' +
      '2. Data Scientist: Focuses on statistics, machine learning models, and insights from data (Python, SQL, Probability). Often values strong math.\n' +
      'Both share Python and problem-solving fundamentals—start with Python basics first, then decide after trying one mini-project in each!'
    );
  }
  if (q.includes('skill') || q.includes('job') || q.includes('plan')) {
    return (
      `For your goal "${profile.selectedCareerGoal}", focus on this 4-step learning plan:\n` +
      '1. Core Fundamentals: Master one programming language (Python or Java) or domain foundation.\n' +
      '2. Problem Solving: Practice logical reasoning and Data Structures 30–45 minutes daily.\n' +
      '3. Practical Proof: Build 2 real projects and publish them on GitHub with clear explanations.\n' +
      '4. Job Readiness: Polish your resume, practice mock interviews, and apply for internships early.'
    );
  }
  return (
    `Great question! Based on your ${profile.educationLevel} background and goal ("${profile.selectedCareerGoal}"), ` +
    'focus on mastering one core skill at a time, pairing theory with hands-on mini projects, and keeping alternative pathways open (like Diploma -> Lateral B.Tech or BCA+MCA). Ask me to compare two careers or create a weekly study plan anytime.'
  );
}

export async function askCareerMentor(
  profile: StudentProfile,
  roadmap: CareerRoadmapData,
  chatHistory: ChatMessageItem[],
  question: string
): Promise<AiResult<string>> {
  const ai = getClient();
  if (!ai) {
    return {
      source: 'demo',
      message: 'GEMINI_API_KEY is not configured. Responding in Demo Mode.',
      data: buildDemoMentorReply(question, profile),
    };
  }

  try {
    const completed = roadmap.milestones.filter((m) => m.completed).length;
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        `Student Profile: ${JSON.stringify(profile)}`,
        `Current Career Goal: ${roadmap.goal} (${completed}/${roadmap.milestones.length} milestones completed)`,
        `Recent Conversation: ${JSON.stringify(chatHistory.slice(-6))}`,
        `Student Question: ${question}`,
      ].join('\n\n'),
      config: {
        systemInstruction:
          'You are CareerAI, a warm, knowledgeable personal AI career mentor for Indian students (Class 10, Intermediate MPC/BiPC/MEC/CEC/HEC, Diploma, Graduation). Explain complicated concepts simply, suggest concrete courses and skills, compare career paths clearly when asked, outline personalised learning plans, and suggest viable alternative pathways. Keep answers well-structured, concise, and practical.',
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return {
        source: 'demo',
        message: 'Gemini returned an empty reply. Responding in Demo Mode.',
        data: buildDemoMentorReply(question, profile),
      };
    }

    return { source: 'gemini', data: text };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upstream error';
    return {
      source: 'demo',
      message: `Live Gemini AI unavailable (${msg}). Responding in Demo Mode.`,
      data: buildDemoMentorReply(question, profile),
    };
  }
}
