const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PYTHON_BIN, SANDBOX_TIMEOUT_MS, SANDBOX_MAX_OUTPUT } = require('../config');

// Static blocklist defense-in-depth (in addition to timeout, empty env, isolated tmpdir)
const FORBIDDEN_PATTERNS = [
  /\bimport\s+(os|sys|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\bfrom\s+(os|sys|subprocess|socket|urllib|http|requests|shutil|pathlib|ctypes|multiprocessing|threading|pickle|tempfile|glob)\b/,
  /\b(__import__|eval|exec|open|compile|input)\s*\(/,
];

function validatePythonCode(code) {
  if (typeof code !== 'string' || !code.trim()) {
    return 'Code cannot be empty.';
  }
  if (code.length > 20000) {
    return 'Code exceeds maximum allowed length (20,000 characters).';
  }
  for (const pat of FORBIDDEN_PATTERNS) {
    if (pat.test(code)) {
      return `Disallowed operation detected for sandbox security (${pat.source}). Use numpy, scipy, math, cmath, and standard pure Python.`;
    }
  }
  return null;
}

function runPythonScript(script, timeoutMs = SANDBOX_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qlh-py-'));
    const scriptPath = path.join(tmpDir, 'run.py');
    fs.writeFileSync(scriptPath, script, 'utf8');

    const startTime = Date.now();
    // Minimal sanitized environment — no secrets leaked
    const safeEnv = {
      PATH: process.env.PATH || '',
      SYSTEMROOT: process.env.SYSTEMROOT || '',
      TEMP: tmpDir,
      TMP: tmpDir,
      MPLBACKEND: 'Agg',
      OPENBLAS_NUM_THREADS: '1',
      OMP_NUM_THREADS: '1',
      PYTHONDONTWRITEBYTECODE: '1',
      PYTHONNOUSERSITE: '0',
    };

    const child = spawn(PYTHON_BIN, ['-I', scriptPath], {
      cwd: tmpDir,
      env: safeEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < SANDBOX_MAX_OUTPUT) stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      if (stderr.length < SANDBOX_MAX_OUTPUT) stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      cleanup(tmpDir);
      resolve({
        ok: false,
        stdout: '',
        stderr: `Execution error: ${err.message}`,
        exitCode: -1,
        durationMs: Date.now() - startTime,
        timedOut: false,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      cleanup(tmpDir);
      resolve({
        ok: !timedOut && code === 0,
        stdout: stdout.slice(0, SANDBOX_MAX_OUTPUT),
        stderr: timedOut ? `Execution timed out after ${timeoutMs}ms.` : stderr.slice(0, SANDBOX_MAX_OUTPUT),
        exitCode: code,
        durationMs: Date.now() - startTime,
        timedOut,
      });
    });
  });
}

function cleanup(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors on Windows temp locks
  }
}

async function runPythonCode(code) {
  const err = validatePythonCode(code);
  if (err) return { ok: false, stdout: '', stderr: err, exitCode: 1, durationMs: 0, timedOut: false };
  return runPythonScript(code);
}

async function evaluatePythonTestCases(code, testCases) {
  const err = validatePythonCode(code);
  if (err) {
    return {
      error: err,
      passedCount: 0,
      totalCount: testCases.length,
      results: testCases.map((tc) => ({
        name: tc.name,
        passed: false,
        expected: tc.is_hidden ? '[Hidden]' : tc.expected_output,
        actual: '',
        error: err,
      })),
    };
  }

  const results = [];
  let passedCount = 0;
  let totalWeight = 0;
  let earnedWeight = 0;

  for (const tc of testCases) {
    totalWeight += tc.weight || 1;
    const harness = `${code}\n\n# --- TEST HARNESS ---\n${tc.input_code || ''}\n`;
    const res = await runPythonScript(harness);
    const actual = res.stdout.trim();
    const expected = String(tc.expected_output || '').trim();
    const passed = res.ok && actual === expected;
    if (passed) {
      passedCount += 1;
      earnedWeight += tc.weight || 1;
    }
    results.push({
      name: tc.name,
      passed,
      isHidden: Boolean(tc.is_hidden),
      expected: tc.is_hidden ? '[Hidden]' : expected,
      actual: tc.is_hidden && !passed ? '[Hidden output mismatch]' : actual,
      error: res.ok ? null : res.stderr.trim() || 'Runtime error',
      durationMs: res.durationMs,
    });
  }

  return {
    error: null,
    passedCount,
    totalCount: testCases.length,
    scoreRatio: totalWeight > 0 ? earnedWeight / totalWeight : 0,
    results,
  };
}

module.exports = { runPythonCode, evaluatePythonTestCases, validatePythonCode };
