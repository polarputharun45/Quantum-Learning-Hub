# Quantum Learning Hub — CSE218

Interactive Quantum Computation and Information Learning, Gaming, Practice, and Assessment Platform for **Kalasalingam Academy of Research and Education** (NAAC A++ Grade).

Built directly from the official 4-page syllabus PDF (`docs/CSE218-syllabus.pdf`), covering all **5 Units**, **36 core concepts**, **10 official lab experiments**, **Course Outcomes CO1–CO5**, **verified real educational YouTube lectures**, **5 interactive mathematically accurate quantum simulators**, **10 server-validated quantum games**, **isolated Python/NumPy/SciPy code execution**, **handwritten multi-page JPG/PNG/PDF submissions**, **hybrid evaluation (academic marks + conceptual understanding score 1–5)**, and **100% database-driven dynamic analytics**.

---

## Architecture

- **Frontend (`client/`)**: React 18, TypeScript, Vite, Tailwind CSS (light/dark themes), KaTeX, Recharts, Lucide Icons.
- **Backend (`server/`)**: Node.js 24 (`node:sqlite` WAL database with foreign keys & transactions), Express 4, Helmet, CORS, rate limiting, `multer` validated file uploads, scrypt password hashing, HMAC-SHA256 JWT cookies & Bearer tokens, and an isolated Python/NumPy/SciPy execution sandbox.
- **Database (`server/data/quantum_hub.db`)**: 28 normalized relational tables covering users, roles, courses, enrollments, units, topics, subtopics, learning content, formulas, videos, visualizations, labs, questions, options, practice attempts, games, game sessions, game attempts, achievements, submissions, submission files, test cases, evaluations, rubrics, feedback, progress records, learning activity, and audit logs.
- **Cloud Migration Ready (`supabase/schema.sql`)**: Ready-to-apply PostgreSQL schema with Row Level Security (RLS) policies for Supabase deployment.

---

## Bootstrap Accounts (Local Mode)

Zero fake analytics or student records are seeded — dashboards start cleanly with honest empty states and update in real time as soon as users learn, play, submit, and evaluate.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@klu.ac.in` | Set via `STUDENT_PASSWORD` env var |
| **Faculty** | `faculty@klu.ac.in` | Set via `FACULTY_PASSWORD` env var |
| **Admin** | `admin@klu.ac.in` | Set via `ADMIN_PASSWORD` env var |

New students can also register directly at `/register`.

---

## Running Locally

```bash
# 1. Install dependencies (if not already installed)
npm --prefix server install
npm --prefix client install

# 2. Seed the official CSE218 syllabus database
npm run seed

# 3. Build the production frontend
npm run build

# 4. Start unified server (serves API + built frontend on http://localhost:4000)
npm start
```

For hot-reloading development:
```bash
# Terminal 1
npm run dev:server   # http://localhost:4000

# Terminal 2
npm run dev:client   # http://localhost:5173 (proxies /api -> localhost:4000)
```

---

## Environment Variables

Copy `.env.example` to set production secrets:
- `PORT` (default `4000`)
- `NODE_ENV` (`development` or `production`)
- `CLIENT_ORIGIN` (frontend URL for CORS)
- `JWT_SECRET` (strong random 64-character secret)
- `PYTHON_BIN` (path to Python 3 with `numpy` and `scipy`)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`, `FACULTY_EMAIL` / `FACULTY_PASSWORD`, `STUDENT_EMAIL` / `STUDENT_PASSWORD`

---

## Key Features Implemented

### Student Portal
- **Three-Column Learning Workspace (`/learn`)**: Dynamic collapsible 5-unit syllabus sidebar, center panel with simple definition, intuition, academic explanation, KaTeX formulas, derivations, solved examples, applications, common mistakes, takeaways, embedded visualization & verified YouTube lectures, and live right progress sidebar.
- **Interactive Visualization Lab (`/visualizations`)**:
  - Unit 1: 3D isometric Bloch Sphere (θ, φ, mixed-state radius r, Pauli X/Y/Z, H, S, T gates, live ρ & purity Tr(ρ²)).
  - Unit 2: Born Rule 1000-shot Monte Carlo simulator (Z/X/Y bases), expectation value, No-Cloning check & Helstrom bound.
  - Unit 3: Quantum gate circuit wire with live reversibility proof (`U†U|in⟩ = |in⟩`), Toffoli/Fredkin truth tester & Landauer `kT ln 2` bound.
  - Unit 4: Bell states & custom entangled states, partial trace ρ_A, SVD Schmidt coefficients, von Neumann entropy, and interactive CHSH violation meter vs classical bound 2 and Tsirelson bound 2√2.
  - Unit 5: BQP complexity diagram, real statevector Deutsch-Jozsa & Bernstein-Vazirani simulators, and step-by-step Grover amplitude amplification.
- **Quantum Games & Challenges (`/games`)**: 10 genuinely interactive games (2 per unit) with server-verified scoring, hints, explanations, XP, levels, achievement badges, and live class leaderboard.
- **Practice Questions (`/practice`)**: DB-driven MCQ, MSQ, short answer, mathematical problem, and descriptive questions with instant auto-grading & explanations.
- **Online Python Lab (`/coding`)**: Official 10 lab starter templates + auto-graded NumPy/SciPy challenges executed inside an isolated subprocess sandbox (5s timeout, sanitized environment, blocked OS/network imports).
- **Handwritten Uploads (`/submissions`)**: Multi-page JPG/PNG/PDF upload (up to 8 files, 10 MB each), MIME/extension validation, authenticated private file preview, version history, and evaluation feedback.
- **Student Dashboard (`/dashboard`)**: All **7 dynamic Recharts analytics graphs** fed exclusively by live SQL aggregations.

### Faculty Portal
- **Faculty Analytics (`/faculty`)**: Unit/student filters, unit-wise 5→1 score distribution, difficult concepts ranking, practice accuracy, game comparison, and students needing support (<3/5).
- **Evaluation Queue (`/faculty/evaluations`)**: Inline PDF & zoomable image viewer, Python execution output inspection, separate **Academic Marks** and **Conceptual Understanding Score (1–5)** with rubric, strengths, improvement areas, comments, and full revision audit trail.
- **Dynamic Content CMS (`/faculty/content`)**: Add/delete topics and educational video links directly in the database.
- **Questions & Games Manager (`/faculty/questions`)**: Create/delete practice questions and enable/disable individual quantum games.

### Administrator Portal
- **Admin Console (`/admin`)**: Create users, assign roles (`student`, `faculty`, `admin`), activate/deactivate accounts, inspect platform counts, and review security audit logs.

---

## Honest Limitations & Cloud Deployment Notes

1. **Local Database & Cloud Deployment**: This workspace has no pre-configured Supabase project or Vercel/Render account attached. To provide a **100% working end-to-end application today**, the backend runs a real local SQLite (`node:sqlite`) database with full REST API, authentication, private file storage, and Python execution. A ready-to-use `supabase/schema.sql` (with RLS policies) and `vercel.json` are included for cloud hosting when you connect your Supabase/Vercel/Render accounts.
2. **Qiskit-Aer & Java Sandbox**: `qiskit` and `qiskit_aer` are not installed in the local Python 3.10 environment, so all lab experiments and simulators use mathematically equivalent **NumPy / SciPy** statevector and matrix simulations (which run identically on this machine). Java compilation/execution is disabled because no isolated JDK container sandbox is available on this host.
3. **Code Execution Sandbox Security**: Python runs in a separate isolated child process (`python -I`) with a 5-second timeout, sanitized environment variables, output truncation, and static import blocklisting. For untrusted public internet production traffic, run code execution inside a dedicated containerized sandbox (e.g., Docker with `--network none --memory 256m` or Judge0/Firecracker).
4. **AI-Assisted Descriptive Evaluation**: Descriptive & handwritten grading uses human-verified faculty evaluation with rubrics (no external LLM API key configured).
