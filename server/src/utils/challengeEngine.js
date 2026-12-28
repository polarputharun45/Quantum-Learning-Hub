// =============================================================================
// Seeded Dynamic Challenge Generator & Authoritative Quantum Math Validator
// Supports all 300+ templates in server/src/data/challengeTemplates.js
// =============================================================================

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
function blochAnglesFromState(psi) {
  const ab = cMul(cConj(psi[0]), psi[1]);
  const x = 2 * ab.re;
  const y = 2 * ab.im;
  const z = Math.max(-1, Math.min(1, cAbs2(psi[0]) - cAbs2(psi[1])));
  const theta = Math.round((Math.acos(z) * 180) / Math.PI);
  let phi = Math.round((Math.atan2(y, x) * 180) / Math.PI);
  if (phi < 0) phi += 360;
  return { theta, phi };
}
function fidelity1Q(a, b) {
  const ip = cAdd(cMul(cConj(a[0]), b[0]), cMul(cConj(a[1]), b[1]));
  return Math.max(0, Math.min(1, cAbs2(ip)));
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

// Deterministic Mulberry32 PRNG keyed from string seed
function createRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function rng() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

// ---------- GENERATE FRESH CONFIG FROM TEMPLATE + SEED ----------
function generateChallengeConfig(template, seedStr) {
  const rng = createRng(seedStr);
  const bc = typeof template.base_config_json === 'string'
    ? JSON.parse(template.base_config_json || '{}')
    : (template.base_config || {});
  const gk = template.generator_key;
  const base = {
    template_code: template.template_code,
    title: template.title,
    category: template.category,
    interaction_type: template.interaction_type,
    difficulty: template.difficulty,
    learning_objective: template.learning_objective,
  };

  // --- BLOCH / PURITY ---
  if (gk === 'bloch_fixed') {
    return { ...base, label: `Align the qubit to ${bc.label} (θ=${bc.theta}°, φ=${bc.phi}°)`, targetTheta: bc.theta, targetPhi: bc.phi, targetKet: bc.label, hint: `Set θ=${bc.theta}° and φ=${bc.phi}° on the 3D Bloch sphere.` };
  }
  if (gk === 'bloch_equator_cardinal') {
    const c = pick(rng, [{ theta: 90, phi: 0, label: '|+⟩' }, { theta: 90, phi: 180, label: '|-⟩' }, { theta: 90, phi: 90, label: '|+i⟩' }, { theta: 90, phi: 270, label: '|-i⟩' }]);
    return { ...base, label: `Navigate to equatorial state ${c.label}`, targetTheta: c.theta, targetPhi: c.phi, targetKet: c.label, hint: 'Equal superpositions always lie on the equator (θ=90°).' };
  }
  if (gk === 'bloch_random_angle') {
    const theta = randInt(rng, bc.minT || 25, bc.maxT || 155);
    const phi = pick(rng, [0, 30, 45, 60, 90, 120, 135, 150, 180, 225, 270, 315]);
    return { ...base, label: `Steer qubit to target state (θ=${theta}°, φ=${phi}°)`, targetTheta: theta, targetPhi: phi, targetKet: `θ=${theta}°, φ=${phi}°`, hint: `Use the θ and φ sliders or pulse gates to match fidelity ≥ 96%.` };
  }
  if (gk === 'bloch_antipodal') {
    const start = pick(rng, [{ t: 30, p: 0, name: 'θ=30°,φ=0°' }, { t: 60, p: 90, name: 'θ=60°,φ=90°' }, { t: 90, p: 45, name: 'θ=90°,φ=45°' }, { t: 45, p: 180, name: 'θ=45°,φ=180°' }]);
    const targetTheta = 180 - start.t;
    const targetPhi = (start.p + 180) % 360;
    return { ...base, label: `Move to the state ORTHOGONAL to (${start.name})`, targetTheta, targetPhi, targetKet: `Antipodal (θ=${targetTheta}°, φ=${targetPhi}°)`, hint: 'Orthogonal states sit 180° opposite: θ′=180°−θ, φ′=(φ+180°) mod 360°.' };
  }
  if (gk === 'bloch_prob_target') {
    const p0 = pick(rng, [25, 50, 75, 85, 15]);
    const theta = Math.round((2 * Math.acos(Math.sqrt(p0 / 100)) * 180) / Math.PI);
    return { ...base, label: `Tune polar angle θ so P(|0⟩) = ${p0}%`, targetTheta: theta, targetPhi: 0, targetKet: `P(0)=${p0}%`, hint: 'Solve cos²(θ/2) = P(|0⟩).' };
  }
  if (gk === 'bloch_phi_target') {
    const phi = pick(rng, [45, 60, 120, 135, 210, 225, 300, 315]);
    return { ...base, label: `Keep on equator (θ=90°) and set relative phase φ = ${phi}°`, targetTheta: 90, targetPhi: phi, targetKet: `(|0⟩+e^{i${phi}°}|1⟩)/√2`, hint: 'φ controls longitude around the equator.' };
  }
  if (gk === 'bloch_half_angle') {
    const alpha = pick(rng, [15, 30, 45, 60, 75]);
    return { ...base, label: `Prepare cos(${alpha}°)|0⟩ + sin(${alpha}°)|1⟩`, targetTheta: alpha * 2, targetPhi: 0, targetKet: `θ=${alpha * 2}°`, hint: 'Remember Bloch parameter uses θ/2, so θ = 2α!' };
  }
  if (gk === 'bloch_t_phase') {
    const phi = pick(rng, [45, 135, 225, 315]);
    return { ...base, label: `Position qubit at T-axis phase φ = ${phi}° (equator)`, targetTheta: 90, targetPhi: phi, targetKet: `φ=${phi}°`, hint: 'Try H then T/S/Z pulses or adjust φ directly.' };
  }
  if (gk === 'q1_pauli_target') {
    const start = pick(rng, [{ t: 60, p: 45 }, { t: 90, p: 0 }, { t: 45, p: 90 }, { t: 120, p: 0 }]);
    const out = blochAnglesFromState(matVec(GATES[bc.gate], stateFromBloch(start.t, start.p)));
    return { ...base, label: `Apply Pauli-${bc.gate} to (θ=${start.t}°, φ=${start.p}°): steer to output`, targetTheta: out.theta, targetPhi: out.phi, targetKet: `${bc.gate}|ψ⟩`, hint: `Pauli-${bc.gate} rotates the Bloch vector by 180° about the ${bc.gate} axis.` };
  }
  if (gk === 'q1_double_h') {
    const start = pick(rng, [{ t: 40, p: 30 }, { t: 90, p: 90 }, { t: 120, p: 180 }]);
    return { ...base, label: `Apply H² to (θ=${start.t}°, φ=${start.p}°): align to final state`, targetTheta: start.t, targetPhi: start.p, targetKet: `H²|ψ⟩=|ψ⟩`, hint: 'Hadamard is self-inverse: H² = I!' };
  }
  if (gk === 'q1_purity_slider') {
    const r = pick(rng, [0.0, 0.4, 0.6, 0.8, 1.0]);
    const targetPurity = Number(((1 + r * r) / 2).toFixed(3));
    return { ...base, label: `Adjust Bloch radius r so Purity Tr(ρ²) = ${targetPurity}`, targetRadius: r, targetPurity, hint: 'Tr(ρ²) = (1 + r²)/2. Solve for r = √(2·purity − 1).' };
  }

  // --- MEASUREMENT (Unit 2) ---
  if (gk === 'mc_state_basis') {
    return { ...base, label: `Predict P(0) in the ${bc.basis}-basis (θ=${bc.theta}°, φ=${bc.phi}°)`, stateTheta: bc.theta, statePhi: bc.phi, basis: bc.basis, hint: 'Recall Born rule: P(b₀) = |⟨b₀|ψ⟩|².' };
  }
  if (gk === 'mc_random_z' || gk === 'mc_random_z_north' || gk === 'mc_random_z_south' || gk === 'mc_random_tail') {
    const theta = gk === 'mc_random_z_north' ? randInt(rng, 25, 75) : gk === 'mc_random_z_south' ? randInt(rng, 105, 155) : gk === 'mc_random_tail' ? pick(rng, [20, 30, 150, 160]) : pick(rng, [30, 45, 60, 120, 135, 150]);
    const phi = pick(rng, [0, 45, 90, 180]);
    return { ...base, label: `Z-Basis Born Forecast for θ=${theta}°, φ=${phi}°`, stateTheta: theta, statePhi: phi, basis: 'Z', hint: 'P(|0⟩) = cos²(θ/2). Phase φ does not affect Z-basis odds!' };
  }
  if (gk === 'mc_phase_invariant') {
    const theta = pick(rng, [60, 90, 120]);
    const phi = pick(rng, [45, 90, 135, 225, 270]);
    return { ...base, label: `Does φ=${phi}° change P(|0⟩) in Z? Predict P(|0⟩) for θ=${theta}°`, stateTheta: theta, statePhi: phi, basis: 'Z', hint: '|e^{iφ}|² = 1, so Z-basis probability depends ONLY on θ.' };
  }
  if (gk === 'mc_eigenstate') {
    const theta = pick(rng, [0, 180]);
    return { ...base, label: `Predict P(|0⟩) for basis eigenstate |${theta === 0 ? '0' : '1'}⟩`, stateTheta: theta, statePhi: 0, basis: 'Z', hint: 'Eigenstates produce deterministic outcomes (0% or 100%).' };
  }
  if (gk === 'mc_random_x') {
    const phi = pick(rng, [0, 60, 90, 120, 180]);
    return { ...base, label: `X-Basis Forecast: equatorial state φ=${phi}° (θ=90°)`, stateTheta: 90, statePhi: phi, basis: 'X', hint: 'P(|+⟩) = (1 + cos φ)/2.' };
  }
  if (gk === 'mc_random_y') {
    const phi = pick(rng, [0, 30, 90, 150, 270]);
    return { ...base, label: `Y-Basis Forecast: equatorial state φ=${phi}° (θ=90°)`, stateTheta: 90, statePhi: phi, basis: 'Y', hint: 'P(|+i⟩) = (1 + sin φ)/2.' };
  }
  if (gk === 'mc_random_full') {
    const theta = pick(rng, [60, 90, 120]);
    const phi = pick(rng, [0, 90, 180, 270]);
    const basis = pick(rng, ['Z', 'X', 'Y']);
    return { ...base, label: `Measure (θ=${theta}°, φ=${phi}°) in the ${basis}-basis`, stateTheta: theta, statePhi: phi, basis, hint: `Compute Born probability along Pauli-${basis}.` };
  }

  // --- CIRCUIT 1Q & REVERSIBLE 3Q (Unit 3) ---
  if (gk === 'ga_target') {
    return { ...base, mode: '1q', label: `Transform |${bc.start}⟩ → ${bc.ket}`, start: bc.start, targetTheta: bc.theta, targetPhi: bc.phi, targetKet: bc.ket, maxGates: bc.maxGates || 3, hint: `Build a sequence using H, X, Y, Z, S, T (target fidelity ≥ 98%).` };
  }
  if (gk === 'ga_toffoli_and') {
    return { ...base, mode: 'toffoli', label: 'Toffoli AND Mode: toggle inputs so output is |111⟩', startBits: [1, 0, 0], targetBits: [1, 1, 1], hint: 'Set both controls a=1, b=1 with target c=0.' };
  }
  if (gk === 'ga_toffoli_nand') {
    return { ...base, mode: 'toffoli', label: 'Toffoli NAND Mode: produce |110⟩ (c=1 flips to 0)', startBits: [0, 1, 1], targetBits: [1, 1, 0], hint: 'Set a=1, b=1, c=1.' };
  }
  if (gk === 'ga_toffoli_not') {
    return { ...base, mode: 'toffoli', label: 'Toffoli NOT Mode: flip c=0 to c=1 keeping controls ON', startBits: [1, 1, 0], targetBits: [1, 1, 1], hint: 'Keep a=1 and b=1.' };
  }
  if (gk === 'ga_fredkin_swap') {
    return { ...base, mode: 'fredkin', label: 'Fredkin Swap: output |110⟩ using CSWAP', startBits: [0, 0, 1], targetBits: [1, 1, 0], hint: 'Enable control a=1 with b=0, c=1 so they swap.' };
  }
  if (gk === 'ga_fredkin_pass') {
    return { ...base, mode: 'fredkin', label: 'Fredkin Pass-Through: output |001⟩ unchanged', startBits: [1, 0, 1], targetBits: [0, 0, 1], hint: 'Set control a=0 so b and c pass through unswapped.' };
  }

  // --- ENTANGLEMENT (Unit 4) ---
  if (gk === 'ea_bell_phi_plus') {
    return { ...base, mode: 'bell', label: 'Synthesize |Φ+⟩ = (|00⟩+|11⟩)/√2 from |00⟩', requiredGates: ['H', 'CNOT'], hint: 'Apply H on Qubit A, then CNOT(A → B).' };
  }
  if (gk === 'ea_sep_plus') {
    return { ...base, mode: 'separability', label: 'Classify (|00⟩+|01⟩+|10⟩+|11⟩)/2', stateLatex: '\\frac{1}{2}(|00\\rangle+|01\\rangle+|10\\rangle+|11\\rangle)', expected: 'separable', hint: 'Compute det = (0.5)(0.5)−(0.5)(0.5) = 0.' };
  }
  if (gk === 'ea_sep_random') {
    const a = pick(rng, [0.6, 0.8]);
    const b = Number(Math.sqrt(1 - a * a).toFixed(2));
    return { ...base, mode: 'separability', label: `Classify |ψ⟩ = ${a}|00⟩ + ${b}|01⟩`, stateLatex: `${a}|00\\rangle + ${b}|01\\rangle`, expected: 'separable', hint: 'Notice c10 = c11 = 0, so det = 0 (factorizes as |0⟩⊗(...)).' };
  }
  if (gk === 'ea_ent_random') {
    const c00 = pick(rng, [0.5, 0.6, 0.707, 0.8]);
    const c11 = Number(Math.sqrt(1 - c00 * c00).toFixed(3));
    return { ...base, mode: 'separability', label: `Classify ${c00}|00⟩ + ${c11}|11⟩`, stateLatex: `${c00}|00\\rangle + ${c11}|11\\rangle`, expected: 'entangled', hint: `det = ${c00}·${c11} − 0 ≠ 0!` };
  }
  if (gk === 'ea_chsh_target') {
    return { ...base, mode: 'chsh', label: `Violate Classical Bound: reach S ≥ ${bc.targetS}`, targetS: bc.targetS, hint: 'Optimal angle b is 45° or 135° (where S = 2√2 ≈ 2.8284).' };
  }

  // --- ALGORITHMS (Unit 5) ---
  if (gk === 'aq_dj') {
    const ot = bc.oracleType || pick(rng, ['balanced', 'constant']);
    return { ...base, mode: 'dj', label: 'Identify Black-Box Deutsch-Jozsa Oracle (1 Query)', oracleType: ot, hint: 'Run 1 query: P(|000⟩)=100% → Constant, P(|000⟩)=0% → Balanced.' };
  }
  if (gk === 'aq_bv_random' || gk === 'aq_bv_heavy') {
    const pool = gk === 'aq_bv_heavy' ? ['110', '101', '011', '111'] : ['001', '010', '011', '100', '101', '110', '111'];
    const secret = pick(rng, pool);
    return { ...base, mode: 'bv', label: 'Recover Hidden 3-Bit String s in 1 Quantum Query', secret, hint: 'Click "Query Phase Oracle" and read the state peaking at 100%.' };
  }
  if (gk === 'aq_grover') {
    const target = randInt(rng, 0, 7);
    return { ...base, mode: 'grover', label: `Amplify Hidden Target |${target.toString(2).padStart(3, '0')}⟩ (N=8) to ≥ 90%`, n: 3, target, optimalK: 2, hint: 'Optimal Grover count is ⌊(π/4)√8⌋ = 2 iterations.' };
  }

  // --- STRUCTURED QUANTUM CHOICE & NUMERIC GENERATORS (All genuinely distinct!) ---
  return buildConceptChallenge(base, gk, rng, bc);
}

function buildConceptChallenge(base, gk, rng, bc = {}) {
  const mkChoice = (prompt, options, answer, explanation, latex = '') => ({
    ...base,
    interaction_type: 'choice',
    prompt,
    options,
    answer,
    explanation,
    latex,
    hint: explanation.slice(0, 80),
  });
  const mkNum = (prompt, answer, tolerance, explanation, latex = '') => ({
    ...base,
    interaction_type: 'numeric',
    prompt,
    answer: Number(answer),
    tolerance,
    explanation,
    latex,
    hint: 'Enter a numeric value rounded to 2–3 decimals.',
  });

  const n = randInt(rng, 2, 6);
  const theta = pick(rng, [30, 60, 90, 120, 150]);
  const r = pick(rng, [0.2, 0.4, 0.5, 0.6, 0.8]);

  switch (gk) {
    // Unit 1
    case 'q1_identify_from_angles': {
      const s = pick(rng, [{ t: 0, p: 0, a: '|0⟩' }, { t: 180, p: 0, a: '|1⟩' }, { t: 90, p: 0, a: '|+⟩' }, { t: 90, p: 180, a: '|-⟩' }, { t: 90, p: 90, a: '|+i⟩' }]);
      return mkChoice(`Which qubit state corresponds to Bloch angles (θ=${s.t}°, φ=${s.p}°)?`, ['|0⟩', '|1⟩', '|+⟩', '|-⟩', '|+i⟩'].slice(0, 4).includes(s.a) ? ['|0⟩', '|1⟩', '|+⟩', '|-⟩'] : ['|+⟩', '|-⟩', '|+i⟩', '|-i⟩'], s.a, `At θ=${s.t}°, φ=${s.p}°, the Bloch vector represents ${s.a}.`);
    }
    case 'q1_identify_from_xyz': {
      const s = pick(rng, [{ xyz: '(1, 0, 0)', a: '|+⟩' }, { xyz: '(−1, 0, 0)', a: '|-⟩' }, { xyz: '(0, 1, 0)', a: '|+i⟩' }, { xyz: '(0, 0, −1)', a: '|1⟩' }]);
      return mkChoice(`Which state lies at Cartesian Bloch coordinates ${s.xyz}?`, ['|+⟩', '|-⟩', '|+i⟩', '|1⟩'], s.a, `Coordinate ${s.xyz} maps directly to ${s.a}.`);
    }
    case 'q1_global_phase':
      return mkChoice('Which state is physically IDENTICAL to |+⟩ up to unobservable global phase?', ['|-⟩', '−|+⟩', '|+i⟩', '|-i⟩'], '−|+⟩', 'Multiplying the entire vector by −1 = e^{iπ} changes no observable probability.');
    case 'q1_rz_sign': {
      const rz = pick(rng, [-0.7, -0.4, 0.3, 0.8]);
      const ans = rz > 0 ? 'P(|0⟩) > P(|1⟩)' : 'P(|1⟩) > P(|0⟩)';
      return mkChoice(`A qubit has Bloch z-coordinate r_z = ${rz}. Which inequality holds?`, ['P(|0⟩) > P(|1⟩)', 'P(|1⟩) > P(|0⟩)', 'P(|0⟩) = P(|1⟩)', 'Cannot be determined'], ans, `Since P(0) = (1+r_z)/2, r_z=${rz} gives ${ans}.`);
    }
    case 'q1_orthogonal_partner':
      return mkChoice('Which state is strictly orthogonal to |+i⟩ = (|0⟩ + i|1⟩)/√2?', ['|+⟩', '|-⟩', '|-i⟩', '|0⟩'], '|-i⟩', '⟨+i|-i⟩ = (1 + (-i)(-i))/2 = (1−1)/2 = 0.');
    case 'q1_ket_to_bra':
      return mkChoice('What is the dual bra ⟨ψ| for |ψ⟩ = (3|0⟩ − 4i|1⟩)/5?', ['(3⟨0| − 4i⟨1|)/5', '(3⟨0| + 4i⟨1|)/5', '(−4i⟨0| + 3⟨1|)/5', '(−3⟨0| + 4i⟨1|)/5'], '(3⟨0| + 4i⟨1|)/5', 'Conjugate transpose flips −4i to +4i.');
    case 'q1_inner_product': {
      const pair = pick(rng, [{ l: '⟨0|0⟩', a: 1 }, { l: '⟨0|1⟩', a: 0 }, { l: '⟨+|−⟩', a: 0 }, { l: '⟨0|+⟩', a: 0.707 }]);
      return mkNum(`Evaluate the inner product magnitude ${pair.l} (3 decimals).`, pair.a, 0.02, `${pair.l} = ${pair.a}.`);
    }
    case 'q1_outer_product':
      return mkNum('In the 2×2 matrix for |0⟩⟨1|, what is the value of row 0, col 1?', 1, 0.01, '|0⟩⟨1| = [[0, 1], [0, 0]].');
    case 'q1_hilbert_dim':
      return mkNum(`What is the Hilbert space dimension dim(H_${n}) for an ${n}-qubit register?`, 2 ** n, 0.01, `dim = 2^${n} = ${2 ** n}.`, `\\dim(\\mathcal{H}_n)=2^n`);
    case 'q1_completeness':
      return mkChoice('Which pair forms a valid resolution of identity |e₁⟩⟨e₁| + |e₂⟩⟨e₂| = I?', ['{|0⟩, |+⟩}', '{|+⟩, |-⟩}', '{|0⟩, |+i⟩}', '{|+⟩, |+i⟩}'], '{|+⟩, |-⟩}', 'Only orthonormal bases satisfy completeness; |+⟩ and |-⟩ are orthogonal.');
    case 'q1_norm_calc': {
      const p = pick(rng, [{ a: 3, b: 4, n: 5 }, { a: 6, b: 8, n: 10 }, { a: 5, b: 12, n: 13 }]);
      return mkNum(`Compute the Euclidean norm ||v|| of unnormalized vector v = (${p.a}, ${p.b}i)^T.`, p.n, 0.02, `√(${p.a}²+${p.b}²) = ${p.n}.`);
    }
    case 'q1_missing_amp': {
      const a = pick(rng, [0.6, 0.8]);
      const b = Number(Math.sqrt(1 - a * a).toFixed(2));
      return mkNum(`A normalized qubit has |α| = ${a}. What is |β|?`, b, 0.02, `|β| = √(1−${a}²) = ${b}.`);
    }
    case 'q1_complex_mod2': {
      const x = pick(rng, [0.3, 0.4, 0.6]);
      const y = pick(rng, [0.4, 0.5]);
      return mkNum(`Compute squared magnitude |${x} + ${y}i|².`, Number((x * x + y * y).toFixed(3)), 0.01, `${x}² + ${y}² = ${(x * x + y * y).toFixed(3)}.`);
    }
    case 'q1_p1_from_theta': {
      const p1 = Number((Math.sin((theta * Math.PI) / 360) ** 2).toFixed(3));
      return mkNum(`Compute P(|1⟩) = sin²(θ/2) for θ = ${theta}°.`, p1, 0.02, `sin²(${theta / 2}°) = ${p1}.`);
    }
    case 'q1_overlap_prob':
      return mkNum('What is the transition probability |⟨0|+⟩|²?', 0.5, 0.01, '|1/√2|² = 0.5.');
    case 'q1_pure_or_mixed': {
      const pur = pick(rng, [1.0, 0.72, 0.5, 0.85]);
      return mkChoice(`A state has purity Tr(ρ²) = ${pur}. Classify it:`, ['Pure', 'Mixed'], pur === 1.0 ? 'Pure' : 'Mixed', 'Pure iff Tr(ρ²) = 1; strictly less means mixed.');
    }
    case 'q1_purity_from_r':
      return mkNum(`Compute purity Tr(ρ²) = (1 + r²)/2 for Bloch vector length r = ${r}.`, Number(((1 + r * r) / 2).toFixed(3)), 0.015, `(1 + ${r}²)/2 = ${((1 + r * r) / 2).toFixed(3)}.`);
    case 'q1_min_purity': {
      const d = pick(rng, [2, 4, 8]);
      return mkNum(`What is the minimum possible purity Tr(ρ²) for a ${d}-dimensional state?`, Number((1 / d).toFixed(3)), 0.01, `Minimum purity is 1/d = 1/${d} = ${(1 / d).toFixed(3)}.`);
    }
    case 'q1_coherence_distinguish':
      return mkChoice('What distinguishes |+⟩⟨+| from the maximally mixed state I/2?', ['Diagonal entries', 'Off-diagonal coherence terms (0.5)', 'Trace', 'Dimension'], 'Off-diagonal coherence terms (0.5)', 'Both have 0.5 on the diagonal, but |+⟩⟨+| has 0.5 off-diagonal.');
    case 'q1_rho_diag': {
      const p0 = pick(rng, [0.25, 0.35, 0.7, 0.82]);
      return mkNum(`A valid qubit density matrix has ρ00 = ${p0}. Find ρ11.`, Number((1 - p0).toFixed(2)), 0.01, 'Tr(ρ) = ρ00 + ρ11 = 1.');
    }
    case 'q1_rho_offdiag':
      return mkNum('For pure state |ψ⟩ = 0.6|0⟩ + 0.8|1⟩, compute |ρ01| = |αβ*|.', 0.48, 0.01, '0.6 × 0.8 = 0.48.');
    case 'q1_ensemble_rho00': {
      const p = pick(rng, [0.2, 0.4, 0.6, 0.8]);
      const ans = Number((p * 1 + (1 - p) * 0.5).toFixed(2));
      return mkNum(`For mixture ${p}|0⟩⟨0| + ${(1 - p).toFixed(1)}|+⟩⟨+|, find ρ00.`, ans, 0.02, `${p}(1) + ${(1 - p).toFixed(1)}(0.5) = ${ans}.`);
    }
    case 'q1_trace_rho_z': {
      const p0 = pick(rng, [0.75, 0.2, 0.9, 0.5]);
      return mkNum(`Given ρ = diag(${p0}, ${(1 - p0).toFixed(2)}), compute ⟨Z⟩ = Tr(ρZ).`, Number((2 * p0 - 1).toFixed(2)), 0.02, `ρ00 − ρ11 = ${(2 * p0 - 1).toFixed(2)}.`);
    }
    case 'q1_invalid_rho':
      return mkChoice('Which diagonal matrix CANNOT be a valid density matrix?', ['diag(0.5, 0.5)', 'diag(1.2, −0.2)', 'diag(1, 0)', 'diag(0.8, 0.2)'], 'diag(1.2, −0.2)', 'Density matrices must be positive semidefinite (no negative eigenvalues).');
    case 'q1_pauli_product': {
      const pr = pick(rng, [{ q: 'X·Y', a: 'iZ' }, { q: 'Y·Z', a: 'iX' }, { q: 'Z·X', a: 'iY' }]);
      return mkChoice(`Evaluate the Pauli matrix product ${pr.q}:`, ['iX', 'iY', 'iZ', 'I'], pr.a, `Cyclic Pauli algebra gives ${pr.q} = ${pr.a}.`);
    }
    case 'q1_pauli_square':
      return mkChoice('What does applying Pauli-Y twice (Y²) equal?', ['−I', 'I', 'Y', 'Z'], 'I', 'Every Pauli matrix is unitary & Hermitian, so σ² = I.');
    case 'q1_hadamard_conj': {
      const c = pick(rng, [{ q: 'HXH', a: 'Z' }, { q: 'HZH', a: 'X' }]);
      return mkChoice(`Which single gate equals ${c.q}?`, ['I', 'X', 'Y', 'Z'], c.a, 'Hadamard exchanges the X and Z bases.');
    }
    case 'q1_unitary_pick':
      return mkChoice('Which matrix is unitary (U†U = I)?', ['[[1,1],[0,1]]', '[[1,0],[0,i]]', '[[2,0],[0,2]]', '[[1,0],[0,0]]'], '[[1,0],[0,i]]', 'S = diag(1,i) satisfies S†S = I.');
    case 'q1_norm_preserved':
      return mkNum('If ||ψ|| = 1 and U is unitary, what is ||Uψ||²?', 1, 0.01, 'Unitaries preserve inner products and norms strictly.');
    case 'q1_unitary_eig_mag':
      return mkNum('For any eigenvalue λ of a unitary matrix, what is |λ|?', 1, 0.01, 'All eigenvalues of unitary matrices lie on the unit circle.');
    case 'q1_inner_preserved':
      return mkChoice('If ⟨φ|ψ⟩ = 0.5, what is ⟨Uφ|Uψ⟩ for any unitary U?', ['0.25', '0.5', '1.0', '0'], '0.5', '⟨Uφ|Uψ⟩ = ⟨φ|U†U|ψ⟩ = ⟨φ|ψ⟩ = 0.5.');
    case 'q1_partial_trace_purity':
      return mkNum('What is the reduced-state purity Tr(ρ_A²) of half a Bell pair?', 0.5, 0.01, 'ρ_A = I/2 has purity Tr((I/2)²) = 0.5.');

    // Unit 2
    case 'mc_best_basis':
      return mkChoice('Which Pauli basis yields a 100% deterministic outcome when measuring |+⟩?', ['Z', 'X', 'Y', 'None'], 'X', '|+⟩ is the +1 eigenstate of Pauli-X.');
    case 'mc_distinguish_basis':
      return mkChoice(`Which basis perfectly distinguishes the ${bc.pair} eigenstates?`, ['Z', 'X', 'Y'], bc.pair, `Orthogonal eigenstates of ${bc.pair} are 100% separable in the ${bc.pair} basis.`);
    case 'mc_mub_prob':
      return mkNum('Measuring |+⟩ in the Z basis gives P(|0⟩) = ?', 0.5, 0.01, 'X and Z are mutually unbiased bases: overlap squared = 0.5.');
    case 'mc_helstrom_angle':
      return mkNum('For |0⟩ and |+⟩ (45° apart in Hilbert space), Helstrom optimal probability is (1+1/√2)/2 ≈ ?', 0.854, 0.02, '(1 + √(1 − 0.5))/2 ≈ 0.8536.');
    case 'mc_exp_z': {
      const p0 = pick(rng, [0.8, 0.25, 0.65, 0.9]);
      return mkNum(`If P(0)=${p0} and P(1)=${(1 - p0).toFixed(2)}, compute ⟨Z⟩.`, Number((2 * p0 - 1).toFixed(2)), 0.02, `⟨Z⟩ = P(0)−P(1) = ${(2 * p0 - 1).toFixed(2)}.`);
    }
    case 'mc_var_z': {
      const ez = pick(rng, [0, 0.6, 0.8]);
      return mkNum(`Given ⟨Z⟩ = ${ez}, compute variance (ΔZ)² = 1 − ⟨Z⟩².`, Number((1 - ez * ez).toFixed(2)), 0.02, `1 − ${ez}² = ${(1 - ez * ez).toFixed(2)}.`);
    }
    case 'mc_repeat_z':
      return mkChoice('You measured Z on |+⟩ and got |1⟩. Measuring Z immediately again yields:', ['50% |0⟩, 50% |1⟩', '100% |1⟩', '100% |0⟩', 'Unpredictable'], '100% |1⟩', 'Projective measurements are repeatable: the state collapsed to |1⟩.');
    case 'mc_exp_x': {
      const phi = pick(rng, [0, 60, 120, 180]);
      const ans = Number(Math.cos((phi * Math.PI) / 180).toFixed(2));
      return mkNum(`Compute ⟨X⟩ = cos φ on the equator for φ = ${phi}°.`, ans, 0.02, `cos(${phi}°) = ${ans}.`);
    }
    case 'mc_exp_y': {
      const phi = pick(rng, [0, 30, 90, 150, 270]);
      const ans = Number(Math.sin((phi * Math.PI) / 180).toFixed(2));
      return mkNum(`Compute ⟨Y⟩ = sin φ on the equator for φ = ${phi}°.`, ans, 0.02, `sin(${phi}°) = ${ans}.`);
    }
    case 'mc_pauli_eig':
      return mkChoice('What are the eigenvalues of any Pauli observable (X, Y, or Z)?', ['{0, 1}', '{+1, −1}', '{+i, −i}', '{0, 2}'], '{+1, −1}', 'Because σ² = I, eigenvalues obey λ² = 1.');
    case 'mc_eig_state_match':
      return mkChoice('Which state is the −1 eigenstate of Pauli-X?', ['|0⟩', '|1⟩', '|+⟩', '|-⟩'], '|-⟩', 'X|-⟩ = −1|-⟩.');
    case 'mc_hermitian_pick':
      return mkChoice('Which 2×2 matrix is Hermitian (A† = A)?', ['[[0,1],[−1,0]]', '[[0,−i],[i,0]]', '[[1,i],[0,1]]', '[[1,0],[0,i]]'], '[[0,−i],[i,0]]', 'Pauli-Y satisfies Y† = Y.');
    case 'mc_trace_eig': {
      const tr = randInt(rng, 2, 10);
      const l1 = randInt(rng, -2, 3);
      return mkNum(`A 2×2 observable has Tr(A) = ${tr} and eigenvalue λ₁ = ${l1}. Find λ₂.`, tr - l1, 0.01, `λ₁+λ₂ = Tr(A) ⇒ λ₂ = ${tr - l1}.`);
    }
    case 'mc_eig_orth':
      return mkChoice('Two eigenvectors of a Hermitian operator with distinct eigenvalues have inner product:', ['0', '1', '−1', 'Depends on basis'], '0', 'Spectral Theorem guarantees distinct eigenspaces are orthogonal.');
    case 'mc_pvm_idemp':
      return mkChoice('Which property MUST hold for every PVM projector P_m?', ['P_m² = P_m', 'P_m² = I', 'Tr(P_m) = 0', 'P_m = −P_m†'], 'P_m² = P_m', 'Projectors are Hermitian and idempotent.');
    case 'mc_pvm_complete':
      return mkChoice('Given P_+ = |+⟩⟨+|, which projector completes the 1-qubit PVM?', ['|0⟩⟨0|', '|1⟩⟨1|', '|-⟩⟨-|', '|+i⟩⟨+i|'], '|-⟩⟨-|', 'P_+ + P_- = I.');
    case 'mc_pvm_collapse':
      return mkChoice('Measuring Z on (|0⟩+|1⟩)/√2 and observing +1 leaves the state in:', ['|0⟩', '|1⟩', '|+⟩', '|-⟩'], '|0⟩', 'Collapse projects onto the +1 eigenstate |0⟩.');
    case 'mc_parity_prob':
      return mkNum('For Bell state |Φ+⟩, what is P(even parity: 00 or 11)?', 1, 0.01, '|Φ+⟩ is purely a superposition of |00⟩ and |11⟩.');
    case 'mc_seq_zxz':
      return mkNum('Starting from |0⟩, measure Z, then X, then Z. What is P(final Z = 0)?', 0.5, 0.01, 'Measuring X erases Z memory, yielding 50/50 on the next Z measurement.');
    case 'mc_povm_def':
      return mkChoice('Which condition is required for a POVM {E_m} but NOT orthogonality?', ['E_m² = E_m', 'E_m ⪰ 0 and ΣE_m = I', 'Tr(E_m) = 1', 'E_m is unitary'], 'E_m ⪰ 0 and ΣE_m = I', 'POVMs relax orthogonality & idempotence.');
    case 'mc_trine_coeff':
      return mkNum('For the symmetric 3-outcome trine POVM in C², what is the scale factor c = 2/3 (3 decimals)?', 0.667, 0.02, 'Σ (2/3)|ψ_k⟩⟨ψ_k| = I for 120° states.');
    case 'mc_povm_prob':
      return mkNum('If E_m = 0.4·I and ρ is any valid density matrix, compute p(m) = Tr(E_m ρ).', 0.4, 0.01, 'Tr(0.4 I ρ) = 0.4 Tr(ρ) = 0.4.');
    case 'mc_povm_count':
      return mkChoice('Can a valid 1-qubit POVM (dim = 2) have 4 outcomes?', ['No, max is 2', 'Yes, POVMs can exceed dim(H)', 'Only for mixed states', 'Only on hardware'], 'Yes, POVMs can exceed dim(H)', 'E.g., SIC-POVM has 4 outcomes in C².');
    case 'mc_usd_min_inc': {
      const ov = pick(rng, [0.5, 0.707, 0.8]);
      return mkNum(`For equal-prior states with |⟨ψ₀|ψ₁⟩| = ${ov}, what is minimum inconclusive probability?`, ov, 0.01, 'IDP bound: p_inc ≥ |⟨ψ₀|ψ₁⟩|.');
    }
    case 'mc_cloning_check': {
      const ov = pick(rng, [0, 0.5, 0.707, 1]);
      return mkChoice(`Can two states with ⟨ψ|φ⟩ = ${ov} be cloned by one unitary?`, ['Yes', 'No'], ov === 0 || ov === 1 ? 'Yes' : 'No', 'No-cloning allows joint cloning iff ⟨ψ|φ⟩ ∈ {0,1}.');
    }
    case 'mc_helstrom_calc': {
      const ov = pick(rng, [0.6, 0.8, 0.707]);
      const p = Number(((1 + Math.sqrt(Math.max(0, 1 - ov * ov))) / 2).toFixed(3));
      return mkNum(`Compute Helstrom bound for equal-prior states with overlap |⟨ψ₀|ψ₁⟩| = ${ov}.`, p, 0.02, `(1+√(1−${ov}²))/2 = ${p}.`);
    }
    case 'mc_cnot_noclone':
      return mkChoice('What does CNOT(|+⟩ ⊗ |0⟩) actually produce?', ['|+⟩ ⊗ |+⟩ (cloned)', '(|00⟩+|11⟩)/√2 (entangled!)', '|00⟩', '|11⟩'], '(|00⟩+|11⟩)/√2 (entangled!)', 'Linearity entangles rather than cloning.');
    case 'mc_orth_rate':
      return mkNum('What is the maximum success probability to distinguish orthogonal states |0⟩ and |1⟩?', 1, 0.01, 'Orthogonal states are 100% distinguishable.');
    case 'mc_error_floor': {
      const ov = pick(rng, [0.6, 0.8]);
      const err = Number((1 - (1 + Math.sqrt(1 - ov * ov)) / 2).toFixed(3));
      return mkNum(`Compute minimum error rate 1 − p_Helstrom for overlap ${ov}.`, err, 0.02, `Error floor = ${err}.`);
    }
    case 'mc_expected_count': {
      const N = pick(rng, [200, 400, 1000]);
      const p = pick(rng, [0.25, 0.6, 0.75]);
      return mkNum(`In N=${N} shots with P(0)=${p}, what is expected count E[N₀]?`, N * p, 1, `N·p = ${N * p}.`);
    }
    case 'mc_shot_std': {
      const N = 1000;
      return mkNum('For N=1000 shots of |+⟩ (p=0.5), compute shot-noise σ = √(Np(1−p)).', Number(Math.sqrt(250).toFixed(2)), 0.5, '√250 ≈ 15.81.');
    }
    case 'mc_shot_scaling':
      return mkNum('To cut shot-noise error in half (scaling 1/√N), multiply N by what factor?', 4, 0.01, '1/√4 = 1/2.');
    case 'mc_tomo_rho00': {
      const ez = pick(rng, [-0.6, 0.2, 0.4, 0.8]);
      return mkNum(`Tomography measured ⟨Z⟩ = ${ez}. Reconstruct ρ00 = (1+⟨Z⟩)/2.`, Number(((1 + ez) / 2).toFixed(2)), 0.02, `(1+${ez})/2 = ${(1 + ez) / 2}.`);
    }

    // Unit 3
    case 'ga_hh_cancel':
      return mkChoice('What is the effect of applying H followed immediately by H?', ['Acts as X', 'Acts as Z', 'Acts as Identity (I)', 'Acts as T'], 'Acts as Identity (I)', 'H is self-inverse: H² = I.');
    case 'ga_h_conj':
      return mkChoice('What single gate equals H·Z·H?', ['X', 'Y', 'Z', 'S'], 'X', 'HZH = X.');
    case 'ga_t_power': {
      const c = pick(rng, [{ target: 'S', k: 2 }, { target: 'Z', k: 4 }, { target: 'I', k: 8 }]);
      return mkNum(`What smallest positive power k satisfies T^k = ${c.target}?`, c.k, 0.01, `T = diag(1, e^{iπ/4}), so T^${c.k} = ${c.target}.`);
    }
    case 'ga_noncommute':
      return mkChoice('Compare X·H|0⟩ and H·X|0⟩:', ['Both give |+⟩', 'X·H|0⟩=|+⟩, H·X|0⟩=|-⟩', 'Both give |-⟩', 'X·H|0⟩=|-⟩, H·X|0⟩=|+⟩'], 'X·H|0⟩=|+⟩, H·X|0⟩=|-⟩', 'X and H do not commute!');
    case 'ga_z_from_t':
      return mkChoice('Which sequence of T gates equals Pauli-Z?', ['T²', 'T³', 'T⁴', 'T⁶'], 'T⁴', '(e^{iπ/4})⁴ = e^{iπ} = −1.');
    case 'ga_predict_2g':
      return mkChoice('Starting from |0⟩, apply X then H. Final state is:', ['|+⟩', '|-⟩', '|1⟩', '|+i⟩'], '|-⟩', 'X|0⟩=|1⟩, then H|1⟩=|-⟩.');
    case 'ga_predict_3g':
      return mkChoice('Starting from |0⟩, apply H → Z → H. Final state is:', ['|0⟩', '|1⟩', '|+⟩', '|-⟩'], '|1⟩', 'HZH = X, and X|0⟩ = |1⟩.');
    case 'ga_matrix_entry':
      return mkNum('In the Hadamard matrix H, what is the value of entry H[1,1] (3 decimals)?', -0.707, 0.02, 'H[1,1] = −1/√2 ≈ −0.707.');
    case 'ga_matrix_col':
      return mkChoice('Which column of a unitary gate matrix U equals U|1⟩?', ['First column', 'Second column', 'First row', 'Diagonal'], 'Second column', 'Multiplying U by [0,1]^T selects column 2.');
    case 'ga_phase_sign':
      return mkChoice('Applying Z to |-⟩ produces:', ['|+⟩', '|-⟩', '|0⟩', '|1⟩'], '|+⟩', 'Z flips the −1 phase on |1⟩ back to +1.');
    case 'ga_inv_single':
      return mkChoice('What is the inverse of phase gate S = diag(1, i)?', ['S', 'diag(1, −i)', 'Z', 'H'], 'diag(1, −i)', 'S† = diag(1, −i).');
    case 'ga_inv_pair':
      return mkChoice('What is the exact inverse of applying A then B (matrix BA)?', ['A†B†', 'B†A†', 'AB', 'BA'], 'A†B†', 'Run B† first, then A†: (BA)† = A†B†.');
    case 'ga_inv_triple':
      return mkChoice('Reverse order to invert circuit: H → T → CNOT:', ['H → T† → CNOT', 'CNOT → T† → H', 'CNOT → T → H', 'T† → CNOT → H'], 'CNOT → T† → H', 'Reverse order and conjugate-transpose every gate.');
    case 'ga_self_inv':
      return mkChoice('Which gate is NOT self-inverse (U ≠ U†)?', ['X', 'H', 'CNOT', 'T'], 'T', 'T† = diag(1, e^{-iπ/4}) ≠ T.');
    case 'ga_uncompute_check':
      return mkChoice('Running any unitary circuit C followed by C† produces:', ['Identity I', 'Random superposition', 'All zeros', 'Entanglement'], 'Identity I', 'C†C = I.');
    case 'ga_rev_check':
      return mkChoice('Which classical gate is reversible on its own?', ['AND', 'OR', 'NAND', 'NOT'], 'NOT', 'NOT is a bijection (0↔1).');
    case 'ga_landauer': {
      const T = 300;
      return mkNum(`At T=${T} K, erasing 1 bit costs at least how many ×10⁻²¹ J (2 decimals)?`, 2.87, 0.15, 'k_B·300·ln(2) ≈ 2.87×10⁻²¹ J.');
    }
    case 'ga_cnot_eval': {
      const a = randInt(rng, 0, 1); const b = randInt(rng, 0, 1);
      const ans = `|${a}${a ^ b}⟩`;
      return mkChoice(`Evaluate CNOT|${a}${b}⟩:`, ['|00⟩', '|01⟩', '|10⟩', '|11⟩'], ans, `Target becomes ${a}⊕${b} = ${a ^ b}.`);
    }
    case 'ga_uf_twice':
      return mkChoice('Applying standard XOR oracle U_f twice returns:', ['|x, 0⟩', '|x, y⟩', '|x, f(x)⟩', '|0, 0⟩'], '|x, y⟩', 'U_f² = I because y⊕f(x)⊕f(x) = y.');
    case 'ga_ancilla_count':
      return mkNum(`To embed an ${n}-input, 1-output Boolean function reversibly via U_f, how many total qubits are needed?`, n + 1, 0.01, `${n} input + 1 target = ${n + 1}.`);
    case 'ga_toffoli_tcount': {
      const k = randInt(rng, 1, 4);
      return mkNum(`Standard Clifford+T decomposition of ${k} Toffoli gate(s) uses how many T gates (7 per Toffoli)?`, k * 7, 0.01, `${k} × 7 = ${k * 7} T gates.`);
    }
    case 'ga_toffoli_inv':
      return mkChoice('Toffoli²|1,1,0⟩ equals:', ['|1,1,1⟩', '|1,1,0⟩', '|0,0,0⟩', '|1,0,1⟩'], '|1,1,0⟩', 'CCNOT is self-inverse.');
    case 'ga_fredkin_hamming': {
      const bits = [randInt(rng, 0, 1), randInt(rng, 0, 1), randInt(rng, 0, 1)];
      return mkNum(`How many 1s remain after applying Fredkin to |${bits.join('')}⟩?`, bits[0] + bits[1] + bits[2], 0.01, 'CSWAP conserves Hamming weight.');
    }
    case 'ga_fredkin_and':
      return mkChoice('With Fredkin input |a, b, 0⟩, the third output bit equals:', ['a OR b', 'a AND b', 'a XOR b', 'NOT a'], 'a AND b', 'If a=1, b swaps into slot 3; else 0.');
    case 'ga_fredkin_inv':
      return mkChoice('CSWAP(CSWAP|1,0,1⟩) returns:', ['|1,1,0⟩', '|1,0,1⟩', '|0,1,1⟩', '|1,1,1⟩'], '|1,0,1⟩', 'Fredkin is self-inverse.');
    case 'ga_depth_calc':
      return mkNum('Circuit: H(q0), H(q1), H(q2) in parallel, then CNOT(q0,q1), then T(q0). What is circuit depth?', 3, 0.01, 'Layer 1: H||H||H; Layer 2: CNOT; Layer 3: T.');
    case 'ga_cancel_count':
      return mkNum('After cancelling adjacent H·H and T·T† in [H,H,T,Tdg,X,Z], how many gates remain?', 2, 0.01, 'Only X and Z survive.');
    case 'ga_univ_set':
      return mkChoice('Which finite gate set is approximately universal?', ['{H, S, CNOT}', '{X, Y, Z}', '{H, CNOT, T}', '{CNOT, SWAP}'], '{H, CNOT, T}', 'T breaks Clifford classical simulability.');
    case 'ga_sk_scaling':
      return mkNum('Tightening ε from 10⁻² to 10⁻⁴ multiplies log(1/ε) by what factor?', 2, 0.01, 'log(10⁴)/log(10²) = 2.');
    case 'ga_t_depth':
      return mkNum('In [T(q0), T(q1), CNOT(q0,q1), T(q0)], what is the T-depth?', 2, 0.01, 'First two T gates run in parallel (layer 1), final T is layer 2.');

    // Unit 4
    case 'ea_bell_input': {
      const m = pick(rng, [{ k: '|Φ+⟩', a: '|00⟩' }, { k: '|Ψ+⟩', a: '|01⟩' }, { k: '|Φ-⟩', a: '|10⟩' }, { k: '|Ψ-⟩', a: '|11⟩' }]);
      return mkChoice(`Which input |xy⟩ produces ${m.k} via CNOT(H⊗I)|xy⟩?`, ['|00⟩', '|01⟩', '|10⟩', '|11⟩'], m.a, `CNOT(H⊗I)${m.a} = ${m.k}.`);
    }
    case 'ea_bell_convert_z':
      return mkChoice('Apply which gate to Qubit A to convert |Φ+⟩ → |Φ-⟩?', ['X', 'Z', 'H', 'T'], 'Z', '(Z⊗I)|Φ+⟩ = (|00⟩−|11⟩)/√2 = |Φ-⟩.');
    case 'ea_bell_convert_x':
      return mkChoice('Apply which gate to Qubit A to convert |Φ+⟩ → |Ψ+⟩?', ['X', 'Z', 'S', 'I'], 'X', '(X⊗I)|Φ+⟩ = (|10⟩+|01⟩)/√2 = |Ψ+⟩.');
    case 'ea_bell_singlet':
      return mkChoice('Which single-qubit gate on Qubit A converts |Φ+⟩ into singlet |Ψ-⟩?', ['X', 'Y', 'Z', 'H'], 'Y', 'ZX ~ iY flips both bit and relative phase.');
    case 'ea_bell_name':
      return mkChoice('Which Bell state is (|01⟩ − |10⟩)/√2?', ['|Φ+⟩', '|Φ-⟩', '|Ψ+⟩', '|Ψ-⟩'], '|Ψ-⟩', 'Opposite bits with minus phase = singlet |Ψ-⟩.');
    case 'ea_bell_orth':
      return mkNum('What is ⟨Φ+|Ψ-⟩?', 0, 0.01, 'All four Bell states are mutually orthonormal.');
    case 'ea_bell_from_corr':
      return mkChoice('Which Bell state satisfies ⟨ZZ⟩=+1, ⟨XX⟩=+1, ⟨YY⟩=−1?', ['|Φ+⟩', '|Φ-⟩', '|Ψ+⟩', '|Ψ-⟩'], '|Φ+⟩', 'Matches |Φ+⟩ correlations exactly.');
    case 'ea_singlet_inv':
      return mkChoice('Which Bell state is invariant (always anti-correlated) along every axis?', ['|Φ+⟩', '|Φ-⟩', '|Ψ+⟩', '|Ψ-⟩'], '|Ψ-⟩', 'The singlet |Ψ-⟩ has ⟨a·σ⊗a·σ⟩ = −1.');
    case 'ea_bell_reduced':
      return mkChoice('Tracing out Bob from ANY Bell state leaves Alice in:', ['|0⟩⟨0|', '|+⟩⟨+|', 'I/2 (maximally mixed)', '0'], 'I/2 (maximally mixed)', 'Every Bell pair gives ρ_A = I/2.');
    case 'ea_conc_sep':
      return mkNum('What is the concurrence C of any separable 2-qubit state?', 0, 0.01, '2|ad−bc| = 0.');
    case 'ea_sep_purity':
      return mkNum('If pure bipartite |ψ⟩_AB is separable, what is Tr(ρ_A²)?', 1, 0.01, 'Reduced state of a product state stays pure.');
    case 'ea_mixed_sep':
      return mkChoice('A state ρ = 0.5|00⟩⟨00| + 0.5|11⟩⟨11| is:', ['Maximally entangled', 'Separable (classically correlated)', 'Invalid', 'Pure'], 'Separable (classically correlated)', 'It is a convex sum of product states.');
    case 'ea_conc_calc': {
      const c = pick(rng, [{ a: 0.6, d: 0.8, ans: 0.96 }, { a: 0.707, d: 0.707, ans: 1.0 }]);
      return mkNum(`Compute concurrence C = 2|c00·c11| for ${c.a}|00⟩ + ${c.d}|11⟩.`, c.ans, 0.03, `2×${c.a}×${c.d} ≈ ${c.ans}.`);
    }
    case 'ea_ent_tier':
      return mkChoice('A pure 2-qubit state with entropy S(ρ_A) = 0.65 ebits is:', ['Separable', 'Partially entangled', 'Maximally entangled', 'Invalid'], 'Partially entangled', '0 < 0.65 < 1 ebit.');
    case 'ea_ghz_check':
      return mkChoice('For 3-qubit GHZ (|000⟩+|111⟩)/√2, tracing out 2 qubits gives:', ['|0⟩⟨0|', 'I/2', '|+⟩⟨+|', 'Pure state'], 'I/2', 'Every single-qubit reduced state of GHZ is I/2.');
    case 'ea_lu_invariant':
      return mkChoice('Can local unitaries U_A ⊗ U_B break entanglement?', ['Yes', 'No'], 'No', 'Entanglement is strictly invariant under local unitaries.');
    case 'ea_tensor_dim':
      return mkNum(`If dim(H_A)=2 and dim(H_B)=${2 ** (n - 1)}, what is dim(H_A⊗H_B)?`, 2 ** n, 0.01, `Product of dimensions = ${2 ** n}.`);
    case 'ea_kron_entry':
      return mkNum('In |0⟩⊗|+⟩, what is the amplitude of |01⟩ (3 decimals)?', 0.707, 0.02, '1 × 1/√2 ≈ 0.707.');
    case 'ea_basis_idx':
      return mkChoice('In standard ordering [00, 01, 10, 11], which index holds |10⟩?', ['0', '1', '2', '3'], '2', 'Binary 10 = decimal 2.');
    case 'ea_mixed_prod':
      return mkChoice('(A ⊗ B)(C ⊗ D) simplifies to:', ['(A+C)⊗(B+D)', '(AC) ⊗ (BD)', '(AB) ⊗ (CD)', 'A⊗B⊗C⊗D'], '(AC) ⊗ (BD)', 'Mixed-product identity for tensor products.');
    case 'ea_tensor_trace':
      return mkNum('Compute Tr(Z ⊗ I) for 2×2 Pauli-Z and Identity I.', 0, 0.01, 'Tr(Z)·Tr(I) = 0 × 2 = 0.');
    case 'ea_epr_singlet': {
      const ang = pick(rng, [0, 60, 120, 180]);
      const ans = Number((-Math.cos((ang * Math.PI) / 180)).toFixed(2));
      return mkNum(`For singlet |Ψ-⟩ measured at relative angle θ=${ang}°, compute E(a,b) = −cos θ.`, ans, 0.02, `−cos(${ang}°) = ${ans}.`);
    }
    case 'ea_phi_corr': {
      const p = pick(rng, [{ op: 'Z⊗Z', a: 1 }, { op: 'X⊗X', a: 1 }, { op: 'Y⊗Y', a: -1 }]);
      return mkNum(`Compute expectation ⟨Φ+|${p.op}|Φ+⟩.`, p.a, 0.01, `For |Φ+⟩, ⟨${p.op}⟩ = ${p.a}.`);
    }
    case 'ea_nosignal':
      return mkChoice('Does Alice measuring X vs Z on her Bell qubit change Bob’s local reduced state?', ['Yes, instantaneously', 'No, ρ_B remains I/2', 'Only at 45°', 'Yes for |Ψ-⟩'], 'No, ρ_B remains I/2', 'No-signaling theorem prevents FTL messaging.');
    case 'ea_singlet_outcome':
      return mkChoice('Alice & Bob share |Ψ-⟩. Alice gets +1 along X. Bob measuring X gets:', ['+1', '−1', '50/50', '0'], '−1', 'Singlet is strictly anti-correlated.');
    case 'ea_orth_corr':
      return mkNum('For |Φ+⟩, compute ⟨Φ+|Z⊗X|Φ+⟩.', 0, 0.01, 'Perpendicular axes yield zero correlation.');
    case 'ea_match_basis':
      return mkChoice('Alice measures |Φ+⟩ in X. Which basis gives Bob 100% correlated results?', ['Z', 'X', 'Y'], 'X', 'Matching X basis yields perfect +1 correlation.');
    case 'ea_joint_p00': {
      const ang = pick(rng, [0, 90, 180]);
      const ans = Number((0.5 * Math.cos((ang * Math.PI) / 360) ** 2).toFixed(2));
      return mkNum(`For |Φ+⟩, compute joint P(0,0) = 0.5 cos²(θ/2) at θ=${ang}°.`, ans, 0.02, `Answer = ${ans}.`);
    }
    case 'ea_superdense':
      return mkChoice('How many classical bits can superdense coding send per 1 transmitted qubit (with pre-shared Bell pair)?', ['1', '2', '4', '8'], '2', 'Four Bell states encode 2 classical bits.');
    case 'ea_entropy_local':
      return mkChoice('Applying a local unitary rotation on Alice’s qubit changes entanglement entropy by:', ['0', '+0.5 ebits', '−0.5 ebits', 'Doubles it'], '0', 'Local unitaries leave ρ_A eigenvalues unchanged.');
    case 'ea_teleport_fix':
      return mkChoice('In teleportation, Bob applies X, Z, or XZ based on:', ['Alice’s 2 classical bits', 'Entanglement entropy', 'Random coin', 'Gate depth'], 'Alice’s 2 classical bits', 'Classical communication is essential.');
    case 'ea_chsh_winrate': {
      const s = pick(rng, [{ l: 'classical S=2', v: 0.75 }, { l: 'quantum S=2√2', v: 0.854 }]);
      return mkNum(`Compute CHSH game win probability p_win = 0.5 + S/8 for ${s.l}.`, s.v, 0.02, `p_win = ${s.v}.`);
    }
    case 'ea_chsh_bounds':
      return mkChoice('Correct ordering of CHSH maximum S values:', ['QM < LHV < PR', 'LHV (2) < QM (2√2) < PR (4)', 'PR < QM < LHV', 'LHV = QM'], 'LHV (2) < QM (2√2) < PR (4)', 'Tsirelson 2√2 lies strictly between 2 and 4.');
    case 'ea_chsh_from_e':
      return mkNum('Compute S = |0.707 + 0.707 + 0.707 − (−0.707)|.', 2.828, 0.03, '4 × 0.707 = 2.828 (Tsirelson bound).');
    case 'ea_schmidt_rank': {
      const bell = pick(rng, [true, false]);
      return mkNum(`What is the Schmidt rank of ${bell ? '|Φ+⟩' : '|0⟩⊗|+⟩'}?`, bell ? 2 : 1, 0.01, bell ? 'Maximally entangled 2-qubit state has rank 2.' : 'Separable state has rank 1.');
    }
    case 'ea_schmidt_missing': {
      const l1 = pick(rng, [0.6, 0.8]);
      return mkNum(`A 2-qubit state has Schmidt coefficient λ₁ = ${l1}. Find λ₂.`, Number(Math.sqrt(1 - l1 * l1).toFixed(2)), 0.02, 'λ₁² + λ₂² = 1.');
    }
    case 'ea_rho_eig_from_s': {
      const l = pick(rng, [0.6, 0.707, 0.8]);
      return mkNum(`Given Schmidt coefficient λ = ${l}, compute the matching eigenvalue of ρ_A.`, Number((l * l).toFixed(3)), 0.02, 'spec(ρ_A) = {λ_k²}.');
    }
    case 'ea_svd_reshape':
      return mkChoice('To run SVD Schmidt decomposition on a 2-qubit vector (4 amplitudes), reshape it to:', ['1×4', '2×2', '4×1', '4×4'], '2×2', 'Amplitude matrix M_{ij} is 2×2.');
    case 'ea_schmidt_scope':
      return mkChoice('Standard Schmidt decomposition is guaranteed to exist for:', ['All mixed states', 'All bipartite pure states', 'All 3-qubit states', 'Only separable states'], 'All bipartite pure states', 'Does not generally apply to 3+ parties or mixed states.');
    case 'ea_entropy_bell':
      return mkNum('What is the entanglement entropy (ebits) of any Bell state?', 1, 0.01, '−(0.5 log₂0.5 + 0.5 log₂0.5) = 1 ebit.');
    case 'ea_entropy_sep':
      return mkNum('What is the entanglement entropy (ebits) of |+⟩⊗|1⟩?', 0, 0.01, 'Separable pure states have 0 ebits.');
    case 'ea_entropy_calc': {
      const p = pick(rng, [0.2, 0.25, 0.1]);
      const e = Number((-(p * Math.log2(p) + (1 - p) * Math.log2(1 - p))).toFixed(3));
      return mkNum(`Compute entropy (ebits) for squared Schmidt probs {${p}, ${(1 - p).toFixed(2)}}.`, e, 0.02, `S = ${e} ebits.`);
    }
    case 'ea_entropy_max': {
      const d = pick(rng, [2, 4, 8]);
      return mkNum(`What is the maximum entanglement entropy (ebits) of two ${d}-level systems?`, Math.log2(d), 0.01, `log₂(${d}) = ${Math.log2(d)} ebits.`);
    }
    case 'ea_entropy_sym':
      return mkChoice('For ANY pure bipartite state |ψ⟩_AB, how do S(ρ_A) and S(ρ_B) compare?', ['S(ρ_A) > S(ρ_B)', 'S(ρ_A) = S(ρ_B)', 'S(ρ_A) < S(ρ_B)', 'Unrelated'], 'S(ρ_A) = S(ρ_B)', 'Both share identical nonzero eigenvalues {λ_k²}.');

    // Unit 5
    case 'aq_dj_classical': {
      const m = randInt(rng, 2, 5);
      return mkNum(`Deterministic classical worst-case queries for ${m}-qubit Deutsch-Jozsa?`, 2 ** (m - 1) + 1, 0.01, `2^(${m}-1) + 1 = ${2 ** (m - 1) + 1}.`);
    }
    case 'aq_dj_amp':
      return mkNum('For a balanced Deutsch-Jozsa oracle, what is the final amplitude of |0^n⟩?', 0, 0.01, 'Equal counts of +1 and −1 cancel perfectly to 0.');
    case 'aq_dj_rand':
      return mkChoice('Against a BOUNDED-ERROR randomized classical algorithm, Deutsch-Jozsa gives:', ['Exponential speedup', 'No exponential speedup (constant random samples work)', 'Quadratic speedup', 'Uncomputable'], 'No exponential speedup (constant random samples work)', 'Sampling a few random inputs quickly detects balanced functions.');
    case 'aq_bv_gap': {
      const m = randInt(rng, 4, 16);
      return mkNum(`For an ${m}-bit secret, how many queries does BV save vs classical (${m} − 1)?`, m - 1, 0.01, `${m} classical − 1 quantum = ${m - 1}.`);
    }
    case 'aq_bv_dot':
      return mkNum('Compute s·x mod 2 for s = 101 and x = 111.', 0, 0.01, '1·1 + 0·1 + 1·1 = 2 ≡ 0 (mod 2).');
    case 'aq_bv_output':
      return mkChoice('What state is measured after H⊗n O_s H⊗n |0^n⟩?', ['|0^n⟩', '|s⟩', '|+⟩⊗n', 'Random'], '|s⟩', 'Recovers secret s deterministically in 1 query.');
    case 'aq_bv_ratio': {
      const m = pick(rng, [8, 16, 32]);
      return mkNum(`Query ratio (classical / quantum) for ${m}-bit Bernstein-Vazirani?`, m, 0.01, `${m}/1 = ${m}.`);
    }
    case 'aq_kickback_anc':
      return mkChoice('Which target ancilla state triggers phase kickback (−1)^{f(x)}?', ['|0⟩', '|1⟩', '|+⟩', '|-⟩'], '|-⟩', 'U_f|x⟩|-⟩ = (−1)^{f(x)}|x⟩|-⟩.');
    case 'aq_oracle_form':
      return mkChoice('Phase kickback maps bit oracle U_f|x,y⟩=|x,y⊕f(x)⟩ into:', ['f(x)|x⟩', '(−1)^{f(x)}|x⟩', '|f(x)⟩', '|0⟩'], '(−1)^{f(x)}|x⟩', 'Encodes f(x) into relative phase.');
    case 'aq_oracle_inv':
      return mkChoice('What is U_f² for a standard reversible XOR oracle?', ['I', 'X', 'Z', '0'], 'I', 'XOR is self-inverse.');
    case 'aq_balanced_cnt': {
      const m = randInt(rng, 2, 4);
      return mkNum(`How many ${m}-bit inputs map to 1 in a balanced Boolean function?`, 2 ** (m - 1), 0.01, `Half of 2^${m} = ${2 ** (m - 1)}.`);
    }
    case 'aq_bv_cnot':
      return mkChoice('For BV secret s = 101, CNOTs connect the target qubit from which input qubits?', ['q0 and q2', 'q1 only', 'All 3', 'None'], 'q0 and q2', 'One CNOT for each bit where s_i = 1.');
    case 'aq_class_bit':
      return mkNum('Classically evaluating f(010) in BV reveals which bit of s? (enter 1 if f(010)=1)', 1, 0.01, 'f(e_i) = s_i.');
    case 'aq_bv_class_min': {
      const m = randInt(rng, 5, 12);
      return mkNum(`Minimum classical queries to guarantee recovering an ${m}-bit BV secret?`, m, 0.01, 'Must learn 1 bit per query: n queries.');
    }
    case 'aq_grover_opt': {
      const N = pick(rng, [16, 64, 100, 10000]);
      const opt = Math.floor((Math.PI / 4) * Math.sqrt(N));
      return mkNum(`Compute optimal Grover iterations ⌊(π/4)√N⌋ for N=${N}.`, opt, 1, `⌊(π/4)√${N}⌋ = ${opt}.`);
    }
    case 'aq_grover_overrot':
      return mkChoice('What happens if you run Grover past the optimal iteration k*?', ['Hits 100% forever', 'Target probability decreases (over-rotation)', 'Crashes hardware', 'Finds multiple answers'], 'Target probability decreases (over-rotation)', 'Grover rotates continuously in a 2D subspace.');
    case 'aq_grover_multi':
      return mkNum('With N=64 and M=4 marked items, compute ⌊(π/4)√(N/M)⌋.', 3, 0.01, '√(64/4) = 4 → ⌊π⌋ = 3.');
    case 'aq_grover_compare':
      return mkNum('For N=100 unsorted items, classical avg is 50; what is √N?', 10, 0.01, 'Quadratic speedup: √100 = 10.');
    case 'aq_period_class':
      return mkChoice('What speedup class does Shor’s period finding achieve?', ['Exponential', 'Quadratic', 'Linear', 'No speedup'], 'Exponential', 'Runs in O((log N)³) via QFT.');
    case 'aq_mod_period':
      return mkNum('Find the smallest period r > 0 such that 2^r ≡ 1 (mod 15).', 4, 0.01, '2, 4, 8, 16≡1 (mod 15) → r = 4.');
    case 'aq_qft_role':
      return mkChoice('Which quantum subroutine extracts hidden periodicity in Shor’s algorithm?', ['Grover Diffusion', 'Quantum Fourier Transform (QFT)', 'Partial Trace', 'Toffoli'], 'Quantum Fourier Transform (QFT)', 'QFT concentrates probability on multiples of N/r.');
    case 'aq_crypto_impact':
      return mkChoice('Which public-key system is broken exponentially by Shor’s algorithm?', ['AES-256', 'SHA-256', 'RSA factoring', 'One-time pad'], 'RSA factoring', 'Shor factors RSA moduli in polynomial time.');
    case 'aq_shor_scale':
      return mkChoice('Factoring an n-bit RSA modulus using Shor runs in quantum time:', ['O(2^n)', 'O(n³)', 'O(√n)', 'O(1)'], 'O(n³)', 'Polynomial in bit-length n = log N.');
    case 'aq_bbbv':
      return mkChoice('What does the BBBV lower bound prove?', ['BQP = NP', 'Grover O(√N) is optimal for black-box search', 'P = PSPACE', 'No-cloning'], 'Grover O(√N) is optimal for black-box search', 'Rules out exponential black-box speedups.');
    case 'aq_superpos_myth':
      return mkChoice('Evaluating f(x) on an equal superposition lets you read out:', ['All 2^n values at once', 'One measured outcome unless interference is used', 'Exact period always', 'Half the outputs'], 'One measured outcome unless interference is used', 'Measurement collapses to a single basis state.');
    case 'aq_simon':
      return mkChoice('Simon’s algorithm finds a hidden XOR period in:', ['O(n) quantum queries', 'O(2^n) quantum queries', 'O(1) queries', 'O(n!) queries'], 'O(n) quantum queries', 'Exponential separation vs Ω(2^{n/2}) classical.');
    case 'aq_dj_ratio': {
      const m = pick(rng, [4, 5]);
      return mkNum(`Classical DJ queries (2^{${m}-1}+1) divided by 1 quantum query = ?`, 2 ** (m - 1) + 1, 0.01, `Answer = ${2 ** (m - 1) + 1}.`);
    }
    case 'aq_search_lb':
      return mkNum('Compute √N for N = 256.', 16, 0.01, 'Ω(√256) = 16.');
    case 'aq_bqp_bounds':
      return mkChoice('Standard BQP acceptance probabilities for x∈L vs x∉L are:', ['1 vs 0', '≥ 2/3 vs ≤ 1/3', '≥ 0.5 vs < 0.5', '≥ 0.99 vs 0'], '≥ 2/3 vs ≤ 1/3', 'Bounded-error polynomial-time quantum.');
    case 'aq_chain':
      return mkChoice('Which complexity inclusion chain is PROVEN?', ['P ⊆ NP ⊆ BQP ⊆ PSPACE', 'P ⊆ BPP ⊆ BQP ⊆ PSPACE', 'BQP ⊆ P', 'NP ⊆ BQP'], 'P ⊆ BPP ⊆ BQP ⊆ PSPACE', 'NP vs BQP remains open.');
    case 'aq_chernoff':
      return mkChoice('Repeating a BQP circuit k times and taking majority vote shrinks error:', ['Linearly', 'Exponentially in k', 'Not at all', 'Logarithmically'], 'Exponentially in k', 'Chernoff bound gives exp(−k/18).');
    case 'aq_pspace_proof':
      return mkChoice('Which technique proves BQP ⊆ PSPACE?', ['Shor factoring', 'Feynman path-integral sum', 'No-cloning', 'Schmidt SVD'], 'Feynman path-integral sum', 'Sums transition paths using only polynomial memory.');
    case 'aq_bqp_robust':
      return mkChoice('Which theorem ensures BQP does not depend on the exact universal gate set?', ['Solovay-Kitaev theorem', 'No-cloning theorem', 'Bell theorem', 'Born rule'], 'Solovay-Kitaev theorem', 'Polylogarithmic gate-set conversion overhead.');
    case 'aq_taxonomy':
      return mkChoice('Which pairing matches speedup regimes accurately?', ['Shor:Exp, Grover:Quad, 3-SAT:No poly', 'Shor:Quad, Grover:Exp', 'All three: Exp', 'All three: None'], 'Shor:Exp, Grover:Quad, 3-SAT:No poly', 'Core CSE218 CO5 taxonomy.');
    case 'aq_aes_bits':
      return mkNum('Grover halves effective brute-force strength of AES-256 to how many bits?', 128, 0.01, '√(2²⁵⁶) = 2¹²⁸.');
    case 'aq_gottesman':
      return mkChoice('By Gottesman-Knill, circuits using only {H, S, CNOT} are:', ['Universal quantum', 'Efficiently simulable classically', 'PSPACE-complete', 'Uncomputable'], 'Efficiently simulable classically', 'Adding T achieves quantum universality.');
    case 'aq_ram_amps':
      return mkNum(`How many complex amplitudes describe a ${n}-qubit statevector?`, 2 ** n, 0.01, `2^${n} = ${2 ** n}.`);
    case 'aq_np_check':
      return mkChoice('Are quantum computers believed to solve NP-complete problems in polynomial time?', ['Yes, definitely', 'No (widely believed NP ⊄ BQP)', 'Only with 1 qubit', 'Yes via Deutsch-Jozsa'], 'No (widely believed NP ⊄ BQP)', 'No polynomial algorithm is known for NP-complete.');
    case 'aq_promise_def':
      return mkChoice('In a promise problem (Π_yes, Π_no), inputs outside Π_yes ∪ Π_no:', ['Always reject', 'Are guaranteed never to occur', 'Always accept', 'Run twice'], 'Are guaranteed never to occur', 'Promises restrict valid problem instances.');
    case 'aq_dj_broken':
      return mkChoice('If a 70% zero / 30% one function is passed to Deutsch-Jozsa:', ['Outputs constant', 'Outputs balanced', 'Promise is violated — no guarantee', 'Crashes simulator'], 'Promise is violated — no guarantee', 'DJ requires constant or strictly balanced.');
    case 'aq_promise_pick':
      return mkChoice('Which classic algorithm solves a promise problem?', ['Deutsch-Jozsa', 'Bubble sort', 'Binary search', 'Addition'], 'Deutsch-Jozsa', 'Promised either constant or balanced.');
    case 'aq_table_class':
      return mkChoice('Boolean outputs [0, 1, 0, 1] represent which function type?', ['Constant', 'Balanced', 'Invalid', 'Periodic only'], 'Balanced', 'Two 0s and two 1s = strictly balanced.');

    default:
      return mkChoice('Which equation states the fundamental normalization of a qubit state?', ['|α|+|β|=1', '|α|²+|β|²=1', 'α+β=1', 'α²−β²=1'], '|α|²+|β|²=1', 'Squared moduli give total probability 1.');
  }
}

// ---------- AUTHORITATIVE SERVER-SIDE VALIDATOR ----------
function validateDynamicChallenge(config, payload = {}) {
  const it = config.interaction_type;

  if (it === 'bloch') {
    const theta = Number(payload.thetaDeg);
    const phi = Number(payload.phiDeg);
    if (Number.isNaN(theta) || Number.isNaN(phi)) return { valid: false, error: 'thetaDeg and phiDeg required.' };
    const fidelity = fidelity1Q(stateFromBloch(config.targetTheta, config.targetPhi), stateFromBloch(theta, phi));
    const accuracy = Math.round(fidelity * 100);
    const passed = fidelity >= 0.96;
    return { valid: true, passed, accuracy, score: accuracy, feedback: passed ? `Target hit! Fidelity = ${accuracy}%.` : `Current fidelity = ${accuracy}%. Target: θ=${config.targetTheta}°, φ=${config.targetPhi}°.`, explanation: 'Fidelity F = |⟨ψ_target|ψ⟩|² measures exact Bloch-sphere state overlap.' };
  }

  if (it === 'purity') {
    const r = Number(payload.radius);
    if (Number.isNaN(r)) return { valid: false, error: 'radius required.' };
    const gotPurity = (1 + r * r) / 2;
    const err = Math.abs(gotPurity - config.targetPurity);
    const passed = err <= 0.03;
    const accuracy = Math.max(0, Math.round(100 - err * 250));
    return { valid: true, passed, accuracy, score: passed ? Math.max(80, accuracy) : Math.round(accuracy * 0.4), feedback: passed ? `Exact purity matched! Tr(ρ²) = ${gotPurity.toFixed(3)}.` : `At r=${r.toFixed(2)}, purity is ${gotPurity.toFixed(3)} (target ${config.targetPurity}).`, explanation: 'Single-qubit purity relates to Bloch ball radius via Tr(ρ²) = (1 + r²)/2.' };
  }

  if (it === 'measurement') {
    const predicted = Number(payload.predictedP0Pct);
    const basis = String(payload.basis || config.basis || 'Z');
    const actual = bornProb0(stateFromBloch(config.stateTheta, config.statePhi), basis) * 100;
    const err = Math.abs(predicted - actual);
    const passed = basis === config.basis && err <= 8;
    const accuracy = Math.max(0, Math.round(100 - err * 1.5));
    return { valid: true, passed, accuracy, score: passed ? Math.max(75, accuracy) : Math.round(accuracy * 0.4), actual_p0_pct: Number(actual.toFixed(1)), feedback: passed ? `Accurate Born forecast! P(0) = ${actual.toFixed(1)}% (off by ${err.toFixed(1)}%).` : `Theoretical P(0) in ${basis}-basis is ${actual.toFixed(1)}% (off by ${err.toFixed(1)}%).`, explanation: 'Born rule: p(m) = |⟨m|ψ⟩|².' };
  }

  if (it === 'circuit_1q') {
    const seq = Array.isArray(payload.gates) ? payload.gates.map(String) : [];
    let v = config.start === '1' ? [C(0), C(1)] : [C(1), C(0)];
    for (const g of seq) if (GATES[g]) v = matVec(GATES[g], v);
    const fid = fidelity1Q(stateFromBloch(config.targetTheta, config.targetPhi), v);
    const accuracy = Math.round(fid * 100);
    const passed = fid >= 0.98 && seq.length > 0;
    return { valid: true, passed, accuracy, score: passed ? (seq.length <= (config.maxGates || 3) ? 100 : 85) : Math.round(accuracy * 0.3), feedback: passed ? `Circuit [${seq.join('→')}] hits ${config.targetKet} (${accuracy}% fidelity)!` : `Output fidelity is ${accuracy}%. Adjust gates to reach ${config.targetKet}.`, explanation: 'Gates apply sequentially as unitary matrix multiplications.' };
  }

  if (it === 'reversible_3q') {
    const bits = Array.isArray(payload.bits) ? payload.bits.map(Number) : [0, 0, 0];
    const out = config.mode === 'toffoli'
      ? [bits[0], bits[1], bits[2] ^ (bits[0] & bits[1])]
      : (bits[0] === 1 ? [bits[0], bits[2], bits[1]] : [...bits]);
    const passed = out.join('') === config.targetBits.join('');
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, outputBits: out, feedback: passed ? `Matched |${out.join('')}⟩!` : `Got |${out.join('')}⟩, need |${config.targetBits.join('')}⟩.`, explanation: `${config.mode.toUpperCase()} is unitary and self-inverse.` };
  }

  if (it === 'bell_build') {
    const passed = Boolean(payload.appliedH && payload.appliedCNOT);
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? 'Bell state |Φ+⟩ synthesized!' : 'Apply H on Qubit A, then CNOT(A→B).', explanation: 'CNOT(H⊗I)|00⟩ = (|00⟩+|11⟩)/√2.' };
  }

  if (it === 'separability') {
    const passed = String(payload.classification || '').toLowerCase() === config.expected;
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? `Correct! State is ${config.expected}.` : `Incorrect — state is ${config.expected}.`, explanation: 'Separable iff c00·c11 − c01·c10 = 0.' };
  }

  if (it === 'chsh') {
    const bRad = (Number(payload.bAngleDeg) * Math.PI) / 180;
    const chshS = Math.abs(Math.cos(-bRad) + Math.cos(bRad) + Math.cos(Math.PI / 2 - bRad) - Math.cos(Math.PI / 2 + bRad));
    const passed = chshS >= config.targetS;
    const accuracy = Math.min(100, Math.round((chshS / (2 * Math.SQRT2)) * 100));
    return { valid: true, passed, accuracy, score: passed ? accuracy : Math.round(accuracy * 0.4), chsh_value: Number(chshS.toFixed(4)), feedback: passed ? `Violated! S = ${chshS.toFixed(4)} ≥ ${config.targetS}.` : `S = ${chshS.toFixed(4)} < ${config.targetS}.`, explanation: 'Exact CHSH formula: |E(a,b)+E(a,b′)+E(a′,b)−E(a′,b′)| ≤ 2√2.' };
  }

  if (it === 'dj_oracle') {
    const passed = String(payload.oracleClassification || '').toLowerCase() === config.oracleType;
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? `Correct! Oracle is ${config.oracleType} (1 query!).` : `Oracle is ${config.oracleType}.`, explanation: 'P(|000⟩)=1 for constant, 0 for balanced.' };
  }

  if (it === 'bv_secret') {
    const passed = String(payload.secretGuess || '').trim() === config.secret;
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? `Secret s=${config.secret} recovered in 1 query!` : `Expected ${config.secret}.`, explanation: 'H⊗n O_s H⊗n|0^n⟩ = |s⟩.' };
  }

  if (it === 'grover_k') {
    const k = Number(payload.iterations);
    const N = 1 << (config.n || 3);
    const amp = new Array(N).fill(1 / Math.sqrt(N));
    for (let i = 0; i < Math.max(0, Math.min(8, k)); i++) {
      amp[config.target] = -amp[config.target];
      const mean = amp.reduce((s, x) => s + x, 0) / N;
      for (let j = 0; j < N; j++) amp[j] = 2 * mean - amp[j];
    }
    const probPct = amp[config.target] * amp[config.target] * 100;
    const passed = probPct >= 90;
    return { valid: true, passed, accuracy: Math.round(probPct), score: passed ? 100 : Math.round(probPct * 0.5), target_prob_pct: Number(probPct.toFixed(1)), feedback: passed ? `Amplified to ${probPct.toFixed(1)}% in ${k} iterations!` : `Reached ${probPct.toFixed(1)}% at k=${k}. Optimal is k*=2.`, explanation: 'Optimal Grover steps = ⌊(π/4)√N⌋.' };
  }

  if (it === 'choice') {
    const passed = String(payload.answer || '').trim() === String(config.answer).trim();
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? 'Correct!' : `Correct answer: ${config.answer}`, explanation: config.explanation };
  }

  if (it === 'numeric') {
    const val = Number(payload.answer);
    const tol = config.tolerance ?? 0.02;
    const passed = !Number.isNaN(val) && Math.abs(val - Number(config.answer)) <= tol;
    return { valid: true, passed, accuracy: passed ? 100 : 0, score: passed ? 100 : 0, feedback: passed ? `Exact match! (${config.answer})` : `Expected ≈ ${config.answer} (got ${payload.answer}).`, explanation: config.explanation };
  }

  return { valid: false, error: `Unknown interaction type: ${it}` };
}

module.exports = { generateChallengeConfig, validateDynamicChallenge, createRng };
