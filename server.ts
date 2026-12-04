import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  appendChatMessage,
  getStudentState,
  loginDemoUser,
  loginUser,
  registerUser,
  saveRecommendationsForUser,
  saveRoadmapForUser,
  toggleMilestoneCompletion,
  toggleSavedCareer,
  updateStudentProfile,
  verifySessionToken,
} from './server/db.ts';
import {
  askCareerMentor,
  generateCareerRoadmap,
  generateDiscoverRecommendations,
} from './server/gemini.ts';
import { SOFTWARE_DEVELOPER_ROADMAP } from './src/data/careerCatalog.ts';
import type {
  CareerRecommendationItem,
  CareerRoadmapData,
  ChatMessageItem,
  StudentProfile,
} from './src/types.ts';

function extractBearerUserId(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifySessionToken(token);
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ status: 'ok', aiConfigured: hasKey });
  });

  // --- Authentication Routes ---
  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please enter a valid full name (2–80 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const result = registerUser(name, email, password);
    if ('error' in result) {
      res.status(409).json({ error: result.error });
      return;
    }
    const state = getStudentState(result.user.id);
    res.status(201).json({ token: result.token, state });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const result = loginUser(email, password);
    if ('error' in result) {
      res.status(401).json({ error: result.error });
      return;
    }
    const state = getStudentState(result.user.id);
    res.json({ token: result.token, state });
  });

  app.post('/api/auth/demo', (_req, res) => {
    const result = loginDemoUser();
    const state = getStudentState(result.user.id);
    res.json({ token: result.token, state });
  });

  app.get('/api/student/state', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const state = getStudentState(userId);
    if (!state) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    res.json(state);
  });

  // --- Protected Student Persistence Routes ---
  app.put('/api/student/profile', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Sign in to save your profile to the database.' });
      return;
    }
    const profile = req.body?.profile as StudentProfile | undefined;
    if (!profile || !profile.educationLevel) {
      res.status(400).json({ error: 'Valid student profile data is required.' });
      return;
    }
    const saved = updateStudentProfile(userId, profile);
    res.json({ profile: saved });
  });

  app.post('/api/student/save-career', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Sign in to save careers to your dashboard.' });
      return;
    }
    const career = req.body?.career as CareerRecommendationItem | undefined;
    const saved = Boolean(req.body?.saved);
    if (!career || !career.id || !career.title) {
      res.status(400).json({ error: 'Valid career recommendation payload is required.' });
      return;
    }
    toggleSavedCareer(userId, career, saved);
    res.json({ ok: true });
  });

  app.put('/api/student/roadmap', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Sign in to save your roadmap.' });
      return;
    }
    const roadmap = req.body?.roadmap as CareerRoadmapData | undefined;
    if (!roadmap || !roadmap.goal || !Array.isArray(roadmap.milestones)) {
      res.status(400).json({ error: 'Valid roadmap object is required.' });
      return;
    }
    saveRoadmapForUser(userId, roadmap);
    res.json({ ok: true });
  });

  app.patch('/api/student/milestones/:id', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Sign in to persist milestone progress.' });
      return;
    }
    const milestoneId = req.params.id;
    const completed = Boolean(req.body?.completed);
    if (!milestoneId || milestoneId.length > 100) {
      res.status(400).json({ error: 'Valid milestone ID is required.' });
      return;
    }
    toggleMilestoneCompletion(userId, milestoneId, completed);
    res.json({ ok: true });
  });

  // --- AI Routes (work seamlessly for guests AND auto-persist for signed-in students) ---
  app.post('/api/ai/discover', async (req, res) => {
    const profile = req.body?.profile as StudentProfile | undefined;
    const answers = (req.body?.answers || {}) as Record<string, string>;
    if (!profile || !profile.educationLevel) {
      res.status(400).json({ error: 'Student profile is required.' });
      return;
    }
    const result = await generateDiscoverRecommendations(profile, answers);
    const userId = extractBearerUserId(req);
    if (userId) {
      updateStudentProfile(userId, profile);
      saveRecommendationsForUser(userId, result.data);
    }
    res.json(result);
  });

  app.post('/api/ai/roadmap', async (req, res) => {
    const profile = req.body?.profile as StudentProfile | undefined;
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : '';
    if (!profile || !goal) {
      res.status(400).json({ error: 'Student profile and target career goal are required.' });
      return;
    }
    const result = await generateCareerRoadmap(profile, goal.slice(0, 140));
    const userId = extractBearerUserId(req);
    if (userId) {
      saveRoadmapForUser(userId, result.data);
    }
    res.json(result);
  });

  app.post('/api/ai/chat', async (req, res) => {
    const profile = req.body?.profile as StudentProfile | undefined;
    const roadmap = (req.body?.roadmap as CareerRoadmapData | undefined) || SOFTWARE_DEVELOPER_ROADMAP;
    const history = Array.isArray(req.body?.history) ? (req.body.history as ChatMessageItem[]) : [];
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!profile || !question) {
      res.status(400).json({ error: 'Question and student profile are required.' });
      return;
    }

    const result = await askCareerMentor(profile, roadmap, history, question.slice(0, 2000));
    const userId = extractBearerUserId(req);
    if (userId) {
      const now = Date.now();
      appendChatMessage(userId, {
        id: `msg-u-${now}`,
        role: 'user',
        content: question.slice(0, 2000),
        createdAt: new Date(now).toISOString(),
      });
      appendChatMessage(userId, {
        id: `msg-a-${now + 1}`,
        role: 'assistant',
        source: result.source,
        content: result.data,
        createdAt: new Date(now + 1).toISOString(),
      });
    }
    res.json(result);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CareerAI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerAI server:', err);
  process.exit(1);
});
