// =============================================================================
// UNIT-WISE NUMERICAL PRACTICE BANK (20 Problems covering all 13 topics)
// & CODECHEF-STYLE PROGRAMMING ARENA (10 Problems, Python 3 + Java, Hidden Tests)
// =============================================================================

const NUMERICAL_PROBLEMS = [
  // Unit 1
  { n_code: 'NUM-101', unit: 1, topic: 'Complex Numbers', title: 'Squared Modulus of Amplitude', prompt: 'Given complex amplitude α = 0.6 − 0.8i, compute |α|².', formula_latex: '|a + bi|^2 = a^2 + b^2', inputs: { a: 0.6, b: -0.8 }, expected_value: 1.0, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. Real part squared: 0.6² = 0.36.\n2. Imaginary part squared: (−0.8)² = 0.64.\n3. Sum: 0.36 + 0.64 = 1.00.', explanation: 'Complex modulus squared always yields a non-negative real number.', difficulty: 'easy' },
  { n_code: 'NUM-102', unit: 1, topic: 'Vectors & Matrices', title: 'Vector Norm Calculation', prompt: 'Compute the Euclidean norm ||v|| of the unnormalized state vector v = (3, 4i)^T.', formula_latex: '\\|v\\| = \\sqrt{|v_0|^2 + |v_1|^2}', inputs: { v0: 3, v1: '4i' }, expected_value: 5.0, tolerance: 0.02, unit_label: '', step_by_step_solution: '1. |3|² = 9.\n2. |4i|² = 16.\n3. ||v|| = √(9 + 16) = √25 = 5.', explanation: 'Dividing v by 5 yields a normalized quantum state.', difficulty: 'easy' },
  { n_code: 'NUM-103', unit: 1, topic: 'State Normalization', title: 'Missing Amplitude Magnitude', prompt: 'For normalized qubit |ψ⟩ = 0.6|0⟩ + β|1⟩, calculate |β|.', formula_latex: '|\\beta| = \\sqrt{1 - |\\alpha|^2}', inputs: { alpha: 0.6 }, expected_value: 0.8, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. |α|² = 0.36.\n2. 1 − 0.36 = 0.64.\n3. |β| = √0.64 = 0.8.', explanation: 'Total probability |α|² + |β|² must equal 1.', difficulty: 'easy' },
  { n_code: 'NUM-104', unit: 1, topic: 'Density Matrices', title: 'Purity from Bloch Radius', prompt: 'A noisy qubit has Bloch vector length r = 0.6. Calculate its purity Tr(ρ²).', formula_latex: '\\operatorname{Tr}(\\rho^2) = \\frac{1 + r^2}{2}', inputs: { r: 0.6 }, expected_value: 0.68, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. r² = 0.6² = 0.36.\n2. 1 + 0.36 = 1.36.\n3. 1.36 / 2 = 0.68.', explanation: 'Purity < 1 confirms this is a mixed quantum state.', difficulty: 'medium' },
  { n_code: 'NUM-105', unit: 1, topic: 'Partial Trace', title: 'Reduced Density Entry', prompt: 'For pure state |ψ⟩ = 0.8|00⟩ + 0.6|11⟩, compute diagonal entry ρ_A[0,0] after tracing out B.', formula_latex: '\\rho_A[0,0] = |c_{00}|^2 + |c_{01}|^2', inputs: { c00: 0.8, c11: 0.6 }, expected_value: 0.64, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. c₀₁ = 0.\n2. ρ_A[0,0] = 0.8² + 0² = 0.64.', explanation: 'Alice observes |0⟩ with probability 64%.', difficulty: 'medium' },
  // Unit 2
  { n_code: 'NUM-201', unit: 2, topic: 'Born Rule', title: 'Born Probability of |1⟩', prompt: 'For |ψ⟩ = (3/5)|0⟩ − (4i/5)|1⟩, calculate the probability P(|1⟩).', formula_latex: 'p(1) = |\\beta|^2', inputs: { beta: '-4i/5' }, expected_value: 0.64, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. |−4i/5| = 4/5 = 0.8.\n2. Square: 0.8² = 0.64 (64%).', explanation: 'Relative phase −i disappears when taking modulus squared.', difficulty: 'easy' },
  { n_code: 'NUM-202', unit: 2, topic: 'Born Rule', title: 'Polar Angle Born Rule', prompt: 'A qubit sits at Bloch angle θ = 60°. Compute P(|0⟩).', formula_latex: 'p(0) = \\cos^2(\\theta/2)', inputs: { thetaDeg: 60 }, expected_value: 0.75, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. θ/2 = 30°.\n2. cos(30°) = √3/2.\n3. (√3/2)² = 3/4 = 0.75.', explanation: 'Standard Bloch sphere Born rule relation.', difficulty: 'easy' },
  { n_code: 'NUM-203', unit: 2, topic: 'Expectation Values', title: 'Pauli-Z Expectation Value', prompt: 'If P(0) = 0.85 and P(1) = 0.15, compute ⟨Z⟩.', formula_latex: '\\langle Z \\rangle = p(0) - p(1)', inputs: { p0: 0.85, p1: 0.15 }, expected_value: 0.7, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. Eigenvalues of Z are +1 and −1.\n2. ⟨Z⟩ = (+1)(0.85) + (−1)(0.15) = 0.70.', explanation: 'Expectation value equals the probability-weighted mean eigenvalue.', difficulty: 'easy' },
  { n_code: 'NUM-204', unit: 2, topic: 'State Discrimination', title: 'Helstrom Bound (|0⟩ vs |+⟩)', prompt: 'Compute the optimal minimum-error success probability to distinguish |0⟩ and |+⟩ (equal priors).', formula_latex: 'p_{\\text{succ}} = \\frac{1 + \\sqrt{1 - |\\langle\\psi_0|\\psi_1\\rangle|^2}}{2}', inputs: { overlap2: 0.5 }, expected_value: 0.854, tolerance: 0.015, unit_label: '', step_by_step_solution: '1. |⟨0|+⟩|² = 0.5.\n2. √(1 − 0.5) = √0.5 ≈ 0.7071.\n3. (1 + 0.7071)/2 ≈ 0.8536.', explanation: 'Non-orthogonal overlap imposes an unavoidable error limit (~14.6%).', difficulty: 'hard' },
  // Unit 3
  { n_code: 'NUM-301', unit: 3, topic: 'Unitarity', title: 'Unitary Norm Preservation', prompt: 'For state |ψ⟩ with ||ψ|| = 1 and any unitary gate U, what is ||Uψ||²?', formula_latex: '\\|U\\psi\\|^2 = \\langle\\psi|U^\\dagger U|\\psi\\rangle', inputs: { norm: 1 }, expected_value: 1.0, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. U†U = I.\n2. ⟨ψ|I|ψ⟩ = ⟨ψ|ψ⟩ = 1.', explanation: 'Unitaries preserve total probability strictly.', difficulty: 'easy' },
  { n_code: 'NUM-302', unit: 3, topic: 'Landauer Principle', title: 'Minimum Erasure Heat at 300 K', prompt: 'Compute minimum heat per erased bit at T = 300 K in units of 10⁻²¹ J (k_B = 1.3806×10⁻²³ J/K).', formula_latex: 'Q_{\\min} = k_B T \\ln 2', inputs: { T: 300 }, expected_value: 2.87, tolerance: 0.08, unit_label: '×10⁻²¹ J', step_by_step_solution: '1. 1.3806×10⁻²³ × 300 = 4.1418×10⁻²¹.\n2. Multiply by ln(2) ≈ 0.6931 → 2.87×10⁻²¹ J.', explanation: 'Logical irreversibility has a fundamental thermodynamic energy cost.', difficulty: 'medium' },
  { n_code: 'NUM-303', unit: 3, topic: 'Circuit Depth', title: '3-Qubit Layered Circuit Depth', prompt: 'Circuit has: H(q0), H(q1), H(q2) parallel; then CNOT(q0,q1); then T(q0); then X(q2) in parallel with T(q0). Find total depth.', formula_latex: '\\text{Depth} = \\max_{\\text{path } p} |p|', inputs: { layers: 3 }, expected_value: 3, tolerance: 0.01, unit_label: 'layers', step_by_step_solution: 'Layer 1: H(q0)||H(q1)||H(q2).\nLayer 2: CNOT(q0,q1).\nLayer 3: T(q0)||X(q2).\nCritical path depth = 3.', explanation: 'Independent gates execute simultaneously.', difficulty: 'easy' },
  { n_code: 'NUM-304', unit: 3, topic: 'Gate Complexity', title: 'Toffoli Clifford+T Count', prompt: 'How many T/T† gates appear when decomposing 3 Toffoli gates (7 T gates each)?', formula_latex: 'N_T = 7 \\times k', inputs: { k: 3 }, expected_value: 21, tolerance: 0.01, unit_label: 'T gates', step_by_step_solution: '1. Each Toffoli uses 7 T/T† gates.\n2. 3 × 7 = 21 T gates.', explanation: 'T-count dominates fault-tolerant compilation overhead.', difficulty: 'medium' },
  // Unit 4
  { n_code: 'NUM-401', unit: 4, topic: 'Tensor Products', title: '4-Qubit Hilbert Dimension', prompt: 'Compute the vector length of a 4-qubit tensor-product state.', formula_latex: '\\dim = 2^n', inputs: { n: 4 }, expected_value: 16, tolerance: 0.01, unit_label: 'amplitudes', step_by_step_solution: '2 × 2 × 2 × 2 = 2⁴ = 16 complex amplitudes.', explanation: 'State space grows exponentially with qubit count.', difficulty: 'easy' },
  { n_code: 'NUM-402', unit: 4, topic: 'CHSH Inequality', title: 'Optimal Quantum CHSH Value', prompt: 'Evaluate S = |E00 + E01 + E10 − E11| when E00=E01=E10=+1/√2 and E11=−1/√2.', formula_latex: 'S = 2\\sqrt{2}', inputs: { e: '1/sqrt(2)' }, expected_value: 2.828, tolerance: 0.02, unit_label: '', step_by_step_solution: '1. 1/√2 ≈ 0.7071.\n2. |0.7071 + 0.7071 + 0.7071 − (−0.7071)| = 4 × 0.7071 = 2.8284.', explanation: 'Saturates Tsirelson’s bound, violating classical limit S ≤ 2.', difficulty: 'medium' },
  { n_code: 'NUM-403', unit: 4, topic: 'Schmidt Decomposition', title: 'Missing Schmidt Coefficient', prompt: 'A pure 2-qubit state has Schmidt coefficient λ₁ = 0.8. Find λ₂.', formula_latex: '\\lambda_1^2 + \\lambda_2^2 = 1', inputs: { l1: 0.8 }, expected_value: 0.6, tolerance: 0.01, unit_label: '', step_by_step_solution: '1. λ₁² = 0.64.\n2. λ₂² = 1 − 0.64 = 0.36.\n3. λ₂ = √0.36 = 0.6.', explanation: 'Squared Schmidt coefficients sum to 1.', difficulty: 'medium' },
  { n_code: 'NUM-404', unit: 4, topic: 'Entanglement Entropy', title: 'Partially Entangled Entropy', prompt: 'Compute entanglement entropy (ebits) for squared Schmidt eigenvalues {0.8, 0.2}.', formula_latex: 'S = -(0.8\\log_2 0.8 + 0.2\\log_2 0.2)', inputs: { p1: 0.8, p2: 0.2 }, expected_value: 0.722, tolerance: 0.015, unit_label: 'ebits', step_by_step_solution: '1. −0.8×(−0.3219) = 0.2575.\n2. −0.2×(−2.3219) = 0.4644.\n3. Sum = 0.7219 ebits.', explanation: 'Strictly between 0 (separable) and 1 (Bell state).', difficulty: 'hard' },
  // Unit 5
  { n_code: 'NUM-501', unit: 5, topic: 'Query Complexity', title: 'DJ Deterministic Classical Queries', prompt: 'Calculate deterministic worst-case classical queries for a 5-qubit Deutsch-Jozsa oracle.', formula_latex: 'Q_{\\text{classical}} = 2^{n-1} + 1', inputs: { n: 5 }, expected_value: 17, tolerance: 0.01, unit_label: 'queries', step_by_step_solution: '1. 2^(5−1) = 2⁴ = 16.\n2. Add 1 → 17 queries (vs 1 quantum query!).', explanation: 'Quantum interference decides globally in 1 shot.', difficulty: 'easy' },
  { n_code: 'NUM-502', unit: 5, topic: 'Query Complexity', title: 'Grover Optimal Iterations (N=16)', prompt: 'Compute optimal Grover iteration count ⌊(π/4)√N⌋ for N = 16 items.', formula_latex: 'k^* = \\lfloor (\\pi/4)\\sqrt{N} \\rfloor', inputs: { N: 16 }, expected_value: 3, tolerance: 0.01, unit_label: 'iterations', step_by_step_solution: '1. √16 = 4.\n2. (π/4) × 4 = π ≈ 3.1416.\n3. Floor gives 3 iterations.', explanation: 'Achieves >96% probability on the marked item.', difficulty: 'medium' },
  { n_code: 'NUM-503', unit: 5, topic: 'Query Complexity', title: 'Grover Queries (N=1,000,000)', prompt: 'How many Grover iterations are needed to search N = 1,000,000 unsorted entries?', formula_latex: 'k^* = \\lfloor (\\pi/4)\\sqrt{10^6} \\rfloor', inputs: { N: 1000000 }, expected_value: 785, tolerance: 2, unit_label: 'iterations', step_by_step_solution: '1. √1,000,000 = 1,000.\n2. 0.785398 × 1,000 = 785.398 → 785.', explanation: 'Quadratic speedup vs ~500,000 classical queries.', difficulty: 'medium' },
];

// 10 CodeChef-Style Programming Problems (Python 3 + Java, stdin/stdout, hidden tests)
const CODING_PROBLEMS = [
  {
    c_code: 'QCODE-101', unit: 1, difficulty: 'easy', title: 'Qubit Normalization Check',
    description: 'Given real amplitudes a and b of a qubit candidate vector (a, b)^T, print `YES` if |a² + b² - 1| < 1e-4, otherwise print `NO`.',
    input_format: 'Single line with two space-separated floats: a b',
    output_format: 'Print YES or NO',
    constraints: '-10 ≤ a, b ≤ 10',
    sample_input: '0.6 0.8', sample_output: 'YES',
    starter_python: `a, b = map(float, input().split())\nprint("YES" if abs(a*a + b*b - 1.0) < 1e-4 else "NO")\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    double a = sc.nextDouble(), b = sc.nextDouble();\n    System.out.println(Math.abs(a*a + b*b - 1.0) < 1e-4 ? "YES" : "NO");\n  }\n}\n`,
    tests: [
      { name: 'Sample 0.6 0.8', stdin: '0.6 0.8\n', expected: 'YES', hidden: 0 },
      { name: 'Unnormalized 1 1', stdin: '1 1\n', expected: 'NO', hidden: 0 },
      { name: 'Hidden basis 0 -1', stdin: '0 -1\n', expected: 'YES', hidden: 1 },
      { name: 'Hidden invalid 0.5 0.5', stdin: '0.5 0.5\n', expected: 'NO', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-102', unit: 1, difficulty: 'easy', title: 'Hilbert Space Dimension',
    description: 'Given the number of qubits n, output the dimension 2^n of its complex Hilbert space.',
    input_format: 'Single integer n',
    output_format: 'Single integer 2^n',
    constraints: '1 ≤ n ≤ 30',
    sample_input: '4', sample_output: '16',
    starter_python: `n = int(input().strip())\nprint(1 << n)\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int n = sc.nextInt();\n    System.out.println(1L << n);\n  }\n}\n`,
    tests: [
      { name: 'Sample n=4', stdin: '4\n', expected: '16', hidden: 0 },
      { name: 'Small n=1', stdin: '1\n', expected: '2', hidden: 0 },
      { name: 'Hidden n=10', stdin: '10\n', expected: '1024', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-201', unit: 2, difficulty: 'easy', title: 'Born Rule Probability from Angle',
    description: 'Given polar angle θ in degrees on the Bloch sphere, output the Born probability P(|0⟩) = cos²(θ/2) rounded to 4 decimal places.',
    input_format: 'Single number theta (degrees)',
    output_format: 'Probability formatted to 4 decimals (e.g., 0.7500)',
    constraints: '0 ≤ theta ≤ 180',
    sample_input: '60', sample_output: '0.7500',
    starter_python: `import math\ntheta = float(input().strip())\np0 = math.cos(math.radians(theta) / 2.0) ** 2\nprint(f"{p0:.4f}")\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    double t = sc.nextDouble();\n    double p0 = Math.pow(Math.cos(Math.toRadians(t) / 2.0), 2);\n    System.out.printf("%.4f%n", p0);\n  }\n}\n`,
    tests: [
      { name: 'Sample 60 deg', stdin: '60\n', expected: '0.7500', hidden: 0 },
      { name: 'Equator 90 deg', stdin: '90\n', expected: '0.5000', hidden: 0 },
      { name: 'Hidden 0 deg', stdin: '0\n', expected: '1.0000', hidden: 1 },
      { name: 'Hidden 180 deg', stdin: '180\n', expected: '0.0000', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-202', unit: 2, difficulty: 'medium', title: 'Pauli-Z Expectation Value',
    description: 'Given shot counts c0 and c1 from measuring Pauli-Z, output expectation value ⟨Z⟩ = (c0 − c1) / (c0 + c1) rounded to 4 decimals.',
    input_format: 'Two space-separated non-negative integers c0 c1',
    output_format: 'Expectation value formatted to 4 decimals',
    constraints: 'c0 + c1 ≥ 1',
    sample_input: '750 250', sample_output: '0.5000',
    starter_python: `c0, c1 = map(int, input().split())\nprint(f"{(c0 - c1) / (c0 + c1):.4f}")\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    double c0 = sc.nextDouble(), c1 = sc.nextDouble();\n    System.out.printf("%.4f%n", (c0 - c1) / (c0 + c1));\n  }\n}\n`,
    tests: [
      { name: 'Sample 750 250', stdin: '750 250\n', expected: '0.5000', hidden: 0 },
      { name: 'Balanced 500 500', stdin: '500 500\n', expected: '0.0000', hidden: 0 },
      { name: 'Hidden 0 100', stdin: '0 100\n', expected: '-1.0000', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-301', unit: 3, difficulty: 'easy', title: 'Toffoli (CCNOT) Gate Simulator',
    description: 'Given 3 input bits a b c, print the 3 output bits after applying the Toffoli gate |a, b, c⟩ → |a, b, c ⊕ (a ∧ b)⟩.',
    input_format: 'Three space-separated bits a b c',
    output_format: 'Three space-separated output bits',
    constraints: 'a, b, c ∈ {0, 1}',
    sample_input: '1 1 0', sample_output: '1 1 1',
    starter_python: `a, b, c = map(int, input().split())\nprint(a, b, c ^ (a & b))\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int a = sc.nextInt(), b = sc.nextInt(), c = sc.nextInt();\n    System.out.println(a + " " + b + " " + (c ^ (a & b)));\n  }\n}\n`,
    tests: [
      { name: 'Sample 1 1 0', stdin: '1 1 0\n', expected: '1 1 1', hidden: 0 },
      { name: 'Pass 1 0 0', stdin: '1 0 0\n', expected: '1 0 0', hidden: 0 },
      { name: 'Hidden NAND 1 1 1', stdin: '1 1 1\n', expected: '1 1 0', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-302', unit: 3, difficulty: 'medium', title: 'Fredkin (CSWAP) Gate Simulator',
    description: 'Given 3 input bits a b c, swap b and c if and only if control a == 1. Print the resulting 3 bits.',
    input_format: 'Three space-separated bits a b c',
    output_format: 'Three space-separated output bits',
    constraints: 'a, b, c ∈ {0, 1}',
    sample_input: '1 0 1', sample_output: '1 1 0',
    starter_python: `a, b, c = map(int, input().split())\nif a == 1:\n    b, c = c, b\nprint(a, b, c)\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int a = sc.nextInt(), b = sc.nextInt(), c = sc.nextInt();\n    if (a == 1) { int t = b; b = c; c = t; }\n    System.out.println(a + " " + b + " " + c);\n  }\n}\n`,
    tests: [
      { name: 'Sample 1 0 1', stdin: '1 0 1\n', expected: '1 1 0', hidden: 0 },
      { name: 'Control off 0 1 0', stdin: '0 1 0\n', expected: '0 1 0', hidden: 0 },
      { name: 'Hidden 1 1 0', stdin: '1 1 0\n', expected: '1 0 1', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-401', unit: 4, difficulty: 'medium', title: 'Entanglement Determinant Detector',
    description: 'Given 4 real amplitudes c00 c01 c10 c11 of a pure 2-qubit state, print `SEPARABLE` if |c00*c11 - c01*c10| < 1e-5, else print `ENTANGLED`.',
    input_format: 'Four space-separated floats',
    output_format: 'SEPARABLE or ENTANGLED',
    constraints: 'Normalized real amplitudes',
    sample_input: '0.5 0.5 0.5 0.5', sample_output: 'SEPARABLE',
    starter_python: `c00, c01, c10, c11 = map(float, input().split())\nprint("SEPARABLE" if abs(c00*c11 - c01*c10) < 1e-5 else "ENTANGLED")\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    double a=sc.nextDouble(), b=sc.nextDouble(), c=sc.nextDouble(), d=sc.nextDouble();\n    System.out.println(Math.abs(a*d - b*c) < 1e-5 ? "SEPARABLE" : "ENTANGLED");\n  }\n}\n`,
    tests: [
      { name: 'Sample product state', stdin: '0.5 0.5 0.5 0.5\n', expected: 'SEPARABLE', hidden: 0 },
      { name: 'Bell Phi+', stdin: '0.707107 0 0 0.707107\n', expected: 'ENTANGLED', hidden: 0 },
      { name: 'Hidden Singlet', stdin: '0 0.707107 -0.707107 0\n', expected: 'ENTANGLED', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-402', unit: 4, difficulty: 'hard', title: 'Binary Entanglement Entropy',
    description: 'Given probability p = λ₁² of a 2-qubit pure state Schmidt decomposition (with p₂ = 1 - p), print the von Neumann entropy S = -(p log₂ p + (1-p) log₂(1-p)) formatted to 4 decimals.',
    input_format: 'Single float p in [0, 1]',
    output_format: 'Entropy in ebits formatted to 4 decimals',
    constraints: '0 ≤ p ≤ 1',
    sample_input: '0.5', sample_output: '1.0000',
    starter_python: `import math\np = float(input().strip())\ndef h(x): return -x * math.log2(x) if x > 1e-12 else 0.0\nprint(f"{h(p) + h(1.0 - p):.4f}")\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  static double h(double x) { return x > 1e-12 ? -x * (Math.log(x) / Math.log(2)) : 0.0; }\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    double p = sc.nextDouble();\n    System.out.printf("%.4f%n", h(p) + h(1.0 - p));\n  }\n}\n`,
    tests: [
      { name: 'Bell p=0.5', stdin: '0.5\n', expected: '1.0000', hidden: 0 },
      { name: 'Separable p=1', stdin: '1.0\n', expected: '0.0000', hidden: 0 },
      { name: 'Hidden p=0.8', stdin: '0.8\n', expected: '0.7219', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-501', unit: 5, difficulty: 'easy', title: 'Grover Optimal Iteration Count',
    description: 'Given unsorted database size N, print optimal Grover iteration count ⌊(π/4)√N⌋.',
    input_format: 'Single integer N',
    output_format: 'Single integer k*',
    constraints: '1 ≤ N ≤ 10^9',
    sample_input: '16', sample_output: '3',
    starter_python: `import math\nN = int(input().strip())\nprint(int(math.floor((math.pi / 4.0) * math.sqrt(N))))\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    long N = sc.nextLong();\n    System.out.println((long)Math.floor((Math.PI / 4.0) * Math.sqrt(N)));\n  }\n}\n`,
    tests: [
      { name: 'Sample N=16', stdin: '16\n', expected: '3', hidden: 0 },
      { name: 'Small N=100', stdin: '100\n', expected: '7', hidden: 0 },
      { name: 'Hidden N=1000000', stdin: '1000000\n', expected: '785', hidden: 1 },
    ],
  },
  {
    c_code: 'QCODE-502', unit: 5, difficulty: 'medium', title: 'Deutsch-Jozsa Classical Query Gap',
    description: 'Given qubit count n, output how many MORE queries a deterministic classical algorithm needs in worst case compared to Deutsch-Jozsa (1 query): (2^(n-1) + 1) - 1 = 2^(n-1).',
    input_format: 'Single integer n',
    output_format: 'Single integer query gap',
    constraints: '1 ≤ n ≤ 30',
    sample_input: '5', sample_output: '16',
    starter_python: `n = int(input().strip())\nprint(1 << (n - 1))\n`,
    starter_java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    int n = sc.nextInt();\n    System.out.println(1L << (n - 1));\n  }\n}\n`,
    tests: [
      { name: 'Sample n=5', stdin: '5\n', expected: '16', hidden: 0 },
      { name: 'n=1', stdin: '1\n', expected: '1', hidden: 0 },
      { name: 'Hidden n=10', stdin: '10\n', expected: '512', hidden: 1 },
    ],
  },
];

module.exports = { NUMERICAL_PROBLEMS, CODING_PROBLEMS };
