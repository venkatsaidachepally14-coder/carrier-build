import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  DEFAULT_PROFILE,
  DEFAULT_RECOMMENDATIONS,
  SOFTWARE_DEVELOPER_ROADMAP,
} from '../src/data/careerCatalog.ts';
import type {
  AuthUser,
  CareerRecommendationItem,
  CareerRoadmapData,
  ChatMessageItem,
  EducationStage,
  RoadmapMilestoneItem,
  StudentProfile,
  StudentState,
} from '../src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'careerai.db');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      education_level TEXT NOT NULL,
      stream TEXT NOT NULL,
      favourite_subjects TEXT NOT NULL,
      interests TEXT NOT NULL,
      strengths TEXT NOT NULL,
      career_preferences TEXT NOT NULL,
      selected_career_goal TEXT NOT NULL,
      location TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      match_score INTEGER NOT NULL,
      explanation TEXT NOT NULL,
      eligibility TEXT NOT NULL,
      course_options TEXT NOT NULL,
      opportunities TEXT NOT NULL,
      skills_needed TEXT NOT NULL,
      saved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      PRIMARY KEY (id, user_id)
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      goal TEXT NOT NULL,
      summary TEXT NOT NULL,
      required_qualifications TEXT NOT NULL,
      recommended_degrees_certs TEXT NOT NULL,
      technical_skills TEXT NOT NULL,
      soft_skills TEXT NOT NULL,
      learning_resources TEXT NOT NULL,
      projects_to_build TEXT NOT NULL,
      short_term_goals TEXT NOT NULL,
      long_term_goals TEXT NOT NULL,
      alternative_pathways TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      step_order INTEGER NOT NULL,
      horizon TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      source TEXT,
      created_at TEXT NOT NULL
    );
  `);

  dbInstance = db;
  seedDemoUser(db);
  return db;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createSessionToken(userId: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, exp }), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      userId?: string;
      exp?: number;
    };
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.userId;
  } catch {
    return null;
  }
}

function seedDemoUser(db: DatabaseSync): void {
  const demoId = 'user-demo-aarav';
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(demoId);
  if (existing) return;

  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 1, ?)'
  ).run(demoId, 'Aarav Sharma', 'aarav.demo@careerai.in', hashPassword('DemoStudent@2026'), now);

  seedStarterWorkspaceForUser(db, demoId);
}

function seedStarterWorkspaceForUser(db: DatabaseSync, userId: string): void {
  const now = new Date().toISOString();

  db.prepare(`
    INSERT OR REPLACE INTO student_profiles (
      user_id, education_level, stream, favourite_subjects, interests,
      strengths, career_preferences, selected_career_goal, location, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    DEFAULT_PROFILE.educationLevel,
    DEFAULT_PROFILE.stream,
    JSON.stringify(DEFAULT_PROFILE.favouriteSubjects),
    JSON.stringify(DEFAULT_PROFILE.interests),
    JSON.stringify(DEFAULT_PROFILE.strengths),
    JSON.stringify(DEFAULT_PROFILE.careerPreferences),
    DEFAULT_PROFILE.selectedCareerGoal,
    DEFAULT_PROFILE.location,
    now
  );

  saveRecommendationsForUser(userId, DEFAULT_RECOMMENDATIONS, db);
  saveRoadmapForUser(userId, SOFTWARE_DEVELOPER_ROADMAP, db);

  db.prepare(
    'INSERT INTO chat_messages (id, user_id, role, content, source, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    `chat-init-${userId}`,
    userId,
    'assistant',
    'Welcome to CareerAI! Ask me about Class 10 streams (MPC, BiPC, MEC, CEC, HEC), college degrees, skill plans, or comparing career paths.',
    'demo',
    now
  );
}

export function registerUser(
  name: string,
  email: string,
  password: string
): { user: AuthUser; token: string } | { error: string } {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    return { error: 'An account with this email already exists. Please sign in instead.' };
  }

  const userId = `usr_${crypto.randomBytes(10).toString('hex')}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(userId, name.trim(), normalizedEmail, hashPassword(password), now);

  seedStarterWorkspaceForUser(db, userId);

  return {
    user: { id: userId, name: name.trim(), email: normalizedEmail, isDemo: false },
    token: createSessionToken(userId),
  };
}

export function loginUser(
  email: string,
  password: string
): { user: AuthUser; token: string } | { error: string } {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT id, name, email, password_hash, is_demo FROM users WHERE email = ?')
    .get(normalizedEmail) as
    | { id: string; name: string; email: string; password_hash: string; is_demo: number }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    return { error: 'Invalid email or password.' };
  }

  return {
    user: { id: row.id, name: row.name, email: row.email, isDemo: Boolean(row.is_demo) },
    token: createSessionToken(row.id),
  };
}

export function loginDemoUser(): { user: AuthUser; token: string } {
  const db = getDb();
  const row = db
    .prepare('SELECT id, name, email, is_demo FROM users WHERE id = ?')
    .get('user-demo-aarav') as { id: string; name: string; email: string; is_demo: number };
  return {
    user: { id: row.id, name: row.name, email: row.email, isDemo: Boolean(row.is_demo) },
    token: createSessionToken(row.id),
  };
}

export function getUserById(userId: string): AuthUser | null {
  const db = getDb();
  const row = db
    .prepare('SELECT id, name, email, is_demo FROM users WHERE id = ?')
    .get(userId) as { id: string; name: string; email: string; is_demo: number } | undefined;
  if (!row) return null;
  return { id: row.id, name: row.name, email: row.email, isDemo: Boolean(row.is_demo) };
}

function parseJsonArray<T>(raw: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function getStudentState(userId: string): StudentState | null {
  const db = getDb();
  const user = getUserById(userId);
  if (!user) return null;

  const profileRow = db
    .prepare('SELECT * FROM student_profiles WHERE user_id = ?')
    .get(userId) as Record<string, string> | undefined;

  const profile: StudentProfile = profileRow
    ? {
        educationLevel: profileRow.education_level as EducationStage,
        stream: profileRow.stream,
        favouriteSubjects: parseJsonArray<string>(profileRow.favourite_subjects, []),
        interests: parseJsonArray<string>(profileRow.interests, []),
        strengths: parseJsonArray<string>(profileRow.strengths, []),
        careerPreferences: parseJsonArray<string>(profileRow.career_preferences, []),
        selectedCareerGoal: profileRow.selected_career_goal,
        location: profileRow.location,
        updatedAt: profileRow.updated_at,
      }
    : DEFAULT_PROFILE;

  const recRows = db
    .prepare('SELECT * FROM recommendations WHERE user_id = ? ORDER BY match_score DESC')
    .all(userId) as Record<string, unknown>[];

  const recommendations: CareerRecommendationItem[] = recRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: String(r.category),
    matchScore: Number(r.match_score),
    explanation: String(r.explanation),
    eligibility: String(r.eligibility),
    courseOptions: parseJsonArray<string>(String(r.course_options), []),
    opportunities: parseJsonArray<string>(String(r.opportunities), []),
    skillsNeeded: parseJsonArray<string>(String(r.skills_needed), []),
    saved: Boolean(r.saved),
  }));

  const roadmapRow = db
    .prepare('SELECT * FROM roadmaps WHERE user_id = ?')
    .get(userId) as Record<string, string> | undefined;

  const milestoneRows = db
    .prepare('SELECT * FROM milestones WHERE user_id = ? ORDER BY step_order ASC')
    .all(userId) as Record<string, unknown>[];

  const milestones: RoadmapMilestoneItem[] = milestoneRows.map((m) => ({
    id: String(m.id),
    stepOrder: Number(m.step_order),
    horizon:
      m.horizon === 'Mid-Term' || m.horizon === 'Long-Term'
        ? (m.horizon as 'Mid-Term' | 'Long-Term')
        : 'Short-Term',
    title: String(m.title),
    description: String(m.description),
    completed: Boolean(m.completed),
  }));

  const roadmap: CareerRoadmapData = roadmapRow
    ? {
        id: roadmapRow.id,
        goal: roadmapRow.goal,
        summary: roadmapRow.summary,
        requiredQualifications: parseJsonArray(roadmapRow.required_qualifications, []),
        recommendedDegreesAndCerts: parseJsonArray(roadmapRow.recommended_degrees_certs, []),
        technicalSkills: parseJsonArray(roadmapRow.technical_skills, []),
        softSkills: parseJsonArray(roadmapRow.soft_skills, []),
        learningResources: parseJsonArray(roadmapRow.learning_resources, []),
        projectsToBuild: parseJsonArray(roadmapRow.projects_to_build, []),
        shortTermGoals: parseJsonArray(roadmapRow.short_term_goals, []),
        longTermGoals: parseJsonArray(roadmapRow.long_term_goals, []),
        alternativePathways: parseJsonArray(roadmapRow.alternative_pathways, []),
        milestones,
        updatedAt: roadmapRow.updated_at,
      }
    : SOFTWARE_DEVELOPER_ROADMAP;

  const chatRows = db
    .prepare('SELECT * FROM chat_messages WHERE user_id = ? ORDER BY created_at ASC')
    .all(userId) as Record<string, string>[];

  const chatMessages: ChatMessageItem[] = chatRows.map((c) => ({
    id: c.id,
    role: c.role === 'user' ? 'user' : 'assistant',
    content: c.content,
    source: c.source === 'gemini' ? 'gemini' : 'demo',
    createdAt: c.created_at,
  }));

  return {
    user,
    profile,
    recommendations,
    savedCareers: recommendations.filter((r) => r.saved),
    roadmap,
    chatMessages,
  };
}

export function updateStudentProfile(userId: string, profile: StudentProfile): StudentProfile {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT OR REPLACE INTO student_profiles (
      user_id, education_level, stream, favourite_subjects, interests,
      strengths, career_preferences, selected_career_goal, location, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    profile.educationLevel,
    profile.stream,
    JSON.stringify(profile.favouriteSubjects),
    JSON.stringify(profile.interests),
    JSON.stringify(profile.strengths),
    JSON.stringify(profile.careerPreferences),
    profile.selectedCareerGoal,
    profile.location,
    now
  );
  return { ...profile, updatedAt: now };
}

export function saveRecommendationsForUser(
  userId: string,
  items: CareerRecommendationItem[],
  providedDb?: DatabaseSync
): void {
  const db = providedDb ?? getDb();
  const now = new Date().toISOString();
  const existingSaved = db
    .prepare('SELECT id FROM recommendations WHERE user_id = ? AND saved = 1')
    .all(userId) as { id: string }[];
  const savedSet = new Set(existingSaved.map((r) => r.id));

  db.prepare('DELETE FROM recommendations WHERE user_id = ? AND saved = 0').run(userId);

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO recommendations (
      id, user_id, title, category, match_score, explanation, eligibility,
      course_options, opportunities, skills_needed, saved, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of items) {
    const isSaved = item.saved || savedSet.has(item.id) ? 1 : 0;
    stmt.run(
      item.id,
      userId,
      item.title,
      item.category,
      item.matchScore,
      item.explanation,
      item.eligibility,
      JSON.stringify(item.courseOptions),
      JSON.stringify(item.opportunities),
      JSON.stringify(item.skillsNeeded),
      isSaved,
      now
    );
  }
}

export function toggleSavedCareer(
  userId: string,
  career: CareerRecommendationItem,
  saved: boolean
): void {
  const db = getDb();
  const existing = db
    .prepare('SELECT id FROM recommendations WHERE id = ? AND user_id = ?')
    .get(career.id, userId);

  if (existing) {
    db.prepare('UPDATE recommendations SET saved = ? WHERE id = ? AND user_id = ?').run(
      saved ? 1 : 0,
      career.id,
      userId
    );
  } else {
    db.prepare(`
      INSERT INTO recommendations (
        id, user_id, title, category, match_score, explanation, eligibility,
        course_options, opportunities, skills_needed, saved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      career.id,
      userId,
      career.title,
      career.category,
      career.matchScore,
      career.explanation,
      career.eligibility,
      JSON.stringify(career.courseOptions),
      JSON.stringify(career.opportunities),
      JSON.stringify(career.skillsNeeded),
      saved ? 1 : 0,
      new Date().toISOString()
    );
  }
}

export function saveRoadmapForUser(
  userId: string,
  roadmap: CareerRoadmapData,
  providedDb?: DatabaseSync
): void {
  const db = providedDb ?? getDb();
  const now = new Date().toISOString();
  const roadmapId = `rm_${userId}`;

  db.prepare(`
    INSERT OR REPLACE INTO roadmaps (
      id, user_id, goal, summary, required_qualifications, recommended_degrees_certs,
      technical_skills, soft_skills, learning_resources, projects_to_build,
      short_term_goals, long_term_goals, alternative_pathways, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    roadmapId,
    userId,
    roadmap.goal,
    roadmap.summary,
    JSON.stringify(roadmap.requiredQualifications),
    JSON.stringify(roadmap.recommendedDegreesAndCerts),
    JSON.stringify(roadmap.technicalSkills),
    JSON.stringify(roadmap.softSkills),
    JSON.stringify(roadmap.learningResources),
    JSON.stringify(roadmap.projectsToBuild),
    JSON.stringify(roadmap.shortTermGoals),
    JSON.stringify(roadmap.longTermGoals),
    JSON.stringify(roadmap.alternativePathways),
    now
  );

  db.prepare('DELETE FROM milestones WHERE user_id = ?').run(userId);
  const insertMs = db.prepare(`
    INSERT INTO milestones (id, user_id, step_order, horizon, title, description, completed)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const ms of roadmap.milestones) {
    insertMs.run(
      ms.id,
      userId,
      ms.stepOrder,
      ms.horizon,
      ms.title,
      ms.description,
      ms.completed ? 1 : 0
    );
  }

  db.prepare('UPDATE student_profiles SET selected_career_goal = ?, updated_at = ? WHERE user_id = ?').run(
    roadmap.goal,
    now,
    userId
  );
}

export function toggleMilestoneCompletion(
  userId: string,
  milestoneId: string,
  completed: boolean
): void {
  const db = getDb();
  db.prepare('UPDATE milestones SET completed = ? WHERE id = ? AND user_id = ?').run(
    completed ? 1 : 0,
    milestoneId,
    userId
  );
}

export function appendChatMessage(userId: string, message: ChatMessageItem): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO chat_messages (id, user_id, role, content, source, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    message.id,
    userId,
    message.role,
    message.content,
    message.source || 'demo',
    message.createdAt
  );
}
