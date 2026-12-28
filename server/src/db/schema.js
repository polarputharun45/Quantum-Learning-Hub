const { getDb } = require('./connection');

function initSchema() {
  const db = getDb();
  db.exec(`
    -- 1. Roles
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE CHECK(name IN ('student','faculty','admin')),
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 2. Users
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      register_number TEXT,
      department TEXT DEFAULT 'Computer Science & Engineering',
      is_active INTEGER NOT NULL DEFAULT 1,
      theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK(theme_preference IN ('light','dark')),
      xp_points INTEGER NOT NULL DEFAULT 0,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);

    -- 3. Courses
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      institution TEXT NOT NULL,
      description TEXT,
      credits INTEGER NOT NULL DEFAULT 3,
      total_hours INTEGER NOT NULL DEFAULT 75,
      ltpxc TEXT DEFAULT '2-0-2-0-3',
      objectives_json TEXT DEFAULT '[]',
      outcomes_json TEXT DEFAULT '[]',
      textbooks_json TEXT DEFAULT '[]',
      references_json TEXT DEFAULT '[]',
      tools_json TEXT DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 4. Enrollments
    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended','completed')),
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_id)
    );

    -- 5. Units
    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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

    -- 6. Topics
    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'intermediate' CHECK(difficulty IN ('beginner','intermediate','advanced')),
      estimated_minutes INTEGER NOT NULL DEFAULT 25,
      sort_order INTEGER NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_topics_unit ON topics(unit_id);

    -- 7. Subtopics
    CREATE TABLE IF NOT EXISTS subtopics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      summary TEXT,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    -- 8. Learning content
    CREATE TABLE IF NOT EXISTS learning_content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER NOT NULL UNIQUE REFERENCES topics(id) ON DELETE CASCADE,
      simple_definition TEXT NOT NULL,
      beginner_explanation TEXT NOT NULL,
      detailed_explanation TEXT NOT NULL,
      mathematical_representation TEXT,
      derivation TEXT,
      solved_examples_json TEXT DEFAULT '[]',
      applications_json TEXT DEFAULT '[]',
      common_mistakes_json TEXT DEFAULT '[]',
      key_takeaways_json TEXT DEFAULT '[]',
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 9. Formulas
    CREATE TABLE IF NOT EXISTS formulas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      latex TEXT NOT NULL,
      description TEXT,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    -- 10. Videos
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      youtube_id TEXT,
      source TEXT NOT NULL,
      duration_label TEXT,
      is_verified INTEGER NOT NULL DEFAULT 1,
      added_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 11. Visualizations
    CREATE TABLE IF NOT EXISTS visualizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      viz_key TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      viz_type TEXT NOT NULL,
      simulation_kind TEXT NOT NULL CHECK(simulation_kind IN ('simulation','illustrative')),
      description TEXT NOT NULL,
      config_json TEXT DEFAULT '{}'
    );

    -- 12. Lab experiments
    CREATE TABLE IF NOT EXISTS lab_experiments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      objective TEXT NOT NULL,
      tools TEXT NOT NULL,
      instructions TEXT NOT NULL,
      starter_code TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    -- 13. Questions
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      question_type TEXT NOT NULL CHECK(question_type IN ('mcq','msq','short','math','descriptive','programming')),
      prompt TEXT NOT NULL,
      formula_latex TEXT,
      image_url TEXT,
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK(difficulty IN ('easy','medium','hard')),
      max_marks REAL NOT NULL DEFAULT 5,
      correct_answer TEXT,
      expected_solution TEXT,
      rubric TEXT,
      explanation TEXT,
      starter_code TEXT,
      language TEXT DEFAULT 'python',
      allow_reattempt INTEGER NOT NULL DEFAULT 1,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_questions_unit ON questions(unit_id);
    CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);

    -- 14. Question options
    CREATE TABLE IF NOT EXISTS question_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      option_key TEXT NOT NULL,
      option_text TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    -- 15. Practice attempts
    CREATE TABLE IF NOT EXISTS practice_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      submitted_answer TEXT,
      is_correct INTEGER,
      marks_awarded REAL,
      status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('draft','auto_graded','pending_review','evaluated')),
      feedback TEXT,
      attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_practice_user ON practice_attempts(user_id);
    CREATE INDEX IF NOT EXISTS idx_practice_question ON practice_attempts(question_id);

    -- 16. Games catalog (also mapped to game_sessions)
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      game_key TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK(difficulty IN ('easy','medium','hard')),
      xp_reward INTEGER NOT NULL DEFAULT 50,
      is_enabled INTEGER NOT NULL DEFAULT 1
    );

    -- 16b. Game sessions
    CREATE TABLE IF NOT EXISTS game_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      total_questions INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_game_sessions_user ON game_sessions(user_id);

    -- 17. Game attempts
    CREATE TABLE IF NOT EXISTS game_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      challenge_id TEXT NOT NULL,
      submitted_answer TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      points_awarded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 18. Achievements
    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      icon TEXT NOT NULL,
      xp_bonus INTEGER NOT NULL DEFAULT 25
    );

    -- 19. Student achievements
    CREATE TABLE IF NOT EXISTS student_achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, achievement_id)
    );

    -- 20. Submissions (handwritten, programming, descriptive)
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL,
      submission_type TEXT NOT NULL CHECK(submission_type IN ('handwritten','programming','descriptive')),
      title TEXT,
      text_answer TEXT,
      code_language TEXT,
      code_content TEXT,
      execution_output TEXT,
      test_results_json TEXT,
      auto_marks REAL,
      max_marks REAL NOT NULL DEFAULT 10,
      version INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_review','evaluated','returned')),
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
    CREATE INDEX IF NOT EXISTS idx_submissions_unit ON submissions(unit_id);

    -- 21. Submission files
    CREATE TABLE IF NOT EXISTS submission_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      page_order INTEGER NOT NULL DEFAULT 1,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 22. Programming test cases
    CREATE TABLE IF NOT EXISTS programming_test_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      input_code TEXT DEFAULT '',
      expected_output TEXT NOT NULL,
      is_hidden INTEGER NOT NULL DEFAULT 0,
      weight REAL NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    -- 23. Evaluations (separate academic marks + understanding score 1-5)
    CREATE TABLE IF NOT EXISTS evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER REFERENCES submissions(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      evaluator_id INTEGER NOT NULL REFERENCES users(id),
      academic_marks REAL NOT NULL,
      max_marks REAL NOT NULL DEFAULT 10,
      understanding_score INTEGER NOT NULL CHECK(understanding_score BETWEEN 1 AND 5),
      strengths TEXT,
      improvement_areas TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      is_current INTEGER NOT NULL DEFAULT 1,
      evaluated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_eval_user ON evaluations(user_id);
    CREATE INDEX IF NOT EXISTS idx_eval_unit ON evaluations(unit_id);
    CREATE INDEX IF NOT EXISTS idx_eval_topic ON evaluations(topic_id);
    CREATE INDEX IF NOT EXISTS idx_eval_current ON evaluations(is_current);

    -- 24. Evaluation rubrics
    CREATE TABLE IF NOT EXISTS evaluation_rubrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_id INTEGER REFERENCES units(id) ON DELETE CASCADE,
      score_level INTEGER NOT NULL CHECK(score_level BETWEEN 1 AND 5),
      label TEXT NOT NULL,
      criteria TEXT NOT NULL
    );

    -- 25. Evaluation feedback
    CREATE TABLE IF NOT EXISTS evaluation_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      evaluation_id INTEGER NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
      author_id INTEGER NOT NULL REFERENCES users(id),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 26. Progress records
    CREATE TABLE IF NOT EXISTS progress_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('not_started','in_progress','completed')),
      time_spent_seconds INTEGER NOT NULL DEFAULT 0,
      last_viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      UNIQUE(user_id, topic_id)
    );
    CREATE INDEX IF NOT EXISTS idx_progress_user ON progress_records(user_id);

    -- 27. Learning activity
    CREATE TABLE IF NOT EXISTS learning_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      unit_id INTEGER REFERENCES units(id) ON DELETE SET NULL,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      activity_type TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata_json TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_activity_user ON learning_activity(user_id);

    -- 28. Audit logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT DEFAULT '{}',
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
  `);

  // Safe migrations for Quantum Game Arena telemetry columns
  const safeAddCol = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  };
  safeAddCol('games', 'category', `TEXT NOT NULL DEFAULT 'simulation'`);
  safeAddCol('games', 'max_levels', `INTEGER NOT NULL DEFAULT 3`);
  safeAddCol('game_sessions', 'time_taken_seconds', `INTEGER NOT NULL DEFAULT 0`);
  safeAddCol('game_sessions', 'difficulty', `TEXT NOT NULL DEFAULT 'medium'`);
  safeAddCol('game_sessions', 'unit_id', `INTEGER REFERENCES units(id)`);
  safeAddCol('game_attempts', 'time_taken_seconds', `INTEGER NOT NULL DEFAULT 0`);
  safeAddCol('game_attempts', 'attempt_number', `INTEGER NOT NULL DEFAULT 1`);
  safeAddCol('game_attempts', 'accuracy', `REAL NOT NULL DEFAULT 0`);
  safeAddCol('game_attempts', 'payload_json', `TEXT DEFAULT '{}'`);

  // Quantum Game Arena v2: 300+ Dynamic Challenge Template Bank & Cycle-Randomization Tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS game_challenge_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      template_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      interaction_type TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK(difficulty IN ('easy','medium','hard')),
      learning_objective TEXT NOT NULL,
      generator_key TEXT NOT NULL,
      base_config_json TEXT NOT NULL DEFAULT '{}',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_gct_game ON game_challenge_templates(game_id);
    CREATE INDEX IF NOT EXISTS idx_gct_diff ON game_challenge_templates(game_id, difficulty);

    CREATE TABLE IF NOT EXISTS game_challenge_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      template_id INTEGER NOT NULL REFERENCES game_challenge_templates(id) ON DELETE CASCADE,
      cycle_number INTEGER NOT NULL DEFAULT 1,
      random_seed TEXT NOT NULL,
      generated_config_json TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','abandoned')),
      score REAL NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      attempts_count INTEGER NOT NULL DEFAULT 0,
      time_taken_seconds INTEGER NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_gcs_user_game ON game_challenge_sessions(user_id, game_id, status);

    CREATE TABLE IF NOT EXISTS game_challenge_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_session_id INTEGER NOT NULL REFERENCES game_challenge_sessions(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      template_id INTEGER NOT NULL REFERENCES game_challenge_templates(id) ON DELETE CASCADE,
      payload_json TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      score REAL NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      time_taken_seconds INTEGER NOT NULL DEFAULT 0,
      feedback TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_gca_session ON game_challenge_attempts(challenge_session_id);

    CREATE TABLE IF NOT EXISTS game_challenge_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      template_id INTEGER NOT NULL REFERENCES game_challenge_templates(id) ON DELETE CASCADE,
      cycle_number INTEGER NOT NULL DEFAULT 1,
      random_seed TEXT NOT NULL,
      score REAL NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_gch_user_game_cycle ON game_challenge_history(user_id, game_id, cycle_number);

    CREATE TABLE IF NOT EXISTS game_difficulty_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL UNIQUE REFERENCES games(id) ON DELETE CASCADE,
      default_difficulty TEXT NOT NULL DEFAULT 'medium' CHECK(default_difficulty IN ('easy','medium','hard')),
      easy_weight INTEGER NOT NULL DEFAULT 35,
      medium_weight INTEGER NOT NULL DEFAULT 40,
      hard_weight INTEGER NOT NULL DEFAULT 25,
      pool_size_per_session INTEGER NOT NULL DEFAULT 5,
      allow_adaptive INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Classes
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      faculty_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 250 Common Mandatory Question Bank (shared across all students in class)
    CREATE TABLE IF NOT EXISTS mandatory_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      q_code TEXT NOT NULL UNIQUE,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic_title TEXT NOT NULL,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      formula_latex TEXT,
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK(difficulty IN ('easy','medium','hard')),
      options_json TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      explanation TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_mq_unit ON mandatory_questions(unit_id);

    -- Per-student independent progress on each of the 250 mandatory questions
    CREATE TABLE IF NOT EXISTS student_question_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES mandatory_questions(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','attempted','incorrect','solved','revision_required')),
      last_answer TEXT,
      attempts_count INTEGER NOT NULL DEFAULT 0,
      solved_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, question_id)
    );
    CREATE INDEX IF NOT EXISTS idx_sqp_user ON student_question_progress(user_id, status);

    -- Numerical Practice Module
    CREATE TABLE IF NOT EXISTS numerical_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      n_code TEXT NOT NULL UNIQUE,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      topic TEXT NOT NULL,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      formula_latex TEXT NOT NULL,
      inputs_json TEXT NOT NULL DEFAULT '{}',
      expected_value REAL NOT NULL,
      tolerance REAL NOT NULL DEFAULT 0.02,
      unit_label TEXT DEFAULT '',
      step_by_step_solution TEXT NOT NULL,
      explanation TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'medium' CHECK(difficulty IN ('easy','medium','hard'))
    );

    CREATE TABLE IF NOT EXISTS numerical_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES numerical_problems(id) ON DELETE CASCADE,
      submitted_value REAL NOT NULL,
      is_correct INTEGER NOT NULL,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_numsub_user ON numerical_submissions(user_id, problem_id);

    -- CodeChef-Style Programming Practice Arena (Python 3 + Java)
    CREATE TABLE IF NOT EXISTS coding_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      c_code TEXT NOT NULL UNIQUE,
      unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      input_format TEXT NOT NULL,
      output_format TEXT NOT NULL,
      constraints TEXT NOT NULL,
      sample_input TEXT NOT NULL,
      sample_output TEXT NOT NULL,
      starter_python TEXT NOT NULL,
      starter_java TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'easy' CHECK(difficulty IN ('easy','medium','hard')),
      time_limit_ms INTEGER NOT NULL DEFAULT 3000
    );

    CREATE TABLE IF NOT EXISTS coding_test_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      problem_id INTEGER NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      stdin_data TEXT NOT NULL,
      expected_stdout TEXT NOT NULL,
      is_hidden INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS coding_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES coding_problems(id) ON DELETE CASCADE,
      language TEXT NOT NULL CHECK(language IN ('python','java')),
      code TEXT NOT NULL,
      verdict TEXT NOT NULL CHECK(verdict IN ('Accepted','Wrong Answer','Compilation Error','Runtime Error','Time Limit Exceeded')),
      passed_count INTEGER NOT NULL DEFAULT 0,
      total_count INTEGER NOT NULL DEFAULT 0,
      execution_time_ms INTEGER NOT NULL DEFAULT 0,
      error_message TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_codesub_user ON coding_submissions(user_id, problem_id);

    -- Verified Certificates (ONLY issued at verified 100% completion!)
    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_id TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      student_name TEXT NOT NULL,
      course_code TEXT NOT NULL,
      course_title TEXT NOT NULL,
      institution TEXT NOT NULL,
      overall_pct REAL NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Sequential Per-Student Quantum Game State (NO random generation, exact resume!)
    CREATE TABLE IF NOT EXISTS game_progress_state (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      current_level INTEGER NOT NULL DEFAULT 1,
      completed_levels_json TEXT NOT NULL DEFAULT '[]',
      total_score INTEGER NOT NULL DEFAULT 0,
      attempts_count INTEGER NOT NULL DEFAULT 0,
      game_state_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, game_id)
    );
    CREATE INDEX IF NOT EXISTS idx_gps_user ON game_progress_state(user_id);

    -- Individual PythonSciPy Lab Progress Tracking
    CREATE TABLE IF NOT EXISTS scipy_lab_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      lab_id INTEGER NOT NULL REFERENCES lab_experiments(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','incorrect','completed')),
      attempts_count INTEGER NOT NULL DEFAULT 0,
      last_code TEXT,
      last_output TEXT,
      completed_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, lab_id)
    );
    CREATE INDEX IF NOT EXISTS idx_slp_user ON scipy_lab_progress(user_id);
  `);

  safeAddCol('coding_problems', 'language_track', `TEXT NOT NULL DEFAULT 'python'`);
  safeAddCol('coding_problems', 'reference_solution', `TEXT DEFAULT ''`);
  safeAddCol('coding_problems', 'explanation', `TEXT DEFAULT ''`);
  safeAddCol('lab_experiments', 'math_concept', `TEXT DEFAULT ''`);
  safeAddCol('lab_experiments', 'expected_output', `TEXT DEFAULT ''`);
  safeAddCol('lab_experiments', 'explanation', `TEXT DEFAULT ''`);
  safeAddCol('lab_experiments', 'minimal_template', `TEXT DEFAULT ''`);
}

module.exports = { initSchema };
