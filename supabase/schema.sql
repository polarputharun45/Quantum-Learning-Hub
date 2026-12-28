-- =============================================================================
-- QUANTUM LEARNING HUB (CSE218) — PostgreSQL / Supabase Migration + RLS
-- Kalasalingam Academy of Research and Education
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name IN ('student','faculty','admin')),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO roles (name, description) VALUES
  ('student', 'Enrolled student learner'),
  ('faculty', 'Course instructor / evaluator'),
  ('admin', 'Platform administrator')
ON CONFLICT (name) DO NOTHING;

-- 2. User profiles linked to auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','faculty','admin')),
  register_number TEXT,
  department TEXT DEFAULT 'Computer Science & Engineering',
  is_active BOOLEAN NOT NULL DEFAULT true,
  theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('light','dark')),
  xp_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Courses
CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  institution TEXT NOT NULL,
  description TEXT,
  credits INTEGER NOT NULL DEFAULT 3,
  total_hours INTEGER NOT NULL DEFAULT 75,
  ltpxc TEXT DEFAULT '2-0-2-0-3',
  objectives_json JSONB DEFAULT '[]',
  outcomes_json JSONB DEFAULT '[]',
  textbooks_json JSONB DEFAULT '[]',
  references_json JSONB DEFAULT '[]',
  tools_json JSONB DEFAULT '[]'
);

-- 4. Units & Topics
CREATE TABLE IF NOT EXISTS units (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  unit_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  course_outcome TEXT NOT NULL,
  theory_hours INTEGER NOT NULL DEFAULT 9,
  lab_hours INTEGER NOT NULL DEFAULT 6,
  sort_order INTEGER NOT NULL,
  UNIQUE(course_id, unit_number)
);

CREATE TABLE IF NOT EXISTS topics (
  id SERIAL PRIMARY KEY,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'intermediate',
  estimated_minutes INTEGER NOT NULL DEFAULT 25,
  sort_order INTEGER NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS learning_content (
  id SERIAL PRIMARY KEY,
  topic_id INTEGER NOT NULL UNIQUE REFERENCES topics(id) ON DELETE CASCADE,
  simple_definition TEXT NOT NULL,
  beginner_explanation TEXT NOT NULL,
  detailed_explanation TEXT NOT NULL,
  mathematical_representation TEXT,
  derivation TEXT,
  solved_examples_json JSONB DEFAULT '[]',
  applications_json JSONB DEFAULT '[]',
  common_mistakes_json JSONB DEFAULT '[]',
  key_takeaways_json JSONB DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS formulas (
  id SERIAL PRIMARY KEY,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  latex TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  youtube_id TEXT,
  source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  submission_type TEXT NOT NULL CHECK (submission_type IN ('handwritten','programming','descriptive')),
  title TEXT NOT NULL,
  text_answer TEXT,
  code_content TEXT,
  storage_path TEXT,
  max_marks NUMERIC NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_review','evaluated','returned')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evaluations (
  id SERIAL PRIMARY KEY,
  submission_id INTEGER REFERENCES submissions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  evaluator_id UUID NOT NULL REFERENCES profiles(id),
  academic_marks NUMERIC NOT NULL,
  max_marks NUMERIC NOT NULL DEFAULT 10,
  understanding_score INTEGER NOT NULL CHECK (understanding_score BETWEEN 1 AND 5),
  strengths TEXT,
  improvement_areas TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  is_current BOOLEAN NOT NULL DEFAULT true,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users read own profile or staff read all"
  ON profiles FOR SELECT
  USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('faculty','admin')));

CREATE POLICY "Students access own submissions; staff access all"
  ON submissions FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('faculty','admin')));

CREATE POLICY "Students create own submissions"
  ON submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students view own evaluations; staff manage all"
  ON evaluations FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('faculty','admin')));

CREATE POLICY "Only faculty/admin insert evaluations"
  ON evaluations FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('faculty','admin')));
