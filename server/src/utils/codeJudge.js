// =============================================================================
// Real Isolated CodeChef-Style Execution Judge (Python 3 & Java JDK)
// Returns: Accepted | Wrong Answer | Compilation Error | Runtime Error | Time Limit Exceeded
// Never leaks hidden test cases, secrets, or runs untrusted OS/network imports.
// =============================================================================

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PYTHON_BIN } = require('../config');

const FORBIDDEN_PY = [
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

function validateSource(language, code) {
  if (!code || !code.trim()) return 'Source code cannot be empty.';
  if (code.length > 30000) return 'Source code exceeds 30,000 characters.';
  const list = language === 'java' ? FORBIDDEN_JAVA : FORBIDDEN_PY;
  for (const re of list) {
    if (re.test(code)) return `Disallowed API for sandbox security: ${re.source}`;
  }
  return null;
}

function safeEnv(tmpDir) {
  return {
    PATH: process.env.PATH || '',
    SYSTEMROOT: process.env.SYSTEMROOT || '',
    TEMP: tmpDir,
    TMP: tmpDir,
    PYTHONDONTWRITEBYTECODE: '1',
    OPENBLAS_NUM_THREADS: '1',
    OMP_NUM_THREADS: '1',
  };
}

function runProc(cmd, args, cwd, stdinData, timeoutMs) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(cmd, args, {
      cwd,
      env: safeEnv(cwd),
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (c) => {
      if (stdout.length < 32768) stdout += c.toString('utf8');
    });
    child.stderr.on('data', (c) => {
      if (stderr.length < 32768) stderr += c.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ ok: false, stdout: '', stderr: err.message, timedOut: false, durationMs: Date.now() - start });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ ok: !timedOut && code === 0, stdout, stderr, timedOut, exitCode: code, durationMs: Date.now() - start });
    });

    try {
      if (stdinData !== undefined && stdinData !== null) {
        child.stdin.write(String(stdinData));
      }
      child.stdin.end();
    } catch {
      // Ignore broken pipe if child exited early
    }
  });
}

function cleanDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}

async function runSingle(language, code, stdinData = '', timeoutMs = 4000) {
  const secErr = validateSource(language, code);
  if (secErr) {
    return { verdict: 'Compilation Error', stdout: '', stderr: secErr, durationMs: 0 };
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qlh-judge-'));
  try {
    if (language === 'python') {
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

    if (language === 'java') {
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

    return { verdict: 'Compilation Error', stdout: '', stderr: 'Unsupported language. Choose python or java.', durationMs: 0 };
  } finally {
    cleanDir(tmpDir);
  }
}

async function judgeSubmission(language, code, testCases, timeoutMs = 4000) {
  const secErr = validateSource(language, code);
  if (secErr) {
    return { verdict: 'Compilation Error', passedCount: 0, totalCount: testCases.length, executionTimeMs: 0, errorMessage: secErr, results: [] };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qlh-judge-'));
  let maxMs = 0;
  try {
    let runCmd = PYTHON_BIN;
    let runArgs = [];
    if (language === 'python') {
      const f = path.join(tmpDir, 'solution.py');
      fs.writeFileSync(f, code, 'utf8');
      runArgs = ['-I', f];
    } else if (language === 'java') {
      const f = path.join(tmpDir, 'Main.java');
      fs.writeFileSync(f, code, 'utf8');
      const comp = await runProc('javac', ['Main.java'], tmpDir, '', 8000);
      if (!comp.ok) {
        return {
          verdict: 'Compilation Error',
          passedCount: 0,
          totalCount: testCases.length,
          executionTimeMs: comp.durationMs,
          errorMessage: comp.stderr.trim() || 'Java compilation failed.',
          results: [],
        };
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

    for (const tc of testCases) {
      const r = await runProc(runCmd, runArgs, tmpDir, tc.stdin_data, timeoutMs);
      if (r.durationMs > maxMs) maxMs = r.durationMs;

      if (r.timedOut) {
        overallVerdict = 'Time Limit Exceeded';
        firstError = firstError || `Test "${tc.name}" exceeded ${timeoutMs}ms.`;
        results.push({ name: tc.name, is_hidden: Boolean(tc.is_hidden), passed: false, status: 'Time Limit Exceeded', durationMs: r.durationMs });
        continue;
      }
      if (!r.ok) {
        const isSyntax = language === 'python' && /SyntaxError|IndentationError/.test(r.stderr);
        if (overallVerdict === 'Accepted') overallVerdict = isSyntax ? 'Compilation Error' : 'Runtime Error';
        firstError = firstError || r.stderr.trim();
        results.push({
          name: tc.name,
          is_hidden: Boolean(tc.is_hidden),
          passed: false,
          status: isSyntax ? 'Compilation Error' : 'Runtime Error',
          error: tc.is_hidden ? 'Hidden test runtime error' : r.stderr.trim(),
          durationMs: r.durationMs,
        });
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
        // NEVER expose hidden test case inputs/expected outputs to students!
        expected: tc.is_hidden ? '[Hidden]' : expected,
        actual: tc.is_hidden ? (passed ? '[Passed]' : '[Mismatch]') : actual,
        durationMs: r.durationMs,
      });
    }

    return {
      verdict: overallVerdict,
      passedCount,
      totalCount: testCases.length,
      executionTimeMs: maxMs,
      errorMessage: firstError,
      results,
    };
  } finally {
    cleanDir(tmpDir);
  }
}

module.exports = { runSingle, judgeSubmission };
