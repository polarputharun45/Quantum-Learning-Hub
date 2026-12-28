export type Role = 'student' | 'faculty' | 'admin';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  register_number?: string | null;
  department?: string | null;
  is_active: number;
  theme_preference: 'light' | 'dark';
  xp_points: number;
  last_login_at?: string | null;
  created_at: string;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  institution: string;
  description: string;
  credits: number;
  total_hours: number;
  ltpxc: string;
  objectives: string[];
  outcomes: { code: string; text: string }[];
  textbooks: string[];
  references: string[];
  tools: string[];
}

export interface TopicSummary {
  id: number;
  slug: string;
  title: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimated_minutes: number;
  sort_order: number;
  is_published: number;
  progress_status: 'not_started' | 'in_progress' | 'completed';
  time_spent_seconds: number;
  practice_attempts: number;
  evaluated_count: number;
}

export interface LabExperiment {
  id: number;
  unit_id?: number;
  unit_number?: number;
  unit_title?: string;
  title: string;
  objective: string;
  tools: string;
  instructions?: string;
  starter_code?: string;
  sort_order: number;
}

export interface Unit {
  id: number;
  course_id: number;
  unit_number: number;
  title: string;
  summary: string;
  course_outcome: string;
  theory_hours: number;
  lab_hours: number;
  topics: TopicSummary[];
  labs: LabExperiment[];
  completed_topics: number;
  total_topics: number;
  progress_percent: number;
}

export interface Formula {
  id: number;
  topic_id: number;
  label: string;
  latex: string;
  description: string;
}

export interface VideoResource {
  id: number;
  unit_id: number;
  unit_number?: number;
  unit_title?: string;
  topic_id?: number | null;
  topic_title?: string | null;
  title: string;
  url: string;
  youtube_id?: string | null;
  source: string;
  duration_label?: string;
  is_verified: number;
}

export interface LearningContent {
  simple_definition: string;
  beginner_explanation: string;
  detailed_explanation: string;
  mathematical_representation?: string;
  derivation?: string;
  solved_examples: { problem: string; solution: string }[];
  applications: string[];
  common_mistakes: string[];
  key_takeaways: string[];
}

export interface TopicDetail {
  topic: TopicSummary & { unit_id: number; unit_number: number; unit_title: string; course_outcome: string };
  subtopics: { id: number; title: string; summary?: string }[];
  content: LearningContent | null;
  formulas: Formula[];
  videos: VideoResource[];
  visualizations: { id: number; viz_key: string; title: string; viz_type: string; simulation_kind: string; description: string }[];
  labs: LabExperiment[];
  question_count: number;
  progress: { status: string; time_spent_seconds: number; completed_at?: string | null } | null;
}

export interface QuestionOption {
  id: number;
  option_key: string;
  option_text: string;
  is_correct?: number;
}

export interface TestCase {
  id: number;
  name: string;
  input_code: string;
  expected_output: string;
  is_hidden: number;
  weight?: number;
}

export interface Question {
  id: number;
  unit_id: number;
  unit_number: number;
  unit_title: string;
  topic_id: number | null;
  topic_title: string | null;
  question_type: 'mcq' | 'msq' | 'short' | 'math' | 'descriptive' | 'programming';
  prompt: string;
  formula_latex?: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  max_marks: number;
  starter_code?: string | null;
  language?: string;
  allow_reattempt: boolean;
  is_published: boolean;
  options: QuestionOption[];
  test_cases: TestCase[];
  correct_answer?: string | null;
  expected_solution?: string | null;
  rubric?: string | null;
  explanation?: string | null;
  latest_attempt?: {
    id: number;
    submitted_answer: string;
    is_correct: number | null;
    marks_awarded: number | null;
    status: string;
    feedback: string;
    attempted_at: string;
  } | null;
}

export interface GameChallenge {
  id: string;
  prompt: string;
  options: string[];
  hint?: string;
}

export interface GameItem {
  id: number;
  unit_id: number;
  unit_number: number;
  unit_title: string;
  game_key: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  xp_reward: number;
  is_enabled: boolean;
  challenge_count: number;
  challenges: GameChallenge[];
  user_stats: { attempts: number; best_score: number; max_score: number; total_xp: number };
}

export interface Achievement {
  id: number;
  code: string;
  title: string;
  description: string;
  icon: string;
  xp_bonus: number;
  earned?: number;
  earned_at?: string | null;
}

export interface SubmissionFile {
  id: number;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  page_order: number;
  uploaded_at: string;
}

export interface Submission {
  id: number;
  user_id: number;
  student_name?: string;
  student_email?: string;
  register_number?: string | null;
  unit_id: number;
  unit_number: number;
  unit_title: string;
  topic_id: number | null;
  topic_title: string | null;
  question_id: number | null;
  question_prompt?: string | null;
  submission_type: 'handwritten' | 'programming' | 'descriptive';
  title: string;
  text_answer?: string | null;
  code_language?: string | null;
  code_content?: string | null;
  execution_output?: string | null;
  test_results: { name: string; passed: boolean; expected: string; actual: string; error?: string | null }[];
  auto_marks: number | null;
  max_marks: number;
  version: number;
  status: 'pending' | 'in_review' | 'evaluated' | 'returned';
  submitted_at: string;
  evaluation_id?: number | null;
  academic_marks?: number | null;
  understanding_score?: number | null;
  strengths?: string | null;
  improvement_areas?: string | null;
  evaluator_name?: string | null;
  evaluated_at?: string | null;
  files: SubmissionFile[];
  comments: { id: number; author_name: string; comment: string; created_at: string }[];
}
