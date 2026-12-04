# CareerAI — Personal AI Career Companion

**Your Future Starts Here.**  
*Discover your passion. Explore your possibilities. Build your future with AI.*

CareerAI is a full-stack AI-powered career guidance web application helping Indian students across Class 10, Intermediate (MPC, BiPC, MEC, CEC, HEC), Diploma, and College Graduation discover their interests, plan their education, build step-by-step roadmaps, and get contextual AI mentorship.

---

## Key Features

1. **Guided Welcome Screen**: Opens immediately with `"Your Future Starts Here."`, captures **Question 1** (*Discover Your Career* vs *Build Your Career Roadmap*) and **Question 2** (*What do you want to ask AI?*), and launches directly into the matching personalised experience.
2. **Discover Your Career**: Guidance for Class 10, Intermediate, Graduation, and Emerging Careers; interactive Stream Explorer (MPC, BiPC, MEC, CEC, HEC); and AI Interest & Aptitude assessments generating tailored recommendations.
3. **Build Your Career Roadmap**: Step-by-step career roadmaps (including qualifications, degrees & certifications, technical & soft skills, free learning resources, projects, short/long-term goals, alternative pathways, and milestone progress tracking).
4. **AI Career Chatbot**: Conversational Gemini-powered mentor that answers career questions, explains complex topics simply, suggests courses & skills, compares options, and creates personalised learning plans.
5. **Student Dashboard**: Displays student profile & education details, selected career goal, recommended careers, roadmap milestone checklist, Recharts completion chart, and saved career options.
6. **Authentication & SQLite Persistence**: Student registration, login, and Demo Student access backed by `node:sqlite` (`data/careerai.db`) with `scrypt` password hashing and HMAC-SHA256 Bearer session tokens.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` (if omitted, CareerAI runs cleanly in informative Demo Mode):
   ```bash
   cp .env.example .env
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Type-check & build for production:
   ```bash
   npm run lint
   npm run build
   NODE_ENV=production npm start
   ```
