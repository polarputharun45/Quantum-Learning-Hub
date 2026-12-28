// =============================================================================
// PREDEFINED SEQUENTIAL, INTERACTIVE, NON-RANDOM QUANTUM GAME LEVELS
// ZERO random generation. ZERO MCQ-primary levels. Every level is a real
// interactive quantum simulation that unlocks sequentially after passing!
// =============================================================================

const SEQUENTIAL_LEVELS = {
  'qubit-explorer': [
    { level: 1, id: 'QE-L1', title: 'North Pole Basis |0⟩', category: 'Bloch Navigation', interaction_type: 'bloch', difficulty: 'easy', label: 'Align the 3D Bloch vector to |0⟩ (θ=0°, φ=0°)', targetTheta: 0, targetPhi: 0, targetKet: '|0⟩', hint: 'Slide θ to 0° so the glowing arrow points straight up.' },
    { level: 2, id: 'QE-L2', title: 'South Pole Basis |1⟩', category: 'Bloch Navigation', interaction_type: 'bloch', difficulty: 'easy', label: 'Flip the qubit to |1⟩ (θ=180°, φ=0°)', targetTheta: 180, targetPhi: 0, targetKet: '|1⟩', hint: 'Press the Pauli-X pulse gate or slide θ to 180°.' },
    { level: 3, id: 'QE-L3', title: 'Equal Superposition |+⟩', category: 'Hadamard Transform', interaction_type: 'bloch', difficulty: 'easy', label: 'Move to the +X equator state |+⟩ = (|0⟩+|1⟩)/√2', targetTheta: 90, targetPhi: 0, targetKet: '|+⟩', hint: 'Set θ=90°, φ=0° (or apply H to |0⟩).' },
    { level: 4, id: 'QE-L4', title: 'Imaginary Phase |+i⟩', category: 'Phase Rotation', interaction_type: 'bloch', difficulty: 'medium', label: 'Rotate along the equator to |+i⟩ = (|0⟩+i|1⟩)/√2', targetTheta: 90, targetPhi: 90, targetKet: '|+i⟩', hint: 'Keep θ=90° and rotate φ to 90° (or pulse H then S).' },
    { level: 5, id: 'QE-L5', title: 'Opposite Superposition |-⟩', category: 'Pauli-Z Transform', interaction_type: 'bloch', difficulty: 'medium', label: 'Navigate to |-⟩ = (|0⟩−|1⟩)/√2 (−X axis)', targetTheta: 90, targetPhi: 180, targetKet: '|-⟩', hint: 'Set θ=90°, φ=180° (or pulse H then Z).' },
    { level: 6, id: 'QE-L6', title: 'Mixed State Purity 0.68', category: 'Density Matrix', interaction_type: 'purity', difficulty: 'medium', label: 'Shrink the Bloch radius r so Purity Tr(ρ²) = 0.68', targetRadius: 0.6, targetPurity: 0.68, hint: 'Tr(ρ²) = (1 + r²)/2 → set r = 0.60.' },
    { level: 7, id: 'QE-L7', title: 'T-Gate Phase State (φ=45°)', category: 'Phase Control', interaction_type: 'bloch', difficulty: 'hard', label: 'Prepare T|+⟩ at θ=90°, φ=45°', targetTheta: 90, targetPhi: 45, targetKet: 'T|+⟩', hint: 'Use H then T pulse gates or set φ=45°.' },
    { level: 8, id: 'QE-L8', title: 'Maximally Mixed Origin', category: 'Density Matrix', interaction_type: 'purity', difficulty: 'hard', label: 'Drive qubit to the maximally mixed state I/2 (Tr(ρ²)=0.50)', targetRadius: 0.0, targetPurity: 0.5, hint: 'Pull Bloch radius all the way to r = 0.00.' },
  ],
  'measurement-challenge': [
    { level: 1, id: 'MC-L1', title: 'Z-Basis on |+⟩', category: 'Born Rule', interaction_type: 'measurement', difficulty: 'easy', label: 'Select Z-basis and predict P(|0⟩) for |+⟩', stateTheta: 90, statePhi: 0, basis: 'Z', hint: 'Equal superposition gives 50% |0⟩ and 50% |1⟩.' },
    { level: 2, id: 'MC-L2', title: 'Z-Basis Biased State', category: 'Born Rule', interaction_type: 'measurement', difficulty: 'easy', label: 'Predict P(|0⟩) for cos(30°)|0⟩ + sin(30°)|1⟩ (θ=60°)', stateTheta: 60, statePhi: 0, basis: 'Z', hint: 'cos²(30°) = 3/4 = 75%.' },
    { level: 3, id: 'MC-L3', title: 'X-Basis Certainty on |+⟩', category: 'Basis Selection', interaction_type: 'measurement', difficulty: 'medium', label: 'Switch to Pauli-X basis and predict P(|+⟩) on |+⟩', stateTheta: 90, statePhi: 0, basis: 'X', hint: '|+⟩ is an exact +1 eigenstate of Pauli-X (100%).' },
    { level: 4, id: 'MC-L4', title: 'Y-Basis Certainty on |+i⟩', category: 'Basis Selection', interaction_type: 'measurement', difficulty: 'medium', label: 'Switch to Pauli-Y basis and predict P(|+i⟩) on |+i⟩', stateTheta: 90, statePhi: 90, basis: 'Y', hint: '|+i⟩ is the +1 eigenstate of Pauli-Y (100%).' },
    { level: 5, id: 'MC-L5', title: 'X-Basis Opposite on |-⟩', category: 'X-Basis Lab', interaction_type: 'measurement', difficulty: 'medium', label: 'Predict P(|+⟩) when measuring |-⟩ in Pauli-X', stateTheta: 90, statePhi: 180, basis: 'X', hint: '|-⟩ has 0% overlap with |+⟩.' },
    { level: 6, id: 'MC-L6', title: 'Southern Hemisphere Z-Shot', category: 'Born Rule', interaction_type: 'measurement', difficulty: 'hard', label: 'Predict P(|0⟩) for θ=120° in Z basis', stateTheta: 120, statePhi: 45, basis: 'Z', hint: 'cos²(60°) = (1/2)² = 25%.' },
  ],
  'gate-adventure': [
    { level: 1, id: 'GA-L1', title: 'Bit Flip |0⟩ → |1⟩', category: 'Pauli Gate', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'easy', label: 'Drag a gate to flip |0⟩ into |1⟩', start: '0', targetTheta: 180, targetPhi: 0, targetKet: '|1⟩', maxGates: 1, hint: 'Drop X (or Y) onto the wire.' },
    { level: 2, id: 'GA-L2', title: 'Superposition |0⟩ → |+⟩', category: 'Hadamard Gate', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'easy', label: 'Build a circuit sending |0⟩ → |+⟩', start: '0', targetTheta: 90, targetPhi: 0, targetKet: '|+⟩', maxGates: 1, hint: 'Drop the Hadamard (H) gate.' },
    { level: 3, id: 'GA-L3', title: 'Negative Superposition |0⟩ → |-⟩', category: 'Gate Sequence', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'medium', label: 'Transform |0⟩ into |-⟩ using 2 gates', start: '0', targetTheta: 90, targetPhi: 180, targetKet: '|-⟩', maxGates: 2, hint: 'Place X then H (or H then Z).' },
    { level: 4, id: 'GA-L4', title: 'Phase Rotation |0⟩ → |+i⟩', category: 'Phase Gates', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'medium', label: 'Synthesize |+i⟩ on the wire from |0⟩', start: '0', targetTheta: 90, targetPhi: 90, targetKet: '|+i⟩', maxGates: 2, hint: 'Place H first, then S.' },
    { level: 5, id: 'GA-L5', title: 'Hadamard Identity X = HZH', category: 'Gate Conjugation', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'hard', label: 'Reach |1⟩ from |0⟩ using H → Z → H (or equivalent)', start: '0', targetTheta: 180, targetPhi: 0, targetKet: '|1⟩', maxGates: 3, hint: 'Try H, Z, H in order!' },
    { level: 6, id: 'GA-L6', title: 'Toffoli NAND Challenge', category: 'Reversible 3-Qubit', interaction_type: 'reversible_3q', mode: 'toffoli', difficulty: 'medium', label: 'Toggle CCNOT inputs to output |110⟩ (reversible NAND)', startBits: [0, 1, 1], targetBits: [1, 1, 0], hint: 'Set both controls a=1, b=1 and target c=1.' },
    { level: 7, id: 'GA-L7', title: 'Fredkin CSWAP Routing', category: 'Reversible 3-Qubit', interaction_type: 'reversible_3q', mode: 'fredkin', difficulty: 'hard', label: 'Toggle CSWAP inputs to route |101⟩ → |110⟩', startBits: [0, 0, 1], targetBits: [1, 1, 0], hint: 'Turn control a=1 ON with b=0, c=1.' },
  ],
  'entanglement-adventure': [
    { level: 1, id: 'EA-L1', title: 'Create Bell Pair |Φ+⟩', category: 'Bell State', interaction_type: 'bell_build', mode: 'bell', difficulty: 'easy', label: 'Apply H on Qubit A then CNOT(A→B) to entangle |00⟩', requiredGates: ['H', 'CNOT'], hint: 'Step 1: H on A. Step 2: CNOT (A→B).' },
    { level: 2, id: 'EA-L2', title: 'Detect Product State |+⟩|+⟩', category: 'Separability', interaction_type: 'separability', mode: 'separability', difficulty: 'easy', label: 'Classify (|00⟩+|01⟩+|10⟩+|11⟩)/2 using det test', stateLatex: '\\frac{1}{2}(|00\\rangle+|01\\rangle+|10\\rangle+|11\\rangle)', expected: 'separable', hint: 'det = (0.5)(0.5)−(0.5)(0.5) = 0.' },
    { level: 3, id: 'EA-L3', title: 'Detect Entangled Pair', category: 'Separability', interaction_type: 'separability', mode: 'separability', difficulty: 'medium', label: 'Classify 0.8|00⟩ + 0.6|11⟩ using det test', stateLatex: '0.8|00\\rangle + 0.6|11\\rangle', expected: 'entangled', hint: 'det = (0.8)(0.6) − 0 = 0.48 ≠ 0!' },
    { level: 4, id: 'EA-L4', title: 'Break Classical CHSH (S ≥ 2.5)', category: 'CHSH Experiment', interaction_type: 'chsh', mode: 'chsh', difficulty: 'medium', label: 'Tune Bob’s analyzer angle to violate S = 2.0 (reach ≥ 2.5)', targetS: 2.5, hint: 'Move angle b toward 45° or 135°.' },
    { level: 5, id: 'EA-L5', title: 'Maximize Tsirelson Bound (S ≥ 2.8)', category: 'CHSH Experiment', interaction_type: 'chsh', mode: 'chsh', difficulty: 'hard', label: 'Align precisely to reach Tsirelson peak S ≥ 2.80', targetS: 2.8, hint: 'Exact optimal angle is b = 45° (S = 2.8284).' },
  ],
  'algorithm-quest': [
    { level: 1, id: 'AQ-L1', title: 'Deutsch-Jozsa: Balanced Oracle', category: 'DJ Algorithm', interaction_type: 'dj_oracle', mode: 'dj', difficulty: 'easy', label: 'Run 1 quantum query & classify the black-box oracle', oracleType: 'balanced', hint: 'P(|000⟩) = 0% confirms balanced.' },
    { level: 2, id: 'AQ-L2', title: 'Deutsch-Jozsa: Constant Oracle', category: 'DJ Algorithm', interaction_type: 'dj_oracle', mode: 'dj', difficulty: 'easy', label: 'Run 1 quantum query & classify the second oracle', oracleType: 'constant', hint: 'P(|000⟩) = 100% confirms constant.' },
    { level: 3, id: 'AQ-L3', title: 'Bernstein-Vazirani Secret #1', category: 'BV Algorithm', interaction_type: 'bv_secret', mode: 'bv', difficulty: 'medium', label: 'Query the phase oracle once and recover hidden string s', secret: '101', hint: 'Click Query Phase Oracle and read the 100% peak.' },
    { level: 4, id: 'AQ-L4', title: 'Bernstein-Vazirani Secret #2', category: 'BV Algorithm', interaction_type: 'bv_secret', mode: 'bv', difficulty: 'medium', label: 'Recover the second hidden 3-bit string in 1 query', secret: '110', hint: 'Read the single bar at 100% probability.' },
    { level: 5, id: 'AQ-L5', title: 'Grover Search Amplification', category: 'Grover O(√N)', interaction_type: 'grover_k', mode: 'grover', difficulty: 'hard', label: 'Amplify target |101⟩ (N=8) to ≥ 90% probability', n: 3, target: 5, optimalK: 2, hint: 'Optimal iterations: k* = ⌊(π/4)√8⌋ = 2.' },
  ],
  'lab-mission': [
    { level: 1, id: 'LM-L1', title: 'Level 1: State Space (Unit 1)', category: 'Unit 1 Mission', interaction_type: 'bloch', difficulty: 'easy', label: 'Prepare |+⟩ on the 3D Bloch sphere (θ=90°, φ=0°)', targetTheta: 90, targetPhi: 0, targetKet: '|+⟩', hint: 'Apply H or slide θ to 90°.' },
    { level: 2, id: 'LM-L2', title: 'Level 2: Measurement (Unit 2)', category: 'Unit 2 Mission', interaction_type: 'measurement', difficulty: 'easy', label: 'Predict P(|0⟩) for θ=60° in the Z basis', stateTheta: 60, statePhi: 0, basis: 'Z', hint: 'cos²(30°) = 75%.' },
    { level: 3, id: 'LM-L3', title: 'Level 3: Quantum Gates (Unit 3)', category: 'Unit 3 Mission', interaction_type: 'circuit_1q', mode: '1q', difficulty: 'medium', label: 'Build a circuit turning |0⟩ into |-⟩', start: '0', targetTheta: 90, targetPhi: 180, targetKet: '|-⟩', maxGates: 2, hint: 'X followed by H.' },
    { level: 4, id: 'LM-L4', title: 'Level 4: Entanglement (Unit 4)', category: 'Unit 4 Mission', interaction_type: 'chsh', mode: 'chsh', difficulty: 'medium', label: 'Violate the classical CHSH bound (S ≥ 2.7)', targetS: 2.7, hint: 'Tune Bob angle near 45°.' },
    { level: 5, id: 'LM-L5', title: 'Level 5: Complexity (Unit 5)', category: 'Unit 5 Mission', interaction_type: 'bv_secret', mode: 'bv', difficulty: 'hard', label: 'Recover secret s=011 using Bernstein-Vazirani in 1 query', secret: '011', hint: 'Run oracle query and read the peak state.' },
  ],
};

module.exports = { SEQUENTIAL_LEVELS };
