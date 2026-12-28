const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logAudit, logActivity, maskStudentId } = require('../utils/security');
const { tryAwardAchievement, checkXpMilestone } = require('../utils/achievements');
const { generateChallengeConfig, validateDynamicChallenge } = require('../utils/challengeEngine');
const { SEQUENTIAL_LEVELS } = require('../data/sequentialGames');

const router = express.Router();

// ---------- REAL COMPLEX LINEAR ALGEBRA (Server-side Authoritative Verification) ----------
const C = (re, im = 0) => ({ re, im });
const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cConj = (a) => ({ re: a.re, im: -a.im });
const cAbs2 = (a) => a.re * a.re + a.im * a.im;
const INV_SQRT2 = 1 / Math.sqrt(2);

const GATES = {
  I: [[C(1), C(0)], [C(0), C(1)]],
  X: [[C(0), C(1)], [C(1), C(0)]],
  Y: [[C(0), C(0, -1)], [C(0, 1), C(0)]],
  Z: [[C(1), C(0)], [C(0), C(-1)]],
  H: [[C(INV_SQRT2), C(INV_SQRT2)], [C(INV_SQRT2), C(-INV_SQRT2)]],
  S: [[C(1), C(0)], [C(0), C(0, 1)]],
  T: [[C(1), C(0)], [C(0), C(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4))]],
  Tdg: [[C(1), C(0)], [C(0), C(Math.cos(-Math.PI / 4), Math.sin(-Math.PI / 4))]],
};

function matVec(M, v) {
  return M.map((row) => row.reduce((acc, val, j) => cAdd(acc, cMul(val, v[j])), C(0)));
}

function stateFromBloch(thetaDeg, phiDeg) {
  const th = (Number(thetaDeg) * Math.PI) / 180;
  const ph = (Number(phiDeg) * Math.PI) / 180;
  return [C(Math.cos(th / 2)), C(Math.cos(ph) * Math.sin(th / 2), Math.sin(ph) * Math.sin(th / 2))];
}

function fidelity1Q(a, b) {
  const ip = cAdd(cMul(cConj(a[0]), b[0]), cMul(cConj(a[1]), b[1]));
  return Math.max(0, Math.min(1, cAbs2(ip)));
}

function applyGateSeq(initial, seq) {
  let v = [...initial];
  for (const g of seq) {
    if (GATES[g]) v = matVec(GATES[g], v);
  }
  return v;
}

function bornProb0(psi, basis) {
  let st = psi;
  if (basis === 'X') st = matVec(GATES.H, psi);
  else if (basis === 'Y') {
    const Sdg = [[C(1), C(0)], [C(0), C(0, -1)]];
    st = matVec(GATES.H, matVec(Sdg, psi));
  }
  return Math.max(0, Math.min(1, cAbs2(st[0])));
}

// ---------- AUTHORITATIVE CHALLENGE DEFINITIONS FOR ALL 6 ARENA GAMES ----------
const ARENA_GAMES = {
  'qubit-explorer': {
    unit_number: 1,
    title: 'Qubit Explorer',
    category: '3D Bloch Sphere',
    challenges: [
      { id: 'qe1', label: 'Level 1: Prepare |+⟩ (+X Axis)', targetTheta: 90, targetPhi: 0, targetKet: '|+⟩ = (|0⟩+|1⟩)/√2', hint: 'Tilt θ to 90° (equator) and keep φ = 0°.' },
      { id: 'qe2', label: 'Level 2: Prepare |+i⟩ (+Y Axis)', targetTheta: 90, targetPhi: 90, targetKet: '|+i⟩ = (|0⟩+i|1⟩)/√2', hint: 'Stay on the equator (θ = 90°) and rotate longitude φ to 90°.' },
      { id: 'qe3', label: 'Level 3: Prepare |-⟩ (−X Axis)', targetTheta: 90, targetPhi: 180, targetKet: '|-⟩ = (|0⟩−|1⟩)/√2', hint: 'Try θ = 90°, φ = 180° (or press H then Z!).' },
      { id: 'qe4', label: 'Level 4: Superposition cos(30°)|0⟩ + e^{iπ/4}sin(30°)|1⟩', targetTheta: 60, targetPhi: 45, targetKet: 'θ=60°, φ=45°', hint: 'Remember the ket uses θ/2, so cos(30°) means θ = 60°.' },
    ],
  },
  'measurement-challenge': {
    unit_number: 2,
    title: 'Quantum Measurement Challenge',
    category: 'Born Rule Lab',
    challenges: [
      { id: 'mc1', label: 'Challenge 1: Z-Basis Measurement of |+⟩', stateTheta: 90, statePhi: 0, basis: 'Z', hint: '|+⟩ has equal amplitudes 1/√2 on |0⟩ and |1⟩.' },
      { id: 'mc2', label: 'Challenge 2: Z-Basis of (√3/2)|0⟩ + (1/2)|1⟩', stateTheta: 60, statePhi: 0, basis: 'Z', hint: 'cos²(30°) = 3/4 = 75%.' },
      { id: 'mc3', label: 'Challenge 3: X-Basis Measurement of |+⟩', stateTheta: 90, statePhi: 0, basis: 'X', hint: '|+⟩ is an exact +1 eigenstate of Pauli-X!' },
      { id: 'mc4', label: 'Challenge 4: Y-Basis Measurement of |+i⟩', stateTheta: 90, statePhi: 90, basis: 'Y', hint: '|+i⟩ is the +1 eigenstate of Pauli-Y.' },
    ],
  },
  'gate-adventure': {
    unit_number: 3,
    title: 'Quantum Gate Adventure',
    category: 'Circuit Builder',
    challenges: [
      { id: 'ga1', mode: '1q', label: 'Stage 1: Turn |0⟩ → |+⟩', start: '0', targetTheta: 90, targetPhi: 0, targetKet: '|+⟩', maxGates: 2, hint: 'Place the Hadamard (H) gate on the wire.' },
      { id: 'ga2', mode: '1q', label: 'Stage 2: Turn |0⟩ → |-⟩', start: '0', targetTheta: 90, targetPhi: 180, targetKet: '|-⟩', maxGates: 3, hint: 'Apply X first to reach |1⟩, then H (or H then Z).' },
      { id: 'ga3', mode: '1q', label: 'Stage 3: Turn |0⟩ → |+i⟩', start: '0', targetTheta: 90, targetPhi: 90, targetKet: '|+i⟩', maxGates: 3, hint: 'Create superposition with H, then shift phase by π/2 with S.' },
      { id: 'ga4', mode: 'toffoli', label: 'Stage 4: Toffoli (CCNOT) NAND Challenge', startBits: [1, 1, 1], targetBits: [1, 1, 0], hint: 'Set both controls a=1, b=1 and target c=1 to compute NAND = 0.' },
      { id: 'ga5', mode: 'fredkin', label: 'Stage 5: Fredkin (CSWAP) Routing', startBits: [1, 0, 1], targetBits: [1, 1, 0], hint: 'Turn control a=1 ON so Fredkin swaps qubits b and c.' },
    ],
  },
  'entanglement-adventure': {
    unit_number: 4,
    title: 'Entanglement Adventure',
    category: 'Bell & CHSH Lab',
    challenges: [
      { id: 'ea1', mode: 'bell', label: 'Mission 1: Synthesize |Φ+⟩ Bell State', requiredGates: ['H', 'CNOT'], hint: 'Apply H to qubit A, then entangle with CNOT(A → B).' },
      { id: 'ea2', mode: 'separability', label: 'Mission 2: Detect Separable vs Entangled', stateVec: [0.5, 0.5, 0.5, 0.5], expected: 'separable', hint: 'Compute det = c00·c11 − c01·c10. Zero means separable!' },
      { id: 'ea3', mode: 'chsh', label: 'Mission 3: Violate the Classical CHSH Bound (S > 2.7)', targetS: 2.7, hint: 'With a=0°, a′=90°, aim Bob’s angle b near 45° (or 135°) to approach 2√2 ≈ 2.828!' },
    ],
  },
  'algorithm-quest': {
    unit_number: 5,
    title: 'Quantum Algorithm Quest',
    category: 'Oracle & Search',
    challenges: [
      { id: 'aq1', mode: 'dj', label: 'Quest 1: Deutsch-Jozsa Oracle (1 Query)', oracleType: 'balanced', hint: 'If P(|000⟩) = 0% after H⊗n·O_f·H⊗n, the oracle is strictly balanced!' },
      { id: 'aq2', mode: 'bv', label: 'Quest 2: Bernstein-Vazirani Secret Recovery', secret: '101', hint: 'Run 1 quantum oracle query and read out the exact bitstring peaking at 100%.' },
      { id: 'aq3', mode: 'grover', label: 'Quest 3: Grover Optimal Iterations (N = 8)', n: 3, target: 5, optimalK: 2, hint: 'Rotate until target probability peaks (>90% at k* = ⌊(π/4)√8⌋ = 2 iterations).' },
    ],
  },
  'lab-mission': {
    unit_number: 1,
    title: 'Quantum Lab Mission',
    category: '5-Level Campaign',
    challenges: [
      { id: 'lm1', level: 1, title: 'Level 1: State Space', unit: 1, mode: 'bloch', targetTheta: 90, targetPhi: 0, label: 'Align the qubit to |+⟩ (θ=90°, φ=0°)' },
      { id: 'lm2', level: 2, title: 'Level 2: Measurement', unit: 2, mode: 'born', stateTheta: 90, statePhi: 0, basis: 'Z', label: 'Predict P(|0⟩) for |+⟩ in the Z basis' },
      { id: 'lm3', level: 3, title: 'Level 3: Quantum Gates', unit: 3, mode: 'gate', start: '0', targetTheta: 90, targetPhi: 180, label: 'Build a circuit turning |0⟩ into |-⟩' },
      { id: 'lm4', level: 4, title: 'Level 4: Entanglement', unit: 4, mode: 'chsh', targetS: 2.5, label: 'Tune CHSH angle to exceed S > 2.5' },
      { id: 'lm5', level: 5, title: 'Level 5: Complexity', unit: 5, mode: 'bv', secret: '110', label: 'Recover secret s=110 with Bernstein-Vazirani in 1 query' },
    ],
  },
};

function validateChallengeAction(gameKey, challenge, payload = {}) {
  if (gameKey === 'qubit-explorer' || (gameKey === 'lab-mission' && challenge.mode === 'bloch')) {
    const theta = Number(payload.thetaDeg);
    const phi = Number(payload.phiDeg);
    if (Number.isNaN(theta) || Number.isNaN(phi)) return { valid: false, error: 'thetaDeg and phiDeg required.' };
    const target = stateFromBloch(challenge.targetTheta, challenge.targetPhi);
    const player = stateFromBloch(theta, phi);
    const fidelity = fidelity1Q(target, player);
    const accuracy = Math.round(fidelity * 100);
    const passed = fidelity >= 0.96;
    return {
      valid: true,
      passed,
      accuracy,
      score: Math.round(fidelity * 100),
      feedback: passed
        ? `State aligned! Fidelity = ${accuracy}% (|⟨ψ_target|ψ⟩|² = ${fidelity.toFixed(4)}).`
        : `Keep tuning! Current fidelity = ${accuracy}%. Target is θ=${challenge.targetTheta}°, φ=${challenge.targetPhi}°.`,
      explanation: `Fidelity F = |⟨ψ_target|ψ⟩|² measures exact quantum state overlap on the Bloch sphere.`,
    };
  }

  if (gameKey === 'measurement-challenge' || (gameKey === 'lab-mission' && challenge.mode === 'born')) {
    const predictedPct = Number(payload.predictedP0Pct);
    const basis = String(payload.basis || challenge.basis || 'Z');
    if (Number.isNaN(predictedPct)) return { valid: false, error: 'predictedP0Pct required.' };
    const psi = stateFromBloch(challenge.stateTheta, challenge.statePhi);
    const actualP0Pct = bornProb0(psi, basis) * 100;
    const err = Math.abs(predictedPct - actualP0Pct);
    const passed = basis === challenge.basis && err <= 8;
    const accuracy = Math.max(0, Math.round(100 - err * 1.5));
    return {
      valid: true,
      passed,
      accuracy,
      score: passed ? Math.max(70, accuracy) : Math.round(accuracy * 0.4),
      actual_p0_pct: Number(actualP0Pct.toFixed(1)),
      feedback: passed
        ? `Great prediction! Born rule P(0) = ${actualP0Pct.toFixed(1)}% in the ${basis}-basis (off by only ${err.toFixed(1)}%).`
        : `Basis ${basis}: Theoretical P(0) = ${actualP0Pct.toFixed(1)}%. Your prediction ${predictedPct}% was off by ${err.toFixed(1)}%.`,
      explanation: `By the Born rule, P(outcome 0) = |⟨b_0|ψ⟩|². Measurement collapses the state to the basis eigenstate.`,
    };
  }

  if (gameKey === 'gate-adventure' || (gameKey === 'lab-mission' && challenge.mode === 'gate')) {
    if (challenge.mode === 'toffoli') {
      const bits = Array.isArray(payload.bits) ? payload.bits.map(Number) : [0, 0, 0];
      const out = [bits[0], bits[1], bits[2] ^ (bits[0] & bits[1])];
      const passed = out.join('') === challenge.targetBits.join('');
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : 0,
        score: passed ? 100 : 0,
        outputBits: out,
        feedback: passed
          ? `Toffoli |${bits.join('')}⟩ → |${out.join('')}⟩ matches target! NAND computed reversibly.`
          : `Toffoli |${bits.join('')}⟩ → |${out.join('')}⟩. Need output |${challenge.targetBits.join('')}⟩.`,
        explanation: `CCNOT flips target c iff both controls a and b are 1: |a,b,c⟩ ↦ |a,b,c⊕ab⟩.`,
      };
    }
    if (challenge.mode === 'fredkin') {
      const bits = Array.isArray(payload.bits) ? payload.bits.map(Number) : [0, 0, 0];
      const out = bits[0] === 1 ? [bits[0], bits[2], bits[1]] : [...bits];
      const passed = out.join('') === challenge.targetBits.join('');
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : 0,
        score: passed ? 100 : 0,
        outputBits: out,
        feedback: passed
          ? `Fredkin |${bits.join('')}⟩ → |${out.join('')}⟩ matches target! Hamming weight conserved.`
          : `Fredkin |${bits.join('')}⟩ → |${out.join('')}⟩. Need output |${challenge.targetBits.join('')}⟩.`,
        explanation: `CSWAP swaps b and c iff control a=1, conserving the total count of 1s.`,
      };
    }
    const seq = Array.isArray(payload.gates) ? payload.gates.map(String) : [];
    const startVec = challenge.start === '1' ? [C(0), C(1)] : [C(1), C(0)];
    const outVec = applyGateSeq(startVec, seq);
    const targetVec = stateFromBloch(challenge.targetTheta, challenge.targetPhi);
    const fidelity = fidelity1Q(targetVec, outVec);
    const accuracy = Math.round(fidelity * 100);
    const passed = fidelity >= 0.98 && seq.length > 0;
    const effBonus = challenge.maxGates && seq.length <= challenge.maxGates ? 10 : 0;
    return {
      valid: true,
      passed,
      accuracy,
      score: passed ? Math.min(100, 90 + effBonus) : Math.round(accuracy * 0.3),
      feedback: passed
        ? `Target reached using [${seq.join(' → ')}]! Fidelity = ${accuracy}%.`
        : `Output fidelity is ${accuracy}% with [${seq.join(' → ') || 'empty'}]. Try another gate combination.`,
      explanation: `Gates multiply right-to-left as unitary matrices: |ψ_out⟩ = U_k ⋯ U_1 |${challenge.start}⟩.`,
    };
  }

  if (gameKey === 'entanglement-adventure' || (gameKey === 'lab-mission' && challenge.mode === 'chsh')) {
    if (challenge.mode === 'bell') {
      const hasH = Boolean(payload.appliedH);
      const hasCNOT = Boolean(payload.appliedCNOT);
      const passed = hasH && hasCNOT;
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : hasH ? 50 : 0,
        score: passed ? 100 : 0,
        feedback: passed
          ? 'Bell state |Φ+⟩ = (|00⟩ + |11⟩)/√2 created! Both qubits are now maximally entangled (1 ebit).'
          : 'Apply H to Qubit A first, then trigger CNOT(A → B) to entangle both qubits.',
        explanation: 'CNOT(H ⊗ I)|00⟩ = (|00⟩ + |11⟩)/√2 has reduced state ρ_A = I/2.',
      };
    }
    if (challenge.mode === 'separability') {
      const choice = String(payload.classification || '').toLowerCase();
      const passed = choice === challenge.expected;
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : 0,
        score: passed ? 100 : 0,
        feedback: passed
          ? 'Correct! (|00⟩+|01⟩+|10⟩+|11⟩)/2 = |+⟩⊗|+⟩ has determinant 0.25−0.25 = 0 (separable).'
          : 'Check the determinant test: c00·c11 − c01·c10 = (0.5)(0.5) − (0.5)(0.5) = 0, so it IS separable!',
        explanation: 'A pure 2-qubit state is separable iff c00·c11 − c01·c10 = 0 (Schmidt rank 1).',
      };
    }
    const bDeg = Number(payload.bAngleDeg);
    const bRad = (bDeg * Math.PI) / 180;
    const chshS = Math.abs(Math.cos(0 - bRad) + Math.cos(0 + bRad) + Math.cos(Math.PI / 2 - bRad) - Math.cos(Math.PI / 2 + bRad));
    const passed = chshS >= challenge.targetS;
    const accuracy = Math.min(100, Math.round((chshS / (2 * Math.SQRT2)) * 100));
    return {
      valid: true,
      passed,
      accuracy,
      score: passed ? accuracy : Math.round(accuracy * 0.4),
      chsh_value: Number(chshS.toFixed(4)),
      feedback: passed
        ? `Bell Inequality VIOLATED! S = ${chshS.toFixed(4)} > 2.0 (Classical limit). Optimal Tsirelson bound is 2.8284.`
        : `S = ${chshS.toFixed(4)}. Need S ≥ ${challenge.targetS} — adjust Bob’s angle closer to 45° or 135°.`,
      explanation: 'Local hidden variables satisfy S ≤ 2; entangled Bell states achieve S = 2√2 ≈ 2.8284.',
    };
  }

  if (gameKey === 'algorithm-quest' || (gameKey === 'lab-mission' && challenge.mode === 'bv')) {
    if (challenge.mode === 'dj') {
      const choice = String(payload.oracleClassification || '').toLowerCase();
      const queries = Math.max(1, Number(payload.queriesUsed) || 1);
      const passed = choice === challenge.oracleType;
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : 0,
        score: passed ? (queries === 1 ? 100 : 80) : 0,
        feedback: passed
          ? `Correct! Identified "${challenge.oracleType}" oracle using ${queries} quantum query (vs 2^(n-1)+1 = 5 deterministic classical queries).`
          : `Incorrect — P(|000⟩) = 0% after H⊗n·O_f·H⊗n guarantees the function is BALANCED.`,
        explanation: 'Interference sums all (−1)^{f(x)} amplitudes onto |0^n⟩: ±1 for constant, 0 for balanced.',
      };
    }
    if (challenge.mode === 'bv') {
      const guess = String(payload.secretGuess || '').trim();
      const passed = guess === challenge.secret;
      return {
        valid: true,
        passed,
        accuracy: passed ? 100 : 0,
        score: passed ? 100 : 0,
        feedback: passed
          ? `Secret string s = ${challenge.secret} recovered in exactly 1 quantum oracle query (vs 3 classical queries)!`
          : `Expected ${challenge.secret}. Run the 1-query BV circuit and read the state peaking at 100%.`,
        explanation: 'H⊗n O_s H⊗n |0^n⟩ = |s⟩ recovers any n-bit string in a single query via phase kickback.',
      };
    }
    if (challenge.mode === 'grover') {
      const k = Number(payload.iterations);
      const N = 1 << challenge.n;
      const amp = new Array(N).fill(1 / Math.sqrt(N));
      for (let step = 0; step < Math.max(0, Math.min(8, k)); step++) {
        amp[challenge.target] = -amp[challenge.target];
        const mean = amp.reduce((s, x) => s + x, 0) / N;
        for (let i = 0; i < N; i++) amp[i] = 2 * mean - amp[i];
      }
      const probPct = amp[challenge.target] * amp[challenge.target] * 100;
      const passed = probPct >= 90;
      return {
        valid: true,
        passed,
        accuracy: Math.round(probPct),
        score: passed ? 100 : Math.round(probPct * 0.5),
        target_prob_pct: Number(probPct.toFixed(1)),
        feedback: passed
          ? `Amplitude amplified! Target probability reached ${probPct.toFixed(1)}% in ${k} Grover iterations (O(√N) speedup!).`
          : `Target probability is ${probPct.toFixed(1)}% at k=${k}. Optimal is k* = ${challenge.optimalK} iterations.`,
        explanation: 'Grover rotates toward the marked state by 2θ per step, peaking at ⌊(π/4)√N⌋.',
      };
    }
  }

  return { valid: false, error: 'Unsupported challenge payload.' };
}

// ---------- ROUTES ----------
router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const isStaff = ['faculty', 'admin'].includes(req.user.role);
  const games = db
    .prepare(
      `SELECT g.*, u.unit_number, u.title AS unit_title
       FROM games g JOIN units u ON u.id = g.unit_id
       ${isStaff ? '' : 'WHERE g.is_enabled = 1'}
       ORDER BY g.id ASC`
    )
    .all();

  const enriched = games.map((g) => {
    const def = ARENA_GAMES[g.game_key] || { challenges: [] };
    const stats = db
      .prepare(
        `SELECT COUNT(*) AS attempts, COALESCE(MAX(score), 0) AS best_score,
                COALESCE(SUM(xp_earned), 0) AS total_xp,
                SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completions
         FROM game_sessions WHERE user_id = ? AND game_id = ?`
      )
      .get(req.user.id, g.id);

    const passedChallenges = db
      .prepare(
        `SELECT DISTINCT challenge_id FROM game_attempts
         WHERE user_id = ? AND game_id = ? AND is_correct = 1`
      )
      .all(req.user.id, g.id)
      .map((r) => r.challenge_id);

    const tplCount = db
      .prepare(`SELECT COUNT(*) AS c FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`)
      .get(g.id).c;
    const maxCycleRow = db
      .prepare(`SELECT COALESCE(MAX(cycle_number), 1) AS cyc FROM game_challenge_history WHERE user_id = ? AND game_id = ?`)
      .get(req.user.id, g.id);
    const currentCycle = maxCycleRow.cyc || 1;
    const playedInCycle = db
      .prepare(`SELECT COUNT(DISTINCT template_id) AS c FROM game_challenge_history WHERE user_id = ? AND game_id = ? AND cycle_number = ?`)
      .get(req.user.id, g.id, currentCycle).c;
    const totalCompletedDynamic = db
      .prepare(`SELECT COUNT(*) AS c FROM game_challenge_history WHERE user_id = ? AND game_id = ?`)
      .get(req.user.id, g.id).c;
    const categories = db
      .prepare(`SELECT category, COUNT(*) AS count FROM game_challenge_templates WHERE game_id = ? AND is_active = 1 GROUP BY category ORDER BY category`)
      .all(g.id);
    const activeSession = db
      .prepare(`SELECT id FROM game_challenge_sessions WHERE user_id = ? AND game_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`)
      .get(req.user.id, g.id);

    return {
      ...g,
      is_enabled: Boolean(g.is_enabled),
      challenge_count: def.challenges.length,
      challenges: def.challenges,
      passed_challenge_ids: passedChallenges,
      template_count: tplCount,
      current_cycle: currentCycle,
      played_in_cycle: playedInCycle,
      total_dynamic_completed: totalCompletedDynamic,
      has_active_dynamic: Boolean(activeSession),
      categories,
      user_stats: stats,
    };
  });

  const achievements = db
    .prepare(
      `SELECT a.*, CASE WHEN sa.id IS NOT NULL THEN 1 ELSE 0 END AS earned, sa.earned_at
       FROM achievements a
       LEFT JOIN student_achievements sa ON sa.achievement_id = a.id AND sa.user_id = ?
       ORDER BY a.id ASC`
    )
    .all(req.user.id);

  const todayCount = db
    .prepare(
      `SELECT COUNT(*) AS c FROM game_attempts
       WHERE user_id = ? AND is_correct = 1 AND date(created_at) = date('now')`
    )
    .get(req.user.id).c;

  res.json({
    games: enriched,
    achievements,
    user_xp: req.user.xp_points,
    daily_mission: {
      title: 'Daily Quantum Mission',
      description: 'Complete 2 interactive Quantum Arena challenges today.',
      current: Math.min(2, todayCount),
      target: 2,
      completed: todayCount >= 2,
      reward_xp: 50,
    },
  });
});

router.post('/:gameKey/start', requireAuth, (req, res) => {
  const db = getDb();
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game || !game.is_enabled) return res.status(404).json({ error: 'Game not found or disabled.' });
  const def = ARENA_GAMES[game.game_key];
  if (!def) return res.status(404).json({ error: 'Game configuration missing.' });

  const difficulty = ['easy', 'medium', 'hard'].includes(req.body?.difficulty) ? req.body.difficulty : game.difficulty;
  const r = db
    .prepare(
      `INSERT INTO game_sessions (user_id, game_id, unit_id, difficulty, max_score, total_questions)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, game.id, game.unit_id, difficulty, def.challenges.length * 100, def.challenges.length);

  res.status(201).json({
    session_id: r.lastInsertRowid,
    difficulty,
    game: { id: game.id, game_key: game.game_key, title: game.title, xp_reward: game.xp_reward },
    challenges: def.challenges,
  });
});

router.post('/:gameKey/validate', requireAuth, (req, res) => {
  const db = getDb();
  const { session_id, challenge_id, payload, time_taken_seconds } = req.body || {};
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game) return res.status(404).json({ error: 'Game not found.' });
  const def = ARENA_GAMES[game.game_key];
  const challenge = def?.challenges.find((c) => c.id === challenge_id);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });

  const session = db
    .prepare(`SELECT * FROM game_sessions WHERE id = ? AND user_id = ? AND game_id = ?`)
    .get(Number(session_id), req.user.id, game.id);
  if (!session) return res.status(404).json({ error: 'Game session not found.' });

  const result = validateChallengeAction(game.game_key, challenge, payload);
  if (!result.valid) return res.status(400).json({ error: result.error });

  const prevAttempts = db
    .prepare(`SELECT COUNT(*) AS c FROM game_attempts WHERE session_id = ? AND challenge_id = ?`)
    .get(session.id, challenge_id).c;
  const elapsed = Math.max(0, Math.min(3600, Math.round(Number(time_taken_seconds) || 0)));

  db.prepare(
    `INSERT INTO game_attempts (session_id, user_id, game_id, challenge_id, submitted_answer, is_correct, points_awarded, time_taken_seconds, attempt_number, accuracy, payload_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    session.id,
    req.user.id,
    game.id,
    challenge_id,
    JSON.stringify(payload || {}),
    result.passed ? 1 : 0,
    result.score,
    elapsed,
    prevAttempts + 1,
    result.accuracy,
    JSON.stringify(payload || {})
  );

  const passedIds = db
    .prepare(`SELECT DISTINCT challenge_id FROM game_attempts WHERE session_id = ? AND is_correct = 1`)
    .all(session.id)
    .map((r) => r.challenge_id);

  const totalScoreRow = db
    .prepare(
      `SELECT COALESCE(SUM(best_pt), 0) AS s FROM (
         SELECT MAX(points_awarded) AS best_pt FROM game_attempts WHERE session_id = ? GROUP BY challenge_id
       )`
    )
    .get(session.id);

  const sessionCompleted = passedIds.length >= def.challenges.length;
  let xpAwarded = 0;
  const achievements = [];

  if (result.passed) {
    const alreadyPassed = db
      .prepare(`SELECT 1 FROM game_attempts WHERE session_id = ? AND challenge_id = ? AND is_correct = 1 AND attempt_number < ?`)
      .get(session.id, challenge_id, prevAttempts + 1);
    if (!alreadyPassed) {
      const diffMult = session.difficulty === 'hard' ? 1.25 : session.difficulty === 'easy' ? 0.9 : 1.0;
      xpAwarded = Math.round((game.xp_reward / def.challenges.length) * diffMult);
      db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    }
  }

  db.prepare(
    `UPDATE game_sessions
     SET score = ?, correct_count = ?, xp_earned = xp_earned + ?,
         time_taken_seconds = time_taken_seconds + ?,
         completed = ?, completed_at = CASE WHEN ? = 1 AND completed_at IS NULL THEN datetime('now') ELSE completed_at END
     WHERE id = ?`
  ).run(totalScoreRow.s, passedIds.length, xpAwarded, elapsed, sessionCompleted ? 1 : 0, sessionCompleted ? 1 : 0, session.id);

  if (sessionCompleted) {
    logActivity(
      req.user.id,
      'game_completed',
      `Completed ${game.title} (${passedIds.length}/${def.challenges.length} stages, ${totalScoreRow.s} pts)`,
      game.unit_id
    );
    const a1 = tryAwardAchievement(req.user.id, 'FIRST_GAME');
    const a2 = checkXpMilestone(req.user.id);
    if (a1) achievements.push(a1);
    if (a2) achievements.push(a2);
  }

  res.json({
    ...result,
    xp_earned: xpAwarded,
    session_score: totalScoreRow.s,
    passed_count: passedIds.length,
    total_challenges: def.challenges.length,
    session_completed: sessionCompleted,
    passed_challenge_ids: passedIds,
    achievements_earned: achievements,
  });
});

router.get('/history', requireAuth, (req, res) => {
  const db = getDb();
  const history = db
    .prepare(
      `SELECT gs.*, g.title AS game_title, g.game_key, u.unit_number
       FROM game_sessions gs
       JOIN games g ON g.id = gs.game_id
       JOIN units u ON u.id = g.unit_id
       WHERE gs.user_id = ?
       ORDER BY gs.id DESC LIMIT 30`
    )
    .all(req.user.id);
  res.json({ history });
});

router.get('/leaderboard', requireAuth, (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.register_number, u.xp_points,
              (SELECT COUNT(*) FROM game_sessions gs WHERE gs.user_id = u.id AND gs.completed = 1) AS games_completed,
              (SELECT COUNT(*) FROM student_achievements sa WHERE sa.user_id = u.id) AS badge_count
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.name = 'student' AND u.is_active = 1
       ORDER BY u.xp_points DESC, games_completed DESC LIMIT 20`
    )
    .all()
    .map(({ register_number, ...rest }) => ({
      ...rest,
      masked_id: maskStudentId(register_number),
    }));
  res.json({ leaderboard: rows });
});

router.get('/analytics', requireAuth, requireRole('faculty', 'admin'), (_req, res) => {
  const db = getDb();
  const perGame = db
    .prepare(
      `SELECT g.id, g.game_key, g.title, g.difficulty, g.is_enabled, u.unit_number,
              COUNT(gs.id) AS total_sessions,
              COALESCE(SUM(CASE WHEN gs.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_sessions,
              ROUND(AVG(gs.score), 1) AS avg_score,
              ROUND(AVG(gs.time_taken_seconds), 1) AS avg_time_sec
       FROM games g
       JOIN units u ON u.id = g.unit_id
       LEFT JOIN game_sessions gs ON gs.game_id = g.id
       GROUP BY g.id ORDER BY g.id`
    )
    .all();

  const hardLevels = db
    .prepare(
      `SELECT g.title AS game_title, ga.challenge_id,
              COUNT(*) AS attempts,
              ROUND(AVG(CASE WHEN ga.is_correct = 1 THEN 100.0 ELSE 0.0 END), 1) AS pass_rate
       FROM game_attempts ga JOIN games g ON g.id = ga.game_id
       GROUP BY ga.game_id, ga.challenge_id
       ORDER BY pass_rate ASC LIMIT 10`
    )
    .all();

  const recentAttempts = db
    .prepare(
      `SELECT ga.id, ga.challenge_id, ga.is_correct, ga.points_awarded, ga.accuracy, ga.time_taken_seconds, ga.created_at,
              us.full_name AS student_name, g.title AS game_title, u.unit_number
       FROM game_attempts ga
       JOIN users us ON us.id = ga.user_id
       JOIN games g ON g.id = ga.game_id
       JOIN units u ON u.id = g.unit_id
       ORDER BY ga.id DESC LIMIT 30`
    )
    .all();

  res.json({ per_game: perGame, difficult_levels: hardLevels, recent_attempts: recentAttempts });
});

router.patch('/:id', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const gameId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare(`SELECT * FROM games WHERE id = ?`).get(gameId);
  if (!existing) return res.status(404).json({ error: 'Game not found.' });

  const isEnabled = req.body.is_enabled !== undefined ? (req.body.is_enabled ? 1 : 0) : existing.is_enabled;
  const difficulty = ['easy', 'medium', 'hard'].includes(req.body.difficulty) ? req.body.difficulty : existing.difficulty;
  db.prepare(`UPDATE games SET is_enabled = ?, difficulty = ? WHERE id = ?`).run(isEnabled, difficulty, gameId);
  logAudit(req.user.id, 'UPDATE_GAME', 'game', gameId, { is_enabled: Boolean(isEnabled), difficulty }, req);
  res.json({ ok: true, is_enabled: Boolean(isEnabled), difficulty });
});

// =============================================================================
// DYNAMIC 300+ CHALLENGE BANK: NON-REPEATING CYCLE RANDOMIZATION API
// =============================================================================

// Live template count & uniqueness report across all 6 games
router.get('/templates/report', requireAuth, (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT g.id AS game_id, g.game_key, g.title,
              COUNT(t.id) AS total_templates,
              COUNT(DISTINCT t.template_code) AS unique_codes,
              COUNT(DISTINCT t.title) AS unique_titles,
              COUNT(DISTINCT t.category) AS unique_categories,
              SUM(CASE WHEN t.difficulty = 'easy' THEN 1 ELSE 0 END) AS easy_count,
              SUM(CASE WHEN t.difficulty = 'medium' THEN 1 ELSE 0 END) AS medium_count,
              SUM(CASE WHEN t.difficulty = 'hard' THEN 1 ELSE 0 END) AS hard_count
       FROM games g
       LEFT JOIN game_challenge_templates t ON t.game_id = g.id AND t.is_active = 1
       GROUP BY g.id ORDER BY g.id`
    )
    .all();
  const grandTotal = rows.reduce((s, r) => s + r.total_templates, 0);
  res.json({ grand_total: grandTotal, games: rows });
});

// Get active dynamic challenge session (preserves exact challenge across page refresh!)
router.get('/:gameKey/active', requireAuth, (req, res) => {
  const db = getDb();
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game || !game.is_enabled) return res.status(404).json({ error: 'Game not found or disabled.' });

  const active = db
    .prepare(
      `SELECT s.*, t.template_code, t.title, t.category, t.interaction_type, t.learning_objective
       FROM game_challenge_sessions s
       JOIN game_challenge_templates t ON t.id = s.template_id
       WHERE s.user_id = ? AND s.game_id = ? AND s.status = 'active'
       ORDER BY s.id DESC LIMIT 1`
    )
    .get(req.user.id, game.id);

  if (!active) return res.json({ active: null });

  const totalTemplates = db
    .prepare(`SELECT COUNT(*) AS c FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`)
    .get(game.id).c;
  const playedInCycle = db
    .prepare(`SELECT COUNT(DISTINCT template_id) AS c FROM game_challenge_history WHERE user_id = ? AND game_id = ? AND cycle_number = ?`)
    .get(req.user.id, game.id, active.cycle_number).c;

  res.json({
    active: {
      challenge_session_id: active.id,
      template_id: active.template_id,
      template_code: active.template_code,
      cycle_number: active.cycle_number,
      random_seed: active.random_seed,
      difficulty: active.difficulty,
      status: active.status,
      config: JSON.parse(active.generated_config_json),
      played_in_cycle: playedInCycle,
      total_templates: totalTemplates,
    },
  });
});

// Draw a fresh randomized, non-repeating challenge (auto-advances cycle when pool exhausted!)
router.post('/:gameKey/new-challenge', requireAuth, (req, res) => {
  const db = getDb();
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game || !game.is_enabled) return res.status(404).json({ error: 'Game not found or disabled.' });

  const diffFilter = ['easy', 'medium', 'hard'].includes(req.body?.difficulty) ? req.body.difficulty : null;
  const forceNew = Boolean(req.body?.force_new);

  if (forceNew) {
    db.prepare(`UPDATE game_challenge_sessions SET status = 'abandoned' WHERE user_id = ? AND game_id = ? AND status = 'active'`).run(
      req.user.id,
      game.id
    );
  }

  // Load eligible templates (optionally filtered by difficulty)
  const pool = diffFilter
    ? db.prepare(`SELECT * FROM game_challenge_templates WHERE game_id = ? AND is_active = 1 AND difficulty = ?`).all(game.id, diffFilter)
    : db.prepare(`SELECT * FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`).all(game.id);

  if (!pool.length) return res.status(404).json({ error: 'No active challenge templates found.' });

  // Determine current cycle for (user, game)
  let currentCycle = db
    .prepare(`SELECT COALESCE(MAX(cycle_number), 1) AS cyc FROM game_challenge_history WHERE user_id = ? AND game_id = ?`)
    .get(req.user.id, game.id).cyc || 1;

  const playedSet = new Set(
    db
      .prepare(`SELECT DISTINCT template_id FROM game_challenge_history WHERE user_id = ? AND game_id = ? AND cycle_number = ?`)
      .all(req.user.id, game.id, currentCycle)
      .map((r) => r.template_id)
  );

  // Filter out templates already played in the current cycle
  let available = pool.filter((t) => !playedSet.has(t.id));

  // If all templates in this difficulty/full pool were exhausted -> start a new shuffled cycle!
  if (available.length === 0) {
    const allCount = db.prepare(`SELECT COUNT(*) AS c FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`).get(game.id).c;
    if (playedSet.size >= allCount || !diffFilter) {
      currentCycle += 1;
      available = [...pool];
    } else {
      // Only this difficulty subset was exhausted; allow fresh-seed repeat from that difficulty
      available = [...pool];
    }
  }

  // Also avoid immediately repeating the very last template if multiple remain
  const lastRow = db
    .prepare(`SELECT template_id FROM game_challenge_sessions WHERE user_id = ? AND game_id = ? ORDER BY id DESC LIMIT 1`)
    .get(req.user.id, game.id);
  if (lastRow && available.length > 1) {
    available = available.filter((t) => t.id !== lastRow.template_id);
  }

  const chosen = available[Math.floor(Math.random() * available.length)];
  const randomSeed = `${chosen.template_code}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
  const config = generateChallengeConfig(chosen, randomSeed);

  const r = db
    .prepare(
      `INSERT INTO game_challenge_sessions (user_id, game_id, template_id, cycle_number, random_seed, generated_config_json, difficulty, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
    )
    .run(req.user.id, game.id, chosen.id, currentCycle, randomSeed, JSON.stringify(config), chosen.difficulty);

  const totalTemplates = db
    .prepare(`SELECT COUNT(*) AS c FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`)
    .get(game.id).c;
  const playedInCycle = db
    .prepare(`SELECT COUNT(DISTINCT template_id) AS c FROM game_challenge_history WHERE user_id = ? AND game_id = ? AND cycle_number = ?`)
    .get(req.user.id, game.id, currentCycle).c;

  res.status(201).json({
    challenge_session_id: r.lastInsertRowid,
    template_id: chosen.id,
    template_code: chosen.template_code,
    cycle_number: currentCycle,
    random_seed: randomSeed,
    difficulty: chosen.difficulty,
    status: 'active',
    config,
    played_in_cycle: playedInCycle,
    total_templates: totalTemplates,
  });
});

// Validate dynamic challenge attempt & persist history + XP
router.post('/:gameKey/submit-challenge', requireAuth, (req, res) => {
  const db = getDb();
  const { challenge_session_id, payload, time_taken_seconds } = req.body || {};
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game) return res.status(404).json({ error: 'Game not found.' });

  const sess = db
    .prepare(`SELECT * FROM game_challenge_sessions WHERE id = ? AND user_id = ? AND game_id = ?`)
    .get(Number(challenge_session_id), req.user.id, game.id);
  if (!sess) return res.status(404).json({ error: 'Challenge session not found.' });

  const config = JSON.parse(sess.generated_config_json);
  const result = validateDynamicChallenge(config, payload);
  if (!result.valid) return res.status(400).json({ error: result.error });

  const elapsed = Math.max(0, Math.min(3600, Math.round(Number(time_taken_seconds) || 0)));

  db.prepare(
    `INSERT INTO game_challenge_attempts (challenge_session_id, user_id, game_id, template_id, payload_json, is_correct, score, accuracy, time_taken_seconds, feedback)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(sess.id, req.user.id, game.id, sess.template_id, JSON.stringify(payload || {}), result.passed ? 1 : 0, result.score, result.accuracy, elapsed, result.feedback);

  let xpEarned = 0;
  const achievements = [];

  if (result.passed && sess.status !== 'completed') {
    const diffMult = sess.difficulty === 'hard' ? 30 : sess.difficulty === 'medium' ? 20 : 12;
    xpEarned = diffMult;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpEarned, req.user.id);

    db.prepare(
      `UPDATE game_challenge_sessions
       SET status = 'completed', score = ?, accuracy = ?, attempts_count = attempts_count + 1,
           time_taken_seconds = time_taken_seconds + ?, completed_at = datetime('now')
       WHERE id = ?`
    ).run(result.score, result.accuracy, elapsed, sess.id);

    db.prepare(
      `INSERT INTO game_challenge_history (user_id, game_id, template_id, cycle_number, random_seed, score, accuracy)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(req.user.id, game.id, sess.template_id, sess.cycle_number, sess.random_seed, result.score, result.accuracy);

    logActivity(
      req.user.id,
      'dynamic_challenge_completed',
      `Cleared ${config.template_code} (${config.title}) in ${game.title} (+${xpEarned} XP)`,
      game.unit_id
    );
    const a1 = tryAwardAchievement(req.user.id, 'FIRST_GAME');
    const a2 = checkXpMilestone(req.user.id);
    if (a1) achievements.push(a1);
    if (a2) achievements.push(a2);
  } else {
    db.prepare(
      `UPDATE game_challenge_sessions SET attempts_count = attempts_count + 1, time_taken_seconds = time_taken_seconds + ? WHERE id = ?`
    ).run(elapsed, sess.id);
  }

  const totalTemplates = db
    .prepare(`SELECT COUNT(*) AS c FROM game_challenge_templates WHERE game_id = ? AND is_active = 1`)
    .get(game.id).c;
  const playedInCycle = db
    .prepare(`SELECT COUNT(DISTINCT template_id) AS c FROM game_challenge_history WHERE user_id = ? AND game_id = ? AND cycle_number = ?`)
    .get(req.user.id, game.id, sess.cycle_number).c;

  res.json({
    ...result,
    xp_earned: xpEarned,
    played_in_cycle: playedInCycle,
    total_templates: totalTemplates,
    cycle_number: sess.cycle_number,
    achievements_earned: achievements,
  });
});

// =============================================================================
// SEQUENTIAL, PERSISTENT, NON-RANDOM GAME PROGRESSION (EXACT RESUME!)
// NOTE: Quantum Games DO NOT contribute to overall course completion %.
// =============================================================================
router.get('/sequential', requireAuth, (req, res) => {
  const db = getDb();
  const isStaff = ['faculty', 'admin'].includes(req.user.role);
  const games = db
    .prepare(
      `SELECT g.*, u.unit_number, u.title AS unit_title
       FROM games g JOIN units u ON u.id = g.unit_id
       ${isStaff ? '' : 'WHERE g.is_enabled = 1'}
       ORDER BY g.id ASC`
    )
    .all();

  const out = games.map((g) => {
    const levels = SEQUENTIAL_LEVELS[g.game_key] || [];
    const st = db
      .prepare(`SELECT * FROM game_progress_state WHERE user_id = ? AND game_id = ?`)
      .get(req.user.id, g.id);
    const completedLevels = st ? JSON.parse(st.completed_levels_json || '[]') : [];
    const currentLevel = st ? st.current_level : 1;
    const totalScore = st ? st.total_score : 0;
    const attemptsCount = st ? st.attempts_count : 0;
    const isCompleted = completedLevels.length >= levels.length && levels.length > 0;
    return {
      ...g,
      is_enabled: Boolean(g.is_enabled),
      total_levels: levels.length,
      levels,
      current_level: Math.min(currentLevel, Math.max(1, levels.length)),
      completed_levels: completedLevels,
      total_score: totalScore,
      attempts_count: attemptsCount,
      has_started: Boolean(st),
      is_completed: isCompleted,
    };
  });

  res.json({ games: out });
});

router.post('/:gameKey/submit-level', requireAuth, (req, res) => {
  const db = getDb();
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game || !game.is_enabled) return res.status(404).json({ error: 'Game not found or disabled.' });

  const levels = SEQUENTIAL_LEVELS[game.game_key] || [];
  const levelNum = Number(req.body?.level);
  const lvl = levels.find((l) => l.level === levelNum);
  if (!lvl) return res.status(404).json({ error: 'Game level not found.' });

  let st = db
    .prepare(`SELECT * FROM game_progress_state WHERE user_id = ? AND game_id = ?`)
    .get(req.user.id, game.id);
  const completed = st ? JSON.parse(st.completed_levels_json || '[]') : [];

  // Enforce sequential unlock: cannot skip ahead to locked levels!
  const unlockedMax = Math.max(1, st ? st.current_level : 1, completed.length + 1);
  if (levelNum > unlockedMax) {
    return res.status(403).json({ error: `Level ${levelNum} is locked. Complete Level ${unlockedMax} first.` });
  }

  const result = validateDynamicChallenge(lvl, req.body?.payload || {});
  if (!result.valid) return res.status(400).json({ error: result.error });

  const alreadyDone = completed.includes(levelNum);
  let nextCompleted = [...completed];
  let addedScore = 0;
  let xpAwarded = 0;

  if (result.passed && !alreadyDone) {
    nextCompleted.push(levelNum);
    nextCompleted.sort((a, b) => a - b);
    addedScore = result.score || 100;
    xpAwarded = lvl.difficulty === 'hard' ? 30 : lvl.difficulty === 'medium' ? 20 : 15;
    db.prepare(`UPDATE users SET xp_points = xp_points + ? WHERE id = ?`).run(xpAwarded, req.user.id);
    logActivity(req.user.id, 'game_level_completed', `Cleared ${game.title} Level ${levelNum}: ${lvl.title}`, game.unit_id);
  }

  const nextLevel = Math.min(levels.length, nextCompleted.length + 1);
  const newTotalScore = (st ? st.total_score : 0) + addedScore;
  const newAttempts = (st ? st.attempts_count : 0) + 1;

  db.prepare(
    `INSERT INTO game_progress_state (user_id, game_id, current_level, completed_levels_json, total_score, attempts_count, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, game_id) DO UPDATE SET
       current_level = excluded.current_level,
       completed_levels_json = excluded.completed_levels_json,
       total_score = excluded.total_score,
       attempts_count = excluded.attempts_count,
       updated_at = datetime('now')`
  ).run(req.user.id, game.id, nextLevel, JSON.stringify(nextCompleted), newTotalScore, newAttempts);

  res.json({
    ...result,
    level: levelNum,
    already_completed: alreadyDone,
    completed_levels: nextCompleted,
    current_level: nextLevel,
    total_score: newTotalScore,
    xp_earned: xpAwarded,
    game_completed: nextCompleted.length >= levels.length,
  });
});

router.post('/:gameKey/reset-level-state', requireAuth, (req, res) => {
  const db = getDb();
  const game = db.prepare(`SELECT * FROM games WHERE game_key = ?`).get(req.params.gameKey);
  if (!game) return res.status(404).json({ error: 'Game not found.' });
  db.prepare(`DELETE FROM game_progress_state WHERE user_id = ? AND game_id = ?`).run(req.user.id, game.id);
  res.json({ ok: true, current_level: 1, completed_levels: [], total_score: 0 });
});

module.exports = router;
