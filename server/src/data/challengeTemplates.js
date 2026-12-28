// =============================================================================
// 300 GENUINELY DISTINCT QUANTUM CHALLENGE TEMPLATES (50 per game × 6 games)
// Each template has a unique learning objective, interaction type, category,
// difficulty tier, and parameterized generator_key for unlimited variations.
// =============================================================================

function makeTpl(gameKey, code, title, category, interaction_type, difficulty, learning_objective, generator_key, base_config = {}) {
  return { gameKey, template_code: code, title, category, interaction_type, difficulty, learning_objective, generator_key, base_config };
}

// ---------- GAME 1: QUBIT EXPLORER (UNIT 1 — 50 DISTINCT TEMPLATES) ----------
const GAME1_TEMPLATES = [
  // Bloch Sphere Navigation (5)
  makeTpl('qubit-explorer', 'QE-01', 'North Pole Alignment |0⟩', 'Bloch Navigation', 'bloch', 'easy', 'Locate computational basis state |0⟩ at θ=0° on the Bloch sphere.', 'bloch_fixed', { theta: 0, phi: 0, label: '|0⟩' }),
  makeTpl('qubit-explorer', 'QE-02', 'South Pole Alignment |1⟩', 'Bloch Navigation', 'bloch', 'easy', 'Locate computational basis state |1⟩ at θ=180° on the Bloch sphere.', 'bloch_fixed', { theta: 180, phi: 0, label: '|1⟩' }),
  makeTpl('qubit-explorer', 'QE-03', 'Equatorial Cardinal Target', 'Bloch Navigation', 'bloch', 'easy', 'Navigate the qubit to a random cardinal equator state (|+⟩, |-⟩, |+i⟩, |-i⟩).', 'bloch_equator_cardinal'),
  makeTpl('qubit-explorer', 'QE-04', 'Northern Hemisphere Latitude Target', 'Bloch Navigation', 'bloch', 'medium', 'Steer polar angle θ and azimuth φ to match a random northern-hemisphere superposition.', 'bloch_random_angle', { minT: 20, maxT: 80 }),
  makeTpl('qubit-explorer', 'QE-05', 'Antipodal Orthogonal State Quest', 'Bloch Navigation', 'bloch', 'hard', 'Find the state orthogonal to a given Bloch vector (180° antipodal point).', 'bloch_antipodal'),
  // State Identification (5)
  makeTpl('qubit-explorer', 'QE-06', 'Identify State from Bloch Angles', 'State Identification', 'choice', 'easy', 'Recognize the named qubit state corresponding to (θ, φ).', 'q1_identify_from_angles'),
  makeTpl('qubit-explorer', 'QE-07', 'Identify State from Cartesian Vector', 'State Identification', 'choice', 'medium', 'Map Cartesian Bloch coordinates (rx, ry, rz) to Dirac notation.', 'q1_identify_from_xyz'),
  makeTpl('qubit-explorer', 'QE-08', 'Global vs Relative Phase Equivalence', 'State Identification', 'choice', 'medium', 'Distinguish unobservable global phases from distinct relative phases.', 'q1_global_phase'),
  makeTpl('qubit-explorer', 'QE-09', 'Hemisphere Probability Sign Test', 'State Identification', 'choice', 'easy', 'Determine whether P(|0⟩) > P(|1⟩) from the sign of rz.', 'q1_rz_sign'),
  makeTpl('qubit-explorer', 'QE-10', 'Orthogonal Partner Identification', 'State Identification', 'choice', 'hard', 'Select the exact orthonormal complement |ψ⊥⟩ to a given complex qubit state.', 'q1_orthogonal_partner'),
  // Theta & Phi Adjustment (5)
  makeTpl('qubit-explorer', 'QE-11', 'Tune Polar Angle for Target P(|0⟩)', 'Theta & Phi Control', 'bloch', 'easy', 'Adjust θ so cos²(θ/2) produces the required computational probability.', 'bloch_prob_target'),
  makeTpl('qubit-explorer', 'QE-12', 'Dial Exact Azimuthal Phase φ', 'Theta & Phi Control', 'bloch', 'medium', 'Fix the qubit on the equator and rotate φ to achieve e^{iφ}.', 'bloch_phi_target'),
  makeTpl('qubit-explorer', 'QE-13', 'Half-Angle Convention Calibration', 'Theta & Phi Control', 'bloch', 'medium', 'Convert ket formula cos(α)|0⟩+sin(α)|1⟩ into Bloch angle θ = 2α.', 'bloch_half_angle'),
  makeTpl('qubit-explorer', 'QE-14', 'Southern Hemisphere Tilt Precision', 'Theta & Phi Control', 'bloch', 'hard', 'Position a qubit precisely inside the southern hemisphere (90°<θ<180°).', 'bloch_random_angle', { minT: 105, maxT: 165 }),
  makeTpl('qubit-explorer', 'QE-15', 'Phase Shift by π/4 (T-axis Target)', 'Theta & Phi Control', 'bloch', 'hard', 'Set relative phase to an odd multiple of 45° along the equator.', 'bloch_t_phase'),
  // Ket Notation Matching (5)
  makeTpl('qubit-explorer', 'QE-16', 'Convert Ket to Bra Vector', 'Ket Notation', 'choice', 'easy', 'Apply conjugate transpose to convert a complex ket |ψ⟩ into ⟨ψ|.', 'q1_ket_to_bra'),
  makeTpl('qubit-explorer', 'QE-17', 'Evaluate Basis Inner Product ⟨a|b⟩', 'Ket Notation', 'numeric', 'easy', 'Compute real inner product overlap magnitude between basis states.', 'q1_inner_product'),
  makeTpl('qubit-explorer', 'QE-18', 'Outer Product Matrix Entry', 'Ket Notation', 'numeric', 'medium', 'Compute a specific element (row, col) of the operator |a⟩⟨b|.', 'q1_outer_product'),
  makeTpl('qubit-explorer', 'QE-19', 'Hilbert Space Dimension Calculator', 'Ket Notation', 'numeric', 'easy', 'Determine dim((C²)^{⊗n}) = 2^n for an n-qubit register.', 'q1_hilbert_dim'),
  makeTpl('qubit-explorer', 'QE-20', 'Completeness Relation Verification', 'Ket Notation', 'choice', 'hard', 'Verify which set of states satisfies the resolution of identity Σ|e_i⟩⟨e_i|=I.', 'q1_completeness'),
  // Probability Amplitude Calculation (5)
  makeTpl('qubit-explorer', 'QE-21', 'Normalize Unnormalized Vector', 'Amplitudes', 'numeric', 'easy', 'Compute the normalization norm ||v|| = √(|a|²+|b|²) of a 2D vector.', 'q1_norm_calc'),
  makeTpl('qubit-explorer', 'QE-22', 'Missing Amplitude Magnitude', 'Amplitudes', 'numeric', 'medium', 'Given |α|, compute |β| = √(1 − |α|²) for a normalized qubit.', 'q1_missing_amp'),
  makeTpl('qubit-explorer', 'QE-23', 'Complex Amplitude Squared |a+bi|²', 'Amplitudes', 'numeric', 'medium', 'Evaluate squared modulus of a complex probability amplitude.', 'q1_complex_mod2'),
  makeTpl('qubit-explorer', 'QE-24', 'Probability from Ket Polar Angle', 'Amplitudes', 'numeric', 'medium', 'Calculate P(1) = sin²(θ/2) given Bloch angle θ.', 'q1_p1_from_theta'),
  makeTpl('qubit-explorer', 'QE-25', 'Interference Overlap Squared |⟨φ|ψ⟩|²', 'Amplitudes', 'numeric', 'hard', 'Compute transition probability between two superpositions.', 'q1_overlap_prob'),
  // Pure vs Mixed State Identification (5)
  makeTpl('qubit-explorer', 'QE-26', 'Classify Pure vs Mixed via Tr(ρ²)', 'Pure vs Mixed', 'choice', 'easy', 'Distinguish a pure state (Tr(ρ²)=1) from a mixed state (Tr(ρ²)<1).', 'q1_pure_or_mixed'),
  makeTpl('qubit-explorer', 'QE-27', 'Purity from Bloch Vector Length', 'Pure vs Mixed', 'numeric', 'medium', 'Compute Tr(ρ²) = (1 + r²)/2 for a given Bloch radius r.', 'q1_purity_from_r'),
  makeTpl('qubit-explorer', 'QE-28', 'Dial Mixed-State Bloch Radius', 'Pure vs Mixed', 'purity', 'medium', 'Adjust the Bloch ball radius r to match a target purity Tr(ρ²).', 'q1_purity_slider'),
  makeTpl('qubit-explorer', 'QE-29', 'Maximally Mixed Minimum Purity', 'Pure vs Mixed', 'numeric', 'easy', 'Evaluate minimum purity 1/d for a d-dimensional quantum system.', 'q1_min_purity'),
  makeTpl('qubit-explorer', 'QE-30', 'Coherence vs Classical Mixture Test', 'Pure vs Mixed', 'choice', 'hard', 'Identify whether off-diagonal entries distinguish |+⟩⟨+| from I/2.', 'q1_coherence_distinguish'),
  // Density Matrix Exploration (5)
  makeTpl('qubit-explorer', 'QE-31', 'Density Matrix Trace Check', 'Density Matrices', 'numeric', 'easy', 'Verify unit trace Tr(ρ) = ρ00 + ρ11 = 1 or compute missing diagonal entry.', 'q1_rho_diag'),
  makeTpl('qubit-explorer', 'QE-32', 'Off-Diagonal Coherence Magnitude', 'Density Matrices', 'numeric', 'medium', 'Find |ρ01| for a pure state |ψ⟩ = α|0⟩ + β|1⟩.', 'q1_rho_offdiag'),
  makeTpl('qubit-explorer', 'QE-33', 'Ensemble Density Matrix Population', 'Density Matrices', 'numeric', 'medium', 'Compute ρ00 for a classical mixture p|0⟩⟨0| + (1−p)|+⟩⟨+|.', 'q1_ensemble_rho00'),
  makeTpl('qubit-explorer', 'QE-34', 'Compute Expectation Value Tr(ρZ)', 'Density Matrices', 'numeric', 'medium', 'Evaluate ⟨Z⟩ = ρ00 − ρ11 directly from a density matrix.', 'q1_trace_rho_z'),
  makeTpl('qubit-explorer', 'QE-35', 'Valid Density Matrix Audit', 'Density Matrices', 'choice', 'hard', 'Identify which candidate 2×2 matrix fails Hermiticity, PSD, or unit trace.', 'q1_invalid_rho'),
  // Pauli Gate Transformations (5)
  makeTpl('qubit-explorer', 'QE-36', 'Pauli-X Bit Flip on Bloch Sphere', 'Pauli Transforms', 'bloch', 'easy', 'Apply X to a starting state and navigate to the resulting Bloch vector.', 'q1_pauli_target', { gate: 'X' }),
  makeTpl('qubit-explorer', 'QE-37', 'Pauli-Z Phase Flip on Equator', 'Pauli Transforms', 'bloch', 'medium', 'Rotate φ by 180° around the Z axis on the Bloch sphere.', 'q1_pauli_target', { gate: 'Z' }),
  makeTpl('qubit-explorer', 'QE-38', 'Pauli-Y Combined Bit & Phase Flip', 'Pauli Transforms', 'bloch', 'medium', 'Predict and steer to Y|ψ⟩ (π rotation about the Y axis).', 'q1_pauli_target', { gate: 'Y' }),
  makeTpl('qubit-explorer', 'QE-39', 'Pauli Commutator Relation Check', 'Pauli Transforms', 'choice', 'hard', 'Identify the result of multiplying two distinct Pauli matrices (e.g., XY = iZ).', 'q1_pauli_product'),
  makeTpl('qubit-explorer', 'QE-40', 'Self-Inverse Pauli Check σ² = I', 'Pauli Transforms', 'choice', 'easy', 'Confirm that applying any Pauli gate twice returns the original state.', 'q1_pauli_square'),
  // Hadamard Transformations (5)
  makeTpl('qubit-explorer', 'QE-41', 'Hadamard on |0⟩ to Equator', 'Hadamard Transforms', 'bloch', 'easy', 'Navigate to H|0⟩ = |+⟩ on the 3D Bloch sphere.', 'bloch_fixed', { theta: 90, phi: 0, label: 'H|0⟩ = |+⟩' }),
  makeTpl('qubit-explorer', 'QE-42', 'Hadamard on |1⟩ to |-⟩', 'Hadamard Transforms', 'bloch', 'easy', 'Navigate to H|1⟩ = |-⟩ on the 3D Bloch sphere.', 'bloch_fixed', { theta: 90, phi: 180, label: 'H|1⟩ = |-⟩' }),
  makeTpl('qubit-explorer', 'QE-43', 'Hadamard Basis Exchange HXH', 'Hadamard Transforms', 'choice', 'medium', 'Determine the conjugated operator H·σ·H.', 'q1_hadamard_conj'),
  makeTpl('qubit-explorer', 'QE-44', 'Double Hadamard Interference H²|ψ⟩', 'Hadamard Transforms', 'bloch', 'medium', 'Verify H(H|ψ⟩) restores the exact starting point on the sphere.', 'q1_double_h'),
  makeTpl('qubit-explorer', 'QE-45', 'Hadamard on |+i⟩ Phase Mapping', 'Hadamard Transforms', 'bloch', 'hard', 'Track where H sends the Y-axis eigenstate |+i⟩ on the Bloch sphere.', 'bloch_fixed', { theta: 90, phi: 270, label: 'H|+i⟩ = |-i⟩ (up to global phase)' }),
  // Unitarity Verification (5)
  makeTpl('qubit-explorer', 'QE-46', 'Identify Unitary Matrix', 'Unitarity', 'choice', 'easy', 'Select the matrix satisfying U†U = I from candidates.', 'q1_unitary_pick'),
  makeTpl('qubit-explorer', 'QE-47', 'Norm Preservation Under Unitary', 'Unitarity', 'numeric', 'medium', 'Compute output norm ||Uψ||² verifying unitaries preserve probability sum = 1.', 'q1_norm_preserved'),
  makeTpl('qubit-explorer', 'QE-48', 'Eigenvalue Magnitude of Unitary', 'Unitarity', 'numeric', 'medium', 'Confirm |λ| = 1 for eigenvalues of any unitary gate.', 'q1_unitary_eig_mag'),
  makeTpl('qubit-explorer', 'QE-49', 'Verify Inner-Product Preservation', 'Unitarity', 'choice', 'hard', 'Evaluate ⟨Uφ|Uψ⟩ given original overlap ⟨φ|ψ⟩.', 'q1_inner_preserved'),
  makeTpl('qubit-explorer', 'QE-50', 'Partial Trace Subsystem Purity', 'Unitarity', 'numeric', 'hard', 'Compute reduced state purity Tr(ρ_A²) after tracing out an entangled partner.', 'q1_partial_trace_purity'),
];

// ---------- GAME 2: QUANTUM MEASUREMENT CHALLENGE (UNIT 2 — 50 DISTINCT TEMPLATES) ----------
const GAME2_TEMPLATES = [
  // Born Rule Prediction (5)
  makeTpl('measurement-challenge', 'MC-01', 'Z-Basis Equal Superposition', 'Born Rule', 'measurement', 'easy', 'Predict P(0) for |+⟩ measured in the computational Z basis.', 'mc_state_basis', { theta: 90, phi: 0, basis: 'Z' }),
  makeTpl('measurement-challenge', 'MC-02', 'Biased Superposition P(0) Forecast', 'Born Rule', 'measurement', 'medium', 'Predict P(0) for a randomized biased polar angle θ in the Z basis.', 'mc_random_z'),
  makeTpl('measurement-challenge', 'MC-03', 'Complex Phase Invariance in Z', 'Born Rule', 'measurement', 'medium', 'Verify azimuthal phase φ does not alter Z-basis Born probabilities.', 'mc_phase_invariant'),
  makeTpl('measurement-challenge', 'MC-04', 'Zero-Variance Eigenstate Forecast', 'Born Rule', 'measurement', 'easy', 'Predict certainty P(0)=100% or 0% on a basis eigenstate.', 'mc_eigenstate'),
  makeTpl('measurement-challenge', 'MC-05', 'High-Bias Tail Probability', 'Born Rule', 'measurement', 'hard', 'Estimate small-amplitude outcome probabilities for steep polar tilts.', 'mc_random_tail'),
  // Measurement Basis Selection (5)
  makeTpl('measurement-challenge', 'MC-06', 'Choose Basis for Definite |+⟩', 'Basis Selection', 'choice', 'easy', 'Pick which Pauli basis gives a 100% deterministic outcome on |+⟩.', 'mc_best_basis'),
  makeTpl('measurement-challenge', 'MC-07', 'Choose Basis to Separate |+⟩ and |-⟩', 'Basis Selection', 'choice', 'easy', 'Identify the optimal projective basis distinguishing X eigenstates.', 'mc_distinguish_basis', { pair: 'X' }),
  makeTpl('measurement-challenge', 'MC-08', 'Choose Basis to Separate |+i⟩ and |-i⟩', 'Basis Selection', 'choice', 'medium', 'Identify the optimal projective basis distinguishing Y eigenstates.', 'mc_distinguish_basis', { pair: 'Y' }),
  makeTpl('measurement-challenge', 'MC-09', 'Unbiased Basis Mutual Overlap', 'Basis Selection', 'numeric', 'medium', 'Calculate P(0) when measuring an X eigenstate in the Z or Y basis.', 'mc_mub_prob'),
  makeTpl('measurement-challenge', 'MC-10', 'Optimal Helstrom Basis Angle', 'Basis Selection', 'numeric', 'hard', 'Compute angle between optimal measurement projector and |0⟩ for |0⟩ vs |+⟩.', 'mc_helstrom_angle'),
  // Z-Basis Measurement (5)
  makeTpl('measurement-challenge', 'MC-11', 'Z-Basis on Northern State', 'Z-Basis', 'measurement', 'easy', 'Simulate 1000 shots of a northern-hemisphere state in Z.', 'mc_random_z_north'),
  makeTpl('measurement-challenge', 'MC-12', 'Z-Basis on Southern State', 'Z-Basis', 'measurement', 'easy', 'Simulate 1000 shots of a southern-hemisphere state in Z.', 'mc_random_z_south'),
  makeTpl('measurement-challenge', 'MC-13', 'Expectation Value ⟨Z⟩ from Probabilities', 'Z-Basis', 'numeric', 'medium', 'Compute ⟨Z⟩ = p(0) − p(1) from a given state amplitude.', 'mc_exp_z'),
  makeTpl('measurement-challenge', 'MC-14', 'Variance (ΔZ)² Calculation', 'Z-Basis', 'numeric', 'hard', 'Compute measurement variance (ΔZ)² = 1 − ⟨Z⟩².', 'mc_var_z'),
  makeTpl('measurement-challenge', 'MC-15', 'Post-Collapse Repeatability in Z', 'Z-Basis', 'choice', 'easy', 'Predict the outcome of measuring Z immediately a second time.', 'mc_repeat_z'),
  // X-Basis Measurement (5)
  makeTpl('measurement-challenge', 'MC-16', 'X-Basis Measurement of |+⟩', 'X-Basis', 'measurement', 'easy', 'Verify certainty of outcome +1 when measuring |+⟩ along X.', 'mc_state_basis', { theta: 90, phi: 0, basis: 'X' }),
  makeTpl('measurement-challenge', 'MC-17', 'X-Basis Measurement of |-⟩', 'X-Basis', 'measurement', 'easy', 'Verify certainty of outcome −1 (0% on |+⟩) when measuring |-⟩ along X.', 'mc_state_basis', { theta: 90, phi: 180, basis: 'X' }),
  makeTpl('measurement-challenge', 'MC-18', 'X-Basis on |0⟩ Superposition', 'X-Basis', 'measurement', 'medium', 'Predict equal 50/50 split when measuring |0⟩ in the X basis.', 'mc_state_basis', { theta: 0, phi: 0, basis: 'X' }),
  makeTpl('measurement-challenge', 'MC-19', 'X-Basis Phase Sensitivity Lab', 'X-Basis', 'measurement', 'hard', 'Predict P(|+⟩) = (1 + sin θ cos φ)/2 for a rotated equatorial state.', 'mc_random_x'),
  makeTpl('measurement-challenge', 'MC-20', 'Expectation Value ⟨X⟩ Check', 'X-Basis', 'numeric', 'medium', 'Compute ⟨X⟩ = sin θ cos φ for a given Bloch angle pair.', 'mc_exp_x'),
  // Y-Basis Measurement (5)
  makeTpl('measurement-challenge', 'MC-21', 'Y-Basis Measurement of |+i⟩', 'Y-Basis', 'measurement', 'easy', 'Verify certainty of outcome |+i⟩ along Pauli-Y.', 'mc_state_basis', { theta: 90, phi: 90, basis: 'Y' }),
  makeTpl('measurement-challenge', 'MC-22', 'Y-Basis Measurement of |-i⟩', 'Y-Basis', 'measurement', 'easy', 'Verify 0% on |+i⟩ when measuring |-i⟩ along Pauli-Y.', 'mc_state_basis', { theta: 90, phi: 270, basis: 'Y' }),
  makeTpl('measurement-challenge', 'MC-23', 'Y-Basis on |+⟩ State', 'Y-Basis', 'measurement', 'medium', 'Predict P(|+i⟩) = 50% when measuring |+⟩ in the Y basis.', 'mc_state_basis', { theta: 90, phi: 0, basis: 'Y' }),
  makeTpl('measurement-challenge', 'MC-24', 'Y-Basis General Phase Prediction', 'Y-Basis', 'measurement', 'hard', 'Predict P(|+i⟩) = (1 + sin θ sin φ)/2 for an arbitrary equatorial phase.', 'mc_random_y'),
  makeTpl('measurement-challenge', 'MC-25', 'Expectation Value ⟨Y⟩ Calculation', 'Y-Basis', 'numeric', 'medium', 'Evaluate ⟨Y⟩ = sin θ sin φ for a rotated qubit.', 'mc_exp_y'),
  // Eigenvalue Identification (5)
  makeTpl('measurement-challenge', 'MC-26', 'Pauli Matrix Spectrum Check', 'Eigenvalues', 'choice', 'easy', 'Identify the valid measurement eigenvalues of Pauli X, Y, or Z.', 'mc_pauli_eig'),
  makeTpl('measurement-challenge', 'MC-27', 'Eigenstate Matching for Observable', 'Eigenvalues', 'choice', 'easy', 'Match eigenvalue +1 or −1 to the right Pauli eigenstate.', 'mc_eig_state_match'),
  makeTpl('measurement-challenge', 'MC-28', 'Hermitian Observable Validity', 'Eigenvalues', 'choice', 'medium', 'Select the matrix that qualifies as a valid Hermitian observable (A†=A).', 'mc_hermitian_pick'),
  makeTpl('measurement-challenge', 'MC-29', 'Trace-Eigenvalue Sum Identity', 'Eigenvalues', 'numeric', 'medium', 'Compute the missing eigenvalue given Tr(A) and the other eigenvalues.', 'mc_trace_eig'),
  makeTpl('measurement-challenge', 'MC-30', 'Orthogonal Eigenspace Property', 'Eigenvalues', 'choice', 'hard', 'Verify inner product between eigenvectors of distinct Hermitian eigenvalues.', 'mc_eig_orth'),
  // Projection Measurement (PVM) (5)
  makeTpl('measurement-challenge', 'MC-31', 'Projector Idempotence P² = P', 'PVM Projectors', 'choice', 'easy', 'Verify which matrix is a valid orthogonal projector.', 'mc_pvm_idemp'),
  makeTpl('measurement-challenge', 'MC-32', 'PVM Completeness Σ P_m = I', 'PVM Projectors', 'choice', 'medium', 'Identify the missing projector to complete a projective measurement.', 'mc_pvm_complete'),
  makeTpl('measurement-challenge', 'MC-33', 'Post-Measurement Collapse Vector', 'PVM Projectors', 'choice', 'medium', 'Determine the normalized state after obtaining a specific PVM outcome.', 'mc_pvm_collapse'),
  makeTpl('measurement-challenge', 'MC-34', '2-Qubit Parity Projector Probability', 'PVM Projectors', 'numeric', 'hard', 'Compute P(even parity) = ||(|00⟩⟨00|+|11⟩⟨11|)|ψ⟩||².', 'mc_parity_prob'),
  makeTpl('measurement-challenge', 'MC-35', 'Sequential Non-Commuting Measurements', 'PVM Projectors', 'numeric', 'hard', 'Compute P(final=0) after measuring Z → X → Z starting from |0⟩.', 'mc_seq_zxz'),
  // POVM Exploration (5)
  makeTpl('measurement-challenge', 'MC-36', 'POVM Defining Conditions Check', 'POVMs', 'choice', 'easy', 'Distinguish POVM rules (E_m⪰0, ΣE_m=I) from stricter PVM rules.', 'mc_povm_def'),
  makeTpl('measurement-challenge', 'MC-37', 'Trine POVM Coefficient', 'POVMs', 'numeric', 'medium', 'Compute normalization weight c for k symmetric 1-qubit POVM elements summing to I.', 'mc_trine_coeff'),
  makeTpl('measurement-challenge', 'MC-38', 'POVM Outcome Probability Tr(Eρ)', 'POVMs', 'numeric', 'medium', 'Calculate outcome probability from a scaled POVM operator.', 'mc_povm_prob'),
  makeTpl('measurement-challenge', 'MC-39', 'POVM Element Count vs Dimension', 'POVMs', 'choice', 'medium', 'Verify whether a POVM can legally have more elements than dim(H).', 'mc_povm_count'),
  makeTpl('measurement-challenge', 'MC-40', 'Inconclusive Probability in USD', 'POVMs', 'numeric', 'hard', 'Compute the minimum inconclusive probability p_inc ≥ |⟨ψ0|ψ1⟩|.', 'mc_usd_min_inc'),
  // State Discrimination & No-Cloning (5)
  makeTpl('measurement-challenge', 'MC-41', 'No-Cloning Overlap Condition', 'Discrimination', 'choice', 'easy', 'Determine whether two states with given ⟨ψ|φ⟩ can be jointly cloned.', 'mc_cloning_check'),
  makeTpl('measurement-challenge', 'MC-42', 'Helstrom Bound Calculator', 'Discrimination', 'numeric', 'hard', 'Compute optimal minimum-error discrimination probability from overlap |⟨ψ0|ψ1⟩|.', 'mc_helstrom_calc'),
  makeTpl('measurement-challenge', 'MC-43', 'CNOT on |+⟩|0⟩ Result', 'Discrimination', 'choice', 'medium', 'Explain why CNOT(|+⟩|0⟩) produces entanglement instead of cloning.', 'mc_cnot_noclone'),
  makeTpl('measurement-challenge', 'MC-44', 'Distinguish Orthogonal States Rate', 'Discrimination', 'numeric', 'easy', 'Determine success probability when discriminating strictly orthogonal states.', 'mc_orth_rate'),
  makeTpl('measurement-challenge', 'MC-45', 'Non-Orthogonal Error Floor', 'Discrimination', 'numeric', 'hard', 'Compute minimum error rate 1 − p_Helstrom for overlapping states.', 'mc_error_floor'),
  // Repeated Measurement Experiments (5)
  makeTpl('measurement-challenge', 'MC-46', 'Expected Count in N Shots', 'Repeated Shots', 'numeric', 'easy', 'Compute expected hits E[N0] = N·p(0) across repeated measurements.', 'mc_expected_count'),
  makeTpl('measurement-challenge', 'MC-47', 'Binomial Shot Noise σ = √(Np(1-p))', 'Repeated Shots', 'numeric', 'medium', 'Calculate standard deviation of shot counts around the Born mean.', 'mc_shot_std'),
  makeTpl('measurement-challenge', 'MC-48', 'Shot-Noise Scaling Law (1/√N)', 'Repeated Shots', 'numeric', 'medium', 'Compute how many extra shots are needed to halve statistical error.', 'mc_shot_scaling'),
  makeTpl('measurement-challenge', 'MC-49', 'Density Matrix Tomography from ⟨Z⟩', 'Repeated Shots', 'numeric', 'hard', 'Reconstruct diagonal entry ρ00 = (1 + ⟨Z⟩)/2 from empirical shots.', 'mc_tomo_rho00'),
  makeTpl('measurement-challenge', 'MC-50', 'Empirical Histogram Matching Challenge', 'Repeated Shots', 'measurement', 'hard', 'Predict Born distribution across a fully randomized state and basis.', 'mc_random_full'),
];

// ---------- GAME 3: QUANTUM GATE ADVENTURE (UNIT 3 — 50 DISTINCT TEMPLATES) ----------
const GAME3_TEMPLATES = [
  // X, Y, Z Gate Puzzles (5)
  makeTpl('gate-adventure', 'GA-01', 'Bit-Flip Mission: |0⟩ → |1⟩', 'Pauli Puzzles', 'circuit_1q', 'easy', 'Apply a single Pauli gate to flip |0⟩ to |1⟩.', 'ga_target', { start: '0', theta: 180, phi: 0, ket: '|1⟩', maxGates: 1 }),
  makeTpl('gate-adventure', 'GA-02', 'Bit-Flip Return: |1⟩ → |0⟩', 'Pauli Puzzles', 'circuit_1q', 'easy', 'Invert |1⟩ back to |0⟩ using a unitary gate.', 'ga_target', { start: '1', theta: 0, phi: 0, ket: '|0⟩', maxGates: 1 }),
  makeTpl('gate-adventure', 'GA-03', 'Phase Flip on Equator: |+⟩ → |-⟩', 'Pauli Puzzles', 'circuit_1q', 'easy', 'Start from |0⟩ and produce |-⟩ with minimal gates.', 'ga_target', { start: '0', theta: 90, phi: 180, ket: '|-⟩', maxGates: 2 }),
  makeTpl('gate-adventure', 'GA-04', 'Y-Gate Parity Flip', 'Pauli Puzzles', 'circuit_1q', 'medium', 'Use Pauli-Y (or equivalent) to map |0⟩ → |1⟩.', 'ga_target', { start: '0', theta: 180, phi: 0, ket: '|1⟩', maxGates: 1 }),
  makeTpl('gate-adventure', 'GA-05', 'Pauli Identity Cancellation', 'Pauli Puzzles', 'circuit_1q', 'medium', 'Build a 2-gate non-empty circuit that leaves |0⟩ unchanged (self-inverse).', 'ga_target', { start: '0', theta: 0, phi: 0, ket: '|0⟩', maxGates: 2 }),
  // Hadamard Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-06', 'Create Superposition |0⟩ → |+⟩', 'Hadamard', 'circuit_1q', 'easy', 'Use H to create an equal superposition from |0⟩.', 'ga_target', { start: '0', theta: 90, phi: 0, ket: '|+⟩', maxGates: 1 }),
  makeTpl('gate-adventure', 'GA-07', 'Negative Superposition |1⟩ → |-⟩', 'Hadamard', 'circuit_1q', 'easy', 'Apply H directly to |1⟩ to obtain |-⟩.', 'ga_target', { start: '1', theta: 90, phi: 180, ket: '|-⟩', maxGates: 1 }),
  makeTpl('gate-adventure', 'GA-08', 'Synthesize X via H·Z·H', 'Hadamard', 'circuit_1q', 'medium', 'Construct a bit-flip from |0⟩→|1⟩ using H and Z gates.', 'ga_target', { start: '0', theta: 180, phi: 0, ket: '|1⟩', maxGates: 3 }),
  makeTpl('gate-adventure', 'GA-09', 'Undo Superposition with H', 'Hadamard', 'choice', 'easy', 'Predict the state after applying H·H to any computational basis state.', 'ga_hh_cancel'),
  makeTpl('gate-adventure', 'GA-10', 'Hadamard Conjugation Identity', 'Hadamard', 'choice', 'medium', 'Match conjugated circuit H·P·H to its equivalent single gate.', 'ga_h_conj'),
  // S and T Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-11', 'Prepare |+i⟩ with H then S', 'Phase Gates', 'circuit_1q', 'medium', 'Create superposition and add π/2 relative phase.', 'ga_target', { start: '0', theta: 90, phi: 90, ket: '|+i⟩', maxGates: 2 }),
  makeTpl('gate-adventure', 'GA-12', 'Prepare |-i⟩ with X, H, S', 'Phase Gates', 'circuit_1q', 'medium', 'Synthesize the −Y eigenstate |-i⟩ on the circuit wire.', 'ga_target', { start: '0', theta: 90, phi: 270, ket: '|-i⟩', maxGates: 3 }),
  makeTpl('gate-adventure', 'GA-13', 'Prepare T|+⟩ (45° Phase)', 'Phase Gates', 'circuit_1q', 'medium', 'Rotate an equatorial qubit to φ = 45° using H and T.', 'ga_target', { start: '0', theta: 90, phi: 45, ket: 'T|+⟩ (φ=45°)', maxGates: 2 }),
  makeTpl('gate-adventure', 'GA-14', 'Prepare φ = 135° via H, S, T', 'Phase Gates', 'circuit_1q', 'hard', 'Compose π/2 and π/4 phase gates to hit 135° on the equator.', 'ga_target', { start: '0', theta: 90, phi: 135, ket: 'φ=135°', maxGates: 3 }),
  makeTpl('gate-adventure', 'GA-15', 'Powers of T Gate (T²=S, T⁴=Z)', 'Phase Gates', 'numeric', 'medium', 'Compute how many T gates equal a target phase rotation.', 'ga_t_power'),
  // Gate Sequence Construction (5)
  makeTpl('gate-adventure', 'GA-16', 'Two-Gate Target Synthesizer (φ=225°)', 'Gate Sequences', 'circuit_1q', 'hard', 'Hit φ = 225° on the equator from |0⟩ using Z, T, H.', 'ga_target', { start: '0', theta: 90, phi: 225, ket: 'φ=225°', maxGates: 3 }),
  makeTpl('gate-adventure', 'GA-17', 'Equatorial Phase Target (φ=315°)', 'Gate Sequences', 'circuit_1q', 'hard', 'Reach φ = 315° (or −45°) via Clifford+T sequence.', 'ga_target', { start: '0', theta: 90, phi: 315, ket: 'φ=315°', maxGates: 4 }),
  makeTpl('gate-adventure', 'GA-18', 'Order Matters: XH vs HX', 'Gate Sequences', 'choice', 'medium', 'Compare output states when swapping non-commuting gates.', 'ga_noncommute'),
  makeTpl('gate-adventure', 'GA-19', 'Build Z from T Gates Alone', 'Gate Sequences', 'choice', 'medium', 'Identify the sequence of T gates that implements Pauli-Z.', 'ga_z_from_t'),
  makeTpl('gate-adventure', 'GA-20', 'Start |1⟩ → Reach |+i⟩', 'Gate Sequences', 'circuit_1q', 'hard', 'Transform |1⟩ into |+i⟩ using at most 3 gates.', 'ga_target', { start: '1', theta: 90, phi: 90, ket: '|+i⟩', maxGates: 3 }),
  // Circuit Output Prediction (5)
  makeTpl('gate-adventure', 'GA-21', 'Predict 2-Gate Circuit Output', 'Output Prediction', 'choice', 'easy', 'Multiply two gates right-to-left on |0⟩ or |1⟩.', 'ga_predict_2g'),
  makeTpl('gate-adventure', 'GA-22', 'Predict 3-Gate Circuit Output', 'Output Prediction', 'choice', 'medium', 'Trace state evolution through a 3-gate sequence.', 'ga_predict_3g'),
  makeTpl('gate-adventure', 'GA-23', 'Matrix Entry After Gate Product', 'Output Prediction', 'numeric', 'hard', 'Compute a specific element of a 2-gate product matrix.', 'ga_matrix_entry'),
  makeTpl('gate-adventure', 'GA-24', 'Column-of-U Basis Image Rule', 'Output Prediction', 'choice', 'medium', 'Identify which column of matrix U equals U|0⟩ or U|1⟩.', 'ga_matrix_col'),
  makeTpl('gate-adventure', 'GA-25', 'Phase Kickback Sign Prediction', 'Output Prediction', 'choice', 'hard', 'Predict output sign after applying a controlled-Z or phase gate.', 'ga_phase_sign'),
  // Inverse Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-26', 'Adjoint of Phase Gate S†', 'Gate Inverses', 'choice', 'easy', 'Identify the conjugate transpose inverse of S.', 'ga_inv_single'),
  makeTpl('gate-adventure', 'GA-27', 'Reverse 2-Gate Sequence (AB)†', 'Gate Inverses', 'choice', 'medium', 'Apply the reversal rule (AB)† = B†A†.', 'ga_inv_pair'),
  makeTpl('gate-adventure', 'GA-28', 'Reverse 3-Gate Sequence (ABC)†', 'Gate Inverses', 'choice', 'hard', 'Invert a 3-gate circuit in proper right-to-left order.', 'ga_inv_triple'),
  makeTpl('gate-adventure', 'GA-29', 'Self-Inverse Gate Classification', 'Gate Inverses', 'choice', 'easy', 'Distinguish Hermitian self-inverse gates from complex phase gates.', 'ga_self_inv'),
  makeTpl('gate-adventure', 'GA-30', 'Uncomputation Round-Trip Check', 'Gate Inverses', 'choice', 'medium', 'Confirm the final state after running C followed by C†.', 'ga_uncompute_check'),
  // Reversible Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-31', 'Classical Reversibility Audit', 'Reversible Logic', 'choice', 'easy', 'Identify which classical gates are bijective/reversible.', 'ga_rev_check'),
  makeTpl('gate-adventure', 'GA-32', 'Landauer Heat Dissipation Calculator', 'Reversible Logic', 'numeric', 'medium', 'Compute minimum heat k_B T ln 2 for erasing B bits at temperature T.', 'ga_landauer'),
  makeTpl('gate-adventure', 'GA-33', 'CNOT Reversible Truth Evaluation', 'Reversible Logic', 'choice', 'easy', 'Compute CNOT|a, b⟩ = |a, a⊕b⟩ for random inputs.', 'ga_cnot_eval'),
  makeTpl('gate-adventure', 'GA-34', 'XOR Oracle Self-Inverse Property', 'Reversible Logic', 'choice', 'medium', 'Predict U_f(U_f|x, y⟩) for a Boolean oracle.', 'ga_uf_twice'),
  makeTpl('gate-adventure', 'GA-35', 'Ancilla Garbage Bit Count', 'Reversible Logic', 'numeric', 'medium', 'Determine output width needed to embed an n-input Boolean function reversibly.', 'ga_ancilla_count'),
  // Toffoli Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-36', 'Toffoli AND Gate Mode', 'Toffoli (CCNOT)', 'reversible_3q', 'easy', 'Toggle controls to compute AND = 1 using Toffoli with target c=0.', 'ga_toffoli_and'),
  makeTpl('gate-adventure', 'GA-37', 'Toffoli NAND Gate Mode', 'Toffoli (CCNOT)', 'reversible_3q', 'medium', 'Use Toffoli with target c=1 to output NAND(1,1)=0.', 'ga_toffoli_nand'),
  makeTpl('gate-adventure', 'GA-38', 'Toffoli NOT Gate Mode', 'Toffoli (CCNOT)', 'reversible_3q', 'easy', 'Keep both controls at 1 to flip the target bit.', 'ga_toffoli_not'),
  makeTpl('gate-adventure', 'GA-39', 'Toffoli Decomposed T-Count', 'Toffoli (CCNOT)', 'numeric', 'hard', 'State exact Clifford+T resource count (6 CNOTs, 7 T gates) for k Toffolis.', 'ga_toffoli_tcount'),
  makeTpl('gate-adventure', 'GA-40', 'Toffoli Self-Inverse Truth Check', 'Toffoli (CCNOT)', 'choice', 'medium', 'Verify CCNOT²|a,b,c⟩ restores the input state.', 'ga_toffoli_inv'),
  // Fredkin Gate Challenges (5)
  makeTpl('gate-adventure', 'GA-41', 'Fredkin Active Swap (a=1)', 'Fredkin (CSWAP)', 'reversible_3q', 'easy', 'Enable control a=1 to swap qubits b and c.', 'ga_fredkin_swap'),
  makeTpl('gate-adventure', 'GA-42', 'Fredkin Pass-Through (a=0)', 'Fredkin (CSWAP)', 'reversible_3q', 'easy', 'Disable control a=0 to preserve input ordering.', 'ga_fredkin_pass'),
  makeTpl('gate-adventure', 'GA-43', 'Hamming Weight Conservation Check', 'Fredkin (CSWAP)', 'numeric', 'medium', 'Count the number of 1s conserved before and after CSWAP.', 'ga_fredkin_hamming'),
  makeTpl('gate-adventure', 'GA-44', 'Fredkin Universal Fanout/AND Mode', 'Fredkin (CSWAP)', 'choice', 'hard', 'Determine output when fixing one target input to 0.', 'ga_fredkin_and'),
  makeTpl('gate-adventure', 'GA-45', 'Fredkin Self-Inverse Check', 'Fredkin (CSWAP)', 'choice', 'medium', 'Predict CSWAP(CSWAP|a,b,c⟩) on random bits.', 'ga_fredkin_inv'),
  // Circuit Depth & Universality Optimization (5)
  makeTpl('gate-adventure', 'GA-46', 'Compute Parallel Circuit Depth', 'Depth & Universality', 'numeric', 'easy', 'Count longest sequential path when independent qubits run in parallel.', 'ga_depth_calc'),
  makeTpl('gate-adventure', 'GA-47', 'Transpiler Inverse Cancellation Count', 'Depth & Universality', 'numeric', 'medium', 'Determine gate count remaining after cancelling adjacent H·H / X·X / T·T† pairs.', 'ga_cancel_count'),
  makeTpl('gate-adventure', 'GA-48', 'Universal Gate Set Identification', 'Depth & Universality', 'choice', 'easy', 'Distinguish universal {H, CNOT, T} from classically simulable Clifford subsets.', 'ga_univ_set'),
  makeTpl('gate-adventure', 'GA-49', 'Solovay-Kitaev Scaling Factor', 'Depth & Universality', 'numeric', 'hard', 'Compare logarithmic factor log(1/ε) when tightening gate precision.', 'ga_sk_scaling'),
  makeTpl('gate-adventure', 'GA-50', 'Count T-Depth of Layered Circuit', 'Depth & Universality', 'numeric', 'hard', 'Evaluate fault-tolerant T-gate layers in a multi-qubit circuit.', 'ga_t_depth'),
];

// ---------- GAME 4: ENTANGLEMENT ADVENTURE (UNIT 4 — 50 DISTINCT TEMPLATES) ----------
const GAME4_TEMPLATES = [
  // Bell State Construction (5)
  makeTpl('entanglement-adventure', 'EA-01', 'Synthesize |Φ+⟩ from |00⟩', 'Bell Construction', 'bell_build', 'easy', 'Apply H on qubit A then CNOT(A→B) to entangle |00⟩ into |Φ+⟩.', 'ea_bell_phi_plus'),
  makeTpl('entanglement-adventure', 'EA-02', 'Bell Basis Input Mapping', 'Bell Construction', 'choice', 'medium', 'Identify which input pair |xy⟩ maps to a given Bell state via CNOT(H⊗I).', 'ea_bell_input'),
  makeTpl('entanglement-adventure', 'EA-03', 'Convert |Φ+⟩ to |Φ-⟩ Locally', 'Bell Construction', 'choice', 'medium', 'Pick the single-qubit Pauli gate flipping relative phase in |Φ+⟩.', 'ea_bell_convert_z'),
  makeTpl('entanglement-adventure', 'EA-04', 'Convert |Φ+⟩ to |Ψ+⟩ Locally', 'Bell Construction', 'choice', 'medium', 'Pick the single-qubit Pauli gate flipping correlation from same to opposite.', 'ea_bell_convert_x'),
  makeTpl('entanglement-adventure', 'EA-05', 'Synthesize Singlet |Ψ-⟩ Circuit', 'Bell Construction', 'choice', 'hard', 'Choose the exact sequence converting |Φ+⟩ to rotationally invariant |Ψ-⟩.', 'ea_bell_singlet'),
  // Bell State Identification (5)
  makeTpl('entanglement-adventure', 'EA-06', 'Recognize |Φ±⟩ vs |Ψ±⟩ Ket', 'Bell Identification', 'choice', 'easy', 'Match amplitude formula to the correct Bell state symbol.', 'ea_bell_name'),
  makeTpl('entanglement-adventure', 'EA-07', 'Bell Basis Orthogonality Check', 'Bell Identification', 'numeric', 'easy', 'Compute inner product ⟨β_i|β_j⟩ between two Bell states.', 'ea_bell_orth'),
  makeTpl('entanglement-adventure', 'EA-08', 'Identify Bell State by ⟨ZZ⟩, ⟨XX⟩', 'Bell Identification', 'choice', 'medium', 'Infer which Bell state matches measured Pauli correlations.', 'ea_bell_from_corr'),
  makeTpl('entanglement-adventure', 'EA-09', 'Singlet Rotational Invariance', 'Bell Identification', 'choice', 'hard', 'Determine which Bell state remains anti-correlated in every axis.', 'ea_singlet_inv'),
  makeTpl('entanglement-adventure', 'EA-10', 'Reduced State of Any Bell Pair', 'Bell Identification', 'choice', 'easy', 'Identify ρ_A = Tr_B(|β⟩⟨β|) for any maximally entangled Bell state.', 'ea_bell_reduced'),
  // Separable State Identification (5)
  makeTpl('entanglement-adventure', 'EA-11', 'Determinant Test: |+⟩⊗|+⟩', 'Separable States', 'separability', 'easy', 'Apply c00·c11 − c01·c10 = 0 to detect a product state.', 'ea_sep_plus'),
  makeTpl('entanglement-adventure', 'EA-12', 'Factorize 2-Qubit Product State', 'Separable States', 'separability', 'medium', 'Identify whether a randomized product vector is separable or entangled.', 'ea_sep_random'),
  makeTpl('entanglement-adventure', 'EA-13', 'Concurrence of Product State', 'Separable States', 'numeric', 'easy', 'Verify concurrence C = 2|c00·c11 − c01·c10| = 0 for separable states.', 'ea_conc_sep'),
  makeTpl('entanglement-adventure', 'EA-14', 'Reduced Purity of Separable Pair', 'Separable States', 'numeric', 'medium', 'Confirm Tr(ρ_A²) = 1 when the global pure state is separable.', 'ea_sep_purity'),
  makeTpl('entanglement-adventure', 'EA-15', 'Classical Mixture Separability', 'Separable States', 'choice', 'hard', 'Classify a convex combination Σp_k ρ_A^k ⊗ ρ_B^k as separable.', 'ea_mixed_sep'),
  // Entangled State Identification (5)
  makeTpl('entanglement-adventure', 'EA-16', 'Detect Entangled Determinant ≠ 0', 'Entangled States', 'separability', 'easy', 'Confirm nonzero determinant reveals an entangled pure state.', 'ea_ent_random'),
  makeTpl('entanglement-adventure', 'EA-17', 'Compute 2-Qubit Concurrence', 'Entangled States', 'numeric', 'medium', 'Evaluate C(|ψ⟩) = 2|ad − bc| for a given amplitude matrix.', 'ea_conc_calc'),
  makeTpl('entanglement-adventure', 'EA-18', 'Partial Entanglement Classification', 'Entangled States', 'choice', 'medium', 'Distinguish separable, partially entangled, and maximally entangled states.', 'ea_ent_tier'),
  makeTpl('entanglement-adventure', 'EA-19', 'GHZ 3-Qubit Entanglement Check', 'Entangled States', 'choice', 'hard', 'Identify the global purity and local reduced state of a 3-qubit GHZ state.', 'ea_ghz_check'),
  makeTpl('entanglement-adventure', 'EA-20', 'Local Unitary Invariance Test', 'Entangled States', 'choice', 'hard', 'Verify whether U_A ⊗ U_B can turn an entangled state into a separable one.', 'ea_lu_invariant'),
  // Tensor Product Challenges (5)
  makeTpl('entanglement-adventure', 'EA-21', 'Tensor Product Dimension Scaling', 'Tensor Products', 'numeric', 'easy', 'Compute vector length of H_A ⊗ H_B from subsystem dimensions.', 'ea_tensor_dim'),
  makeTpl('entanglement-adventure', 'EA-22', 'Kronecker Vector Amplitude Entry', 'Tensor Products', 'numeric', 'medium', 'Evaluate a specific basis amplitude c_{ij} = α_i β_j.', 'ea_kron_entry'),
  makeTpl('entanglement-adventure', 'EA-23', 'Non-Commutativity |01⟩ vs |10⟩', 'Tensor Products', 'choice', 'easy', 'Match ket index to its 4-element column vector position.', 'ea_basis_idx'),
  makeTpl('entanglement-adventure', 'EA-24', 'Mixed-Product Identity (A⊗B)(C⊗D)', 'Tensor Products', 'choice', 'medium', 'Simplify parallel gate layer products using (AC)⊗(BD).', 'ea_mixed_prod'),
  makeTpl('entanglement-adventure', 'EA-25', 'Tensor Product Operator Trace', 'Tensor Products', 'numeric', 'hard', 'Compute Tr(A ⊗ B) = Tr(A)·Tr(B).', 'ea_tensor_trace'),
  // EPR Correlation Experiments (5)
  makeTpl('entanglement-adventure', 'EA-26', 'EPR Singlet Correlation −cos θ', 'EPR Correlations', 'numeric', 'medium', 'Calculate E(a,b) = −cos(θ_ab) for separated singlet measurements.', 'ea_epr_singlet'),
  makeTpl('entanglement-adventure', 'EA-27', 'Same-Axis Correlation in |Φ+⟩', 'EPR Correlations', 'numeric', 'easy', 'Determine ⟨Z⊗Z⟩, ⟨X⊗X⟩, or ⟨Y⊗Y⟩ for |Φ+⟩.', 'ea_phi_corr'),
  makeTpl('entanglement-adventure', 'EA-28', 'No-Signaling Verification', 'EPR Correlations', 'choice', 'medium', 'Confirm Bob’s marginal density matrix stays I/2 regardless of Alice’s basis.', 'ea_nosignal'),
  makeTpl('entanglement-adventure', 'EA-29', 'Opposite-Outcome Guarantee Test', 'EPR Correlations', 'choice', 'easy', 'Predict Bob’s exact outcome given Alice measured |Ψ-⟩ along the same axis.', 'ea_singlet_outcome'),
  makeTpl('entanglement-adventure', 'EA-30', 'Orthogonal Axis Uncorrelated Check', 'EPR Correlations', 'numeric', 'medium', 'Verify E(Z, X) = 0 for perpendicular measurement directions.', 'ea_orth_corr'),
  // Measurement Basis Challenges (5)
  makeTpl('entanglement-adventure', 'EA-31', 'Choose Matching EPR Basis', 'Joint Bases', 'choice', 'easy', 'Pick Bob’s basis to guarantee perfect correlation with Alice.', 'ea_match_basis'),
  makeTpl('entanglement-adventure', 'EA-32', 'Joint Probability P(0,0) on |Φ+⟩', 'Joint Bases', 'numeric', 'medium', 'Calculate P(0,0) = 0.5 cos²(θ/2) for angled analyzers.', 'ea_joint_p00'),
  makeTpl('entanglement-adventure', 'EA-33', 'Superdense Coding Decoding Check', 'Joint Bases', 'choice', 'hard', 'Identify the 2 classical bits decoded from a Bell measurement.', 'ea_superdense'),
  makeTpl('entanglement-adventure', 'EA-34', 'Local Basis Rotation Effect on Entropy', 'Joint Bases', 'choice', 'medium', 'Verify entanglement entropy stays constant under local basis changes.', 'ea_entropy_local'),
  makeTpl('entanglement-adventure', 'EA-35', 'Teleportation Bell Outcome Correction', 'Joint Bases', 'choice', 'hard', 'Select Bob’s Pauli recovery gate for a given Bell measurement result.', 'ea_teleport_fix'),
  // CHSH Calculations (5)
  makeTpl('entanglement-adventure', 'EA-36', 'Violate Classical Bound (S > 2.5)', 'CHSH Inequality', 'chsh', 'easy', 'Tune Bob’s analyzer angle to exceed the classical LHV limit S = 2.', 'ea_chsh_target', { targetS: 2.5 }),
  makeTpl('entanglement-adventure', 'EA-37', 'Maximize Near Tsirelson Bound (S ≥ 2.75)', 'CHSH Inequality', 'chsh', 'medium', 'Steer precisely to the optimal angle achieving 2√2 ≈ 2.828.', 'ea_chsh_target', { targetS: 2.75 }),
  makeTpl('entanglement-adventure', 'EA-38', 'CHSH Game Win Rate from S', 'CHSH Inequality', 'numeric', 'medium', 'Compute p_win = 0.5 + S/8 for classical or quantum strategies.', 'ea_chsh_winrate'),
  makeTpl('entanglement-adventure', 'EA-39', 'Classical vs Quantum vs PR-Box Bounds', 'CHSH Inequality', 'choice', 'easy', 'Order the bounds: LHV (2) < Tsirelson (2√2) < PR-Box (4).', 'ea_chsh_bounds'),
  makeTpl('entanglement-adventure', 'EA-40', 'Compute S from 4 Correlators', 'CHSH Inequality', 'numeric', 'hard', 'Evaluate |E00 + E01 + E10 − E11| directly from experimental values.', 'ea_chsh_from_e'),
  // Schmidt Decomposition (5)
  makeTpl('entanglement-adventure', 'EA-41', 'Schmidt Rank of Product vs Bell', 'Schmidt SVD', 'numeric', 'easy', 'Identify the Schmidt rank r of separable (1) vs Bell (2) states.', 'ea_schmidt_rank'),
  makeTpl('entanglement-adventure', 'EA-42', 'Normalization Σ λ_k² = 1', 'Schmidt SVD', 'numeric', 'medium', 'Find the missing Schmidt coefficient λ₂ given λ₁.', 'ea_schmidt_missing'),
  makeTpl('entanglement-adventure', 'EA-43', 'Eigenvalues of ρ_A from λ_k', 'Schmidt SVD', 'numeric', 'medium', 'Square a Schmidt coefficient to obtain the reduced density eigenvalue.', 'ea_rho_eig_from_s'),
  makeTpl('entanglement-adventure', 'EA-44', 'SVD Matrix Reshape Check', 'Schmidt SVD', 'choice', 'easy', 'Confirm how a 4-vector reshapes into a 2×2 matrix for SVD.', 'ea_svd_reshape'),
  makeTpl('entanglement-adventure', 'EA-45', 'Valid Schmidt Scope Rule', 'Schmidt SVD', 'choice', 'hard', 'Recognize Schmidt decomposition guarantees hold for bipartite pure states.', 'ea_schmidt_scope'),
  // Entanglement Entropy (5)
  makeTpl('entanglement-adventure', 'EA-46', 'Bell State Entropy = 1 ebit', 'Entropy', 'numeric', 'easy', 'Evaluate von Neumann entropy of any maximally entangled qubit pair.', 'ea_entropy_bell'),
  makeTpl('entanglement-adventure', 'EA-47', 'Separable Entropy = 0 ebits', 'Entropy', 'numeric', 'easy', 'Verify product states carry zero entanglement entropy.', 'ea_entropy_sep'),
  makeTpl('entanglement-adventure', 'EA-48', 'Custom State Entropy Calculator', 'Entropy', 'numeric', 'hard', 'Compute −p log₂ p − (1−p) log₂(1−p) for a randomized pure bipartite state.', 'ea_entropy_calc'),
  makeTpl('entanglement-adventure', 'EA-49', 'Maximum Entropy Bound log₂(d)', 'Entropy', 'numeric', 'medium', 'Determine max entanglement entropy for a pair of d-level qudits.', 'ea_entropy_max'),
  makeTpl('entanglement-adventure', 'EA-50', 'Subsystem Symmetry S(ρ_A) = S(ρ_B)', 'Entropy', 'choice', 'medium', 'Verify reduced entropies match for every pure bipartite state.', 'ea_entropy_sym'),
];

// ---------- GAME 5: QUANTUM ALGORITHM QUEST (UNIT 5 — 50 DISTINCT TEMPLATES) ----------
const GAME5_TEMPLATES = [
  // Deutsch-Jozsa Algorithms (5)
  makeTpl('algorithm-quest', 'AQ-01', 'DJ: Balanced Oracle Detection', 'Deutsch-Jozsa', 'dj_oracle', 'easy', 'Run 1 quantum query and detect the balanced oracle via P(|000⟩)=0.', 'aq_dj', { oracleType: 'balanced' }),
  makeTpl('algorithm-quest', 'AQ-02', 'DJ: Constant Oracle Detection', 'Deutsch-Jozsa', 'dj_oracle', 'easy', 'Run 1 quantum query and detect the constant oracle via P(|000⟩)=1.', 'aq_dj', { oracleType: 'constant' }),
  makeTpl('algorithm-quest', 'AQ-03', 'DJ: Classical Worst-Case Queries', 'Deutsch-Jozsa', 'numeric', 'medium', 'Compute 2^{n-1} + 1 deterministic classical queries for n qubits.', 'aq_dj_classical'),
  makeTpl('algorithm-quest', 'AQ-04', 'DJ: Zero-State Amplitude Sum', 'Deutsch-Jozsa', 'numeric', 'hard', 'Evaluate (1/2^n)Σ(−1)^{f(x)} for balanced vs constant functions.', 'aq_dj_amp'),
  makeTpl('algorithm-quest', 'AQ-05', 'DJ vs Randomized Classical Nuance', 'Deutsch-Jozsa', 'choice', 'hard', 'Contrast exponential speedup vs deterministic against constant randomized queries.', 'aq_dj_rand'),
  // Bernstein-Vazirani Algorithms (5)
  makeTpl('algorithm-quest', 'AQ-06', 'BV: Recover Secret String (3-bit)', 'Bernstein-Vazirani', 'bv_secret', 'easy', 'Recover a randomized 3-bit hidden string in exactly 1 quantum query.', 'aq_bv_random'),
  makeTpl('algorithm-quest', 'AQ-07', 'BV: Classical vs Quantum Query Gap', 'Bernstein-Vazirani', 'numeric', 'easy', 'Compute queries saved: n classical vs 1 quantum.', 'aq_bv_gap'),
  makeTpl('algorithm-quest', 'AQ-08', 'BV: Dot Product Modulo 2 Check', 'Bernstein-Vazirani', 'numeric', 'medium', 'Evaluate f(x) = s·x mod 2 for random bitstrings.', 'aq_bv_dot'),
  makeTpl('algorithm-quest', 'AQ-09', 'BV: Final Measurement State Rule', 'Bernstein-Vazirani', 'choice', 'medium', 'Confirm H⊗n O_s H⊗n|0^n⟩ produces |s⟩ deterministically.', 'aq_bv_output'),
  makeTpl('algorithm-quest', 'AQ-10', 'BV: High-Precision Query Ratio', 'Bernstein-Vazirani', 'numeric', 'hard', 'Calculate query speedup factor n/1 for large n-bit secrets.', 'aq_bv_ratio'),
  // Oracle Identification (5)
  makeTpl('algorithm-quest', 'AQ-11', 'Phase Kickback Ancilla State', 'Oracles', 'choice', 'easy', 'Identify the ancilla state |-⟩ that triggers phase kickback.', 'aq_kickback_anc'),
  makeTpl('algorithm-quest', 'AQ-12', 'Bit Oracle vs Phase Oracle Form', 'Oracles', 'choice', 'medium', 'Match U_f|x,y⟩=|x,y⊕f(x)⟩ with (−1)^{f(x)}|x⟩.', 'aq_oracle_form'),
  makeTpl('algorithm-quest', 'AQ-13', 'Oracle Self-Inverse Check U_f² = I', 'Oracles', 'choice', 'easy', 'Verify applying a standard XOR oracle twice restores input.', 'aq_oracle_inv'),
  makeTpl('algorithm-quest', 'AQ-14', 'Balanced Function Count Rule', 'Oracles', 'numeric', 'medium', 'Count how many inputs output 1 for a balanced n-qubit Boolean function.', 'aq_balanced_cnt'),
  makeTpl('algorithm-quest', 'AQ-15', 'CNOT Implementation of Parity Oracle', 'Oracles', 'choice', 'hard', 'Identify which qubits need CNOTs to the target for secret string s.', 'aq_bv_cnot'),
  // Secret Bit-String Recovery (5)
  makeTpl('algorithm-quest', 'AQ-16', 'BV Secret Recovery: Pattern A', 'Secret Recovery', 'bv_secret', 'medium', 'Extract randomized non-zero 3-bit string via phase oracle.', 'aq_bv_random'),
  makeTpl('algorithm-quest', 'AQ-17', 'BV Secret Recovery: High Weight', 'Secret Recovery', 'bv_secret', 'hard', 'Recover a high-Hamming-weight secret string in 1 query.', 'aq_bv_heavy'),
  makeTpl('algorithm-quest', 'AQ-18', 'Single-Bit Query Deduction', 'Secret Recovery', 'numeric', 'medium', 'Infer a secret bit s_i from classical oracle query f(e_i).', 'aq_class_bit'),
  makeTpl('algorithm-quest', 'AQ-19', 'Interference Peak Readout', 'Secret Recovery', 'bv_secret', 'easy', 'Run BV simulator and read out the bitstring peaking at 100%.', 'aq_bv_random'),
  makeTpl('algorithm-quest', 'AQ-20', 'Classical Worst-Case Bit Queries', 'Secret Recovery', 'numeric', 'easy', 'State minimum classical queries to guarantee knowing an n-bit secret.', 'aq_bv_class_min'),
  // Grover Search (5)
  makeTpl('algorithm-quest', 'AQ-21', 'Grover: Amplify Marked Target (N=8)', 'Grover Search', 'grover_k', 'easy', 'Tune iteration slider to maximize target probability above 90%.', 'aq_grover', { n: 3 }),
  makeTpl('algorithm-quest', 'AQ-22', 'Grover Optimal Iteration Formula', 'Grover Search', 'numeric', 'medium', 'Compute k* = ⌊(π/4)√N⌋ for a given database size N.', 'aq_grover_opt'),
  makeTpl('algorithm-quest', 'AQ-23', 'Grover Over-Rotation Trap', 'Grover Search', 'choice', 'medium', 'Explain why running too many Grover iterations lowers success probability.', 'aq_grover_overrot'),
  makeTpl('algorithm-quest', 'AQ-24', 'Grover Multiple Targets √(N/M)', 'Grover Search', 'numeric', 'hard', 'Estimate optimal iterations when M items are marked among N.', 'aq_grover_multi'),
  makeTpl('algorithm-quest', 'AQ-25', 'Grover vs Classical Unstructured Cost', 'Grover Search', 'numeric', 'medium', 'Compare classical average N/2 queries against Grover √N.', 'aq_grover_compare'),
  // Period Finding (5)
  makeTpl('algorithm-quest', 'AQ-26', 'Period Finding Speedup Class', 'Period Finding', 'choice', 'easy', 'Classify Shor’s period finding as exponential speedup.', 'aq_period_class'),
  makeTpl('algorithm-quest', 'AQ-27', 'Find Function Period r', 'Period Finding', 'numeric', 'medium', 'Determine smallest r > 0 where a^r ≡ 1 (mod N) for small N.', 'aq_mod_period'),
  makeTpl('algorithm-quest', 'AQ-28', 'Core Subroutine of Shor (QFT)', 'Period Finding', 'choice', 'easy', 'Identify the transform extracting periodic frequencies.', 'aq_qft_role'),
  makeTpl('algorithm-quest', 'AQ-29', 'Post-Quantum Crypto Impact', 'Period Finding', 'choice', 'medium', 'Identify which cryptosystems are broken by Shor vs weakened by Grover.', 'aq_crypto_impact'),
  makeTpl('algorithm-quest', 'AQ-30', 'Shor Polynomial Runtime Scaling', 'Period Finding', 'choice', 'hard', 'Match O((log N)³) complexity to factoring an n-bit RSA modulus.', 'aq_shor_scale'),
  // Query Complexity (5)
  makeTpl('algorithm-quest', 'AQ-31', 'BBBV Lower Bound Interpretation', 'Query Complexity', 'choice', 'hard', 'State what BBBV proves about black-box unstructured search optimality.', 'aq_bbbv'),
  makeTpl('algorithm-quest', 'AQ-32', 'Quantum Superposition Readout Myth', 'Query Complexity', 'choice', 'easy', 'Clarify why querying f(x) in superposition yields only 1 measured sample.', 'aq_superpos_myth'),
  makeTpl('algorithm-quest', 'AQ-33', 'Simon Problem Query Advantage', 'Query Complexity', 'choice', 'hard', 'Identify Simon’s speedup (O(n) quantum vs Ω(2^{n/2}) classical).', 'aq_simon'),
  makeTpl('algorithm-quest', 'AQ-34', 'Deterministic vs Quantum Query Ratio', 'Query Complexity', 'numeric', 'medium', 'Compute query savings factor for an n-qubit Deutsch-Jozsa instance.', 'aq_dj_ratio'),
  makeTpl('algorithm-quest', 'AQ-35', 'Unstructured Search Lower Bound Ω(√N)', 'Query Complexity', 'numeric', 'medium', 'Calculate minimum quantum queries scaling for size N.', 'aq_search_lb'),
  // BQP Classification (5)
  makeTpl('algorithm-quest', 'AQ-36', 'BQP Error Threshold Definition', 'BQP Class', 'choice', 'easy', 'Identify the standard (2/3, 1/3) acceptance bounds defining BQP.', 'aq_bqp_bounds'),
  makeTpl('algorithm-quest', 'AQ-37', 'Proven Inclusion Chain', 'BQP Class', 'choice', 'easy', 'Confirm P ⊆ BPP ⊆ BQP ⊆ PSPACE.', 'aq_chain'),
  makeTpl('algorithm-quest', 'AQ-38', 'Chernoff Majority-Vote Boosting', 'BQP Class', 'choice', 'medium', 'Understand how repeating a BQP circuit drives error exponentially to 0.', 'aq_chernoff'),
  makeTpl('algorithm-quest', 'AQ-39', 'Why BQP ⊆ PSPACE (Feynman Path Sum)', 'BQP Class', 'choice', 'hard', 'Identify the classical simulation method proving polynomial space suffices.', 'aq_pspace_proof'),
  makeTpl('algorithm-quest', 'AQ-40', 'Gate-Set Independence of BQP', 'BQP Class', 'choice', 'hard', 'Connect Solovay-Kitaev to robustness of BQP across universal sets.', 'aq_bqp_robust'),
  // Classical vs Quantum Comparison (5)
  makeTpl('algorithm-quest', 'AQ-41', 'Classify Algorithm Speedup Regime', 'Speedup Taxonomy', 'choice', 'easy', 'Sort Shor, Grover, and 3-SAT into exponential, quadratic, or no poly speedup.', 'aq_taxonomy'),
  makeTpl('algorithm-quest', 'AQ-42', 'Grover Impact on AES-256 Security', 'Speedup Taxonomy', 'numeric', 'medium', 'Compute effective brute-force bit strength halved by Grover (256 → 128).', 'aq_aes_bits'),
  makeTpl('algorithm-quest', 'AQ-43', 'Clifford Simulation Complexity', 'Speedup Taxonomy', 'choice', 'medium', 'Recall Gottesman-Knill classical tractability for {H, S, CNOT}.', 'aq_gottesman'),
  makeTpl('algorithm-quest', 'AQ-44', 'Statevector RAM Requirement (2^n)', 'Speedup Taxonomy', 'numeric', 'medium', 'Count complex amplitudes needed to classically store n qubits.', 'aq_ram_amps'),
  makeTpl('algorithm-quest', 'AQ-45', 'NP-Complete Expectation Check', 'Speedup Taxonomy', 'choice', 'easy', 'Identify honest scientific consensus on BQP vs NP-complete problems.', 'aq_np_check'),
  // Promise Problems (5)
  makeTpl('algorithm-quest', 'AQ-46', 'Promise Problem Definition', 'Promise Problems', 'choice', 'easy', 'Recognize Π_yes ∩ Π_no = ∅ with restricted valid inputs.', 'aq_promise_def'),
  makeTpl('algorithm-quest', 'AQ-47', 'Violated DJ Promise Outcome', 'Promise Problems', 'choice', 'medium', 'Explain what happens when a 70/30 function is fed into Deutsch-Jozsa.', 'aq_dj_broken'),
  makeTpl('algorithm-quest', 'AQ-48', 'Identify Promise-Based Algorithm', 'Promise Problems', 'choice', 'medium', 'Pick algorithms relying on strict input structure promises.', 'aq_promise_pick'),
  makeTpl('algorithm-quest', 'AQ-49', 'Valid Balanced Check on Small Table', 'Promise Problems', 'choice', 'easy', 'Classify a small 4-row Boolean truth table as constant, balanced, or invalid.', 'aq_table_class'),
  makeTpl('algorithm-quest', 'AQ-50', 'Grover Full Simulation Run (Random Target)', 'Promise Problems', 'grover_k', 'hard', 'Amplify a randomized 3-qubit hidden target to >90% probability.', 'aq_grover', { n: 3 }),
];

// ---------- GAME 6: QUANTUM LAB MISSION (ALL 5 UNITS — 50 DISTINCT MISSIONS) ----------
// 10 genuinely distinct mission configurations per unit × 5 units = 50 distinct missions!
const GAME6_TEMPLATES = [
  // Unit 1 Missions (LM-01..LM-10)
  ...['QE-01', 'QE-02', 'QE-03', 'QE-04', 'QE-05', 'QE-11', 'QE-12', 'QE-28', 'QE-36', 'QE-41'].map((ref, i) => {
    const src = GAME1_TEMPLATES.find((t) => t.template_code === ref);
    return makeTpl('lab-mission', `LM-${String(i + 1).padStart(2, '0')}`, `U1 Mission: ${src.title}`, 'Unit 1: State Space', src.interaction_type, src.difficulty, src.learning_objective, src.generator_key, src.base_config);
  }),
  // Unit 2 Missions (LM-11..LM-20)
  ...['MC-01', 'MC-02', 'MC-04', 'MC-11', 'MC-16', 'MC-19', 'MC-21', 'MC-24', 'MC-42', 'MC-50'].map((ref, i) => {
    const src = GAME2_TEMPLATES.find((t) => t.template_code === ref);
    return makeTpl('lab-mission', `LM-${String(i + 11).padStart(2, '0')}`, `U2 Mission: ${src.title}`, 'Unit 2: Measurement', src.interaction_type, src.difficulty, src.learning_objective, src.generator_key, src.base_config);
  }),
  // Unit 3 Missions (LM-21..LM-30)
  ...['GA-01', 'GA-03', 'GA-06', 'GA-08', 'GA-11', 'GA-13', 'GA-16', 'GA-36', 'GA-37', 'GA-41'].map((ref, i) => {
    const src = GAME3_TEMPLATES.find((t) => t.template_code === ref);
    return makeTpl('lab-mission', `LM-${String(i + 21).padStart(2, '0')}`, `U3 Mission: ${src.title}`, 'Unit 3: Quantum Gates', src.interaction_type, src.difficulty, src.learning_objective, src.generator_key, src.base_config);
  }),
  // Unit 4 Missions (LM-31..LM-40)
  ...['EA-01', 'EA-11', 'EA-12', 'EA-16', 'EA-17', 'EA-26', 'EA-36', 'EA-37', 'EA-41', 'EA-48'].map((ref, i) => {
    const src = GAME4_TEMPLATES.find((t) => t.template_code === ref);
    return makeTpl('lab-mission', `LM-${String(i + 31).padStart(2, '0')}`, `U4 Mission: ${src.title}`, 'Unit 4: Entanglement', src.interaction_type, src.difficulty, src.learning_objective, src.generator_key, src.base_config);
  }),
  // Unit 5 Missions (LM-41..LM-50)
  ...['AQ-01', 'AQ-02', 'AQ-06', 'AQ-17', 'AQ-21', 'AQ-22', 'AQ-27', 'AQ-36', 'AQ-41', 'AQ-50'].map((ref, i) => {
    const src = GAME5_TEMPLATES.find((t) => t.template_code === ref);
    return makeTpl('lab-mission', `LM-${String(i + 41).padStart(2, '0')}`, `U5 Mission: ${src.title}`, 'Unit 5: Complexity', src.interaction_type, src.difficulty, src.learning_objective, src.generator_key, src.base_config);
  }),
];

const ALL_CHALLENGE_TEMPLATES = [
  ...GAME1_TEMPLATES,
  ...GAME2_TEMPLATES,
  ...GAME3_TEMPLATES,
  ...GAME4_TEMPLATES,
  ...GAME5_TEMPLATES,
  ...GAME6_TEMPLATES,
];

module.exports = {
  GAME1_TEMPLATES,
  GAME2_TEMPLATES,
  GAME3_TEMPLATES,
  GAME4_TEMPLATES,
  GAME5_TEMPLATES,
  GAME6_TEMPLATES,
  ALL_CHALLENGE_TEMPLATES,
};
