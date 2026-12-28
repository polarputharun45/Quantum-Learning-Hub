const { initSchema } = require('./schema');
const { getDb, transaction } = require('./connection');
const { hashPassword } = require('../utils/security');
const { ALL_CHALLENGE_TEMPLATES } = require('../data/challengeTemplates');
const { MANDATORY_250 } = require('../data/mandatoryBank');
const { NUMERICAL_PROBLEMS } = require('../data/numericalAndCodingBank');
const { CODING_60 } = require('../data/coding60Bank');
const config = require('../config');

const COURSE_DATA = {
  code: 'CSE218',
  title: 'Quantum Computation and Information',
  institution: 'Kalasalingam Academy of Research and Education',
  description:
    'Deemed to be University (NAAC A++ Grade). Comprehensive course covering mathematical foundations of quantum mechanics, measurement theory, reversible quantum circuits, entanglement, and quantum computational complexity.',
  credits: 3,
  total_hours: 75,
  ltpxc: '2-0-2-0-3',
  objectives: [
    'To introduce the mathematical foundations and postulates of quantum mechanics for quantum computation.',
    'To understand quantum states, measurements, density matrices, and quantum information representation.',
    'To study quantum gates, reversible computation, and quantum circuit models.',
    'To analyze composite quantum systems, entanglement, and quantum correlations.',
    'To explore quantum computational complexity and the computational advantages of quantum algorithms.',
  ],
  outcomes: [
    { code: 'CO1', text: 'Explain the mathematical framework and postulates of quantum mechanics used in quantum computing.' },
    { code: 'CO2', text: 'Analyze quantum measurements, observables, density operators, and state evolution.' },
    { code: 'CO3', text: 'Design and simulate quantum circuits using universal quantum gates and reversible computation.' },
    { code: 'CO4', text: 'Evaluate entangled quantum systems and quantum correlations using tensor product formalism.' },
    { code: 'CO5', text: 'Explain quantum computational complexity and distinguish quantum computational models from classical computation.' },
  ],
  tools: ['Qiskit-Aer statevector_simulator (local)', 'NumPy', 'SciPy', 'Matplotlib'],
  textbooks: [
    'J. J. Sakurai and Jim Napolitano, Modern Quantum Mechanics, 3rd Edition, Cambridge University Press, 2021.',
    'Michael A. Nielsen and Isaac L. Chuang, Quantum Computation and Quantum Information, 10th Anniversary Edition, Cambridge University Press, 2010.',
    'R. Shankar, Principles of Quantum Mechanics, 2nd Edition, Springer, 2012.',
    'Chris Bernhardt, Quantum Computing: An Applied Approach, Springer, 2020.',
  ],
  references: [
    'Scott Aaronson, Quantum Computing Since Democritus, Cambridge University Press, 2013.',
    'Eleanor Rieffel and Wolfgang Polak, Quantum Computing: A Gentle Introduction, MIT Press, 2014.',
    'Phillip Kaye, Raymond Laflamme, and Michele Mosca, An Introduction to Quantum Computing, Oxford University Press, 2007.',
    'David J. Griffiths and Darrell F. Schroeter, Introduction to Quantum Mechanics, 3rd Edition, Cambridge University Press, 2018.',
    'John Preskill, Lecture Notes on Quantum Computation, California Institute of Technology (Open Course Notes).',
  ],
};

const UNITS_DATA = [
  {
    unit_number: 1,
    title: 'State Space & Postulates of QM',
    summary: 'Hilbert space, Dirac bra-ket notation, the four postulates, state vectors, density matrices, pure vs mixed states, partial trace, and Bloch sphere parameterisation.',
    course_outcome: 'CO1',
    theory_hours: 9,
    lab_hours: 6,
    topics: [
      {
        slug: 'hilbert-space',
        title: 'Hilbert Space',
        difficulty: 'beginner',
        estimated_minutes: 25,
        subtopics: ['Complex vector spaces', 'Inner products and norms', 'Orthonormal bases and completeness'],
        simple_definition: 'A Hilbert space is a complete complex vector space equipped with an inner product where quantum states live.',
        beginner_explanation: 'Think of a Hilbert space like 2D or 3D space, except coordinates can be complex numbers and every state arrow has length 1. For a single qubit, that space is just C²—two complex numbers that tell us the amplitudes of being |0⟩ or |1⟩.',
        detailed_explanation: 'Formally, a Hilbert space H is a vector space over C endowed with a sesquilinear, positive-definite inner product ⟨φ|ψ⟩ that induces the norm ||ψ|| = √⟨ψ|ψ⟩ and is complete under the resulting metric (every Cauchy sequence converges in H). In finite-dimensional quantum computing (n qubits), H = (C²)^{⊗n} ≅ C^{2^n}, so every Cauchy sequence automatically converges. Orthonormal bases {|e_i⟩} satisfy ⟨e_i|e_j⟩ = δ_{ij} and the resolution of identity Σ_i |e_i⟩⟨e_i| = I.',
        mathematical_representation: '\\mathcal{H}_n = (\\mathbb{C}^2)^{\\otimes n} \\cong \\mathbb{C}^{2^n}, \\quad \\langle \\phi | \\psi \\rangle = \\sum_{i=0}^{2^n-1} \\phi_i^* \\psi_i',
        derivation: 'Given any vector |ψ⟩ ∈ H and an orthonormal basis {|e_i⟩}, write |ψ⟩ = Σ_j c_j |e_j⟩. Taking the inner product with ⟨e_i| gives ⟨e_i|ψ⟩ = Σ_j c_j ⟨e_i|e_j⟩ = Σ_j c_j δ_{ij} = c_i. Substituting back yields |ψ⟩ = (Σ_i |e_i⟩⟨e_i|)|ψ⟩, proving completeness Σ_i |e_i⟩⟨e_i| = I.',
        solved_examples: [
          { problem: 'Compute the inner product ⟨φ|ψ⟩ for |φ⟩ = (1, i)^T/√2 and |ψ⟩ = (1, -i)^T/√2.', solution: '⟨φ| = (1, -i)/√2 (complex conjugate transpose). Then ⟨φ|ψ⟩ = (1·1 + (-i)(-i))/2 = (1 - 1)/2 = 0. Thus |φ⟩ and |ψ⟩ are orthogonal!' },
        ],
        applications: ['Representing multi-qubit registers in quantum algorithms', 'Quantum error-correcting code subspaces', 'Signal processing and Fourier analysis'],
        common_mistakes: ['Forgetting to take the complex conjugate of the first vector in ⟨φ|ψ⟩', 'Assuming dimensionality grows linearly (n) instead of exponentially (2^n) with qubit count'],
        key_takeaways: ['An n-qubit state lives in C^{2^n}.', 'Physical states are unit vectors: ||ψ|| = 1.', 'Inner products measure overlap and orthogonality.'],
        formulas: [
          { label: 'Inner Product', latex: '\\langle \\phi | \\psi \\rangle = \\phi^\\dagger \\psi = \\sum_i \\phi_i^* \\psi_i', description: 'Sesquilinear inner product (conjugate linear in the first argument).' },
          { label: 'Normalization Condition', latex: '\\|\\psi\\|^2 = \\langle \\psi | \\psi \\rangle = 1', description: 'Required so measurement probabilities sum to 1.' },
          { label: 'Completeness Relation', latex: '\\sum_{i} |i\\rangle\\langle i| = I', description: 'Resolution of the identity for an orthonormal basis.' },
        ],
      },
      {
        slug: 'dirac-bra-ket-notation',
        title: 'Dirac Bra-Ket Notation',
        difficulty: 'beginner',
        estimated_minutes: 25,
        subtopics: ['Kets as column vectors', 'Bras as conjugate transpose row vectors', 'Outer products and projectors'],
        simple_definition: 'Dirac notation writes quantum state vectors as kets |ψ⟩ and their dual conjugate-transpose row vectors as bras ⟨ψ|.',
        beginner_explanation: 'Imagine splitting the word "bracket" in half: ⟨bra| + |ket⟩. Putting them together ⟨φ|ψ⟩ gives a single number (inner product). Putting them back-to-back |ψ⟩⟨φ| gives a matrix (outer product)!',
        detailed_explanation: 'Introduced by Paul Dirac, bra-ket notation cleanly separates abstract Hilbert-space vectors from basis representations. A ket |ψ⟩ ∈ H corresponds to a column vector; its dual bra ⟨ψ| = |ψ⟩† ∈ H* is the conjugate transpose row vector. Linear operators act from the left on kets (A|ψ⟩) and from the right on bras (⟨ψ|A). For Hermitian A, (A|ψ⟩)† = ⟨ψ|A.',
        mathematical_representation: '|0\\rangle = \\begin{pmatrix}1\\\\0\\end{pmatrix},\\quad |1\\rangle = \\begin{pmatrix}0\\\\1\\end{pmatrix},\\quad \\langle\\psi| = |\\psi\\rangle^\\dagger = (\\alpha^*, \\beta^*)',
        derivation: 'For |ψ⟩ = α|0⟩ + β|1⟩, the outer product is |ψ⟩⟨ψ| = (α|0⟩ + β|1⟩)(α*⟨0| + β*⟨1|) = |α|²|0⟩⟨0| + αβ*|0⟩⟨1| + α*β|1⟩⟨0| + |β|²|1⟩⟨1|, which is a rank-1 projection matrix satisfying (|ψ⟩⟨ψ|)² = |ψ⟩⟨ψ| when ⟨ψ|ψ⟩ = 1.',
        solved_examples: [
          { problem: 'Compute the outer product |0⟩⟨1| as a 2×2 matrix.', solution: '|0⟩⟨1| = [1, 0]^T · [0, 1] = [[0, 1], [0, 0]]. Applied to |1⟩ it produces |0⟩; applied to |0⟩ it gives 0.' },
        ],
        applications: ['Writing quantum circuits and operators compactly', 'Spectral decomposition of observables', 'Expressing density matrices and projectors'],
        common_mistakes: ['Swapping ket and bra when computing scalar vs matrix products', 'Ignoring complex conjugation in ⟨ψ| = (α*, β*)'],
        key_takeaways: ['⟨φ|ψ⟩ is a complex scalar; |φ⟩⟨ψ| is an operator/matrix.', '⟨φ|ψ⟩* = ⟨ψ|φ⟩.', 'Every operator can be expanded in outer products Σ A_{ij}|i⟩⟨j|.'],
        formulas: [
          { label: 'Superposition Ket', latex: '|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle, \\quad |\\alpha|^2 + |\\beta|^2 = 1', description: 'General single-qubit pure state.' },
          { label: 'Outer Product', latex: '|\\phi\\rangle\\langle\\psi| = \\phi \\psi^\\dagger', description: 'Produces a linear operator mapping |ψ⟩ to |φ⟩ (for normalized |ψ⟩).' },
          { label: 'Conjugate Symmetry', latex: '\\langle \\phi | \\psi \\rangle^* = \\langle \\psi | \\phi \\rangle', description: 'Reversing a bracket conjugates the scalar.' },
        ],
      },
      {
        slug: 'four-postulates',
        title: 'The Four Postulates of Quantum Mechanics',
        difficulty: 'intermediate',
        estimated_minutes: 30,
        subtopics: ['State space postulate', 'Unitary evolution postulate', 'Measurement postulate', 'Composite systems postulate'],
        simple_definition: 'Four mathematical rules define how quantum states are represented, how they evolve, how we measure them, and how systems combine.',
        beginner_explanation: 'Think of the four postulates as the rulebook of a quantum computer: (1) states are unit vectors, (2) closed evolution rotates vectors cleanly (unitary), (3) measuring yields probabilistic outcomes, and (4) combining qubits multiplies their spaces (tensor product).',
        detailed_explanation: 'Following Nielsen & Chuang: Postulate 1 (State Space): Every isolated physical system is associated with a complex Hilbert space H, and its state is completely described by a unit vector |ψ⟩ ∈ H. Postulate 2 (Evolution): The evolution of a closed quantum system is described by a unitary transformation |ψ′⟩ = U|ψ⟩ (in continuous time, the Schrödinger equation iℏ d|ψ⟩/dt = H|ψ⟩ gives U = e^{-iHt/ℏ}). Postulate 3 (Measurement): Measurements are described by operators {M_m} with Σ_m M_m†M_m = I; outcome m occurs with p(m) = ⟨ψ|M_m†M_m|ψ⟩ and leaves the state M_m|ψ⟩/√p(m). Postulate 4 (Composite Systems): The state space of a composite system is the tensor product H_A ⊗ H_B.',
        mathematical_representation: 'U^\\dagger U = I, \\quad \\sum_m M_m^\\dagger M_m = I, \\quad \\mathcal{H}_{AB} = \\mathcal{H}_A \\otimes \\mathcal{H}_B',
        derivation: 'From Schrödinger’s equation iℏ d|ψ(t)⟩/dt = H|ψ(t)⟩ with time-independent Hermitian H (H† = H), the solution is |ψ(t)⟩ = exp(-iHt/ℏ)|ψ(0)⟩. Letting U(t) = exp(-iHt/ℏ), we have U†(t) = exp(+iH†t/ℏ) = exp(+iHt/ℏ) = U(-t), hence U†(t)U(t) = I.',
        solved_examples: [
          { problem: 'Does the operator M_0 = |0⟩⟨0|, M_1 = |1⟩⟨1| satisfy Postulate 3?', solution: 'M_0†M_0 + M_1†M_1 = |0⟩⟨0| + |1⟩⟨1| = I. Yes, it is a valid computational-basis measurement.' },
        ],
        applications: ['Deriving all quantum gates and algorithms', 'Analyzing noise and open quantum systems', 'Building multi-qubit simulators'],
        common_mistakes: ['Forgetting normalization after measurement collapse', 'Using direct sum ⊕ instead of tensor product ⊗ for combining qubits'],
        key_takeaways: ['Closed evolution is linear and norm-preserving (unitary).', 'Measurement is generally non-unitary and probabilistic.', 'Composite spaces grow as 2^n via tensor products.'],
        formulas: [
          { label: 'Schrödinger Equation', latex: 'i\\hbar \\frac{d|\\psi(t)\\rangle}{dt} = H|\\psi(t)\\rangle', description: 'Continuous-time evolution generated by Hermitian Hamiltonian H.' },
          { label: 'Measurement Completeness', latex: '\\sum_m M_m^\\dagger M_m = I', description: 'Ensures total measurement probability equals 1.' },
          { label: 'Post-Measurement State', latex: '|\\psi\'\\rangle = \\frac{M_m|\\psi\\rangle}{\\sqrt{\\langle\\psi|M_m^\\dagger M_m|\\psi\\rangle}}', description: 'Normalized collapsed state after observing outcome m.' },
        ],
      },
      {
        slug: 'state-vectors',
        title: 'State Vectors',
        difficulty: 'beginner',
        estimated_minutes: 20,
        subtopics: ['Computational basis', 'Superposition and amplitudes', 'Global vs relative phase'],
        simple_definition: 'A state vector is a normalized column vector of complex probability amplitudes describing a pure quantum state.',
        beginner_explanation: 'A classical bit is either 0 or 1. A qubit state vector holds two complex numbers (α, β) such that |α|² + |β|² = 1. Global phase (multiplying the whole vector by e^{iγ}) changes nothing observable, while relative phase between |0⟩ and |1⟩ creates quantum interference!',
        detailed_explanation: 'For a single qubit, |ψ⟩ = α|0⟩ + β|1⟩ with α, β ∈ C and |α|² + |β|² = 1. Two states differing by a global phase e^{iγ} yield identical measurement probabilities in every basis: |⟨m|e^{iγ}|ψ⟩|² = |⟨m|ψ⟩|². Important single-qubit basis states include |+⟩ = (|0⟩+|1⟩)/√2, |-⟩ = (|0⟩-|1⟩)/√2, |+i⟩ = (|0⟩+i|1⟩)/√2, and |-i⟩ = (|0⟩-i|1⟩)/√2.',
        mathematical_representation: '|+\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}, \\quad |-\\rangle = \\frac{|0\\rangle - |1\\rangle}{\\sqrt{2}}, \\quad e^{i\\gamma}|\\psi\\rangle \\equiv |\\psi\\rangle',
        derivation: 'Suppose |ψ′⟩ = e^{iγ}|ψ⟩. For any measurement operator M_m, p′(m) = ⟨ψ′|M_m†M_m|ψ′⟩ = e^{-iγ}e^{iγ}⟨ψ|M_m†M_m|ψ⟩ = p(m). Thus global phase is physically unobservable.',
        solved_examples: [
          { problem: 'Normalize the unnormalized vector v = (3, 4i)^T.', solution: '||v|| = √(|3|² + |4i|²) = √(9 + 16) = 5. Normalized state vector: |ψ⟩ = (3/5)|0⟩ + (4i/5)|1⟩.' },
        ],
        applications: ['Initializing quantum circuits', 'Quantum interference in Hadamard transforms', 'Encoding data into amplitude vectors'],
        common_mistakes: ['Treating relative phase (like |+⟩ vs |-⟩) as unobservable', 'Forgetting to normalize after adding two state vectors'],
        key_takeaways: ['Global phase is unobservable; relative phase drives interference.', 'Probabilities are squared magnitudes of amplitudes.', '|+⟩ and |-⟩ differ only by relative phase yet are orthogonal.'],
        formulas: [
          { label: 'Plus and Minus States', latex: '|\\pm\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle \\pm |1\\rangle)', description: 'Eigenstates of the Pauli-X operator.' },
          { label: 'Normalization Factor', latex: '|\\psi\\rangle = \\frac{v}{\\sqrt{\\langle v|v\\rangle}}', description: 'Dividing any nonzero vector by its norm produces a valid state.' },
        ],
      },
      {
        slug: 'density-matrices',
        title: 'Density Matrices',
        difficulty: 'intermediate',
        estimated_minutes: 30,
        subtopics: ['Ensemble representation', 'Properties: Hermitian, PSD, unit trace', 'Unitary evolution of ρ'],
        simple_definition: 'A density matrix ρ generalizes state vectors to describe both pure quantum states and classical probability mixtures (ensembles) of quantum states.',
        beginner_explanation: 'Sometimes you do not know for sure which quantum state a qubit is in—maybe there is a 50% chance it is |0⟩ and a 50% chance it is |1⟩. A single ket vector cannot express that classical uncertainty, so we bundle all possibilities into a matrix ρ = Σ p_i |ψ_i⟩⟨ψ_i|.',
        detailed_explanation: 'Given an ensemble {(p_i, |ψ_i⟩)} where p_i ≥ 0 and Σ p_i = 1, the density operator is ρ = Σ_i p_i |ψ_i⟩⟨ψ_i|. A valid operator ρ is a density matrix if and only if: (1) Hermitian (ρ† = ρ), (2) Positive semidefinite (⟨φ|ρ|φ⟩ ≥ 0 for all |φ⟩), and (3) Unit trace (Tr(ρ) = 1). Under unitary U, ρ evolves as ρ′ = UρU†, and the expectation value of observable A is ⟨A⟩ = Tr(ρA).',
        mathematical_representation: '\\rho = \\sum_i p_i |\\psi_i\\rangle\\langle\\psi_i|, \\quad \\operatorname{Tr}(\\rho) = 1, \\quad \\rho = \\rho^\\dagger \\succeq 0',
        derivation: 'For a pure state |ψ⟩, ⟨A⟩ = ⟨ψ|A|ψ⟩ = Tr(A|ψ⟩⟨ψ|) = Tr(ρA). By linearity, for an ensemble ρ = Σ p_i |ψ_i⟩⟨ψ_i|, the average expectation value is Σ p_i ⟨ψ_i|A|ψ_i⟩ = Σ p_i Tr(|ψ_i⟩⟨ψ_i|A) = Tr(ρA).',
        solved_examples: [
          { problem: 'Find ρ for an equal classical mixture of |0⟩ and |1⟩.', solution: 'ρ = 0.5|0⟩⟨0| + 0.5|1⟩⟨1| = diag(0.5, 0.5) = I/2 (the maximally mixed qubit state).' },
        ],
        applications: ['Modeling decoherence and quantum noise', 'Quantum state tomography', 'Describing subsystems of entangled states'],
        common_mistakes: ['Confusing classical mixture I/2 with coherent superposition |+⟩⟨+| = [[0.5, 0.5], [0.5, 0.5]]', 'Forgetting that off-diagonal terms carry coherence'],
        key_takeaways: ['ρ† = ρ, ρ ⪰ 0, Tr(ρ) = 1 characterize all density operators.', 'Different ensembles can produce the exact same ρ.', 'Unitary evolution maps ρ ↦ UρU†.'],
        formulas: [
          { label: 'Density Matrix Evolution', latex: '\\rho\' = U \\rho U^\\dagger', description: 'Closed-system unitary transformation on a density operator.' },
          { label: 'Expectation Value', latex: '\\langle A \\rangle = \\operatorname{Tr}(\\rho A)', description: 'Works uniformly for pure and mixed states.' },
        ],
      },
      {
        slug: 'pure-vs-mixed-states',
        title: 'Pure vs Mixed States',
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Purity test Tr(ρ²)', 'Bloch ball interior vs surface', 'Coherence in off-diagonal elements'],
        simple_definition: 'A pure state has zero classical uncertainty (Tr(ρ²) = 1), whereas a mixed state is a statistical mixture or entangled subsystem (Tr(ρ²) < 1).',
        beginner_explanation: 'Think of the Bloch sphere as a solid globe. Pure states live strictly on the outer surface (radius r = 1). Mixed states live inside the globe (r < 1), with the completely random maximally mixed state right at the center (r = 0).',
        detailed_explanation: 'For a pure state ρ = |ψ⟩⟨ψ|, ρ² = ρ, so purity γ = Tr(ρ²) = 1 and eigenvalues are (1, 0, …, 0). For any d-dimensional mixed state, 1/d ≤ Tr(ρ²) < 1; the minimum 1/d is achieved only by the maximally mixed state ρ = I/d. Notice that for a single qubit, ρ = (I + r·σ)/2 gives Tr(ρ²) = (1 + ||r||²)/2.',
        mathematical_representation: '\\text{Pure: } \\operatorname{Tr}(\\rho^2) = 1, \\quad \\text{Mixed: } \\frac{1}{d} \\le \\operatorname{Tr}(\\rho^2) < 1',
        derivation: 'Let {λ_i} be eigenvalues of ρ with λ_i ≥ 0 and Σ λ_i = 1. Then Tr(ρ²) = Σ λ_i² ≤ (Σ λ_i)² = 1, with equality iff one λ_k = 1 and all others are 0 (pure state). By Cauchy-Schwarz, 1 = (Σ 1·λ_i)² ≤ d Σ λ_i², so Tr(ρ²) ≥ 1/d.',
        solved_examples: [
          { problem: 'Compute the purity of ρ = [[0.7, 0.2], [0.2, 0.3]].', solution: 'Tr(ρ²) = 0.7² + 0.3² + 2(0.2²) = 0.49 + 0.09 + 0.08 = 0.66 < 1. Hence ρ is a mixed state.' },
        ],
        applications: ['Characterizing qubit decoherence', 'Quantifying information loss to the environment', 'Detecting entanglement via reduced-state purity'],
        common_mistakes: ['Thinking |+⟩ is mixed because it gives 50/50 outcomes in Z-basis (it is pure: Tr(ρ²) = 1!)', 'Expecting purity to change under unitary gates (unitary gates preserve purity)'],
        key_takeaways: ['Purity Tr(ρ²) = 1 iff pure.', 'For a qubit, 0.5 ≤ Tr(ρ²) ≤ 1.', 'Off-diagonal entries represent quantum coherence.'],
        formulas: [
          { label: 'Single-Qubit Purity', latex: '\\operatorname{Tr}(\\rho^2) = \\frac{1 + |\\vec{r}|^2}{2}', description: 'Links purity directly to Bloch vector length |r|.' },
        ],
      },
      {
        slug: 'partial-trace',
        title: 'Partial Trace',
        difficulty: 'advanced',
        estimated_minutes: 30,
        subtopics: ['Reduced density operator', 'Tracing out subsystem B', 'Connection to entanglement'],
        simple_definition: 'The partial trace removes (traces out) one subsystem from a composite density matrix to yield the exact local state of the remaining subsystem.',
        beginner_explanation: 'Suppose Alice and Bob share a pair of qubits, and Alice can only measure her own qubit. What state describes everything Alice can possibly see? We average over Bob’s degrees of freedom using the partial trace ρ_A = Tr_B(ρ_AB).',
        detailed_explanation: 'For a bipartite state ρ_AB on H_A ⊗ H_B, the reduced density operator on A is defined by Tr_B(|a_1⟩⟨a_2| ⊗ |b_1⟩⟨b_2|) = |a_1⟩⟨a_2| · Tr(|b_1⟩⟨b_2|) = |a_1⟩⟨a_2|⟨b_2|b_1⟩. It is the unique linear map satisfying Tr(ρ_A (M_A)) = Tr(ρ_AB (M_A ⊗ I_B)) for all local observables M_A. Remarkably, tracing out half of a maximally entangled Bell state produces the maximally mixed state I/2!',
        mathematical_representation: '\\rho_A = \\operatorname{Tr}_B(\\rho_{AB}) = \\sum_j (I_A \\otimes \\langle j|_B)\\, \\rho_{AB}\\, (I_A \\otimes |j\\rangle_B)',
        derivation: 'Consider |Φ+⟩ = (|00⟩+|11⟩)/√2. Then ρ_AB = (1/2)(|00⟩⟨00| + |00⟩⟨11| + |11⟩⟨00| + |11⟩⟨11|). Applying Tr_B sends |0⟩⟨1| and |1⟩⟨0| to 0 and |0⟩⟨0|, |1⟩⟨1| to 1, giving ρ_A = (1/2)(|0⟩⟨0| + |1⟩⟨1|) = I/2.',
        solved_examples: [
          { problem: 'Compute Tr_B for the separable state |0⟩⟨0| ⊗ |+⟩⟨+|.', solution: 'Tr_B(|0⟩⟨0| ⊗ |+⟩⟨+|) = |0⟩⟨0| · Tr(|+⟩⟨+|) = |0⟩⟨0| · 1 = |0⟩⟨0| (pure!).' },
        ],
        applications: ['Finding local states of entangled pairs', 'Computing von Neumann entanglement entropy', 'Deriving open-system Kraus channels'],
        common_mistakes: ['Forgetting to keep cross terms when tracing out entangled states', 'Assuming reduced state of a pure bipartite state is always pure'],
        key_takeaways: ['Tr_B gives the exact local description for Alice.', 'Pure separable state ⇒ pure reduced state.', 'Pure entangled state ⇒ mixed reduced state.'],
        formulas: [
          { label: 'Partial Trace Rule', latex: '\\operatorname{Tr}_B(|a_1\\rangle\\langle a_2| \\otimes |b_1\\rangle\\langle b_2|) = |a_1\\rangle\\langle a_2|\\langle b_2|b_1\\rangle', description: 'Fundamental defining rule extended by linearity.' },
        ],
      },
      {
        slug: 'bloch-sphere-parameterisation',
        title: 'Bloch Sphere Parameterisation',
        difficulty: 'beginner',
        estimated_minutes: 25,
        subtopics: ['Polar angle θ and azimuthal angle φ', 'Cartesian Bloch vector (x, y, z)', 'Mapping single-qubit gates to rotations'],
        simple_definition: 'The Bloch sphere maps every single-qubit state to a point (x, y, z) on or inside the unit 3D sphere using angles θ and φ.',
        beginner_explanation: 'North pole is |0⟩, south pole is |1⟩, equator holds equal superpositions like |+⟩, |-⟩, |+i⟩, |-i⟩. The angle θ tilts from north to south, and φ spins around the equator representing relative phase!',
        detailed_explanation: 'Ignoring unobservable global phase, any pure qubit state can be parameterized as |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩, where θ ∈ [0, π] and φ ∈ [0, 2π). Its Bloch vector is r = (sin θ cos φ, sin θ sin φ, cos θ), satisfying r_x = Tr(ρX), r_y = Tr(ρY), r_z = Tr(ρZ), and ρ = (I + r_x X + r_y Y + r_z Z)/2. Single-qubit unitary gates act as SO(3) rotations around axes on the sphere.',
        mathematical_representation: '|\\psi\\rangle = \\cos\\frac{\\theta}{2}|0\\rangle + e^{i\\phi}\\sin\\frac{\\theta}{2}|1\\rangle, \\quad \\vec{r} = (\\sin\\theta\\cos\\phi,\\, \\sin\\theta\\sin\\phi,\\, \\cos\\theta)',
        derivation: 'Compute ⟨ψ|Z|ψ⟩ = cos²(θ/2) - sin²(θ/2) = cos θ. Compute ⟨ψ|X|ψ⟩ = 2 Re(cos(θ/2) e^{iφ} sin(θ/2)) = sin θ cos φ. Compute ⟨ψ|Y|ψ⟩ = 2 Im(cos(θ/2) e^{iφ} sin(θ/2)) = sin θ sin φ.',
        solved_examples: [
          { problem: 'Find Bloch angles (θ, φ) for |+i⟩ = (|0⟩ + i|1⟩)/√2.', solution: 'cos(θ/2) = 1/√2 ⇒ θ = π/2. e^{iφ} = i ⇒ φ = π/2. Cartesian vector: (0, 1, 0) on the +Y axis.' },
        ],
        applications: ['Visualizing Pauli and Hadamard gates geometrically', 'Designing pulse controls in superconducting & NMR qubits', 'Representing single-qubit mixed states via |r| < 1'],
        common_mistakes: ['Writing θ instead of θ/2 in the ket amplitudes (remember |0⟩ and |1⟩ are 180° apart on the sphere, yet 90° orthogonal in Hilbert space!)', 'Trying to draw entangled 2-qubit states as two independent points on the surface'],
        key_takeaways: ['Orthogonal qubit states sit antipodally (opposite poles) on the Bloch sphere.', 'Pure states satisfy |r| = 1; mixed states satisfy |r| < 1.', 'Pauli-X/Y/Z rotate by π around the X/Y/Z axes.'],
        formulas: [
          { label: 'Bloch Density Matrix', latex: '\\rho = \\frac{1}{2}(I + r_x X + r_y Y + r_z Z)', description: 'Maps any 1-qubit pure or mixed state into the Bloch ball.' },
          { label: 'Rotation Operator', latex: 'R_\\alpha(\\gamma) = e^{-i\\frac{\\gamma}{2}\\sigma_\\alpha} = \\cos\\frac{\\gamma}{2} I - i\\sin\\frac{\\gamma}{2}\\sigma_\\alpha', description: 'Rotates the Bloch vector by angle γ about axis α ∈ {x,y,z}.' },
        ],
      },
    ],
    labs: [
      {
        title: 'Lab 1.1: Qubit States as NumPy Vectors & Bloch Coordinates',
        objective: 'Represent qubit states as complex NumPy arrays, verify normalization, compute Bloch sphere coordinates (x, y, z), and prepare data for Matplotlib Bloch visualization.',
        tools: 'NumPy, Matplotlib',
        instructions: 'Create normalized column vectors for |0⟩, |1⟩, |+⟩, |-⟩, |+i⟩, and a parameterized state |ψ(θ, φ)⟩. Verify ⟨ψ|ψ⟩ = 1 and compute expectation values ⟨X⟩, ⟨Y⟩, ⟨Z⟩.',
        starter_code: `import numpy as np\n\nI = np.eye(2, dtype=complex)\nX = np.array([[0, 1], [1, 0]], dtype=complex)\nY = np.array([[0, -1j], [1j, 0]], dtype=complex)\nZ = np.array([[1, 0], [0, -1]], dtype=complex)\n\ndef qubit_state(theta, phi):\n    return np.array([np.cos(theta/2), np.exp(1j*phi)*np.sin(theta/2)], dtype=complex)\n\ndef bloch_coords(psi):\n    rx = np.real(np.vdot(psi, X @ psi))\n    ry = np.real(np.vdot(psi, Y @ psi))\n    rz = np.real(np.vdot(psi, Z @ psi))\n    return (round(float(rx), 4), round(float(ry), 4), round(float(rz), 4))\n\npsi = qubit_state(np.pi/2, np.pi/2)\nprint("Norm squared:", round(float(np.real(np.vdot(psi, psi))), 4))\nprint("Bloch coords:", bloch_coords(psi))\n`,
      },
      {
        title: 'Lab 1.2: Pauli & Hadamard Gates as Matrix Multiplications — Verifying Unitarity',
        objective: 'Construct Pauli-X, Y, Z and Hadamard H matrices, multiply them on basis states, and verify U†U = I numerically.',
        tools: 'NumPy, SciPy',
        instructions: 'Define X, Y, Z, and H. Verify H|0⟩ = |+⟩, H|1⟩ = |-⟩, and check np.allclose(U.conj().T @ U, np.eye(2)) for each gate.',
        starter_code: `import numpy as np\n\nI = np.eye(2, dtype=complex)\nX = np.array([[0, 1], [1, 0]], dtype=complex)\nY = np.array([[0, -1j], [1j, 0]], dtype=complex)\nZ = np.array([[1, 0], [0, -1]], dtype=complex)\nH = (1 / np.sqrt(2)) * np.array([[1, 1], [1, -1]], dtype=complex)\n\nfor name, U in [('X', X), ('Y', Y), ('Z', Z), ('H', H)]:\n    is_unitary = np.allclose(U.conj().T @ U, I)\n    print(f"{name} unitary:", is_unitary)\n\nket0 = np.array([1, 0], dtype=complex)\nprint("H|0> =", np.round(H @ ket0, 4))\n`,
      },
    ],
  },
  {
    unit_number: 2,
    title: 'Observables & Measurement Theory',
    summary: 'Hermitian operators, eigenvalues as measurement outcomes, Born rule, projection-valued measures, POVMs (introduction), no-cloning theorem proof, and state discrimination.',
    course_outcome: 'CO2',
    theory_hours: 9,
    lab_hours: 6,
    topics: [
      {
        slug: 'hermitian-operators',
        title: 'Hermitian Operators',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Self-adjoint condition A† = A', 'Real eigenvalues', 'Orthogonal eigenspaces'],
        simple_definition: 'A Hermitian operator is a square matrix equal to its own conjugate transpose (A† = A), representing any measurable physical observable.',
        beginner_explanation: 'Whenever you measure energy, spin, or a qubit in the Z/X/Y basis, the result must be a real number—never "3 + 2i". Hermitian matrices guarantee real measurement values and mutually exclusive (orthogonal) outcomes.',
        detailed_explanation: 'An operator A on Hilbert space H is Hermitian (self-adjoint) if A† = A, i.e., A_{ij} = A_{ji}*. By the Spectral Theorem, every finite-dimensional Hermitian operator admits a diagonalization A = Σ_i λ_i |v_i⟩⟨v_i| with real eigenvalues λ_i ∈ R and an orthonormal eigenbasis {|v_i⟩}. Pauli matrices X, Y, Z are simultaneously Hermitian and unitary.',
        mathematical_representation: 'A^\\dagger = A \\implies A = \\sum_i \\lambda_i |v_i\\rangle\\langle v_i|, \\quad \\lambda_i \\in \\mathbb{R}, \\quad \\langle v_i|v_j\\rangle = \\delta_{ij}',
        derivation: 'Let A|v⟩ = λ|v⟩ with |v⟩ ≠ 0. Taking the inner product with ⟨v| gives ⟨v|A|v⟩ = λ⟨v|v⟩. Taking the complex conjugate gives ⟨v|A†|v⟩ = λ*⟨v|v⟩. Since A† = A, λ⟨v|v⟩ = λ*⟨v|v⟩, hence λ = λ* ∈ R.',
        solved_examples: [
          { problem: 'Verify that Pauli-Y = [[0, -i], [i, 0]] is Hermitian.', solution: 'Transpose: [[0, i], [-i, 0]]. Conjugate: [[0, -i], [i, 0]] = Y. Thus Y† = Y.' },
        ],
        applications: ['Defining energy Hamiltonians', 'Pauli observables in quantum state tomography', 'Variational Quantum Eigensolver (VQE) cost functions'],
        common_mistakes: ['Forgetting that a real matrix must be symmetric (not arbitrary) to be Hermitian', 'Confusing Hermitian (A† = A) with Unitary (U† = U⁻¹)'],
        key_takeaways: ['All observables are Hermitian operators.', 'Eigenvalues are guaranteed to be real.', 'Eigenvectors of distinct eigenvalues are orthogonal.'],
        formulas: [
          { label: 'Spectral Decomposition', latex: 'A = \\sum_k \\lambda_k P_k, \\quad P_k P_j = \\delta_{kj} P_k', description: 'Expresses observable A in terms of eigenvalues and orthogonal projectors.' },
        ],
      },
      {
        slug: 'eigenvalues-measurement-outcomes',
        title: 'Eigenvalues as Measurement Outcomes',
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Possible outcomes are spectrum of A', 'Post-measurement collapse to eigenstate', 'Expectation value and variance'],
        simple_definition: 'When measuring observable A, the only possible outcomes are the eigenvalues of A, and the state immediately collapses to the corresponding eigenstate.',
        beginner_explanation: 'Pauli-Z has eigenvalues +1 (state |0⟩) and -1 (state |1⟩). So a Z-measurement can only ever return +1 or -1. If you immediately measure Z again, you get the exact same answer 100% of the time!',
        detailed_explanation: 'For Hermitian observable A = Σ_k λ_k P_k, a measurement yields outcome λ_k with probability p(λ_k) = ⟨ψ|P_k|ψ⟩ = Tr(ρ P_k). The expectation value is ⟨A⟩ = Σ_k λ_k p(λ_k) = ⟨ψ|A|ψ⟩ = Tr(ρA), and the variance is (ΔA)² = ⟨A²⟩ - ⟨A⟩². Eigenstates of A have zero variance (definite outcome).',
        mathematical_representation: '\\langle A \\rangle = \\langle \\psi | A | \\psi \\rangle = \\sum_k \\lambda_k p(\\lambda_k), \\quad (\\Delta A)^2 = \\langle A^2 \\rangle - \\langle A \\rangle^2',
        derivation: 'For state |+⟩ measured with Z = |0⟩⟨0| - |1⟩⟨1|: p(+1) = |⟨0|+⟩|² = 1/2, p(-1) = |⟨1|+⟩|² = 1/2. So ⟨Z⟩ = (+1)(1/2) + (-1)(1/2) = 0, and ⟨Z²⟩ = ⟨I⟩ = 1, giving ΔZ = 1.',
        solved_examples: [
          { problem: 'What are the outcomes and expectation value of measuring X on |+⟩?', solution: 'X|+⟩ = +1|+⟩, so outcome +1 occurs with probability 1, and ⟨X⟩ = +1, ΔX = 0.' },
        ],
        applications: ['Reading qubit answers at the end of a circuit', 'Measuring spin in Stern-Gerlach experiments', 'Quantum chemistry energy estimation'],
        common_mistakes: ['Expecting ⟨A⟩ itself to be a single-shot outcome (e.g., getting 0 when measuring Z on |+⟩)', 'Applying A directly to |ψ⟩ as a measurement instead of projecting onto eigenstates'],
        key_takeaways: ['Single-shot results ∈ spectrum(A).', 'Average over many shots → ⟨A⟩.', 'Repeated identical measurements yield the same outcome.'],
        formulas: [
          { label: 'Expectation Value', latex: '\\langle A \\rangle = \\operatorname{Tr}(\\rho A)', description: 'Statistical mean of observable A.' },
        ],
      },
      {
        slug: 'born-rule',
        title: 'The Born Rule',
        difficulty: 'beginner',
        estimated_minutes: 25,
        subtopics: ['Squared-amplitude probability rule', 'Repeated shot sampling', 'Density-matrix Born rule'],
        simple_definition: 'The Born rule states that the probability of observing measurement outcome k is the squared magnitude of the state vector’s overlap with that outcome’s eigenstate.',
        beginner_explanation: 'If |ψ⟩ = α|0⟩ + β|1⟩, you see 0 with probability |α|² and 1 with probability |β|². Running the exact same quantum circuit 1,000 times produces a histogram that matches |α|² and |β|² closely!',
        detailed_explanation: 'Max Born’s rule connects complex quantum amplitudes to real experimental frequencies: p(m) = |⟨m|ψ⟩|². More generally, for a projective measurement {P_m}, p(m) = ⟨ψ|P_m|ψ⟩ = ||P_m|ψ⟩||², and for mixed states ρ, p(m) = Tr(P_m ρ). By the Law of Large Numbers, empirical counts N_m/N converge to p(m) as shot count N → ∞ with sampling error O(1/√N).',
        mathematical_representation: 'p(m) = |\\langle m|\\psi\\rangle|^2 = \\langle\\psi|P_m|\\psi\\rangle = \\operatorname{Tr}(P_m \\rho)',
        derivation: 'For |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩, p(0) = |cos(θ/2)|² = (1 + cos θ)/2 and p(1) = |e^{iφ}sin(θ/2)|² = (1 - cos θ)/2. Note p(0) + p(1) = 1.',
        solved_examples: [
          { problem: 'For |ψ⟩ = (√3/2)|0⟩ - (i/2)|1⟩, find p(0) and p(1).', solution: 'p(0) = (√3/2)² = 3/4 = 75%, p(1) = |-i/2|² = 1/4 = 25%.' },
        ],
        applications: ['Computing output histograms in Qiskit-Aer', 'Sampling solutions from quantum algorithms', 'Tomography parameter estimation'],
        common_mistakes: ['Forgetting to square the amplitude (or taking only Re(α)² instead of |α|²)', 'Expecting exactly 500/500 hits in 1000 shots of |+⟩ (binomial variance is √250 ≈ 15.8)'],
        key_takeaways: ['Probabilities are always non-negative squared moduli.', 'Phase disappears in computational-basis probabilities unless converted via interference first.', 'Shot noise scales as 1/√N.'],
        formulas: [
          { label: 'Born Rule (Pure)', latex: 'p(0) = |\\alpha|^2,\\quad p(1) = |\\beta|^2', description: 'Computational-basis measurement probabilities.' },
        ],
      },
      {
        slug: 'projection-valued-measures',
        title: 'Projection-Valued Measures (PVMs)',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Orthogonal projectors', 'Resolution of identity', 'Repeatable measurements'],
        simple_definition: 'A PVM is a set of mutually orthogonal projection operators {P_m} summing to the identity that mathematically specifies an ideal projective measurement.',
        beginner_explanation: 'Think of projectors like clean shadows onto perpendicular axes. Each projector P_m picks out the part of |ψ⟩ pointing along outcome m, and P_m² = P_m means projecting twice changes nothing.',
        detailed_explanation: 'A collection {P_m} is a PVM (von Neumann measurement) if: (1) Hermiticity: P_m† = P_m, (2) Idempotence: P_m² = P_m, (3) Orthogonality: P_m P_n = δ_{mn} P_m, and (4) Completeness: Σ_m P_m = I. Outcome m occurs with p(m) = ⟨ψ|P_m|ψ⟩ and updates the state to P_m|ψ⟩/√p(m).',
        mathematical_representation: 'P_m^\\dagger = P_m,\\quad P_m P_n = \\delta_{mn} P_m,\\quad \\sum_m P_m = I',
        derivation: 'Given P_m = |m⟩⟨m| for orthonormal {|m⟩}: P_m† = |m⟩⟨m| = P_m; P_m P_n = |m⟩⟨m|n⟩⟨n| = δ_{mn}|m⟩⟨m| = δ_{mn}P_m; and Σ_m |m⟩⟨m| = I.',
        solved_examples: [
          { problem: 'Construct the PVM for measuring in the Hadamard {|+⟩, |-⟩} basis.', solution: 'P_+ = |+⟩⟨+| = [[0.5, 0.5], [0.5, 0.5]], P_- = |-⟩⟨-| = [[0.5, -0.5], [-0.5, 0.5]]. Notice P_+ + P_- = I and P_+ P_- = 0.' },
        ],
        applications: ['Syndrome measurements in quantum error correction', 'Idealized textbook measurements in circuits', 'Stern-Gerlach spin analyzers'],
        common_mistakes: ['Assuming P_m must always be rank-1 (degenerate subspaces give higher-rank projectors like P = |00⟩⟨00| + |11⟩⟨11|)', 'Confusing PVMs with general POVMs'],
        key_takeaways: ['PVM outcomes are strictly orthogonal and repeatable.', 'For every Hermitian observable, its eigenprojectors form a PVM.'],
        formulas: [
          { label: 'State Collapse (PVM)', latex: '|\\psi\'\\rangle = \\frac{P_m|\\psi\\rangle}{\\sqrt{\\langle\\psi|P_m|\\psi\\rangle}}', description: 'Immediate post-measurement state after outcome m.' },
        ],
      },
      {
        slug: 'povms-introduction',
        title: 'POVMs (Introduction)',
        difficulty: 'advanced',
        estimated_minutes: 25,
        subtopics: ['Positive operator-valued measures', 'Relaxing orthogonality', 'Naimark dilation concept'],
        simple_definition: 'A POVM generalizes projective measurements by using any set of positive semidefinite operators {E_m} summing to I, without requiring them to be orthogonal or projectors.',
        beginner_explanation: 'Imagine you only care about the probabilities of outcomes (like distinguishing two non-orthogonal states safely), not repeating the measurement afterward. By allowing extra "inconclusive" outcomes, POVMs can accomplish tasks standard PVMs cannot!',
        detailed_explanation: 'A Positive Operator-Valued Measure is a set {E_m} of operators satisfying E_m ⪰ 0 (positive semidefinite) and Σ_m E_m = I. Here E_m = M_m† M_m for measurement operators {M_m}. Outcome probability is p(m) = Tr(E_m ρ). Notably, a POVM can have more elements than the Hilbert space dimension (e.g., 3 symmetric trine states in C²).',
        mathematical_representation: 'E_m = M_m^\\dagger M_m \\succeq 0, \\quad \\sum_m E_m = I, \\quad p(m) = \\operatorname{Tr}(E_m \\rho)',
        derivation: 'To unambiguously distinguish |0⟩ and |+⟩, define E_1 = c|1⟩⟨1|, E_2 = c|-⟩⟨-|, and E_3 = I - E_1 - E_2 (inconclusive). Choosing c = √2/(1+√2) ensures E_3 ⪰ 0. Outcome 1 guarantees state was |+⟩; outcome 2 guarantees |0⟩; outcome 3 admits "unsure".',
        solved_examples: [
          { problem: 'Can a 1-qubit POVM have 3 outcomes?', solution: 'Yes! For example, the trine POVM E_k = (2/3)|ψ_k⟩⟨ψ_k| at 120° angles on the X-Z plane satisfies E_1 + E_2 + E_3 = I.' },
        ],
        applications: ['Unambiguous state discrimination (USD)', 'Quantum key distribution (B92 protocol)', 'Detector efficiency and noisy measurement modeling'],
        common_mistakes: ['Forgetting that E_m does NOT need E_m² = E_m', 'Thinking POVMs can clone states or violate the Helstrom bound'],
        key_takeaways: ['Every PVM is a special case of a POVM.', 'POVMs are essential when distinguishing non-orthogonal states.', 'Number of POVM elements can exceed dimension d.'],
        formulas: [
          { label: 'POVM Completeness', latex: '\\sum_m E_m = I, \\quad E_m \\succeq 0', description: 'Guarantees valid probability distribution for any state ρ.' },
        ],
      },
      {
        slug: 'no-cloning-theorem',
        title: 'No-Cloning Theorem Proof',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Statement of theorem', 'Inner-product proof', 'Linearity proof', 'Implications for QKD'],
        simple_definition: 'No unitary quantum operation can make an exact independent copy of an arbitrary unknown quantum state.',
        beginner_explanation: 'On a classical laptop, Ctrl+C copies a bit effortlessly. On a quantum computer, physics strictly forbids a universal copy machine U|ψ⟩|0⟩ = |ψ⟩|ψ⟩ because quantum evolution is linear and preserves inner products!',
        detailed_explanation: 'Theorem (Wootters & Zurek, Dieks, 1982): There exists no unitary U such that for all pure states |ψ⟩, U(|ψ⟩⊗|e⟩) = |ψ⟩⊗|ψ⟩. Proof via inner products: Suppose U clones both |ψ⟩ and |φ⟩. Then ⟨ψ|φ⟩ = ⟨ψ|φ⟩⟨e|e⟩ = (⟨ψ|⟨e|)(U†U)(|φ⟩|e⟩) = (⟨ψ|⟨ψ|)(|φ⟩|φ⟩) = (⟨ψ|φ⟩)². Thus ⟨ψ|φ⟩ ∈ {0, 1}, meaning only identical or strictly orthogonal states (like |0⟩ and |1⟩ via CNOT) can be cloned—never arbitrary unknown superpositions!',
        mathematical_representation: '\\langle\\psi|\\phi\\rangle = (\\langle\\psi|\\phi\\rangle)^2 \\implies \\langle\\psi|\\phi\\rangle \\in \\{0, 1\\}',
        derivation: 'Equivalently by linearity: if U|0⟩|0⟩ = |00⟩ and U|1⟩|0⟩ = |11⟩, then U|+⟩|0⟩ = (|00⟩+|11⟩)/√2 = |Φ+⟩ (entangled!), NOT |+⟩|+⟩ = (|00⟩+|01⟩+|10⟩+|11⟩)/2.',
        solved_examples: [
          { problem: 'Why does CNOT not violate the no-cloning theorem?', solution: 'CNOT(|0⟩|0⟩)=|00⟩ and CNOT(|1⟩|0⟩)=|11⟩ copies only orthogonal basis states. On |+⟩|0⟩ it produces an entangled Bell state, not |+⟩|+⟩.' },
        ],
        applications: ['Security foundation of Quantum Key Distribution (BB84)', 'Prevents superluminal signaling using entanglement', 'Shapes quantum error correction (encoding vs repetition copying)'],
        common_mistakes: ['Thinking you cannot copy |0⟩ and |1⟩ (orthogonal states CAN be copied)', 'Confusing quantum teleportation (which destroys the original) with cloning'],
        key_takeaways: ['Arbitrary unknown quantum states cannot be copied.', 'Two states can be jointly cloned iff they are orthogonal.', 'Protects quantum cryptography against eavesdroppers.'],
        formulas: [
          { label: 'Cloning Condition', latex: 'U(|\\psi\\rangle|0\\rangle) = |\\psi\\rangle|\\psi\\rangle \\text{ (impossible in general)}', description: 'Violates linearity and inner-product preservation for non-orthogonal states.' },
        ],
      },
      {
        slug: 'state-discrimination',
        title: 'Quantum State Discrimination',
        difficulty: 'advanced',
        estimated_minutes: 25,
        subtopics: ['Orthogonal vs non-orthogonal states', 'Helstrom bound', 'Minimum-error vs unambiguous discrimination'],
        simple_definition: 'State discrimination determines which quantum state from a known ensemble was prepared; orthogonal states are perfectly distinguishable, while non-orthogonal states cannot be distinguished with 100% certainty.',
        beginner_explanation: 'If Alice hands you either |0⟩ or |1⟩, a single Z-measurement tells you with 100% certainty. If she hands you either |0⟩ or |+⟩, they overlap (⟨0|+⟩ = 1/√2), so NO measurement in the universe can always tell them apart without either making errors or sometimes saying "I don’t know"!',
        detailed_explanation: 'Given two pure states |ψ_0⟩, |ψ_1⟩ with equal prior probability 1/2, the optimal minimum-error success probability is given by the Helstrom bound: p_succ = (1 + √(1 - |⟨ψ_0|ψ_1⟩|²))/2. For |0⟩ and |+⟩, |⟨0|+⟩| = 1/√2, giving p_succ = (1 + 1/√2)/2 ≈ 85.36%. In unambiguous discrimination (via POVM), you never misidentify, at the cost of an inconclusive probability p_inc ≥ |⟨ψ_0|ψ_1⟩|.',
        mathematical_representation: 'p_{\\text{succ}}^{\\text{Helstrom}} = \\frac{1}{2}\\left(1 + \\sqrt{1 - |\\langle\\psi_0|\\psi_1\\rangle|^2}\\right)',
        derivation: 'For equal-prior mixed states ρ_0, ρ_1, the Helstrom bound generalizes to p_succ = (1 + (1/2)||ρ_0 - ρ_1||_1)/2, where ||·||_1 is the trace norm (sum of singular values). For pure states, (1/2)||ρ_0 - ρ_1||_1 = √(1 - |⟨ψ_0|ψ_1⟩|²).',
        solved_examples: [
          { problem: 'Find the maximum success probability to distinguish |0⟩ and |+⟩ with equal priors.', solution: '|⟨0|+⟩|² = 1/2. Helstrom bound: (1 + √(1 - 1/2))/2 = (1 + 0.7071)/2 ≈ 0.8536 (85.36%).' },
        ],
        applications: ['Quantum cryptography (BB84 / B92)', 'Quantum radar and sensing', 'Evaluating quantum hypothesis testing limits'],
        common_mistakes: ['Assuming repeated measurements help distinguish a single unknown copy', 'Confusing minimum-error (Helstrom) with unambiguous (IDP) discrimination'],
        key_takeaways: ['Orthogonal states are 100% distinguishable in one shot.', 'Non-orthogonal states have a fundamental overlap limit.', 'Helstrom bound sets the optimal minimum-error accuracy.'],
        formulas: [
          { label: 'IDP Inconclusive Limit', latex: 'p_{\\text{inc}} \\ge |\\langle\\psi_0|\\psi_1\\rangle|', description: 'Minimum inconclusive probability for unambiguous discrimination (equal priors).' },
        ],
      },
    ],
    labs: [
      {
        title: 'Lab 2.1: Projective Measurements (1000 Shots) & Born Rule Histogram',
        objective: 'Simulate 1000 projective measurements on a superposition qubit state and compare empirical frequencies against theoretical Born rule probabilities.',
        tools: 'NumPy, Matplotlib',
        instructions: 'Prepare |ψ⟩ = (√3/2)|0⟩ + (1/2)|1⟩, sample 1000 outcomes using np.random.choice with Born probabilities [|α|², |β|²], and compare empirical vs theoretical ratios.',
        starter_code: `import numpy as np\n\nnp.random.seed(42)\npsi = np.array([np.sqrt(3)/2, 0.5], dtype=complex)\nprobs = np.abs(psi)**2\nshots = 1000\nsamples = np.random.choice([0, 1], size=shots, p=probs)\ncount0 = int(np.sum(samples == 0))\ncount1 = int(np.sum(samples == 1))\nprint("Theoretical:", [round(float(p), 4) for p in probs])\nprint(f"Empirical ({shots} shots):", [count0/shots, count1/shots])\n`,
      },
      {
        title: 'Lab 2.2: Constructing All Four Bell States & Computing Density Matrices',
        objective: 'Construct |Φ+⟩, |Φ-⟩, |Ψ+⟩, |Ψ-⟩ using H and CNOT gates (Qiskit-Aer equivalent in NumPy) and compute each 4×4 density matrix ρ = |ψ⟩⟨ψ|.',
        tools: 'Qiskit-Aer / NumPy',
        instructions: 'Build the four Bell states, verify Tr(ρ) = 1, Tr(ρ²) = 1 (globally pure), and verify the reduced state ρ_A = I/2.',
        starter_code: `import numpy as np\n\nH = (1/np.sqrt(2)) * np.array([[1, 1], [1, -1]], dtype=complex)\nI = np.eye(2, dtype=complex)\nCNOT = np.array([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]], dtype=complex)\n\ndef bell_state(a, b):\n    basis = np.zeros(4, dtype=complex)\n    basis[a*2 + b] = 1.0\n    return CNOT @ np.kron(H, I) @ basis\n\nfor name, (a, b) in [('Phi+', (0,0)), ('Psi+', (0,1)), ('Phi-', (1,0)), ('Psi-', (1,1))]:\n    psi = bell_state(a, b)\n    rho = np.outer(psi, psi.conj())\n    print(f"|{name}>: Tr(rho)={np.real(np.trace(rho)):.1f}, purity={np.real(np.trace(rho@rho)):.1f}")\n`,
      },
    ],
  },
  {
    unit_number: 3,
    title: 'Quantum Gates as Linear Maps & Reversible Computation',
    summary: 'Unitarity as reversibility, Landauer’s principle, reversible vs irreversible classical gates, Toffoli and Fredkin gates, gate matrices as functions on state vectors, gate inverses as conjugate transposes, circuit depth and gate count, universality of {H, CNOT, T}, and Solovay-Kitaev theorem (statement only).',
    course_outcome: 'CO3',
    theory_hours: 9,
    lab_hours: 6,
    topics: [
      {
        slug: 'unitarity-as-reversibility',
        title: 'Unitarity as Reversibility',
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Norm preservation', 'Bijective linear maps', 'Inverse exists everywhere'],
        simple_definition: 'Every closed quantum gate must be a unitary matrix (U†U = I), which guarantees it preserves vector lengths and can always be perfectly undone (reversed).',
        beginner_explanation: 'In classical electronics, an AND gate throws away information—if the output is 0, you cannot tell if the inputs were (0,0), (0,1), or (1,0). Quantum gates cannot lose information; every quantum gate has an exact "undo" button U†.',
        detailed_explanation: 'A complex matrix U is unitary iff U†U = UU† = I. Unitary operators form the group U(2^n). They preserve inner products (⟨Uφ|Uψ⟩ = ⟨φ|U†U|ψ⟩ = ⟨φ|ψ⟩), preserve normalization, have eigenvalues strictly on the unit circle (|λ| = 1), and are always invertible with U⁻¹ = U†.',
        mathematical_representation: 'U^\\dagger U = U U^\\dagger = I \\implies U^{-1} = U^\\dagger, \\quad \\langle U\\phi|U\\psi\\rangle = \\langle\\phi|\\psi\\rangle',
        derivation: 'For any |φ⟩, |ψ⟩ ∈ H: ⟨Uφ|Uψ⟩ = (U|φ⟩)†(U|ψ⟩) = ⟨φ|U†U|ψ⟩ = ⟨φ|I|ψ⟩ = ⟨φ|ψ⟩. Setting |φ⟩ = |ψ⟩ preserves norms ||Uψ|| = ||ψ||.',
        solved_examples: [
          { problem: 'Verify the phase gate S = diag(1, i) is unitary.', solution: 'S† = diag(1, -i). S†S = diag(1·1, (-i)(i)) = diag(1, 1) = I.' },
        ],
        applications: ['Uncomputation in quantum oracles', 'Echo / time-reversal quantum protocols', 'Circuit synthesis and equivalence checking'],
        common_mistakes: ['Forgetting that a matrix with det(U) = 1 is NOT necessarily unitary (e.g., [[1, 1], [0, 1]])'],
        key_takeaways: ['All unitary gates are reversible.', 'Inner products and orthogonality are preserved.', 'U⁻¹ = U† makes reversing circuits trivial.'],
        formulas: [
          { label: 'Unitary Condition', latex: 'U^\\dagger U = I', description: 'Rows and columns form orthonormal bases.' },
        ],
      },
      {
        slug: 'landauers-principle',
        title: "Landauer's Principle",
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Thermodynamics of computation', 'Minimum heat dissipation kT ln 2', 'Bennett uncomputation'],
        simple_definition: 'Landauer’s principle states that erasing 1 bit of classical information irreversibly must dissipate at least k_B T ln 2 joules of heat into the environment.',
        beginner_explanation: 'Whenever a classical computer resets a bit from "unknown" to 0, entropy cannot vanish—it gets pushed into the room as heat! Reversible computing avoids erasure, making it theoretically possible to compute with near-zero energy loss.',
        detailed_explanation: 'Rolf Landauer (1961) showed that logically irreversible operations (like AND, OR, RESET) reduce computational phase space and must increase environmental entropy by at least ΔS ≥ k_B ln 2 per erased bit, radiating heat Q ≥ k_B T ln 2. At room temperature (T = 300 K), k_B T ln 2 ≈ 2.87 × 10⁻²¹ J. Charles Bennett proved that any classical computation can be made logically reversible (using garbage/ancilla bits and uncomputation) to avoid this lower bound.',
        mathematical_representation: '\\Delta E_{\\text{min}} = k_B T \\ln 2 \\approx 2.87 \\times 10^{-21}\\text{ J at } 300\\text{ K}',
        derivation: 'A single unknown bit has Shannon/Gibbs entropy S_i = k_B ln 2. Resetting it to |0⟩ deterministically leaves entropy S_f = 0. By the Second Law of Thermodynamics, ΔS_env ≥ -ΔS_sys = k_B ln 2, so Q = T ΔS_env ≥ k_B T ln 2.',
        solved_examples: [
          { problem: 'Compute the minimum heat dissipated when erasing 1 million bits at 300 K.', solution: 'Q = 10⁶ × (1.3806×10⁻²³) × 300 × ln(2) ≈ 2.87 × 10⁻¹⁵ J.' },
        ],
        applications: ['Motivation for reversible & quantum computing', 'Low-power adiabatic VLSI design', 'Quantum thermodynamics and Maxwell’s demon'],
        common_mistakes: ['Thinking EVERY logic operation dissipates kT ln 2 (only irreversible erasure requires it!)'],
        key_takeaways: ['Information is physical.', 'Irreversible erasure costs at least kT ln 2 per bit.', 'Reversible/quantum circuits bypass erasure heat limits.'],
        formulas: [
          { label: 'Landauer Bound', latex: 'Q \\ge k_B T \\ln 2', description: 'Thermodynamic lower bound for erasing 1 bit at temperature T.' },
        ],
      },
      {
        slug: 'reversible-vs-irreversible-gates',
        title: 'Reversible vs Irreversible Classical Gates',
        difficulty: 'beginner',
        estimated_minutes: 20,
        subtopics: ['Bijection requirement', 'n-in n-out rule', 'Ancilla/garbage bits'],
        simple_definition: 'A reversible gate is a one-to-one mapping (bijection) with equal numbers of inputs and outputs, whereas an irreversible gate merges multiple inputs into fewer outputs.',
        beginner_explanation: 'NOT is reversible (0↔1). AND, OR, NAND, XOR are irreversible because they take 2 bits in and output only 1 bit. To make AND reversible, keep the two input bits and XOR the answer into a 3rd target bit (giving the Toffoli gate!).',
        detailed_explanation: 'Any gate mapping {0,1}^n → {0,1}^m with m < n cannot be bijective by the Pigeonhole Principle. Adding ancilla qubits transforms any Boolean function f(x) into a unitary permutation gate U_f|x, y⟩ = |x, y ⊕ f(x)⟩. Notice U_f is self-inverse (U_f² = I).',
        mathematical_representation: 'U_f |x, y\\rangle = |x,\\, y \\oplus f(x)\\rangle',
        derivation: 'Apply U_f twice: U_f(U_f|x, y⟩) = U_f|x, y ⊕ f(x)⟩ = |x, (y ⊕ f(x)) ⊕ f(x)⟩ = |x, y⟩ because a ⊕ a = 0.',
        solved_examples: [
          { problem: 'Is CNOT(a, b) = (a, a ⊕ b) reversible?', solution: 'Yes! Applying it twice gives (a, a ⊕ a ⊕ b) = (a, b). Every output maps uniquely back to its input.' },
        ],
        applications: ['Embedding classical arithmetic inside quantum oracles', 'Shor’s modular exponentiation circuit', 'Grover’s phase oracle construction'],
        common_mistakes: ['Forgetting to uncompute garbage ancilla bits (which breaks quantum interference!)'],
        key_takeaways: ['Reversible gates preserve input-output bijection.', 'Every Boolean f(x) becomes reversible via |x, y⟩ ↦ |x, y ⊕ f(x)⟩.', 'Always uncompute temporary ancillas.'],
        formulas: [
          { label: 'Reversible Oracle Embedding', latex: 'U_f^2 = I', description: 'Standard XOR-target oracle is self-inverse.' },
        ],
      },
      {
        slug: 'toffoli-and-fredkin-gates',
        title: 'Toffoli (CCNOT) and Fredkin (CSWAP) Gates',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['3-qubit Toffoli truth table', '3-qubit Fredkin truth table', 'Classical universality'],
        simple_definition: 'The Toffoli gate (CCNOT) flips a target qubit iff two control qubits are 1; the Fredkin gate (CSWAP) swaps two target qubits iff one control qubit is 1. Both are universal for classical reversible computing.',
        beginner_explanation: 'Set Toffoli’s target qubit to 0 and it computes AND! Set both controls to 1 and it computes NOT! So Toffoli alone can build ANY classical circuit reversibly—even NAND and full adders. Fredkin additionally conserves the total number of 1s (Hamming weight)!',
        detailed_explanation: 'Both gates are 8×8 permutation matrices, hence Hermitian, unitary, and self-inverse (T² = I, F² = I). Toffoli: |a, b, c⟩ ↦ |a, b, c ⊕ ab⟩. Fredkin: |a, b, c⟩ ↦ |a, b, c⟩ if a=0, else |a, c, b⟩. In quantum circuits, Toffoli decomposes into 6 CNOTs plus single-qubit H, T, T† gates (T-count = 7).',
        mathematical_representation: '\\text{CCNOT}|a,b,c\\rangle = |a,b, c\\oplus ab\\rangle, \\quad \\text{CSWAP}|1,b,c\\rangle = |1,c,b\\rangle',
        derivation: 'To build NAND(a,b) with Toffoli: set c = 1, yielding |a, b, 1 ⊕ ab⟩ = |a, b, ¬(a∧b)⟩. Because NAND is classically universal, Toffoli can simulate any classical circuit.',
        solved_examples: [
          { problem: 'Compute Toffoli|1, 1, 0⟩ and Fredkin|1, 0, 1⟩.', solution: 'Toffoli|1, 1, 0⟩ = |1, 1, 1⟩. Fredkin|1, 0, 1⟩ = |1, 1, 0⟩.' },
        ],
        applications: ['Quantum arithmetic adders & multipliers', 'SWAP test for state overlap estimation (using CSWAP)', 'Error correction majority voting'],
        common_mistakes: ['Forgetting Fredkin preserves Hamming weight (number of 1s)'],
        key_takeaways: ['Both CCNOT and CSWAP are self-inverse (U² = I).', 'Both are universal for classical reversible computing.', 'Toffoli decomposes into {H, CNOT, T} with T-count 7.'],
        formulas: [
          { label: 'Self-Inverse Property', latex: '\\text{CCNOT}^2 = I_8,\\quad \\text{CSWAP}^2 = I_8', description: 'Both gates undo themselves when applied twice.' },
        ],
      },
      {
        slug: 'gate-matrices-state-vectors',
        title: 'Gate Matrices as Functions on State Vectors',
        difficulty: 'beginner',
        estimated_minutes: 20,
        subtopics: ['Matrix-vector multiplication', 'Sequential gates right-to-left', 'Parallel gates via Kronecker product'],
        simple_definition: 'Every quantum gate is a unitary matrix whose columns tell you where each basis state goes; applying a gate simply multiplies the state vector by that matrix.',
        beginner_explanation: 'Reading a circuit left-to-right means multiplying matrices right-to-left: if you apply H first and then X, the combined matrix is X·H, and the output is X(H|ψ⟩). Gates stacked vertically combine with the tensor product ⊗.',
        detailed_explanation: 'For an n-qubit circuit with columns (layers) L_1, L_2, …, L_d, the global unitary is U = L_d ⋯ L_2 L_1, where each layer L_k = G_{k,1} ⊗ G_{k,2} ⊗ ⋯. Because matrix multiplication is non-commutative in general (e.g., XH = HZ ≠ HX), gate order matters critically.',
        mathematical_representation: '|\\psi_{\\text{out}}\\rangle = U_k \\cdots U_2 U_1 |\\psi_{\\text{in}}\\rangle',
        derivation: 'Verify XH = HZ: XH = (1/√2)[[1,-1],[1,1]] and HZ = (1/√2)[[1,-1],[1,1]]. Therefore HXH = Z and HZH = X.',
        solved_examples: [
          { problem: 'Compute the output of X followed by H on |0⟩.', solution: 'First X|0⟩ = |1⟩. Then H|1⟩ = (|0⟩ - |1⟩)/√2 = |-⟩.' },
        ],
        applications: ['Writing statevector simulators in NumPy', 'Circuit identity simplification (HXH = Z)', 'Tracking phase kickback'],
        common_mistakes: ['Multiplying matrices left-to-right instead of right-to-left', 'Assuming quantum gates commute (most pairs do not!)'],
        key_takeaways: ['Columns of U are the images of the basis states.', 'Circuit left-to-right = matrix multiplication right-to-left.', 'Parallel wires = Kronecker product ⊗.'],
        formulas: [
          { label: 'Hadamard Conjugation', latex: 'HXH = Z, \\quad HZH = X', description: 'Hadamard exchanges the X and Z bases.' },
        ],
      },
      {
        slug: 'gate-inverses-conjugate-transposes',
        title: 'Gate Inverses as Conjugate Transposes',
        difficulty: 'beginner',
        estimated_minutes: 15,
        subtopics: ['Dagger operator U†', 'Reversing a full circuit', 'Hermitian vs non-Hermitian gates'],
        simple_definition: 'The inverse of any quantum gate U is its conjugate transpose U† (swap rows/columns and flip the sign of imaginary parts).',
        beginner_explanation: 'Gates like X, Y, Z, H, CNOT are their own inverses (like a light switch). Phase gates like S and T have complex entries, so their inverses are S† (diag(1, -i)) and T† (diag(1, e^{-iπ/4})). To undo a whole sequence A→B→C, run C†→B†→A†!',
        detailed_explanation: 'For a product of unitaries U = U_k ⋯ U_2 U_1, the adjoint reverses the order: U† = U_1† U_2† ⋯ U_k†. Checking U†U = I works numerically for any matrix dimension and is the basis of Qiskit’s inverse() and unitary simulator verification.',
        mathematical_representation: '(U_k \\cdots U_2 U_1)^\\dagger = U_1^\\dagger U_2^\\dagger \\cdots U_k^\\dagger',
        derivation: 'For T = diag(1, e^{iπ/4}), T† = diag(1, e^{-iπ/4}). Thus T†T = diag(1, e^{iπ/4 - iπ/4}) = diag(1, 1) = I. Notice T² = S and S² = Z.',
        solved_examples: [
          { problem: 'What is the inverse of the circuit H → T → CNOT?', solution: 'Reverse order and take adjoints: CNOT → T† → H.' },
        ],
        applications: ['Uncomputing ancillas in Grover/Shor oracles', 'Echo fidelity benchmarking', 'Unit-testing circuits with U†U = I'],
        common_mistakes: ['Forgetting to reverse gate order when inverting a circuit', 'Using transpose U^T instead of conjugate transpose U†'],
        key_takeaways: ['Always reverse order AND conjugate-transpose.', 'Pauli, H, CNOT, Toffoli, Fredkin are self-inverse.', 'S† ≠ S and T† ≠ T.'],
        formulas: [
          { label: 'T Gate and Inverse', latex: 'T = \\begin{pmatrix}1&0\\\\0&e^{i\\pi/4}\\end{pmatrix},\\quad T^\\dagger = \\begin{pmatrix}1&0\\\\0&e^{-i\\pi/4}\\end{pmatrix}', description: 'Non-Clifford π/8 gate essential for universality.' },
        ],
      },
      {
        slug: 'circuit-depth-and-gate-count',
        title: 'Circuit Depth and Gate Count',
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Total gate count vs parallel depth', 'T-count and T-depth', 'Why transpilers minimize depth'],
        simple_definition: 'Gate count is the total number of gates in a circuit; circuit depth is the longest chain of sequential time-steps when independent gates run in parallel.',
        beginner_explanation: 'Think of cooks in a kitchen: gate count is the total number of steps in a recipe; depth is the minimum time it takes if cooks work on independent dishes at the same time. Shorter depth means less time for qubit noise to ruin the answer!',
        detailed_explanation: 'On real NISQ hardware, decoherence limits executable circuit depth, and 2-qubit gates (CNOT) have higher error rates than 1-qubit gates. In fault-tolerant quantum computing (surface codes), Clifford gates (H, S, CNOT) are relatively cheap while T gates require costly magic-state distillation, so T-count and T-depth dominate runtime.',
        mathematical_representation: '\\text{Depth}(C) = \\max_{\\text{path } p \\in \\text{DAG}(C)} |p|',
        derivation: 'Putting H on each of 4 qubits simultaneously has gate count = 4, but circuit depth = 1. Placing 4 sequential gates on qubit 0 has gate count = 4 and depth = 4.',
        solved_examples: [
          { problem: 'Compute gate count and depth of: H(q0), H(q1), CNOT(q0,q1), T(q0).', solution: 'Total gate count = 4. Layer 1: H(q0)||H(q1). Layer 2: CNOT(q0,q1). Layer 3: T(q0). Circuit depth = 3, T-count = 1.' },
        ],
        applications: ['Qiskit transpiler optimization levels (0–3)', 'Estimating fault-tolerant qubit/time overhead', 'Hardware routing and scheduling'],
        common_mistakes: ['Counting parallel gates as separate depth layers', 'Ignoring extra SWAP gates added when mapping to limited hardware connectivity'],
        key_takeaways: ['Depth measures critical-path latency.', 'T-count dominates fault-tolerant costs.', 'Transpilers cancel adjacent inverses (e.g., H·H = I) and merge 1-qubit rotations.'],
        formulas: [
          { label: 'Clifford + T Cost', latex: '\\text{Cost} \\approx w_T \\cdot N_T + w_{\\text{CNOT}} \\cdot N_{\\text{CNOT}}', description: 'Hardware-aware optimization balances T-count and entangling gates.' },
        ],
      },
      {
        slug: 'universality-h-cnot-t',
        title: 'Universality of {H, CNOT, T}',
        difficulty: 'advanced',
        estimated_minutes: 25,
        subtopics: ['Clifford group limitation', 'Why T breaks classical simulability', 'Approximating any unitary'],
        simple_definition: 'The finite gate set {H, CNOT, T} is approximately universal: any n-qubit unitary operation can be approximated to arbitrary accuracy using only these three gates.',
        beginner_explanation: 'Just as NAND alone can build any classical program, {H, CNOT, T} can build any quantum algorithm! Note that H and CNOT (Clifford gates) alone are not enough—they can be simulated fast on a classical laptop. Adding the T gate unlocks full quantum power!',
        detailed_explanation: 'By the Gottesman-Knill theorem, circuits using only Clifford gates {H, S, CNOT} plus computational-basis prep/measurement are efficiently simulable classically in polynomial time. Adding the T gate (π/8 gate) generates a dense subgroup of SU(2) via compositions like HTH T, enabling arbitrary single-qubit rotations. Combined with CNOT, any U ∈ U(2^n) can be approximated to precision ε.',
        mathematical_representation: '\\mathcal{G}_{\\text{univ}} = \\{H, \\text{CNOT}, T\\}, \\quad S = T^2, \\quad Z = S^2, \\quad X = HZH',
        derivation: 'The product T·H·T·H implements a rotation about an irrational multiple of π axis (cos(θ/2) = cos²(π/8)). By repeating it, rotations densely cover the Bloch sphere.',
        solved_examples: [
          { problem: 'How do you construct Pauli-Z and Pauli-X using only {H, T}?', solution: 'Z = T⁴ (since (e^{iπ/4})⁴ = e^{iπ} = -1). Then X = HZH = H T⁴ H.' },
        ],
        applications: ['Compiling high-level algorithms for fault-tolerant quantum computers', 'Standard benchmark gate set in quantum complexity'],
        common_mistakes: ['Claiming {H, S, CNOT} is universal (it is only Clifford, not universal!)'],
        key_takeaways: ['{H, CNOT, T} is approximately universal for quantum computing.', 'T gate breaks Clifford classical simulability.', 'Any single-qubit gate can be built from H and T to arbitrary precision.'],
        formulas: [
          { label: 'Clifford Subset', latex: '\\{H, S, \\text{CNOT}\\} \\text{ (Gottesman-Knill: classically simulable)}', description: 'Adding T promotes Clifford to universal quantum computation.' },
        ],
      },
      {
        slug: 'solovay-kitaev-theorem',
        title: 'Solovay-Kitaev Theorem (Statement Only)',
        difficulty: 'advanced',
        estimated_minutes: 15,
        subtopics: ['Finite gate set approximation', 'Polylogarithmic gate overhead', 'Relevance to fault tolerance'],
        simple_definition: 'The Solovay-Kitaev theorem states that any single-qubit gate can be approximated to accuracy ε using only O(log^c(1/ε)) gates from a finite universal set (like {H, T}).',
        beginner_explanation: 'Even if your quantum computer only understands a tiny menu of fixed buttons ({H, T}), you do NOT need exponentially many button presses to get ultra-precise angles—the gate count grows only polylogarithmically in 1/ε!',
        detailed_explanation: 'Official syllabus scope (statement only): Let G be a finite subset of SU(2) generating a dense subgroup and closed under inverses. For any ε > 0 and any target unitary U ∈ SU(2), there exists a sequence S of gates from G of length O(log^c(1/ε)) (with c ≈ 3.97 in the original recursive construction; improved to c = 1 in optimal constructions) such that ||U - S|| ≤ ε, and this sequence can be found efficiently in polylog(1/ε) time.',
        mathematical_representation: '\\|U - S\\| \\le \\varepsilon, \\quad |S| = O\\!\\left(\\log^c\\!\\left(\\frac{1}{\\varepsilon}\\right)\\right)',
        derivation: 'Statement only as specified in the CSE218 syllabus (proof omitted).',
        solved_examples: [
          { problem: 'If we tighten accuracy from ε = 10⁻² to ε = 10⁻⁴, how does log(1/ε) change?', solution: 'log(10⁴) = 2 · log(10²), so the logarithmic factor only doubles rather than growing 100×!' },
        ],
        applications: ['Compiling arbitrary rotations into Clifford+T circuits', 'Justifying independence of BQP from the exact universal gate set'],
        common_mistakes: ['Believing gate count scales polynomially in 1/ε (it is polylogarithmic!)'],
        key_takeaways: ['Finite gate sets approximate arbitrary unitaries efficiently.', 'Overhead scales as O(log^c(1/ε)).', 'BQP is robust to choice of universal gate set.'],
        formulas: [
          { label: 'Approximation Bound', latex: '\\text{Gate Count} = O(\\log^c(1/\\varepsilon)), \\quad c \\approx 3.97', description: 'Original Solovay-Kitaev recursive scaling (optimal compilers reach c ≈ 1).' },
        ],
      },
    ],
    labs: [
      {
        title: 'Lab 3.1: Reversible Gate Verification — Toffoli & Fredkin Invertibility',
        objective: 'Construct the 8×8 Toffoli (CCNOT) and Fredkin (CSWAP) unitary matrices, verify unitarity, confirm self-invertibility (U² = I), and test truth tables.',
        tools: 'Qiskit-Aer / NumPy',
        instructions: 'Build Toffoli and Fredkin matrices, check np.allclose(U @ U, np.eye(8)) and confirm classical NAND embedding via Toffoli|a,b,1⟩.',
        starter_code: `import numpy as np\n\ntoffoli = np.eye(8, dtype=complex)\ntoffoli[[6, 7]] = toffoli[[7, 6]]\n\nfredkin = np.eye(8, dtype=complex)\nfredkin[[5, 6]] = fredkin[[6, 5]]\n\nprint("Toffoli unitary:", np.allclose(toffoli.conj().T @ toffoli, np.eye(8)))\nprint("Toffoli self-inverse:", np.allclose(toffoli @ toffoli, np.eye(8)))\nprint("Fredkin unitary:", np.allclose(fredkin.conj().T @ fredkin, np.eye(8)))\nprint("Fredkin self-inverse:", np.allclose(fredkin @ fredkin, np.eye(8)))\n`,
      },
      {
        title: 'Lab 3.2: CHSH Inequality Numerical Correlation Simulation',
        objective: 'Numerically generate correlated measurement outcomes on a Bell singlet/Φ+ state using optimal measurement angles and verify S = |E(a,b) - E(a,b′) + E(a′,b) + E(a′,b′)| ≈ 2√2 > 2.',
        tools: 'NumPy / Qiskit-Aer',
        instructions: 'Use optimal angles a=0, a′=π/2, b=π/4, b′=-π/4 for |Φ+⟩ where E(α, β) = cos(α - β). Compute the theoretical and simulated CHSH parameter S.',
        starter_code: `import numpy as np\n\ndef chsh_exact(a, ap, b, bp):\n    E = lambda x, y: np.cos(x - y)\n    return abs(E(a, b) - E(a, bp) + E(ap, b) + E(ap, bp))\n\nS = chsh_exact(0, np.pi/2, np.pi/4, -np.pi/4)\nprint("Theoretical CHSH S =", round(float(S), 4))\nprint("Classical bound = 2.0000")\nprint("Tsirelson bound =", round(float(2*np.sqrt(2)), 4))\nprint("Bell violation:", S > 2.0)\n`,
      },
    ],
  },
  {
    unit_number: 4,
    title: 'Composite Systems & Entanglement',
    summary: 'Tensor product states, entangled vs separable states, Bell states, EPR correlations, CHSH inequality, Schmidt decomposition, and entanglement entropy.',
    course_outcome: 'CO4',
    theory_hours: 9,
    lab_hours: 6,
    topics: [
      {
        slug: 'tensor-product-states',
        title: 'Tensor Product States',
        difficulty: 'beginner',
        estimated_minutes: 20,
        subtopics: ['Kronecker product of vectors', 'Exponential state-space scaling', 'Tensor product of operators'],
        simple_definition: 'The tensor product (⊗) combines individual qubit state spaces into a joint multi-qubit space of dimension 2^n.',
        beginner_explanation: '1 qubit needs 2 complex numbers. 2 qubits need 2×2 = 4 numbers. 50 qubits need 2^50 ≈ 10^15 numbers—more than any laptop RAM! That exponential growth is why simulating quantum computers classically is hard.',
        detailed_explanation: 'Given |u⟩ = (u_0, u_1)^T and |v⟩ = (v_0, v_1)^T, |u⟩ ⊗ |v⟩ = (u_0 v_0, u_0 v_1, u_1 v_0, u_1 v_1)^T ∈ C⁴. Operators combine via (A ⊗ B)(|u⟩ ⊗ |v⟩) = (A|u⟩) ⊗ (B|v⟩), and inner products factorize: (⟨u_1|⊗⟨v_1|)(|u_2⟩⊗|v_2⟩) = ⟨u_1|u_2⟩⟨v_1|v_2⟩.',
        mathematical_representation: '|u\\rangle \\otimes |v\\rangle = \\begin{pmatrix} u_0 v_0 \\\\ u_0 v_1 \\\\ u_1 v_0 \\\\ u_1 v_1 \\end{pmatrix}',
        derivation: 'For |0⟩ = (1,0)^T and |+⟩ = (1/√2)(1,1)^T, |0⟩⊗|+⟩ = (1/√2)(1, 1, 0, 0)^T = (|00⟩ + |01⟩)/√2.',
        solved_examples: [
          { problem: 'Expand |+⟩ ⊗ |-⟩ in the computational basis.', solution: '(|0⟩+|1⟩)(|0⟩-|1⟩)/2 = (|00⟩ - |01⟩ + |10⟩ - |11⟩)/2.' },
        ],
        applications: ['Building multi-qubit registers', 'Parallel layer matrices (H^{⊗n})', 'Multi-qubit tomography'],
        common_mistakes: ['Forgetting that ⊗ is non-commutative: |0⟩⊗|1⟩ = |01⟩ ≠ |10⟩', 'Confusing tensor product dimension 2×2=4 with direct sum 2+2=4'],
        key_takeaways: ['n qubits live in a 2^n-dimensional Hilbert space.', 'Independent states multiply via Kronecker product.', '(A⊗B)(C⊗D) = (AC)⊗(BD).'],
        formulas: [
          { label: 'Mixed-Product Property', latex: '(A\\otimes B)(C\\otimes D) = (AC)\\otimes(BD)', description: 'Allows layer-by-layer simplification of parallel gates.' },
        ],
      },
      {
        slug: 'entangled-vs-separable-states',
        title: 'Entangled vs Separable States',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Product state test ad − bc = 0', 'Non-factorizability', 'Mixed separable states'],
        simple_definition: 'A pure bipartite state is separable if it can be written as |ψ_A⟩ ⊗ |ψ_B⟩; otherwise it is entangled—the two qubits share a unified state with no independent description.',
        beginner_explanation: 'For a 2-qubit pure state c_{00}|00⟩ + c_{01}|01⟩ + c_{10}|10⟩ + c_{11}|11⟩, arrange the four numbers into a 2×2 matrix M = [[c_{00}, c_{01}], [c_{10}, c_{11}]]. If det(M) = 0, it splits cleanly (separable). If det(M) ≠ 0, it is entangled!',
        detailed_explanation: 'A pure bipartite state |ψ⟩_AB is separable iff |ψ⟩_AB = |a⟩_A ⊗ |b⟩_B, which holds iff its coefficient matrix M (where |ψ⟩ = Σ_{ij} M_{ij}|i⟩|j⟩) has rank 1. For 2 qubits, rank(M) = 1 ⇔ det(M) = c_{00}c_{11} - c_{01}c_{10} = 0. For mixed states, ρ_AB is separable iff it is a convex combination Σ_k p_k ρ_A^k ⊗ ρ_B^k.',
        mathematical_representation: '\\text{Separable (2 qubits)} \\iff c_{00}c_{11} - c_{01}c_{10} = 0',
        derivation: 'If |ψ⟩ = (α_0|0⟩ + α_1|1⟩)⊗(β_0|0⟩ + β_1|1⟩), then c_{00}c_{11} = α_0β_0α_1β_1 = α_0β_1α_1β_0 = c_{01}c_{10}, so det(M) = 0.',
        solved_examples: [
          { problem: 'Is (|00⟩ + |01⟩ + |10⟩ + |11⟩)/2 entangled?', solution: 'c_{00}c_{11} - c_{01}c_{10} = (1/4) - (1/4) = 0. It is separable: |+⟩ ⊗ |+⟩!' },
        ],
        applications: ['Quantum teleportation', 'Superdense coding', 'Detecting entanglement in variational circuits'],
        common_mistakes: ['Assuming every superposition of |00⟩ and |11⟩ with equal amplitude |+⟩|+⟩ is entangled', 'Forgetting |Φ+⟩ has c_{00}c_{11} - c_{01}c_{10} = 1/2 ≠ 0 (maximally entangled!)'],
        key_takeaways: ['Rank-1 coefficient matrix ⇔ separable.', 'Entanglement is a pure quantum resource impossible classically.'],
        formulas: [
          { label: 'Concurrence (2-Qubit Pure)', latex: 'C(|\\psi\\rangle) = 2|c_{00}c_{11} - c_{01}c_{10}|', description: '0 for separable states, 1 for maximally entangled Bell states.' },
        ],
      },
      {
        slug: 'bell-states',
        title: 'The Four Bell States',
        difficulty: 'beginner',
        estimated_minutes: 20,
        subtopics: ['Orthonormal maximally entangled basis', 'H + CNOT circuit', 'Reduced density matrix I/2'],
        simple_definition: 'The four Bell states (|Φ+⟩, |Φ-⟩, |Ψ+⟩, |Ψ-⟩) form a complete orthonormal basis of maximally entangled two-qubit states.',
        beginner_explanation: 'Apply Hadamard to qubit 0, then CNOT from qubit 0 to qubit 1. Depending on which starting basis pair (|00⟩, |01⟩, |10⟩, |11⟩) you feed in, out pops one of the four iconic Bell states!',
        detailed_explanation: '|Φ±⟩ = (|00⟩ ± |11⟩)/√2 and |Ψ±⟩ = (|01⟩ ± |10⟩)/√2. Each has purity 1 globally (pure joint state) and reduced density matrix ρ_A = ρ_B = I/2 locally (maximally mixed—1 ebit of entanglement!). Single-qubit Pauli gates convert any Bell state into any other, which powers superdense coding.',
        mathematical_representation: '|\\Phi^\\pm\\rangle = \\frac{|00\\rangle \\pm |11\\rangle}{\\sqrt{2}}, \\quad |\\Psi^\\pm\\rangle = \\frac{|01\\rangle \\pm |10\\rangle}{\\sqrt{2}}',
        derivation: 'Start with |00⟩ → (H⊗I)|00⟩ = (|00⟩+|10⟩)/√2 → CNOT(|00⟩+|10⟩)/√2 = (|00⟩+|11⟩)/√2 = |Φ+⟩.',
        solved_examples: [
          { problem: 'Which Bell state is created by starting with |11⟩ and applying H then CNOT?', solution: '(H⊗I)|11⟩ = (|01⟩-|11⟩)/√2 → CNOT → (|01⟩-|10⟩)/√2 = |Ψ-⟩ (the singlet state!).' },
        ],
        applications: ['Quantum teleportation', 'Superdense coding (2 classical bits per qubit)', 'Entanglement swapping & quantum repeaters'],
        common_mistakes: ['Mixing up |Φ-⟩ (same bits, minus phase) with |Ψ-⟩ (opposite bits, minus phase)'],
        key_takeaways: ['All 4 Bell states are mutually orthogonal and maximally entangled.', 'Every Bell state gives reduced state I/2 locally.', 'The singlet |Ψ-⟩ is rotationally invariant (same form in every basis!).'],
        formulas: [
          { label: 'Bell Basis Generation', latex: '|\\beta_{xy}\\rangle = \\text{CNOT}(H\\otimes I)|xy\\rangle', description: 'Maps computational basis {|00⟩,|01⟩,|10⟩,|11⟩} to the Bell basis.' },
        ],
      },
      {
        slug: 'epr-correlations',
        title: 'EPR Correlations',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Einstein-Podolsky-Rosen paradox', 'Anti-correlation in singlet |Ψ-⟩', 'No-signaling theorem'],
        simple_definition: 'EPR correlations are perfect measurement correlations between spatially separated entangled qubits that occur regardless of distance, yet still cannot transmit faster-than-light messages.',
        beginner_explanation: 'If Alice and Bob share |Ψ-⟩ and fly to opposite ends of the galaxy, measuring along the same axis ALWAYS yields opposite outcomes—even along X, Y, or Z! Yet Alice’s local outcomes alone look completely random (50/50), so no message sneaks faster than light.',
        detailed_explanation: 'In 1935, Einstein, Podolsky, and Rosen argued quantum mechanics must be incomplete ("spooky action at a distance") and posited local hidden variables (LHVs). For the singlet |Ψ-⟩, measuring spin along any unit direction n̂ on both qubits gives correlation E(n̂_A, n̂_B) = -n̂_A · n̂_B = -cos θ. Crucially, the no-signaling theorem proves Bob’s marginal density matrix ρ_B = Tr_A(ρ_AB) is unaffected by Alice’s choice of local measurement basis.',
        mathematical_representation: 'E(\\hat{a}, \\hat{b})_{|\\Psi^-\\rangle} = \\langle \\Psi^- | (\\hat{a}\\cdot\\vec{\\sigma})\\otimes(\\hat{b}\\cdot\\vec{\\sigma}) | \\Psi^- \\rangle = -\\cos\\theta_{ab}',
        derivation: 'For |Φ+⟩: ⟨Z⊗Z⟩ = +1, ⟨X⊗X⟩ = +1, ⟨Y⊗Y⟩ = -1. For |Ψ-⟩: ⟨Z⊗Z⟩ = ⟨X⊗X⟩ = ⟨Y⊗Y⟩ = -1 (isotropic anti-correlation).',
        solved_examples: [
          { problem: 'Can Alice send a bit to Bob by choosing whether to measure Z or X on her half of |Φ+⟩?', solution: 'No! Under Z measurement, Bob’s ensemble is 0.5|0⟩⟨0| + 0.5|1⟩⟨1| = I/2. Under X measurement, Bob’s ensemble is 0.5|+⟩⟨+| + 0.5|-⟩⟨-| = I/2. Identical!' },
        ],
        applications: ['Device-independent QKD', 'Entanglement verification experiments', 'Fundamental tests of local realism'],
        common_mistakes: ['Claiming entanglement allows faster-than-light communication (violates no-signaling theorem!)'],
        key_takeaways: ['Entangled qubits share correlations stronger than any classical hidden variable.', 'No-signaling ensures consistency with special relativity.'],
        formulas: [
          { label: 'No-Signaling Condition', latex: '\\operatorname{Tr}_A\\!\\left(\\sum_m (M_m\\otimes I)\\rho_{AB}(M_m^\\dagger\\otimes I)\\right) = \\rho_B', description: 'Local operations on A cannot alter B’s reduced state.' },
        ],
      },
      {
        slug: 'chsh-inequality',
        title: 'CHSH Inequality',
        difficulty: 'intermediate',
        estimated_minutes: 30,
        subtopics: ['Local hidden variable bound S ≤ 2', 'Tsirelson bound S ≤ 2√2', 'CHSH game (75% vs 85.4% win rate)'],
        simple_definition: 'The CHSH inequality sets an upper bound of S ≤ 2 for any classical local hidden variable theory; entangled quantum states violate this bound up to 2√2 ≈ 2.828.',
        beginner_explanation: 'In the CHSH game, Alice and Bob cannot talk during the round. Classically, the best possible strategy wins 75% of the time (S = 2). Sharing a Bell pair and measuring at 45° relative angles lets them win 85.36% of the time (S = 2√2)!',
        detailed_explanation: 'Let Alice choose observables A_0, A_1 ∈ {±1} and Bob choose B_0, B_1 ∈ {±1}. Define S = E(A_0,B_0) - E(A_0,B_1) + E(A_1,B_0) + E(A_1,B_1). Under any local hidden variable model, |A_0(B_0 - B_1) + A_1(B_0 + B_1)| = 2 always, so |S| ≤ 2. For |Φ+⟩ with A_0 = Z, A_1 = X, B_0 = (Z+X)/√2, B_1 = (X-Z)/√2, we get S = 4/√2 = 2√2 ≈ 2.8284, saturating Tsirelson’s quantum maximum.',
        mathematical_representation: 'S = |E(A_0,B_0) - E(A_0,B_1) + E(A_1,B_0) + E(A_1,B_1)| \\le 2 \\text{ (Classical)}, \\quad S_{\\text{QM}} \\le 2\\sqrt{2}',
        derivation: 'For any fixed ±1 values, either B_0 = B_1 (so B_0 - B_1 = 0, |B_0 + B_1| = 2) or B_0 = -B_1 (so |B_0 - B_1| = 2, B_0 + B_1 = 0). Thus A_0(B_0-B_1) + A_1(B_0+B_1) = ±2, and its average satisfies |S| ≤ 2.',
        solved_examples: [
          { problem: 'Compute the CHSH winning probability corresponding to S = 2√2.', solution: 'p_win = (1 + S/4)/2 = (1 + √2/2)/2 = cos²(π/8) ≈ 0.8536 (85.36%).' },
        ],
        applications: ['2022 Nobel Prize in Physics experimental Bell tests', 'Certified quantum random number generation', 'Self-testing quantum hardware'],
        common_mistakes: ['Expecting S = 4 (that’s the PR-box algebraic maximum, forbidden by Tsirelson’s bound 2√2)'],
        key_takeaways: ['Classical bound: 2; Quantum max: 2√2 ≈ 2.828; Algebraic max: 4.', 'Violation rules out local hidden variable theories.'],
        formulas: [
          { label: 'CHSH Game Win Rate', latex: 'p_{\\text{win}} = \\frac{1}{2} + \\frac{S}{8}', description: '75% for S=2 (classical), 85.4% for S=2√2 (quantum).' },
        ],
      },
      {
        slug: 'schmidt-decomposition',
        title: 'Schmidt Decomposition',
        difficulty: 'advanced',
        estimated_minutes: 30,
        subtopics: ['SVD of coefficient matrix M', 'Schmidt coefficients & rank', 'Entanglement detection'],
        simple_definition: 'Every pure bipartite state |ψ⟩_AB can be rewritten via SVD as a single sum of orthonormal product pairs weighted by non-negative Schmidt coefficients λ_k.',
        beginner_explanation: 'Take the matrix M of amplitudes of |ψ⟩_AB and run Singular Value Decomposition (SVD): M = U Σ V†. The singular values on the diagonal of Σ are the Schmidt coefficients! If there is only 1 nonzero value, the state is separable. More than 1 means entangled!',
        detailed_explanation: 'Theorem: For any pure state |ψ⟩ ∈ H_A ⊗ H_B, there exist orthonormal bases {|u_k⟩} of H_A and {|v_k⟩} of H_B and unique non-negative real numbers λ_k (with Σ λ_k² = 1) such that |ψ⟩ = Σ_{k=1}^r λ_k |u_k⟩|v_k⟩. The number r is the Schmidt rank. Crucially, the reduced density matrices ρ_A and ρ_B share the exact same nonzero eigenvalues {λ_k²}.',
        mathematical_representation: '|\\psi\\rangle_{AB} = \\sum_{k=1}^{r} \\lambda_k |u_k\\rangle_A |v_k\\rangle_B, \\quad \\lambda_k > 0, \\quad \\sum_k \\lambda_k^2 = 1',
        derivation: 'Write |ψ⟩ = Σ_{ij} M_{ij}|i⟩|j⟩ and apply SVD M = U Σ V† with Σ = diag(λ_1,…,λ_r). Setting |u_k⟩ = Σ_i U_{ik}|i⟩ and |v_k⟩ = Σ_j V*_{jk}|j⟩ yields |ψ⟩ = Σ_k λ_k |u_k⟩|v_k⟩.',
        solved_examples: [
          { problem: 'Find the Schmidt coefficients of |Φ+⟩ = (|00⟩+|11⟩)/√2.', solution: 'M = [[1/√2, 0], [0, 1/√2]]. Singular values: λ_1 = 1/√2, λ_2 = 1/√2. Schmidt rank r = 2 (maximally entangled).' },
        ],
        applications: ['Computing entanglement entropy cleanly', 'Tensor network / MPS compression', 'Analyzing pure bipartite correlations'],
        common_mistakes: ['Forgetting Schmidt coefficients are λ_k while density matrix eigenvalues are λ_k²', 'Applying Schmidt decomposition directly to mixed states or 3-party states (only holds for bipartite pure states!)'],
        key_takeaways: ['Schmidt rank r = 1 ⇔ separable; r > 1 ⇔ entangled.', 'Computed directly via SVD of the amplitude matrix.', 'ρ_A and ρ_B always have identical nonzero spectra.'],
        formulas: [
          { label: 'Reduced Spectra', latex: '\\text{spec}(\\rho_A) = \\text{spec}(\\rho_B) = \\{\\lambda_k^2\\}', description: 'Squared Schmidt coefficients are the eigenvalues of both subsystems.' },
        ],
      },
      {
        slug: 'entanglement-entropy',
        title: 'Entanglement Entropy',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Von Neumann entropy S(ρ_A)', 'Separable (0) vs Bell state (1 ebit)', 'Maximal entanglement bound log₂(d)'],
        simple_definition: 'Entanglement entropy is the von Neumann entropy of either reduced density matrix of a pure bipartite state, measuring how much entanglement the pair shares in ebits.',
        beginner_explanation: 'Compute the eigenvalues {p_k = λ_k²} of Alice’s reduced state ρ_A, then plug them into the Shannon entropy formula -Σ p_k log₂(p_k). Zero means no entanglement (separable). One means one full Bell pair (1 ebit)!',
        detailed_explanation: 'For a pure bipartite state |ψ⟩_AB, the entanglement entropy is E(|ψ⟩) = S(ρ_A) = S(ρ_B) = -Tr(ρ_A log₂ ρ_A) = -Σ_k λ_k² log₂(λ_k²), with convention 0 log₂ 0 = 0. It ranges from 0 (separable) to log₂(min(d_A, d_B)) (maximally entangled). It is invariant under all local unitary transformations U_A ⊗ U_B.',
        mathematical_representation: 'E(|\\psi\\rangle_{AB}) = S(\\rho_A) = -\\operatorname{Tr}(\\rho_A \\log_2 \\rho_A) = -\\sum_k \\lambda_k^2 \\log_2(\\lambda_k^2)',
        derivation: 'For a Bell state, λ_1² = λ_2² = 1/2. Thus S(ρ_A) = -(1/2)log₂(1/2) - (1/2)log₂(1/2) = 1/2 + 1/2 = 1 ebit.',
        solved_examples: [
          { problem: 'Compute the entanglement entropy of |ψ⟩ = cos(θ)|00⟩ + sin(θ)|11⟩ when cos(θ) = √0.8.', solution: 'λ_1² = 0.8, λ_2² = 0.2. S = -(0.8 log₂ 0.8 + 0.2 log₂ 0.2) ≈ 0.7219 ebits.' },
        ],
        applications: ['Quantifying quantum resources in protocols', 'Studying many-body quantum phase transitions', 'Evaluating variational ansatz expressibility'],
        common_mistakes: ['Using natural log (ln) instead of log₂ when reporting units in ebits', 'Using S(ρ_A) directly as entanglement measure for mixed bipartite states (mixed states can have nonzero S(ρ_A) without entanglement!)'],
        key_takeaways: ['S(ρ_A) = S(ρ_B) for every pure bipartite state.', 'Separable ⇒ 0 ebits; Bell state ⇒ 1 ebit.', 'Invariant under local unitaries.'],
        formulas: [
          { label: 'Maximal Entropy', latex: '0 \\le E(|\\psi\\rangle_{AB}) \\le \\log_2(\\min(d_A, d_B))', description: 'Bounds the entanglement of any bipartite pure state.' },
        ],
      },
    ],
    labs: [
      {
        title: 'Lab 4.1: Density Matrix Tomography (1-Qubit Mixed State Reconstruction)',
        objective: 'Reconstruct an unknown 1-qubit mixed state density matrix ρ from simulated Pauli-X, Y, and Z expectation value measurements using ρ = (I + ⟨X⟩X + ⟨Y⟩Y + ⟨Z⟩Z)/2.',
        tools: 'NumPy / SciPy',
        instructions: 'Start with a hidden mixed state ρ_true, simulate shot measurements in X, Y, and Z bases, reconstruct ρ_est, and compute trace distance / fidelity.',
        starter_code: `import numpy as np\n\nI = np.eye(2, dtype=complex)\nX = np.array([[0, 1], [1, 0]], dtype=complex)\nY = np.array([[0, -1j], [1j, 0]], dtype=complex)\nZ = np.array([[1, 0], [0, -1]], dtype=complex)\n\n# True mixed state (r = [0.4, -0.3, 0.5])\nrho_true = 0.5 * (I + 0.4*X - 0.3*Y + 0.5*Z)\nexp_x = np.real(np.trace(rho_true @ X))\nexp_y = np.real(np.trace(rho_true @ Y))\nexp_z = np.real(np.trace(rho_true @ Z))\nrho_est = 0.5 * (I + exp_x*X + exp_y*Y + exp_z*Z)\nprint("Reconstruction match:", np.allclose(rho_true, rho_est))\nprint("Purity Tr(rho^2):", round(float(np.real(np.trace(rho_est @ rho_est))), 4))\n`,
      },
      {
        title: 'Lab 4.2: Schmidt Decomposition via SVD & Entanglement Entropy',
        objective: 'Implement SVD-based Schmidt decomposition on a 2-qubit pure state and compute its von Neumann entanglement entropy in ebits.',
        tools: 'NumPy / SciPy',
        instructions: 'Reshape a 4-element state vector into a 2×2 matrix, compute singular values with np.linalg.svd, square them for probabilities, and evaluate -Σ p log₂ p.',
        starter_code: `import numpy as np\n\ndef schmidt_entropy(psi):\n    M = np.asarray(psi, dtype=complex).reshape(2, 2)\n    s = np.linalg.svd(M, compute_uv=False)\n    probs = s**2\n    probs = probs[probs > 1e-12]\n    entropy = -np.sum(probs * np.log2(probs))\n    return s, float(entropy)\n\nbell = np.array([1, 0, 0, 1], dtype=complex) / np.sqrt(2)\ns, E = schmidt_entropy(bell)\nprint("Schmidt coefficients:", np.round(s, 4))\nprint("Entanglement entropy (ebits):", round(E, 4))\n`,
      },
    ],
  },
  {
    unit_number: 5,
    title: 'Quantum Complexity & Computational Models',
    summary: 'BQP definition, relationship to P / NP / BPP / PSPACE, oracle model and query complexity, promise problems, speedup taxonomy (exponential: period finding, quadratic: unstructured search, no speedup: NP-complete).',
    course_outcome: 'CO5',
    theory_hours: 9,
    lab_hours: 6,
    topics: [
      {
        slug: 'bqp-definition',
        title: 'BQP Definition',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Bounded-error Quantum Polynomial time', 'Error amplification (Chernoff bound)', 'Uniform circuit families'],
        simple_definition: 'BQP is the class of decision problems solvable by a polynomial-time quantum computer with error probability at most 1/3.',
        beginner_explanation: 'Think of BQP as the quantum cousin of P (fast deterministic) and BPP (fast randomized). A quantum computer can make a small mistake (up to 1/3), and by repeating the run a few dozen times and taking the majority vote, we shrink the error to less than 1 in a billion!',
        detailed_explanation: 'A language L ⊆ {0,1}* belongs to BQP iff there exists a polynomial-time uniformly generated family of quantum circuits {Q_n} using a fixed finite universal gate set such that: for all x ∈ L, Pr[Q_{|x|}(x) accepts] ≥ 2/3, and for all x ∉ L, Pr[Q_{|x|}(x) accepts] ≤ 1/3. The constants (2/3, 1/3) are arbitrary as long as they differ by 1/poly(n), thanks to majority-vote Chernoff amplification.',
        mathematical_representation: 'x \\in L \\implies P(\\text{accept}) \\ge \\frac{2}{3}, \\quad x \\notin L \\implies P(\\text{accept}) \\le \\frac{1}{3}',
        derivation: 'Running an algorithm with error p = 1/3 independently k times and taking majority vote suppresses error exponentially: P(error) ≤ exp(-2k(1/6)²). For k = 180, P(error) < 0.0001.',
        solved_examples: [
          { problem: 'Is integer factoring believed to be in BQP?', solution: 'Yes! Shor’s algorithm solves factoring in O((log N)³) quantum time, placing it inside BQP, even though it is not known to be in P or BPP.' },
        ],
        applications: ['Classifying tractable quantum algorithms', 'Quantum advantage benchmarks', 'Post-quantum cryptography threat analysis'],
        common_mistakes: ['Believing BQP means "zero error" (that is EQP)', 'Assuming BQP replaces the entire polynomial hierarchy'],
        key_takeaways: ['BQP captures efficient bounded-error quantum computation.', 'Threshold 2/3 can be boosted exponentially close to 1.', 'BQP is independent of the universal gate set (Solovay-Kitaev).'],
        formulas: [
          { label: 'Chernoff Amplification', latex: 'P_{\\text{err}}(k) \\le \\exp\\!\\left(-\\frac{k}{18}\\right)', description: 'Majority vote over k runs drives error exponentially toward 0.' },
        ],
      },
      {
        slug: 'relationship-p-np-bpp-pspace',
        title: 'Relationship to P / NP / BPP / PSPACE',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Proven inclusions', 'Open conjectures', 'Why BQP ⊆ PSPACE'],
        simple_definition: 'Complexity theory firmly proves P ⊆ BPP ⊆ BQP ⊆ PSPACE, while whether NP ⊆ BQP remains a major open question (widely believed to be false).',
        beginner_explanation: 'Any problem solved fast by a classical laptop (P or randomized BPP) can also be solved fast by a quantum computer (BQP). And a classical computer with polynomial memory (PSPACE) can simulate any quantum computer—just slowly! Where BQP sits relative to NP is still an open mystery.',
        detailed_explanation: 'Proven chain: P ⊆ BPP ⊆ BQP ⊆ PP ⊆ PSPACE. P ⊆ BPP holds trivially; BPP ⊆ BQP holds because reversible embeddings plus Hadamard coin flips simulate randomness; BQP ⊆ PP ⊆ PSPACE holds because Feynman’s path-integral sum computes any single transition amplitude Σ_y ∏_t ⟨y_{t+1}|U_t|y_t⟩ using only polynomial memory! Strongly believed (unproven): BPP ⊊ BQP (witnessed by Factoring) and NP ⊄ BQP (BBBV lower bound rules out black-box NP solving).',
        mathematical_representation: '\\mathbf{P} \\subseteq \\mathbf{BPP} \\subseteq \\mathbf{BQP} \\subseteq \\mathbf{PP} \\subseteq \\mathbf{PSPACE}',
        derivation: 'To simulate a depth-d, n-qubit circuit in PSPACE, write ⟨z|U_d⋯U_1|0^n⟩ = Σ_{y_1,…,y_{d-1}} ⟨z|U_d|y_{d-1}⟩⋯⟨y_1|U_1|0^n⟩. Iterating over all sequences requires storing only O(n·d) bits at a time—polynomial space!',
        solved_examples: [
          { problem: 'If someone proved BQP = PSPACE, what would happen to P vs PSPACE?', solution: 'It wouldn’t immediately collapse P = PSPACE, though it would mean quantum computers solve all of PSPACE (far beyond NP!) in polynomial time—almost certainly false.' },
        ],
        applications: ['Setting realistic expectations for quantum computing', 'Post-quantum lattice/hash cryptography', 'Complexity-theoretic separations'],
        common_mistakes: ['Saying "quantum computers solve NP-complete problems in polynomial time" (no evidence supports this!)', 'Forgetting that quantum computers obey PSPACE bounds'],
        key_takeaways: ['Proven: P ⊆ BPP ⊆ BQP ⊆ PSPACE.', 'Quantum computers do NOT trivially solve NP-complete problems.', 'Feynman path sums prove BQP ⊆ PSPACE.'],
        formulas: [
          { label: 'Feynman Path Sum', latex: '\\langle z|U|0^n\\rangle = \\sum_{y_1,\\dots,y_{d-1}} \\prod_{t=1}^d \\langle y_t|U_t|y_{t-1}\\rangle', description: 'Enables polynomial-space classical simulation of quantum circuits.' },
        ],
      },
      {
        slug: 'oracle-model-query-complexity',
        title: 'Oracle Model and Query Complexity',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Black-box phase vs bit oracle', 'Phase kickback', 'Measuring query lower bounds'],
        simple_definition: 'In the oracle (black-box) model, we measure how many times an algorithm must query a hidden function f(x) to learn a property, ignoring internal gate overhead.',
        beginner_explanation: 'Think of a locked box: you feed in x and it returns f(x). A quantum oracle lets you feed in a superposition of ALL x values at once! Using phase kickback, the box stamps (-1)^{f(x)} onto the phases so interference reveals global secrets in far fewer queries.',
        detailed_explanation: 'A standard bit oracle implements U_f|x, y⟩ = |x, y ⊕ f(x)⟩. Setting the target register to |-⟩ produces phase kickback: U_f|x⟩|-⟩ = (-1)^{f(x)}|x⟩|-⟩. Query complexity counts the minimum oracle calls required by the best algorithm. Quantum algorithms achieve dramatic query advantages on Deutsch-Jozsa (1 vs 2^{n-1}+1 deterministic), Bernstein-Vazirani (1 vs n), Simon (O(n) vs Ω(2^{n/2})), and Grover (O(√N) vs Ω(N)).',
        mathematical_representation: 'U_f|x\\rangle|-\\rangle = (-1)^{f(x)}|x\\rangle|-\\rangle',
        derivation: 'Compute U_f|x⟩(|0⟩-|1⟩)/√2 = (|x, f(x)⟩ - |x, 1⊕f(x)⟩)/√2. If f(x)=0 this is |x⟩|-⟩; if f(x)=1 this is -|x⟩|-⟩. Thus U_f|x⟩|-⟩ = (-1)^{f(x)}|x⟩|-⟩.',
        solved_examples: [
          { problem: 'In Bernstein-Vazirani with hidden string s = 1011, how many queries do classical vs quantum need?', solution: 'Classical needs n = 4 queries (testing e_1, e_2, e_3, e_4). Quantum finds s = 1011 in EXACTLY 1 query!' },
        ],
        applications: ['Deutsch-Jozsa & Bernstein-Vazirani algorithms', 'Proving oracle separations (e.g., BBBV theorem)', 'Analyzing Grover unstructured search'],
        common_mistakes: ['Confusing "querying in superposition" with "reading out all f(x) values" (measurement gives only ONE result!)'],
        key_takeaways: ['Phase kickback transfers function output into relative phase.', 'Interference extracts global properties of f.', 'Query complexity gives provable quantum-vs-classical separations.'],
        formulas: [
          { label: 'Bernstein-Vazirani Output', latex: 'H^{\\otimes n} O_s H^{\\otimes n} |0^n\\rangle = |s\\rangle', description: 'Recovers secret bitstring s in exactly 1 oracle query.' },
        ],
      },
      {
        slug: 'promise-problems',
        title: 'Promise Problems',
        difficulty: 'intermediate',
        estimated_minutes: 20,
        subtopics: ['Definition of (L_yes, L_no)', 'Deutsch-Jozsa as a promise problem', 'Simon’s problem'],
        simple_definition: 'A promise problem guarantees that every valid input satisfies a strict structural condition (like being either constant OR balanced), excluding all other inputs.',
        beginner_explanation: 'In Deutsch-Jozsa, you are promised the function is either ALWAYS the same (constant) or outputs 0 exactly half the time and 1 half the time (balanced). If someone sneakily feeds a 70/30 function, the promise is broken and the algorithm makes no guarantee!',
        detailed_explanation: 'Formally, a promise problem Π = (Π_yes, Π_no) consists of two disjoint subsets of {0,1}*. Unlike standard languages where Π_yes ∪ Π_no = {0,1}*, inputs outside Π_yes ∪ Π_no are promised never to occur. The class PromiseBQP captures many flagship quantum speedups—including Deutsch-Jozsa, Simon’s problem, and Forrelation—because quantum interference exploits global structure.',
        mathematical_representation: '\\Pi = (\\Pi_{\\text{yes}}, \\Pi_{\\text{no}}), \\quad \\Pi_{\\text{yes}} \\cap \\Pi_{\\text{no}} = \\emptyset, \\quad \\Pi_{\\text{yes}} \\cup \\Pi_{\\text{no}} \\subseteq \\{0,1\\}^*',
        derivation: 'For Deutsch-Jozsa, amplitude of |0^n⟩ after H^{⊗n} O_f H^{⊗n}|0^n⟩ is (1/2^n) Σ_x (-1)^{f(x)}. If constant, |amp|² = 1 (always measures 0^n). If balanced, sum cancels to 0 (never measures 0^n).',
        solved_examples: [
          { problem: 'Is Deutsch-Jozsa an exponential speedup over deterministic or randomized classical computers?', solution: 'Over deterministic classical (1 vs 2^{n-1}+1 queries): YES. Over randomized classical (constant error): NO—sampling a few random inputs succeeds with high probability!' },
        ],
        applications: ['Deutsch-Jozsa and Simon’s algorithms', 'HHL linear systems solver (sparsity/condition promise)', 'BQP-complete approximation problems'],
        common_mistakes: ['Ignoring that balanced vs constant is a promise, not arbitrary functions'],
        key_takeaways: ['Promise problems restrict allowed inputs.', 'Structured promises enable dramatic quantum speedups.'],
        formulas: [
          { label: 'DJ Zero-State Amplitude', latex: '\\alpha_{0^n} = \\frac{1}{2^n} \\sum_{x \\in \\{0,1\\}^n} (-1)^{f(x)}', description: 'Equals ±1 for constant f, and 0 for balanced f.' },
        ],
      },
      {
        slug: 'speedup-taxonomy',
        title: 'Quantum Speedup Taxonomy',
        difficulty: 'intermediate',
        estimated_minutes: 25,
        subtopics: ['Exponential: period finding (Shor)', 'Quadratic: unstructured search (Grover)', 'No proven speedup: NP-complete'],
        simple_definition: 'Quantum speedups fall into three major regimes: exponential (structured algebraic problems like period finding), quadratic (unstructured search), and no known super-polynomial speedup (NP-complete problems).',
        beginner_explanation: 'Quantum computers are NOT magic universal accelerators. They fly exponentially faster on hidden periodic patterns (Shor), run √N faster when searching a needle in a haystack (Grover), and hit a wall on brute-forcing general NP-complete puzzles without structure!',
        detailed_explanation: '1) Exponential speedup — Period finding / Shor’s algorithm: exploits Quantum Fourier Transform over Abelian groups to reduce factoring from sub-exponential classical time (GNFS) to O((log N)³). 2) Quadratic speedup — Unstructured search (Grover): finds a marked item among N items in O(√N) queries vs Ω(N) classically; provably optimal by BBBV (1997). 3) No speedup — NP-complete (e.g., 3-SAT): unstructured search gives at best quadratic improvement (2^{n/2}), never polynomial time; black-box lower bounds confirm no exponential speedup exists without exploiting structure.',
        mathematical_representation: '\\text{Period Finding: } O(n^3),\\quad \\text{Grover: } O(\\sqrt{N})\\text{ (tight)},\\quad \\text{NP-complete: no poly speedup known}',
        derivation: 'Each Grover iteration rotates the state vector in the 2D span{|s_bad⟩, |s_good⟩} by angle 2θ where sin θ = 1/√N. Starting at angle θ, reaching π/2 takes k ≈ (π/4)√N iterations.',
        solved_examples: [
          { problem: 'Searching N = 1,000,000 unsorted items: compare average classical vs Grover iterations.', solution: 'Classical average: 500,000 queries (worst case 1,000,000). Grover: ⌊(π/4)√1,000,000⌋ ≈ 785 queries!' },
        ],
        applications: ['Cryptanalysis (RSA/ECC via Shor)', 'Database/collision search & amplitude amplification', 'Evaluating enterprise quantum business cases honestly'],
        common_mistakes: ['Believing Grover gives exponential speedup (it is strictly quadratic O(√N))', 'Assuming Shor breaks all cryptography (AES-256 remains strong against Grover!)'],
        key_takeaways: ['Exponential speedup requires rich algebraic structure (e.g., QFT period finding).', 'Quadratic speedup (Grover) is provably optimal for unstructured search.', 'NP-complete problems have no known exponential quantum speedup.'],
        formulas: [
          { label: 'Grover Optimal Iterations', latex: 'k^* = \\left\\lfloor \\frac{\\pi}{4}\\sqrt{\\frac{N}{M}} \\right\\rfloor', description: 'Number of oracle queries to find any of M marked items out of N.' },
        ],
      },
    ],
    labs: [
      {
        title: 'Lab 5.1: Gate Complexity Comparison — Depth & T-Gate Count Optimization',
        objective: 'Compare raw vs optimized circuit depth, total gate count, and T-gate count on a 3-qubit circuit (simulating Qiskit transpiler inverse-cancellation and merging).',
        tools: 'Qiskit-Aer / NumPy',
        instructions: 'Start with a redundant 3-qubit gate sequence containing adjacent H·H, X·X, and T·T† pairs. Cancel inverses and compare depth and T-count before vs after optimization.',
        starter_code: `def optimize_circuit(ops):\n    # Cancel adjacent self-inverse (H, X, Y, Z) or T/Tdg pairs on the same qubit\n    self_inv = {'H', 'X', 'Y', 'Z'}\n    stack = []\n    for gate, q in ops:\n        if stack and stack[-1][1] == q:\n            prev = stack[-1][0]\n            if (gate == prev and gate in self_inv) or {prev, gate} == {'T', 'Tdg'}:\n                stack.pop()\n                continue\n        stack.append((gate, q))\n    return stack\n\nraw = [('H',0),('H',0),('T',0),('Tdg',0),('H',1),('X',2),('X',2),('T',1),('Z',2),('T',0)]\nopt = optimize_circuit(raw)\nprint("Before -> gates:", len(raw), "T-count:", sum(1 for g,_ in raw if g in ('T','Tdg')))\nprint("After  -> gates:", len(opt), "T-count:", sum(1 for g,_ in opt if g in ('T','Tdg')))\nprint("Optimized ops:", opt)\n`,
      },
      {
        title: 'Lab 5.2: BQP Sampling — Deutsch-Jozsa & Bernstein-Vazirani Statevector Simulator',
        objective: 'Run Deutsch-Jozsa and Bernstein-Vazirani circuits in a statevector simulator and experimentally verify the 1-query quantum advantage.',
        tools: 'Qiskit-Aer statevector_simulator / NumPy',
        instructions: 'Implement the n-qubit phase oracle H^{⊗n} O_f H^{⊗n} |0^n⟩ and verify that Bernstein-Vazirani recovers any secret bitstring s with probability 1.0 in a single query.',
        starter_code: `import numpy as np\n\ndef hadamard_n(n):\n    H1 = (1/np.sqrt(2)) * np.array([[1, 1], [1, -1]], dtype=complex)\n    M = np.array([[1]], dtype=complex)\n    for _ in range(n):\n        M = np.kron(M, H1)\n    return M\n\ndef run_bv(secret):\n    n = len(secret)\n    Hn = hadamard_n(n)\n    state = np.zeros(2**n, dtype=complex)\n    state[0] = 1.0\n    state = Hn @ state\n    # Phase oracle (-1)^{s . x}\n    s_int = int(secret, 2)\n    for x in range(2**n):\n        if bin(x & s_int).count('1') % 2 == 1:\n            state[x] *= -1\n    state = Hn @ state\n    measured = format(int(np.argmax(np.abs(state)**2)), f'0{n}b')\n    return measured, float(np.max(np.abs(state)**2))\n\nfound, prob = run_bv('1011')\nprint("Secret found:", found, "Probability:", round(prob, 4))\n`,
      },
    ],
  },
];

// Real verified YouTube lectures fetched via search (no fabricated URLs)
const VIDEOS_DATA = [
  { unit: 1, topicSlug: 'bloch-sphere-parameterisation', title: 'Quantum Computing Course: 1.3 Representing a Qubit on the Bloch Sphere', youtube_id: 'WjjUfEpej-0', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 1, topicSlug: 'dirac-bra-ket-notation', title: 'Ch 6: What are bras and bra-ket notation? | Maths of Quantum Mechanics', youtube_id: 'lRR-qgjaKlg', source: 'YouTube Educational Series', duration_label: 'Lecture' },
  { unit: 1, topicSlug: 'density-matrices', title: 'Quick introduction to the density matrix in quantum mechanics', youtube_id: 'lh-OGRGrMwE', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 2, topicSlug: 'born-rule', title: 'Quantum Measurement Explained (Born Rule, Uncertainty, Shots)', youtube_id: 'UGrlmJVT--g', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 2, topicSlug: 'no-cloning-theorem', title: 'The No Cloning Theorem', youtube_id: 'owPC60Ue0BE', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 2, topicSlug: 'hermitian-operators', title: 'Ch 9: What are Hermitian operators? | Maths of Quantum Mechanics', youtube_id: 'da1rH0Hq62Q', source: 'YouTube Educational Series', duration_label: 'Lecture' },
  { unit: 3, topicSlug: 'toffoli-and-fredkin-gates', title: 'Lecture 21: SWAP, Toffoli, and Fredkin Gates', youtube_id: '0uYH9B02NCQ', source: 'University Lecture Series', duration_label: 'Lecture' },
  { unit: 3, topicSlug: 'landauers-principle', title: 'Uncomputation: Landauer, Bennett, and the Thermodynamics of Information', youtube_id: 'WeH5OVuJI2I', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 3, topicSlug: 'solovay-kitaev-theorem', title: 'Solovay-Kitaev Theorem: Universal quantum computation from finite gate sets', youtube_id: 'Vdo6HTrM3L4', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 4, topicSlug: 'chsh-inequality', title: "Bell's Inequality: The weirdest theorem in the world | Nobel Prize 2022", youtube_id: '9OM0jSTeeBg', source: 'YouTube Science Lecture', duration_label: 'Lecture' },
  { unit: 4, topicSlug: 'schmidt-decomposition', title: 'Concurrence, Schmidt Decomposition & Entanglement Entropy Explained', youtube_id: '8C1lmlJ8_sw', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 4, topicSlug: 'tensor-product-states', title: 'Tensor Product Space & Entanglement', youtube_id: 'RsCKc9WUP4g', source: 'University Lecture Series', duration_label: 'Lecture' },
  { unit: 5, topicSlug: 'oracle-model-query-complexity', title: 'Quantum vs Classical: Deutsch & Deutsch-Jozsa Algorithms Explained', youtube_id: 'b91fD1PXhrA', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 5, topicSlug: 'relationship-p-np-bpp-pspace', title: 'Quantum Complexity Classes Explained: P vs NP vs BQP', youtube_id: 'S1FS9hsL7yM', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
  { unit: 5, topicSlug: 'speedup-taxonomy', title: "Grover's Search & O(√N) Speedup Explained", youtube_id: 'SMcGb4SoqE0', source: 'YouTube Educational Lecture', duration_label: 'Lecture' },
];

const VISUALIZATIONS_DATA = [
  { unit: 1, viz_key: 'bloch-lab', title: 'Interactive 3D Bloch Sphere, Gates & Purity Lab', viz_type: 'unit1', simulation_kind: 'simulation', description: 'Adjust θ, φ, and mixed-state radius r; apply Pauli X/Y/Z, Hadamard, S, T gates; inspect live state vector, density matrix ρ, purity Tr(ρ²), and unitary check U†U = I.' },
  { unit: 2, viz_key: 'measurement-lab', title: 'Born Rule Simulator, Observables & No-Cloning Lab', viz_type: 'unit2', simulation_kind: 'simulation', description: 'Run 1,000-shot projective measurements in Z, X, or Y basis, compare empirical histogram vs Born rule theory, inspect Hermitian eigenvalues, and explore the No-Cloning linearity failure.' },
  { unit: 3, viz_key: 'circuit-lab', title: 'Reversible Circuit Builder, Matrix & Landauer Lab', viz_type: 'unit3', simulation_kind: 'simulation', description: 'Construct circuits with H, X, Y, Z, T, CNOT, Toffoli (CCNOT), and Fredkin (CSWAP); track depth, gate count, T-count, U†U = I invertibility, and Landauer heat bound kT ln 2.' },
  { unit: 4, viz_key: 'entanglement-lab', title: 'Bell States, CHSH Violation & Schmidt SVD Lab', viz_type: 'unit4', simulation_kind: 'simulation', description: 'Prepare all four Bell states or custom entangled superpositions, compute reduced density matrix ρ_A via partial trace, SVD Schmidt coefficients, entropy S(ρ_A), and test CHSH inequality vs classical bound 2.' },
  { unit: 5, viz_key: 'complexity-lab', title: 'BQP Complexity, Deutsch-Jozsa, BV & Grover Lab', viz_type: 'unit5', simulation_kind: 'simulation', description: 'Explore P ⊆ BPP ⊆ BQP ⊆ PSPACE, run live statevector Deutsch-Jozsa & Bernstein-Vazirani circuits (1-query advantage), and step through Grover amplitude amplification vs classical search.' },
];

const GAMES_DATA = [
  { unit: 1, game_key: 'qubit-explorer', title: 'Qubit Explorer', category: '3D Bloch Sphere', max_levels: 4, description: 'Rotate a live Three.js 3D Bloch sphere, tune θ & φ, watch ket amplitudes update in real time, and hit target quantum states.', difficulty: 'easy', xp_reward: 120 },
  { unit: 2, game_key: 'measurement-challenge', title: 'Quantum Measurement Challenge', category: 'Born Rule Lab', max_levels: 4, description: 'Select Z/X/Y bases, trigger animated collapse bursts, compare Born rule probabilities against simulated histograms, and score prediction accuracy.', difficulty: 'medium', xp_reward: 140 },
  { unit: 3, game_key: 'gate-adventure', title: 'Quantum Gate Adventure', category: 'Circuit Builder', max_levels: 5, description: 'Drag and drop X, Y, Z, H, S, T gates onto animated qubit wires, inspect matrix transforms, and solve Toffoli & Fredkin reversible challenges.', difficulty: 'medium', xp_reward: 160 },
  { unit: 4, game_key: 'entanglement-adventure', title: 'Entanglement Adventure', category: 'Bell & CHSH Lab', max_levels: 3, description: 'Entangle two glowing animated qubits into |Φ+⟩, classify separable vs entangled states, and tune CHSH angles to break the classical bound S > 2.', difficulty: 'hard', xp_reward: 160 },
  { unit: 5, game_key: 'algorithm-quest', title: 'Quantum Algorithm Quest', category: 'Oracle & Search', max_levels: 3, description: 'Animate Hadamard interference, beat classical query counts in Deutsch-Jozsa & Bernstein-Vazirani, and amplify targets in Grover Search.', difficulty: 'hard', xp_reward: 180 },
  { unit: 1, game_key: 'lab-mission', title: 'Quantum Lab Mission', category: '5-Level Campaign', max_levels: 5, description: 'Progressive 5-level mission unlocking Units 1 → 5 sequentially: State Space, Measurement, Gates, Entanglement, and Quantum Complexity.', difficulty: 'medium', xp_reward: 250 },
];

const ACHIEVEMENTS_DATA = [
  { code: 'FIRST_STEP', title: 'Qubit Pioneer', description: 'Complete your first CSE218 concept.', icon: 'Sparkles', xp_bonus: 25 },
  { code: 'FIRST_GAME', title: 'Quantum Gamer', description: 'Complete your first Quantum Game challenge.', icon: 'Gamepad2', xp_bonus: 30 },
  { code: 'PERFECT_QUIZ', title: 'Eigenstate Precision', description: 'Score 100% in a practice attempt.', icon: 'Target', xp_bonus: 40 },
  { code: 'CODE_RUNNER', title: 'Circuit Coder', description: 'Pass all test cases in a Python quantum lab.', icon: 'Code2', xp_bonus: 50 },
  { code: 'UNIT_MASTER', title: 'Unit Master', description: 'Complete every concept in any unit.', icon: 'Award', xp_bonus: 75 },
  { code: 'SCHOLAR_500', title: 'Entangled Scholar', description: 'Reach 500 total XP points.', icon: 'Trophy', xp_bonus: 50 },
];

const QUESTIONS_DATA = [
  // UNIT 1
  {
    unit: 1, topicSlug: 'hilbert-space', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'What is the dimension of the Hilbert space for a 4-qubit quantum system?',
    formula_latex: '\\dim(\\mathcal{H}_n) = 2^n',
    options: [
      { key: 'A', text: '4', correct: false },
      { key: 'B', text: '8', correct: false },
      { key: 'C', text: '16', correct: true },
      { key: 'D', text: '32', correct: false },
    ],
    correct_answer: 'C',
    explanation: 'An n-qubit register lives in (C²)^{⊗n} ≅ C^{2^n}. For n = 4, 2⁴ = 16.',
  },
  {
    unit: 1, topicSlug: 'dirac-bra-ket-notation', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'For the ket |ψ⟩ = (1/√2)(|0⟩ + i|1⟩), what is the corresponding bra ⟨ψ|?',
    options: [
      { key: 'A', text: '(1/√2)(⟨0| + i⟨1|)', correct: false },
      { key: 'B', text: '(1/√2)(⟨0| - i⟨1|)', correct: true },
      { key: 'C', text: '(1/√2)(i⟨0| + ⟨1|)', correct: false },
      { key: 'D', text: '(1/√2)(⟨0| - ⟨1|)', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'The bra ⟨ψ| = |ψ⟩† is the complex conjugate transpose, so +i becomes -i.',
  },
  {
    unit: 1, topicSlug: 'pure-vs-mixed-states', type: 'mcq', difficulty: 'medium', max_marks: 3,
    prompt: 'What is the purity Tr(ρ²) of the maximally mixed 1-qubit state ρ = I/2?',
    formula_latex: '\\rho = \\frac{1}{2}\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}',
    options: [
      { key: 'A', text: '0', correct: false },
      { key: 'B', text: '0.25', correct: false },
      { key: 'C', text: '0.5', correct: true },
      { key: 'D', text: '1.0', correct: false },
    ],
    correct_answer: 'C',
    explanation: 'ρ² = I/4 = diag(0.25, 0.25), so Tr(ρ²) = 0.25 + 0.25 = 0.5.',
  },
  {
    unit: 1, topicSlug: 'bloch-sphere-parameterisation', type: 'msq', difficulty: 'medium', max_marks: 3,
    prompt: 'Select ALL statements that are TRUE about the Bloch sphere.',
    options: [
      { key: 'A', text: 'Pure states lie on the surface with |r| = 1', correct: true },
      { key: 'B', text: 'Mixed states lie strictly inside the sphere with |r| < 1', correct: true },
      { key: 'C', text: 'Orthogonal states |0⟩ and |1⟩ are 90° apart on the Bloch sphere', correct: false },
      { key: 'D', text: 'The maximally mixed state I/2 is at the origin (0, 0, 0)', correct: true },
    ],
    correct_answer: 'A,B,D',
    explanation: 'Orthogonal states are 180° (antipodal) apart on the Bloch sphere—north pole |0⟩ and south pole |1⟩.',
  },
  {
    unit: 1, topicSlug: 'density-matrices', type: 'descriptive', difficulty: 'hard', max_marks: 10,
    prompt: 'Distinguish between a pure superposition |+⟩ and a maximally mixed state I/2 using density matrices, purity Tr(ρ²), and measurement outcomes in the Z and X bases.',
    rubric: '3 marks: correct density matrices; 2 marks: purity calculations; 3 marks: Z and X basis outcomes; 2 marks: clarity on coherence/off-diagonal terms.',
    expected_solution: 'For |+⟩, ρ = [[0.5, 0.5],[0.5, 0.5]] with Tr(ρ²)=1; Z gives 50/50, X gives 100% |+⟩. For I/2, ρ = [[0.5, 0],[0, 0.5]] with Tr(ρ²)=0.5; both Z and X give 50/50.',
    explanation: 'Off-diagonal coherence terms distinguish a pure superposition from a classical mixture.',
  },
  {
    unit: 1, topicSlug: 'bloch-sphere-parameterisation', type: 'programming', difficulty: 'medium', max_marks: 10,
    prompt: 'Write a Python function `bloch_z(theta)` using NumPy that returns the z-coordinate of the Bloch vector rounded to 4 decimals for polar angle θ (radians).',
    starter_code: `import numpy as np\n\ndef bloch_z(theta):\n    # Compute <psi|Z|psi> for |psi> = cos(theta/2)|0> + sin(theta/2)|1>\n    return round(float(np.cos(theta)), 4)\n`,
    rubric: 'Passes all automated NumPy test cases.',
    explanation: '⟨ψ|Z|ψ⟩ = cos²(θ/2) - sin²(θ/2) = cos(θ).',
    testCases: [
      { name: 'North pole |0> (theta=0)', input_code: 'print(bloch_z(0.0))', expected_output: '1.0', is_hidden: 0 },
      { name: 'Equator |+> (theta=pi/2)', input_code: 'print(bloch_z(np.pi/2))', expected_output: '0.0', is_hidden: 0 },
      { name: 'South pole |1> (theta=pi)', input_code: 'print(bloch_z(np.pi))', expected_output: '-1.0', is_hidden: 1 },
    ],
  },
  // UNIT 2
  {
    unit: 2, topicSlug: 'hermitian-operators', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'Which property is guaranteed for every eigenvalue of a Hermitian observable?',
    options: [
      { key: 'A', text: 'It lies on the complex unit circle |λ| = 1', correct: false },
      { key: 'B', text: 'It is strictly real (λ ∈ ℝ)', correct: true },
      { key: 'C', text: 'It is always positive (λ > 0)', correct: false },
      { key: 'D', text: 'It is purely imaginary', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'Hermitian operators (A† = A) always have real eigenvalues; unitary operators have |λ| = 1.',
  },
  {
    unit: 2, topicSlug: 'born-rule', type: 'math', difficulty: 'medium', max_marks: 4,
    prompt: 'A qubit is in state |ψ⟩ = (3/5)|0⟩ - (4i/5)|1⟩. What is the Born-rule probability of measuring |1⟩ (as a decimal)?',
    formula_latex: 'p(1) = |\\beta|^2',
    correct_answer: '0.64',
    explanation: 'p(1) = |-4i/5|² = 16/25 = 0.64.',
  },
  {
    unit: 2, topicSlug: 'no-cloning-theorem', type: 'mcq', difficulty: 'medium', max_marks: 3,
    prompt: 'Two pure states |ψ⟩ and |φ⟩ can be cloned by the same unitary operator U only if their inner product ⟨ψ|φ⟩ equals:',
    options: [
      { key: 'A', text: '1/√2', correct: false },
      { key: 'B', text: '1/2', correct: false },
      { key: 'C', text: '0 or 1', correct: true },
      { key: 'D', text: 'Any real number', correct: false },
    ],
    correct_answer: 'C',
    explanation: 'Unitarity implies ⟨ψ|φ⟩ = (⟨ψ|φ⟩)², which is satisfied only for ⟨ψ|φ⟩ ∈ {0, 1} (orthogonal or identical).',
  },
  {
    unit: 2, topicSlug: 'no-cloning-theorem', type: 'descriptive', difficulty: 'hard', max_marks: 10,
    prompt: 'State and prove the No-Cloning Theorem using inner-product preservation. Explain why CNOT does not violate it.',
    rubric: '2 marks: precise statement; 5 marks: valid inner-product proof; 3 marks: CNOT explanation on |+⟩|0⟩.',
    expected_solution: 'Assume U|ψ⟩|e⟩=|ψ⟩|ψ⟩ and U|φ⟩|e⟩=|φ⟩|φ⟩. Inner product gives ⟨ψ|φ⟩ = ⟨ψ|φ⟩², forcing ⟨ψ|φ⟩ ∈ {0,1}. CNOT copies orthogonal |0⟩,|1⟩ but entangles |+⟩|0⟩ into |Φ+⟩.',
    explanation: 'Linearity and unitarity forbid universal cloning of unknown states.',
  },
  // UNIT 3
  {
    unit: 3, topicSlug: 'landauers-principle', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: "According to Landauer's principle, erasing 1 bit of information irreversibly at temperature T dissipates at least:",
    options: [
      { key: 'A', text: 'k_B T', correct: false },
      { key: 'B', text: 'k_B T ln 2', correct: true },
      { key: 'C', text: 'h ν', correct: false },
      { key: 'D', text: '0 joules', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'Erasing 1 bit reduces entropy by k_B ln 2, dissipating at least Q = k_B T ln 2 heat.',
  },
  {
    unit: 3, topicSlug: 'toffoli-and-fredkin-gates', type: 'mcq', difficulty: 'medium', max_marks: 3,
    prompt: 'What is the output of applying the Fredkin (CSWAP) gate to |1, 0, 1⟩?',
    options: [
      { key: 'A', text: '|1, 0, 1⟩', correct: false },
      { key: 'B', text: '|1, 1, 0⟩', correct: true },
      { key: 'C', text: '|0, 1, 1⟩', correct: false },
      { key: 'D', text: '|1, 1, 1⟩', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'Since the control qubit is 1, Fredkin swaps the second and third qubits: |1, 0, 1⟩ → |1, 1, 0⟩.',
  },
  {
    unit: 3, topicSlug: 'universality-h-cnot-t', type: 'mcq', difficulty: 'medium', max_marks: 3,
    prompt: 'Which gate set is approximately universal for quantum computation?',
    options: [
      { key: 'A', text: '{H, X, Z}', correct: false },
      { key: 'B', text: '{H, S, CNOT}', correct: false },
      { key: 'C', text: '{H, CNOT, T}', correct: true },
      { key: 'D', text: '{CNOT, SWAP}', correct: false },
    ],
    correct_answer: 'C',
    explanation: '{H, S, CNOT} is only the Clifford group (classically simulable by Gottesman-Knill). Adding T achieves universality.',
  },
  {
    unit: 3, topicSlug: 'gate-inverses-conjugate-transposes', type: 'short', difficulty: 'medium', max_marks: 3,
    prompt: 'What is the inverse circuit of applying H, then T, then CNOT? (Separate gates with spaces, e.g., CNOT Tdg H)',
    correct_answer: 'CNOT Tdg H',
    explanation: '(CNOT · T · H)† = H† · T† · CNOT†, so in execution order you apply CNOT, then T† (Tdg), then H.',
  },
  {
    unit: 3, topicSlug: 'toffoli-and-fredkin-gates', type: 'programming', difficulty: 'medium', max_marks: 10,
    prompt: 'Implement `is_unitary(U)` using NumPy to return `True` if matrix U satisfies U†U = I within tolerance, else `False`.',
    starter_code: `import numpy as np\n\ndef is_unitary(U):\n    U = np.asarray(U, dtype=complex)\n    I = np.eye(U.shape[0], dtype=complex)\n    return bool(np.allclose(U.conj().T @ U, I))\n`,
    rubric: 'Checks Hadamard, T gate, and a non-unitary matrix.',
    explanation: 'A matrix is unitary iff U†U = I.',
    testCases: [
      { name: 'Hadamard is unitary', input_code: 'print(is_unitary((1/np.sqrt(2))*np.array([[1,1],[1,-1]])))', expected_output: 'True', is_hidden: 0 },
      { name: 'Non-unitary matrix', input_code: 'print(is_unitary(np.array([[1,1],[0,1]])))', expected_output: 'False', is_hidden: 0 },
      { name: 'T gate is unitary', input_code: 'print(is_unitary(np.diag([1, np.exp(1j*np.pi/4)])))', expected_output: 'True', is_hidden: 1 },
    ],
  },
  // UNIT 4
  {
    unit: 4, topicSlug: 'entangled-vs-separable-states', type: 'mcq', difficulty: 'medium', max_marks: 3,
    prompt: 'For a 2-qubit pure state c00|00⟩ + c01|01⟩ + c10|10⟩ + c11|11⟩, which condition confirms separability?',
    options: [
      { key: 'A', text: 'c00 + c11 = 1', correct: false },
      { key: 'B', text: 'c00·c11 − c01·c10 = 0', correct: true },
      { key: 'C', text: '|c00|² + |c11|² = 1', correct: false },
      { key: 'D', text: 'c01 = c10', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'The 2×2 amplitude matrix has rank 1 (separable) iff its determinant c00·c11 − c01·c10 vanishes.',
  },
  {
    unit: 4, topicSlug: 'chsh-inequality', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'What is the maximum quantum value (Tsirelson bound) of the CHSH parameter S?',
    options: [
      { key: 'A', text: '2', correct: false },
      { key: 'B', text: '2√2 (≈ 2.828)', correct: true },
      { key: 'C', text: '3', correct: false },
      { key: 'D', text: '4', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'Classical local hidden variables obey S ≤ 2; quantum mechanics reaches Tsirelson’s bound 2√2 ≈ 2.828.',
  },
  {
    unit: 4, topicSlug: 'entanglement-entropy', type: 'math', difficulty: 'medium', max_marks: 4,
    prompt: 'What is the entanglement entropy (in ebits) of the Bell state |Φ+⟩ = (|00⟩ + |11⟩)/√2?',
    correct_answer: '1',
    explanation: 'ρ_A = I/2 has eigenvalues {0.5, 0.5}. S = -(0.5 log₂ 0.5 + 0.5 log₂ 0.5) = 1 ebit.',
  },
  {
    unit: 4, topicSlug: 'schmidt-decomposition', type: 'programming', difficulty: 'hard', max_marks: 10,
    prompt: 'Write `entanglement_entropy(psi)` using NumPy SVD to return the von Neumann entanglement entropy (ebits, rounded to 4 decimals) of a 2-qubit pure state vector `psi`.',
    starter_code: `import numpy as np\n\ndef entanglement_entropy(psi):\n    M = np.asarray(psi, dtype=complex).reshape(2, 2)\n    s = np.linalg.svd(M, compute_uv=False)\n    p = s**2\n    p = p[p > 1e-12]\n    return round(float(-np.sum(p * np.log2(p))), 4)\n`,
    rubric: 'Computes accurate SVD Schmidt coefficients and von Neumann entropy.',
    explanation: 'Reshape psi to 2×2, take SVD singular values, square them for probabilities, and evaluate -Σ p log₂ p.',
    testCases: [
      { name: 'Separable |00>', input_code: 'print(entanglement_entropy([1,0,0,0]))', expected_output: '-0.0', is_hidden: 0 },
      { name: 'Bell state |Phi+>', input_code: 'print(entanglement_entropy(np.array([1,0,0,1])/np.sqrt(2)))', expected_output: '1.0', is_hidden: 0 },
      { name: 'Partially entangled', input_code: 'print(entanglement_entropy([np.sqrt(0.8),0,0,np.sqrt(0.2)]))', expected_output: '0.7219', is_hidden: 1 },
    ],
  },
  // UNIT 5
  {
    unit: 5, topicSlug: 'relationship-p-np-bpp-pspace', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'Which chain of complexity class inclusions is PROVEN true?',
    options: [
      { key: 'A', text: 'P ⊆ NP ⊆ BQP ⊆ PSPACE', correct: false },
      { key: 'B', text: 'P ⊆ BPP ⊆ BQP ⊆ PSPACE', correct: true },
      { key: 'C', text: 'BQP ⊆ BPP ⊆ P', correct: false },
      { key: 'D', text: 'NP ⊆ BQP ⊆ BPP', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'We know P ⊆ BPP ⊆ BQP ⊆ PSPACE. Whether NP ⊆ BQP is open and widely believed false.',
  },
  {
    unit: 5, topicSlug: 'speedup-taxonomy', type: 'mcq', difficulty: 'easy', max_marks: 2,
    prompt: 'What type of quantum speedup does Grover’s unstructured search algorithm achieve?',
    options: [
      { key: 'A', text: 'Exponential speedup', correct: false },
      { key: 'B', text: 'Quadratic speedup O(√N)', correct: true },
      { key: 'C', text: 'Constant-time O(1)', correct: false },
      { key: 'D', text: 'No speedup', correct: false },
    ],
    correct_answer: 'B',
    explanation: 'Grover finds a marked item among N unsorted entries in O(√N) queries, a provably optimal quadratic speedup.',
  },
  {
    unit: 5, topicSlug: 'oracle-model-query-complexity', type: 'math', difficulty: 'easy', max_marks: 3,
    prompt: 'How many oracle queries does the Bernstein-Vazirani algorithm require to recover an n-bit hidden string s (for any n ≥ 1)?',
    correct_answer: '1',
    explanation: 'Using phase kickback and Hadamard interference, Bernstein-Vazirani always finds s in exactly 1 query.',
  },
  {
    unit: 5, topicSlug: 'bqp-definition', type: 'descriptive', difficulty: 'hard', max_marks: 10,
    prompt: 'Define BQP formally and classify three problems by their quantum speedup regime: Period Finding (Shor), Unstructured Search (Grover), and general NP-complete problems (3-SAT).',
    rubric: '3 marks: formal BQP definition (bounded error 2/3, poly-time uniform circuits); 7 marks: accurate speedup taxonomy explanation.',
    expected_solution: 'BQP: languages decided by poly-time uniform quantum circuits with acceptance prob ≥ 2/3 for x∈L and ≤ 1/3 for x∉L. Period finding: exponential; Unstructured search: quadratic O(√N); NP-complete: no known exponential speedup.',
    explanation: 'Understanding where quantum computers excel—and where they do not—is central to CO5.',
  },
];

const RUBRICS_DATA = [
  { score_level: 5, label: 'Excellent Understanding', criteria: 'Demonstrates complete mathematical accuracy, clear derivations, geometric intuition, and ability to apply concepts to novel problems.' },
  { score_level: 4, label: 'Good Understanding', criteria: 'Solid grasp of concepts and equations with minor algebraic or notational slips; applies methods accurately.' },
  { score_level: 3, label: 'Average Understanding', criteria: 'Understands basic definitions and standard steps, but struggles with proofs, edge cases, or deeper physical interpretation.' },
  { score_level: 2, label: 'Needs Improvement', criteria: 'Partial recall with notable misconceptions in formulas or quantum principles; requires guided revision.' },
  { score_level: 1, label: 'Poor Understanding', criteria: 'Fundamental gaps in core concepts or incorrect approach; needs foundational review from Unit basics.' },
];

function seed() {
  initSchema();
  const db = getDb();

  transaction(() => {
    // 1. Roles
    const insertRole = db.prepare(`INSERT OR IGNORE INTO roles (name, description) VALUES (?, ?)`);
    insertRole.run('student', 'Enrolled student learner');
    insertRole.run('faculty', 'Course instructor / evaluator');
    insertRole.run('admin', 'Platform administrator');

    const getRoleId = (name) => db.prepare(`SELECT id FROM roles WHERE name = ?`).get(name).id;

    // 2. Bootstrap accounts (clean initial state — zero fabricated analytics!)
    // Only created if explicit password environment variables are supplied.
    // Existing accounts in SQLite are always preserved untouched.
    const upsertUser = db.prepare(
      `INSERT OR IGNORE INTO users (full_name, email, password_hash, role_id, register_number, department)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    if (config.BOOTSTRAP_ADMIN_PASSWORD) {
      upsertUser.run(
        'System Administrator',
        config.BOOTSTRAP_ADMIN_EMAIL,
        hashPassword(config.BOOTSTRAP_ADMIN_PASSWORD),
        getRoleId('admin'),
        'ADMIN-001',
        'Department of CSE'
      );
    }
    if (config.BOOTSTRAP_FACULTY_PASSWORD) {
      upsertUser.run(
        'Dr. K. Quantum Faculty',
        config.BOOTSTRAP_FACULTY_EMAIL,
        hashPassword(config.BOOTSTRAP_FACULTY_PASSWORD),
        getRoleId('faculty'),
        'FAC-CSE218',
        'Computer Science & Engineering'
      );
    }
    if (config.BOOTSTRAP_STUDENT_PASSWORD) {
      upsertUser.run(
        'Demo Student',
        config.BOOTSTRAP_STUDENT_EMAIL,
        hashPassword(config.BOOTSTRAP_STUDENT_PASSWORD),
        getRoleId('student'),
        '9922004001',
        'Computer Science & Engineering'
      );
    }

    // 3. Course
    db.prepare(
      `INSERT OR IGNORE INTO courses (code, title, institution, description, credits, total_hours, ltpxc, objectives_json, outcomes_json, textbooks_json, references_json, tools_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      COURSE_DATA.code,
      COURSE_DATA.title,
      COURSE_DATA.institution,
      COURSE_DATA.description,
      COURSE_DATA.credits,
      COURSE_DATA.total_hours,
      COURSE_DATA.ltpxc,
      JSON.stringify(COURSE_DATA.objectives),
      JSON.stringify(COURSE_DATA.outcomes),
      JSON.stringify(COURSE_DATA.textbooks),
      JSON.stringify(COURSE_DATA.references),
      JSON.stringify(COURSE_DATA.tools)
    );
    const courseId = db.prepare(`SELECT id FROM courses WHERE code = ?`).get('CSE218').id;

    // Enroll bootstrap users in CSE218
    const allUsers = db.prepare(`SELECT id FROM users`).all();
    const enrollStmt = db.prepare(`INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, 'active')`);
    for (const u of allUsers) enrollStmt.run(u.id, courseId);

    // 4. Units, Topics, Subtopics, Content, Formulas, Labs
    const unitIdMap = new Map();
    const topicIdMap = new Map();

    for (const unit of UNITS_DATA) {
      db.prepare(
        `INSERT OR IGNORE INTO units (course_id, unit_number, title, summary, course_outcome, theory_hours, lab_hours, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(courseId, unit.unit_number, unit.title, unit.summary, unit.course_outcome, unit.theory_hours, unit.lab_hours, unit.unit_number);
      const unitId = db.prepare(`SELECT id FROM units WHERE course_id = ? AND unit_number = ?`).get(courseId, unit.unit_number).id;
      unitIdMap.set(unit.unit_number, unitId);

      unit.topics.forEach((t, idx) => {
        db.prepare(
          `INSERT OR IGNORE INTO topics (unit_id, slug, title, difficulty, estimated_minutes, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(unitId, t.slug, t.title, t.difficulty, t.estimated_minutes, idx + 1);
        const topicId = db.prepare(`SELECT id FROM topics WHERE slug = ?`).get(t.slug).id;
        topicIdMap.set(t.slug, topicId);

        const existingSub = db.prepare(`SELECT COUNT(*) AS c FROM subtopics WHERE topic_id = ?`).get(topicId).c;
        if (existingSub === 0) {
          t.subtopics.forEach((st, sIdx) => {
            db.prepare(`INSERT INTO subtopics (topic_id, title, sort_order) VALUES (?, ?, ?)`).run(topicId, st, sIdx + 1);
          });
        }

        db.prepare(
          `INSERT OR IGNORE INTO learning_content
           (topic_id, simple_definition, beginner_explanation, detailed_explanation, mathematical_representation, derivation,
            solved_examples_json, applications_json, common_mistakes_json, key_takeaways_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          topicId,
          t.simple_definition,
          t.beginner_explanation,
          t.detailed_explanation,
          t.mathematical_representation,
          t.derivation,
          JSON.stringify(t.solved_examples),
          JSON.stringify(t.applications),
          JSON.stringify(t.common_mistakes),
          JSON.stringify(t.key_takeaways)
        );

        const existingFormulas = db.prepare(`SELECT COUNT(*) AS c FROM formulas WHERE topic_id = ?`).get(topicId).c;
        if (existingFormulas === 0) {
          (t.formulas || []).forEach((f, fIdx) => {
            db.prepare(`INSERT INTO formulas (topic_id, label, latex, description, sort_order) VALUES (?, ?, ?, ?, ?)`)
              .run(topicId, f.label, f.latex, f.description, fIdx + 1);
          });
        }
      });

      const existingLabs = db.prepare(`SELECT COUNT(*) AS c FROM lab_experiments WHERE unit_id = ?`).get(unitId).c;
      if (existingLabs === 0) {
        unit.labs.forEach((lab, lIdx) => {
          db.prepare(
            `INSERT INTO lab_experiments (unit_id, title, objective, tools, instructions, starter_code, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(unitId, lab.title, lab.objective, lab.tools, lab.instructions, lab.starter_code, lIdx + 1);
        });
      }
    }

    // 5. Verified Videos
    const existingVideos = db.prepare(`SELECT COUNT(*) AS c FROM videos`).get().c;
    if (existingVideos === 0) {
      for (const v of VIDEOS_DATA) {
        db.prepare(
          `INSERT INTO videos (unit_id, topic_id, title, url, youtube_id, source, duration_label, is_verified)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
        ).run(
          unitIdMap.get(v.unit),
          topicIdMap.get(v.topicSlug) || null,
          v.title,
          `https://www.youtube.com/watch?v=${v.youtube_id}`,
          v.youtube_id,
          v.source,
          v.duration_label
        );
      }
    }

    // 6. Visualizations
    for (const viz of VISUALIZATIONS_DATA) {
      db.prepare(
        `INSERT OR IGNORE INTO visualizations (unit_id, viz_key, title, viz_type, simulation_kind, description)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(unitIdMap.get(viz.unit), viz.viz_key, viz.title, viz.viz_type, viz.simulation_kind, viz.description);
    }

    // 7. Games — Quantum Game Arena (remove legacy quiz-only entries cleanly)
    const arenaKeys = GAMES_DATA.map((g) => g.game_key);
    const placeholders = arenaKeys.map(() => '?').join(',');
    db.prepare(`DELETE FROM games WHERE game_key NOT IN (${placeholders})`).run(...arenaKeys);
    for (const g of GAMES_DATA) {
      db.prepare(
        `INSERT INTO games (unit_id, game_key, title, description, difficulty, xp_reward, is_enabled, category, max_levels)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
         ON CONFLICT(game_key) DO UPDATE SET
           unit_id = excluded.unit_id,
           title = excluded.title,
           description = excluded.description,
           category = excluded.category,
           max_levels = excluded.max_levels,
           xp_reward = excluded.xp_reward`
      ).run(unitIdMap.get(g.unit), g.game_key, g.title, g.description, g.difficulty, g.xp_reward, g.category, g.max_levels);
    }

    // 7b. Seed 300+ Distinct Dynamic Challenge Templates & Difficulty Settings
    const gameIdMap = new Map();
    for (const row of db.prepare(`SELECT id, game_key FROM games`).all()) {
      gameIdMap.set(row.game_key, row.id);
      db.prepare(
        `INSERT OR IGNORE INTO game_difficulty_settings (game_id, default_difficulty, easy_weight, medium_weight, hard_weight, pool_size_per_session, allow_adaptive)
         VALUES (?, 'medium', 35, 40, 25, 5, 1)`
      ).run(row.id);
    }
    const upsertTpl = db.prepare(
      `INSERT INTO game_challenge_templates
       (game_id, template_code, title, category, interaction_type, difficulty, learning_objective, generator_key, base_config_json, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(template_code) DO UPDATE SET
         game_id = excluded.game_id,
         title = excluded.title,
         category = excluded.category,
         interaction_type = excluded.interaction_type,
         difficulty = excluded.difficulty,
         learning_objective = excluded.learning_objective,
         generator_key = excluded.generator_key,
         base_config_json = excluded.base_config_json`
    );
    for (const t of ALL_CHALLENGE_TEMPLATES) {
      const gid = gameIdMap.get(t.gameKey);
      if (gid) {
        upsertTpl.run(gid, t.template_code, t.title, t.category, t.interaction_type, t.difficulty, t.learning_objective, t.generator_key, JSON.stringify(t.base_config || {}));
      }
    }

    // 7c. Default Class for CSE218
    const facultyUser = db.prepare(`SELECT id FROM users WHERE email = ?`).get(config.BOOTSTRAP_FACULTY_EMAIL);
    db.prepare(`INSERT OR IGNORE INTO classes (name, code, course_id, faculty_id) VALUES (?, ?, ?, ?)`)
      .run('CSE218 – Batch A (2026)', 'CSE218-2026-A', courseId, facultyUser ? facultyUser.id : null);

    // 7d. Seed 250 Common Mandatory Questions (50 per unit)
    const upsertMQ = db.prepare(
      `INSERT INTO mandatory_questions (q_code, unit_id, topic_title, title, prompt, formula_latex, difficulty, options_json, correct_answer, explanation, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(q_code) DO UPDATE SET
         title = excluded.title,
         prompt = excluded.prompt,
         options_json = excluded.options_json,
         correct_answer = excluded.correct_answer,
         explanation = excluded.explanation,
         difficulty = excluded.difficulty`
    );
    for (const mq of MANDATORY_250) {
      upsertMQ.run(mq.q_code, unitIdMap.get(mq.unit), mq.topic_title, mq.title, mq.prompt, mq.formula_latex || null, mq.difficulty, JSON.stringify(mq.options), mq.correct_answer, mq.explanation);
    }

    // 7e. Seed 20 Unit-Wise Numerical Practice Problems
    const upsertNum = db.prepare(
      `INSERT INTO numerical_problems (n_code, unit_id, topic, title, prompt, formula_latex, inputs_json, expected_value, tolerance, unit_label, step_by_step_solution, explanation, difficulty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(n_code) DO UPDATE SET
         prompt = excluded.prompt,
         expected_value = excluded.expected_value,
         tolerance = excluded.tolerance,
         step_by_step_solution = excluded.step_by_step_solution`
    );
    for (const np of NUMERICAL_PROBLEMS) {
      upsertNum.run(np.n_code, unitIdMap.get(np.unit), np.topic, np.title, np.prompt, np.formula_latex, JSON.stringify(np.inputs), np.expected_value, np.tolerance, np.unit_label, np.step_by_step_solution, np.explanation, np.difficulty);
    }

    // 7f. Seed 60 Distinct Code Arena Problems (30 Python + 30 Java — NO pre-filled solutions!)
    db.prepare(`DELETE FROM coding_problems WHERE c_code LIKE 'QCODE-%'`).run();
    const upsertCode = db.prepare(
      `INSERT INTO coding_problems (c_code, language_track, unit_id, title, description, input_format, output_format, constraints, sample_input, sample_output, starter_python, starter_java, reference_solution, explanation, difficulty, time_limit_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4000)
       ON CONFLICT(c_code) DO UPDATE SET
         language_track = excluded.language_track,
         title = excluded.title,
         description = excluded.description,
         starter_python = excluded.starter_python,
         starter_java = excluded.starter_java,
         reference_solution = excluded.reference_solution,
         explanation = excluded.explanation,
         difficulty = excluded.difficulty`
    );
    for (const cp of CODING_60) {
      upsertCode.run(
        cp.c_code, cp.language_track, unitIdMap.get(cp.unit), cp.title, cp.description,
        cp.input_format, cp.output_format, cp.constraints, cp.sample_input, cp.sample_output,
        cp.starter_python, cp.starter_java, cp.reference_solution, cp.explanation, cp.difficulty
      );
      const cpRow = db.prepare(`SELECT id FROM coding_problems WHERE c_code = ?`).get(cp.c_code);
      const existingTC = db.prepare(`SELECT COUNT(*) AS c FROM coding_test_cases WHERE problem_id = ?`).get(cpRow.id).c;
      if (existingTC === 0) {
        cp.tests.forEach((tc, idx) => {
          db.prepare(`INSERT INTO coding_test_cases (problem_id, name, stdin_data, expected_stdout, is_hidden, sort_order) VALUES (?, ?, ?, ?, ?, ?)`)
            .run(cpRow.id, tc.name, tc.stdin, tc.expected, tc.hidden ? 1 : 0, idx + 1);
        });
      }
    }

    // 7g. Populate PythonSciPy Lab validation metadata (minimal template, NO pre-filled solution!)
    const labMeta = [
      { match: 'Lab 1.1', concept: 'Qubit State Vector & Bloch Coordinates', expected: 'Bloch: (0.0, 1.0, 0.0)', explanation: 'For theta=pi/2, phi=pi/2, state |+i> has Bloch coordinates (0, 1, 0).', tpl: '# Compute Bloch coordinates (x, y, z) for theta=pi/2, phi=pi/2\n# Output format: Bloch: (x, y, z) rounded to 1 decimal\nimport numpy as np\n' },
      { match: 'Lab 1.2', concept: 'Pauli & Hadamard Unitarity U†U = I', expected: 'ALL UNITARY: True', explanation: 'All Pauli matrices and Hadamard satisfy U†U = I.', tpl: '# Verify X, Y, Z, H satisfy U†U = I using NumPy\n# Output format: ALL UNITARY: <True/False>\nimport numpy as np\n' },
      { match: 'Lab 2.1', concept: 'Born Rule Probability Histogram', expected: 'P0=0.75 P1=0.25', explanation: 'For |psi> = (sqrt(3)/2)|0> + (1/2)|1>, Born probabilities are 0.75 and 0.25.', tpl: '# Compute theoretical Born probabilities for |psi> = [sqrt(3)/2, 0.5]\n# Output format: P0=<val> P1=<val> (rounded to 2 decimals)\nimport numpy as np\n' },
      { match: 'Lab 2.2', concept: 'Bell State Density Matrix & Purity', expected: 'BELL PURITY: 1.0', explanation: 'Every pure Bell state has global purity Tr(rho^2) = 1.0.', tpl: '# Construct |Phi+> density matrix rho = |psi><psi| and compute Tr(rho^2)\n# Output format: BELL PURITY: <val> (rounded to 1 decimal)\nimport numpy as np\n' },
      { match: 'Lab 3.1', concept: 'Toffoli & Fredkin Self-Invertibility', expected: 'SELF-INVERSE: True', explanation: 'Both CCNOT and CSWAP satisfy U^2 = I_8.', tpl: '# Build 8x8 Toffoli & Fredkin matrices and check U @ U == I\n# Output format: SELF-INVERSE: <True/False>\nimport numpy as np\n' },
      { match: 'Lab 3.2', concept: 'CHSH Inequality Numerical Value', expected: 'CHSH=2.8284', explanation: 'At a=0, a\'=pi/2, b=pi/4, b\'=-pi/4, S = 2*sqrt(2) = 2.8284.', tpl: '# Compute S = |cos(a-b)+cos(a-b\')+cos(a\'-b)-cos(a\'-b\')| for a=0, a\'=pi/2, b=pi/4, b\'=-pi/4\n# Output format: CHSH=<val> (rounded to 4 decimals)\nimport numpy as np\n' },
      { match: 'Lab 4.1', concept: '1-Qubit Density Matrix Tomography', expected: 'TOMO MATCH: True', explanation: 'rho = 0.5*(I + <X>X + <Y>Y + <Z>Z) reconstructs any 1-qubit state exactly.', tpl: '# Reconstruct rho for r=(0.4,-0.3,0.5) using Pauli traces and verify np.allclose\n# Output format: TOMO MATCH: <True/False>\nimport numpy as np\n' },
      { match: 'Lab 4.2', concept: 'Schmidt SVD & Entanglement Entropy', expected: 'ENTROPY=1.0', explanation: 'Bell state SVD singular values [1/sqrt(2), 1/sqrt(2)] yield entropy 1.0 ebit.', tpl: '# Use np.linalg.svd on the Bell state 2x2 matrix and compute von Neumann entropy\n# Output format: ENTROPY=<val> (rounded to 1 decimal)\nimport numpy as np\n' },
      { match: 'Lab 5.1', concept: 'Transpiler Gate Cancellation', expected: 'REMAINING=4', explanation: 'Cancelling H-H, T-Tdg, X-X pairs reduces 10 gates down to 4.', tpl: '# Cancel adjacent inverse pairs in [H,H,T,Tdg,H,X,X,T,Z,T] using a stack\n# Output format: REMAINING=<count>\n' },
      { match: 'Lab 5.2', concept: 'Bernstein-Vazirani 1-Query Simulator', expected: 'SECRET=1011', explanation: 'H^n O_s H^n |0^n> = |s> recovers 1011 with probability 1.0 in 1 query.', tpl: '# Simulate the BV phase oracle circuit with NumPy for secret s = "1011"\n# Output format: SECRET=<recovered_bitstring>\nimport numpy as np\n' },
    ];
    for (const lm of labMeta) {
      db.prepare(`UPDATE lab_experiments SET math_concept = ?, expected_output = ?, explanation = ?, minimal_template = ? WHERE title LIKE ?`)
        .run(lm.concept, lm.expected, lm.explanation, lm.tpl, `${lm.match}%`);
    }

    // 8. Achievements
    for (const a of ACHIEVEMENTS_DATA) {
      db.prepare(
        `INSERT OR IGNORE INTO achievements (code, title, description, icon, xp_bonus)
         VALUES (?, ?, ?, ?, ?)`
      ).run(a.code, a.title, a.description, a.icon, a.xp_bonus);
    }

    // 9. Evaluation Rubrics
    const existingRubrics = db.prepare(`SELECT COUNT(*) AS c FROM evaluation_rubrics`).get().c;
    if (existingRubrics === 0) {
      for (const r of RUBRICS_DATA) {
        db.prepare(`INSERT INTO evaluation_rubrics (score_level, label, criteria) VALUES (?, ?, ?)`)
          .run(r.score_level, r.label, r.criteria);
      }
    }

    // 10. Practice Questions + Options + Programming Test Cases
    const existingQ = db.prepare(`SELECT COUNT(*) AS c FROM questions`).get().c;
    if (existingQ === 0) {
      const facultyId = db.prepare(`SELECT id FROM users WHERE email = ?`).get(config.BOOTSTRAP_FACULTY_EMAIL).id;
      for (const q of QUESTIONS_DATA) {
        const res = db
          .prepare(
            `INSERT INTO questions
             (unit_id, topic_id, question_type, prompt, formula_latex, difficulty, max_marks, correct_answer, expected_solution, rubric, explanation, starter_code, language, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            unitIdMap.get(q.unit),
            topicIdMap.get(q.topicSlug) || null,
            q.type,
            q.prompt,
            q.formula_latex || null,
            q.difficulty,
            q.max_marks,
            q.correct_answer || null,
            q.expected_solution || null,
            q.rubric || null,
            q.explanation || null,
            q.starter_code || null,
            'python',
            facultyId
          );
        const qId = res.lastInsertRowid;

        if (q.options && q.options.length) {
          q.options.forEach((opt, i) => {
            db.prepare(
              `INSERT INTO question_options (question_id, option_key, option_text, is_correct, sort_order)
               VALUES (?, ?, ?, ?, ?)`
            ).run(qId, opt.key, opt.text, opt.correct ? 1 : 0, i + 1);
          });
        }

        if (q.testCases && q.testCases.length) {
          q.testCases.forEach((tc, i) => {
            db.prepare(
              `INSERT INTO programming_test_cases (question_id, name, input_code, expected_output, is_hidden, weight, sort_order)
               VALUES (?, ?, ?, ?, ?, 1, ?)`
            ).run(qId, tc.name, tc.input_code, tc.expected_output, tc.is_hidden ? 1 : 0, i + 1);
          });
        }
      }
    }
  });

  console.log('CSE218 Quantum Learning Hub database initialized and seeded successfully.');
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
