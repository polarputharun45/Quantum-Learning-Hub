/**
 * Isolated Code Execution Runner Service (zero external npm dependencies).
 *
 * Security model:
 * - Runs as unprivileged UID 10001 inside a separate container with NO backend secrets.
 * - Requires RUNNER_TOKEN (>= 32 chars) verified with crypto.timingSafeEqual.
 * - Enforces concurrency cap, body-size cap, static blocklist defense-in-depth,
 *   sanitized minimal env, strict per-execution timeout (SIGKILL), output cap,
 *   and guaranteed temp-directory cleanup.
 * - Container-level isolation (read-only rootfs, memory/CPU/PID limits, egress block)
 *   MUST be applied by the orchestrator (Docker / Fly / Kubernetes / private network).
 */
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = Number(process.env.PORT) || 5050;
const PYTHON_BIN = process.env.PYTHON_BIN || 'python3';
const RUNNER_TOKEN = (process.env.RUNNER_TOKEN || '').trim();
const MAX_CONCURRENT = Math.max(1, Number(process.env.MAX_CONCURRENT_RUNS) || 2);
const MAX_TIMEOUT_MS = Math.min(10000, Math.max(1000, Number(process.env.MAX_TIMEOUT_MS) || 6000));
const MAX_OUTPUT = Math.min(65536, Math.max(4096, Number(process.env.MAX_OUTPUT_BYTES) || 32768));
const MAX_BODY_BYTES = 256 * 1024;

if (RUNNER_TOKEN.length < 32) {
  console.error('RUNNER_TOKEN (min 32 chars) is required. Refusing to start unauthenticated runner.');
  process.exit(1);
}

const FORBIDDEN_PY = [
  /\bimport\s+(os|sys|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\bfrom\s+(os|sys|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\b(__import__|eval|exec|open|compile|input)\s*\(/,
];

const FORBIDDEN_PY_JUDGE = [
  /\bimport\s+(os|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\bfrom\s+(os|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\b(__import__|eval|exec|open|compile)\s*\(/,
];

const FORBIDDEN_JAVA = [
  /\bjava\.io\.File\b/,
  /\bjava\.net\./,
  /\bRuntime\.getRuntime\b/,
  /\bProcessBuilder\b/,
  /\bSystem\.exit\b/,
];

let activeRuns = 0;

function timingSafeTokenMatch(headerVal) {
  const actual = Buffer.from(String(headerVal || ''), 'utf8');
  const expected = Buffer.from(RUNNER_TOKEN, 'utf8');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function validateSource(code, rules, maxLen = 30000) {
  if (typeof code !== 'string' || !code.trim()) return 'Source code cannot be empty.';
  if (code.length > maxLen) return `Source code exceeds ${maxLen} characters.`;
  for (const re of rules) {
    if (re.test(code)) return `Disallowed operation detected for sandbox security.`;
  }
  return null;
}

function safeEnv(tmpDir) {
  return {
    PATH: '/usr/local/bin:/usr/bin:/bin',
    HOME: tmpDir,
    TMPDIR: tmpDir,
    TEMP: tmpDir,
    TMP: tmpDir,
    MPLBACKEND: 'Agg',
    MPLCONFIGDIR: path.join(tmpDir, 'mpl'),
    PYTHONDONTWRITEBYTECODE: '1',
    OPENBLAS_NUM_THREADS: '1',
    OMP_NUM_THREADS: '1',
  };
}

function runProc(cmd, args, cwd, stdinData, timeoutMs) {
  const clamped = Math.min(MAX_TIMEOUT_MS, Math.max(500, Number(timeoutMs) || 4000));
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(cmd, args, {
      cwd,
      env: safeEnv(cwd),
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: true,
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const killGroup = () => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        try { child.kill('SIGKILL'); } catch {}
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, clamped);

    child.stdout.on('data', (c) => {
      if (stdout.length < MAX_OUTPUT) stdout += c.toString('utf8');
    });
    child.stderr.on('data', (c) => {
      if (stderr.length < MAX_OUTPUT) stderr += c.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ ok: false, stdout: '', stderr: err.message, timedOut: false, exitCode: -1, durationMs: Date.now() - start });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        ok: !timedOut && code === 0,
        stdout: stdout.slice(0, MAX_OUTPUT),
        stderr: timedOut ? `Execution timed out after ${clamped}ms.` : stderr.slice(0, MAX_OUTPUT),
        timedOut,
        exitCode: code,
        durationMs: Date.now() - start,
      });
    });

    try {
      if (stdinData !== undefined && stdinData !== null) {
        child.stdin.write(String(stdinData));
      }
      child.stdin.end();
    } catch {}
  });
}

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qlh-iso-'));
  return Promise.resolve()
    .then(() => fn(dir))
    .finally(() => {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    });
}

async function handleRun({ language, code, stdinData = '', timeoutMs = 4000 }) {
  const lang = String(language || 'python').toLowerCase();
  const rules = lang === 'java' ? FORBIDDEN_JAVA : FORBIDDEN_PY_JUDGE;
  const err = validateSource(code, rules, 30000);
  if (err) return { verdict: 'Compilation Error', stdout: '', stderr: err, durationMs: 0 };

  return withTempDir(async (tmpDir) => {
    if (lang === 'python') {
      const f = path.join(tmpDir, 'solution.py');
      fs.writeFileSync(f, code, 'utf8');
      const r = await runProc(PYTHON_BIN, ['-I', f], tmpDir, stdinData, timeoutMs);
      if (r.timedOut) return { verdict: 'Time Limit Exceeded', stdout: r.stdout, stderr: 'Exceeded time limit.', durationMs: r.durationMs };
      if (!r.ok) {
        const isSyntax = /SyntaxError|IndentationError/.test(r.stderr);
        return { verdict: isSyntax ? 'Compilation Error' : 'Runtime Error', stdout: r.stdout, stderr: r.stderr.trim(), durationMs: r.durationMs };
      }
      return { verdict: 'OK', stdout: r.stdout.trim(), stderr: '', durationMs: r.durationMs };
    }
    if (lang === 'java') {
      const f = path.join(tmpDir, 'Main.java');
      fs.writeFileSync(f, code, 'utf8');
      const comp = await runProc('javac', ['Main.java'], tmpDir, '', 8000);
      if (!comp.ok) {
        return { verdict: 'Compilation Error', stdout: '', stderr: comp.stderr.trim() || 'Java compilation failed.', durationMs: comp.durationMs };
      }
      const r = await runProc('java', ['-Xmx128m', '-cp', tmpDir, 'Main'], tmpDir, stdinData, timeoutMs);
      if (r.timedOut) return { verdict: 'Time Limit Exceeded', stdout: r.stdout, stderr: 'Exceeded time limit.', durationMs: r.durationMs };
      if (!r.ok) return { verdict: 'Runtime Error', stdout: r.stdout, stderr: r.stderr.trim(), durationMs: r.durationMs };
      return { verdict: 'OK', stdout: r.stdout.trim(), stderr: '', durationMs: r.durationMs };
    }
    return { verdict: 'Compilation Error', stdout: '', stderr: 'Unsupported language.', durationMs: 0 };
  });
}

async function handleJudge({ language, code, testCases = [], timeoutMs = 4000 }) {
  const lang = String(language || 'python').toLowerCase();
  const rules = lang === 'java' ? FORBIDDEN_JAVA : FORBIDDEN_PY_JUDGE;
  const err = validateSource(code, rules, 30000);
  if (err) {
    return { verdict: 'Compilation Error', passedCount: 0, totalCount: testCases.length, executionTimeMs: 0, errorMessage: err, results: [] };
  }
  return withTempDir(async (tmpDir) => {
    let runCmd = PYTHON_BIN;
    let runArgs = [];
    if (lang === 'python') {
      const f = path.join(tmpDir, 'solution.py');
      fs.writeFileSync(f, code, 'utf8');
      runArgs = ['-I', f];
    } else if (lang === 'java') {
      const f = path.join(tmpDir, 'Main.java');
      fs.writeFileSync(f, code, 'utf8');
      const comp = await runProc('javac', ['Main.java'], tmpDir, '', 8000);
      if (!comp.ok) {
        return { verdict: 'Compilation Error', passedCount: 0, totalCount: testCases.length, executionTimeMs: comp.durationMs, errorMessage: comp.stderr.trim() || 'Java compilation failed.', results: [] };
      }
      runCmd = 'java';
      runArgs = ['-Xmx128m', '-cp', tmpDir, 'Main'];
    } else {
      return { verdict: 'Compilation Error', passedCount: 0, totalCount: testCases.length, executionTimeMs: 0, errorMessage: 'Unsupported language.', results: [] };
    }

    const results = [];
    let passedCount = 0;
    let overallVerdict = 'Accepted';
    let firstError = '';
    let maxMs = 0;
    for (const tc of testCases.slice(0, 30)) {
      const r = await runProc(runCmd, runArgs, tmpDir, tc.stdin_data, timeoutMs);
      if (r.durationMs > maxMs) maxMs = r.durationMs;
      if (r.timedOut) {
        overallVerdict = 'Time Limit Exceeded';
        firstError = firstError || `Test "${tc.name}" exceeded time limit.`;
        results.push({ name: tc.name, is_hidden: Boolean(tc.is_hidden), passed: false, status: 'Time Limit Exceeded', durationMs: r.durationMs });
        continue;
      }
      if (!r.ok) {
        const isSyntax = lang === 'python' && /SyntaxError|IndentationError/.test(r.stderr);
        if (overallVerdict === 'Accepted') overallVerdict = isSyntax ? 'Compilation Error' : 'Runtime Error';
        firstError = firstError || r.stderr.trim();
        results.push({ name: tc.name, is_hidden: Boolean(tc.is_hidden), passed: false, status: isSyntax ? 'Compilation Error' : 'Runtime Error', error: tc.is_hidden ? 'Hidden test runtime error' : r.stderr.trim(), durationMs: r.durationMs });
        continue;
      }
      const actual = r.stdout.trim().replace(/\r\n/g, '\n');
      const expected = String(tc.expected_stdout || '').trim().replace(/\r\n/g, '\n');
      const passed = actual === expected;
      if (passed) passedCount++;
      else if (overallVerdict === 'Accepted') overallVerdict = 'Wrong Answer';
      results.push({
        name: tc.name,
        is_hidden: Boolean(tc.is_hidden),
        passed,
        status: passed ? 'Accepted' : 'Wrong Answer',
        expected: tc.is_hidden ? '[Hidden]' : expected,
        actual: tc.is_hidden ? (passed ? '[Passed]' : '[Mismatch]') : actual,
        durationMs: r.durationMs,
      });
    }
    return { verdict: overallVerdict, passedCount, totalCount: testCases.length, executionTimeMs: maxMs, errorMessage: firstError, results };
  });
}

async function handlePython({ code, timeoutMs = 5000 }) {
  const err = validateSource(code, FORBIDDEN_PY, 20000);
  if (err) return { ok: false, stdout: '', stderr: err, exitCode: 1, durationMs: 0, timedOut: false };
  return withTempDir(async (tmpDir) => {
    const f = path.join(tmpDir, 'run.py');
    fs.writeFileSync(f, code, 'utf8');
    return runProc(PYTHON_BIN, ['-I', f], tmpDir, '', timeoutMs);
  });
}

async function handlePythonTests({ code, testCases = [], timeoutMs = 5000 }) {
  const err = validateSource(code, FORBIDDEN_PY, 20000);
  if (err) return { error: err, passedCount: 0, totalCount: testCases.length, scoreRatio: 0, results: [] };
  const results = [];
  let passedCount = 0;
  let totalWeight = 0;
  let earnedWeight = 0;
  for (const tc of testCases.slice(0, 30)) {
    totalWeight += tc.weight || 1;
    const harness = `${code}\n\n# --- TEST HARNESS ---\n${tc.input_code || ''}\n`;
    const r = await handlePython({ code: harness, timeoutMs });
    const actual = (r.stdout || '').trim();
    const expected = String(tc.expected_output || '').trim();
    const passed = r.ok && actual === expected;
    if (passed) {
      passedCount++;
      earnedWeight += tc.weight || 1;
    }
    results.push({
      name: tc.name,
      passed,
      isHidden: Boolean(tc.is_hidden),
      expected: tc.is_hidden ? '[Hidden]' : expected,
      actual: tc.is_hidden && !passed ? '[Hidden output mismatch]' : actual,
      error: r.ok ? null : (r.stderr || 'Runtime error').trim(),
      durationMs: r.durationMs,
    });
  }
  return { error: null, passedCount, totalCount: testCases.length, scoreRatio: totalWeight > 0 ? earnedWeight / totalWeight : 0, results };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (c) => {
      total += c.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { status: 'ok', active_runs: activeRuns, max_concurrent: MAX_CONCURRENT });
  }
  if (req.method !== 'POST') return sendJson(res, 404, { error: 'Not found.' });
  if (!timingSafeTokenMatch(req.headers['x-runner-token'])) {
    return sendJson(res, 401, { error: 'Unauthorized runner request.' });
  }
  if (activeRuns >= MAX_CONCURRENT) {
    return sendJson(res, 429, { error: 'Runner busy. Please retry shortly.' });
  }

  activeRuns++;
  try {
    const body = await readJsonBody(req);
    if (req.url === '/execute/run') return sendJson(res, 200, await handleRun(body));
    if (req.url === '/execute/judge') return sendJson(res, 200, await handleJudge(body));
    if (req.url === '/execute/python') return sendJson(res, 200, await handlePython(body));
    if (req.url === '/execute/python-tests') return sendJson(res, 200, await handlePythonTests(body));
    return sendJson(res, 404, { error: 'Unknown runner endpoint.' });
  } catch (err) {
    return sendJson(res, err.status || 500, { error: err.message || 'Runner error.' });
  } finally {
    activeRuns--;
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Isolated Code Runner listening on port ${PORT} (maxConcurrent=${MAX_CONCURRENT})`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
