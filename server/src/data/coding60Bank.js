// =============================================================================
// 60 DISTINCT CODE ARENA PROBLEMS: 30 JAVA + 30 PYTHON (NO PRE-FILLED SOLUTIONS!)
// Students receive only a minimal input template. Full reference solution and
// explanation unlock ONLY after their code passes all test cases (Accepted).
// =============================================================================

const MINIMAL_PY = `# Write your Python 3 solution below (read from stdin, print to stdout)\n`;
const MINIMAL_JAVA = `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java solution below\n        \n    }\n}\n`;

// Shared problem definitions compiled into 30 distinct Python + 30 distinct Java tracks
function buildProblem(lang, code, unit, diff, title, desc, inFmt, outFmt, constraints, sampleIn, sampleOut, refSol, explanation, tests) {
  return {
    c_code: code,
    language_track: lang,
    unit,
    difficulty: diff,
    title,
    description: desc,
    input_format: inFmt,
    output_format: outFmt,
    constraints,
    sample_input: sampleIn,
    sample_output: sampleOut,
    starter_python: lang === 'python' ? MINIMAL_PY : '',
    starter_java: lang === 'java' ? MINIMAL_JAVA : '',
    reference_solution: refSol,
    explanation,
    tests,
  };
}

// ---------------- 30 DISTINCT PYTHON PROGRAMMING PROBLEMS ----------------
const PYTHON_30 = [
  // EASY (10)
  buildProblem('python', 'PY-01', 1, 'easy', 'Hilbert Space Dimension', 'Given qubit count n, print the Hilbert space dimension 2^n.', 'Single integer n', 'Single integer 2^n', '1 <= n <= 30', '3', '8',
    'n = int(input().strip())\nprint(1 << n)\n', 'An n-qubit register spans C^(2^n).',
    [{ name: 'Sample n=3', stdin: '3\n', expected: '8', hidden: 0 }, { name: 'n=1', stdin: '1\n', expected: '2', hidden: 0 }, { name: 'Hidden n=10', stdin: '10\n', expected: '1024', hidden: 1 }]),
  buildProblem('python', 'PY-02', 1, 'easy', 'Qubit Normalization Check', 'Given real amplitudes a and b, print YES if |a^2 + b^2 - 1| < 1e-4, else NO.', 'Two floats: a b', 'YES or NO', '-10 <= a, b <= 10', '0.6 0.8', 'YES',
    'a, b = map(float, input().split())\nprint("YES" if abs(a*a + b*b - 1.0) < 1e-4 else "NO")\n', 'Physical states satisfy ||psi||^2 = 1.',
    [{ name: 'Sample 0.6 0.8', stdin: '0.6 0.8\n', expected: 'YES', hidden: 0 }, { name: 'Invalid 1 1', stdin: '1 1\n', expected: 'NO', hidden: 0 }, { name: 'Hidden 0 -1', stdin: '0 -1\n', expected: 'YES', hidden: 1 }]),
  buildProblem('python', 'PY-03', 1, 'easy', 'Vector Euclidean Norm', 'Given two real vector entries x and y, print the norm sqrt(x^2 + y^2) rounded to 4 decimals.', 'Two floats: x y', 'Float to 4 decimals', '-1000 <= x, y <= 1000', '3 4', '5.0000',
    'import math\nx, y = map(float, input().split())\nprint(f"{math.hypot(x, y):.4f}")\n', 'Norm is sqrt(x^2 + y^2).',
    [{ name: '3-4-5', stdin: '3 4\n', expected: '5.0000', hidden: 0 }, { name: 'Hidden 5 12', stdin: '5 12\n', expected: '13.0000', hidden: 1 }]),
  buildProblem('python', 'PY-04', 2, 'easy', 'Born Probability P(0) from Theta', 'Given Bloch polar angle theta (degrees), output P(|0>) = cos^2(theta/2) to 4 decimals.', 'One float theta', 'Float to 4 decimals', '0 <= theta <= 180', '60', '0.7500',
    'import math\nt = float(input().strip())\nprint(f"{math.cos(math.radians(t)/2)**2:.4f}")\n', 'Born rule gives p(0) = cos^2(theta/2).',
    [{ name: '60 deg', stdin: '60\n', expected: '0.7500', hidden: 0 }, { name: 'Hidden 90 deg', stdin: '90\n', expected: '0.5000', hidden: 1 }, { name: 'Hidden 180 deg', stdin: '180\n', expected: '0.0000', hidden: 1 }]),
  buildProblem('python', 'PY-05', 2, 'easy', 'Born Probability P(1) from Theta', 'Given Bloch polar angle theta (degrees), output P(|1>) = sin^2(theta/2) to 4 decimals.', 'One float theta', 'Float to 4 decimals', '0 <= theta <= 180', '60', '0.2500',
    'import math\nt = float(input().strip())\nprint(f"{math.sin(math.radians(t)/2)**2:.4f}")\n', 'p(1) = sin^2(theta/2) = 1 - p(0).',
    [{ name: '60 deg', stdin: '60\n', expected: '0.2500', hidden: 0 }, { name: 'Hidden 0 deg', stdin: '0\n', expected: '0.0000', hidden: 1 }]),
  buildProblem('python', 'PY-06', 3, 'easy', 'Toffoli (CCNOT) Gate', 'Given bits a b c, print a b (c XOR (a AND b)).', 'Three bits a b c', 'Three output bits', 'a,b,c in {0,1}', '1 1 0', '1 1 1',
    'a, b, c = map(int, input().split())\nprint(a, b, c ^ (a & b))\n', 'CCNOT flips target c iff both controls are 1.',
    [{ name: '1 1 0', stdin: '1 1 0\n', expected: '1 1 1', hidden: 0 }, { name: 'Hidden 1 1 1', stdin: '1 1 1\n', expected: '1 1 0', hidden: 1 }]),
  buildProblem('python', 'PY-07', 3, 'easy', 'Fredkin (CSWAP) Gate', 'Given bits a b c, swap b and c if a == 1 and print the 3 bits.', 'Three bits a b c', 'Three output bits', 'a,b,c in {0,1}', '1 0 1', '1 1 0',
    'a, b, c = map(int, input().split())\nif a == 1: b, c = c, b\nprint(a, b, c)\n', 'CSWAP swaps targets when control is 1.',
    [{ name: '1 0 1', stdin: '1 0 1\n', expected: '1 1 0', hidden: 0 }, { name: 'Hidden 0 1 0', stdin: '0 1 0\n', expected: '0 1 0', hidden: 1 }]),
  buildProblem('python', 'PY-08', 3, 'easy', 'CNOT Gate Action', 'Given two bits a b, output a (a XOR b).', 'Two bits a b', 'Two output bits', 'a,b in {0,1}', '1 0', '1 1',
    'a, b = map(int, input().split())\nprint(a, a ^ b)\n', 'CNOT flips target iff control is 1.',
    [{ name: '1 0', stdin: '1 0\n', expected: '1 1', hidden: 0 }, { name: 'Hidden 1 1', stdin: '1 1\n', expected: '1 0', hidden: 1 }]),
  buildProblem('python', 'PY-09', 5, 'easy', 'Bernstein-Vazirani Query Gap', 'Given secret length n, output classical queries minus 1 quantum query (n - 1).', 'One integer n', 'Single integer', '1 <= n <= 10^9', '8', '7',
    'print(int(input().strip()) - 1)\n', 'BV finds any n-bit string in 1 query vs n classically.',
    [{ name: 'n=8', stdin: '8\n', expected: '7', hidden: 0 }, { name: 'Hidden n=100', stdin: '100\n', expected: '99', hidden: 1 }]),
  buildProblem('python', 'PY-10', 5, 'easy', 'Grover Optimal Iterations', 'Given database size N, print floor((pi/4) * sqrt(N)).', 'One integer N', 'One integer k*', '1 <= N <= 10^9', '16', '3',
    'import math\nN = int(input().strip())\nprint(int(math.floor((math.pi / 4.0) * math.sqrt(N))))\n', 'Optimal Grover rotation count.',
    [{ name: 'N=16', stdin: '16\n', expected: '3', hidden: 0 }, { name: 'Hidden N=1000000', stdin: '1000000\n', expected: '785', hidden: 1 }]),

  // MEDIUM (10)
  buildProblem('python', 'PY-11', 1, 'medium', 'Complex Modulus Squared', 'Given real and imaginary parts a and b of complex number a + bi, print a^2 + b^2 to 4 decimals.', 'Two floats a b', 'Float to 4 decimals', '-100 <= a,b <= 100', '0.6 -0.8', '1.0000',
    'a, b = map(float, input().split())\nprint(f"{a*a + b*b:.4f}")\n', '|a+bi|^2 = a^2 + b^2.',
    [{ name: '0.6 -0.8', stdin: '0.6 -0.8\n', expected: '1.0000', hidden: 0 }, { name: 'Hidden 0.3 0.4', stdin: '0.3 0.4\n', expected: '0.2500', hidden: 1 }]),
  buildProblem('python', 'PY-12', 1, 'medium', 'Bloch Cartesian Coordinates', 'Given theta phi (degrees), print rx ry rz rounded to 3 decimals separated by spaces.', 'Two floats theta phi', 'rx ry rz', '0<=theta<=180', '90 90', '0.000 1.000 0.000',
    'import math\nt, p = map(lambda x: math.radians(float(x)), input().split())\nprint(f"{math.sin(t)*math.cos(p):.3f} {math.sin(t)*math.sin(p):.3f} {math.cos(t):.3f}")\n', 'Maps Bloch angles to (sin t cos p, sin t sin p, cos t).',
    [{ name: '|+i>', stdin: '90 90\n', expected: '0.000 1.000 0.000', hidden: 0 }, { name: 'Hidden |0>', stdin: '0 0\n', expected: '0.000 0.000 1.000', hidden: 1 }]),
  buildProblem('python', 'PY-13', 1, 'medium', 'Purity from Bloch Radius', 'Given Bloch vector length r in [0,1], print purity (1 + r^2)/2 to 4 decimals.', 'One float r', 'Float to 4 decimals', '0 <= r <= 1', '0.6', '0.6800',
    'r = float(input().strip())\nprint(f"{(1.0 + r*r)/2.0:.4f}")\n', 'Tr(rho^2) = (1 + |r|^2)/2.',
    [{ name: 'r=0.6', stdin: '0.6\n', expected: '0.6800', hidden: 0 }, { name: 'Hidden r=0', stdin: '0\n', expected: '0.5000', hidden: 1 }]),
  buildProblem('python', 'PY-14', 2, 'medium', 'Pauli-Z Expectation from Shots', 'Given counts c0 and c1, print <Z> = (c0 - c1)/(c0 + c1) to 4 decimals.', 'Two ints c0 c1', 'Float to 4 decimals', 'c0+c1 >= 1', '750 250', '0.5000',
    'c0, c1 = map(int, input().split())\nprint(f"{(c0 - c1)/(c0 + c1):.4f}")\n', 'Weighted average of eigenvalues +1 and -1.',
    [{ name: '750 250', stdin: '750 250\n', expected: '0.5000', hidden: 0 }, { name: 'Hidden 0 100', stdin: '0 100\n', expected: '-1.0000', hidden: 1 }]),
  buildProblem('python', 'PY-15', 2, 'medium', 'Expected Shot Count', 'Given shots N and probability p, print round(N * p).', 'Int N, float p', 'Single integer', '1 <= N <= 10^6', '1000 0.75', '750',
    'n_s, p_s = input().split()\nprint(round(int(n_s) * float(p_s)))\n', 'Mean of binomial distribution is N*p.',
    [{ name: '1000 0.75', stdin: '1000 0.75\n', expected: '750', hidden: 0 }, { name: 'Hidden 400 0.25', stdin: '400 0.25\n', expected: '100', hidden: 1 }]),
  buildProblem('python', 'PY-16', 2, 'medium', 'Helstrom Bound Calculator', 'Given state overlap s = |<psi0|psi1>| in [0,1], print (1 + sqrt(1 - s^2))/2 to 4 decimals.', 'One float s', 'Float to 4 decimals', '0 <= s <= 1', '0.707107', '0.8536',
    'import math\ns = float(input().strip())\nprint(f"{0.5*(1.0 + math.sqrt(max(0.0, 1.0 - s*s))):.4f}")\n', 'Optimal minimum-error discrimination probability.',
    [{ name: '|0> vs |+>', stdin: '0.707107\n', expected: '0.8536', hidden: 0 }, { name: 'Hidden orthogonal', stdin: '0\n', expected: '1.0000', hidden: 1 }]),
  buildProblem('python', 'PY-17', 3, 'medium', 'Landauer Heat at Temp T', 'Given temperature T (K) and erased bit count B, print heat in units of 1e-21 J (2 decimals).', 'Float T, int B', 'Float to 2 decimals', '1 <= T <= 1000', '300 1', '2.87',
    'import math\nt, b = input().split()\nq = float(t) * int(b) * 1.380649e-23 * math.log(2) * 1e21\nprint(f"{q:.2f}")\n', 'Q = B * k_B * T * ln(2).',
    [{ name: '300 K 1 bit', stdin: '300 1\n', expected: '2.87', hidden: 0 }, { name: 'Hidden 300 K 10 bits', stdin: '300 10\n', expected: '28.71', hidden: 1 }]),
  buildProblem('python', 'PY-18', 3, 'medium', 'Toffoli T-Count Estimator', 'Given number of Toffoli gates k, print required T gates (7*k) and CNOT gates (6*k) separated by space.', 'One integer k', 'T_count CNOT_count', '0 <= k <= 10^6', '2', '14 12',
    'k = int(input().strip())\nprint(7*k, 6*k)\n', 'Standard Toffoli Clifford+T decomposition uses 7 T and 6 CNOT gates.',
    [{ name: 'k=2', stdin: '2\n', expected: '14 12', hidden: 0 }, { name: 'Hidden k=5', stdin: '5\n', expected: '35 30', hidden: 1 }]),
  buildProblem('python', 'PY-19', 4, 'medium', 'Entanglement Determinant Test', 'Given real amplitudes c00 c01 c10 c11, print SEPARABLE if |c00*c11 - c01*c10| < 1e-5 else ENTANGLED.', 'Four floats', 'SEPARABLE or ENTANGLED', 'Real amplitudes', '0.5 0.5 0.5 0.5', 'SEPARABLE',
    'a, b, c, d = map(float, input().split())\nprint("SEPARABLE" if abs(a*d - b*c) < 1e-5 else "ENTANGLED")\n', 'Vanishing determinant proves rank-1 separability.',
    [{ name: '|+>|+>', stdin: '0.5 0.5 0.5 0.5\n', expected: 'SEPARABLE', hidden: 0 }, { name: 'Hidden Bell', stdin: '0.707107 0 0 0.707107\n', expected: 'ENTANGLED', hidden: 1 }]),
  buildProblem('python', 'PY-20', 4, 'medium', '2-Qubit Concurrence', 'Given real amplitudes a b c d, print C = min(1, 2*|a*d - b*c|) to 4 decimals.', 'Four floats', 'Float to 4 decimals', 'Normalized state', '0.6 0 0 0.8', '0.9600',
    'a, b, c, d = map(float, input().split())\nprint(f"{min(1.0, 2.0*abs(a*d - b*c)):.4f}")\n', '0 for product states, 1 for Bell states.',
    [{ name: '0.6 0 0 0.8', stdin: '0.6 0 0 0.8\n', expected: '0.9600', hidden: 0 }, { name: 'Hidden sep', stdin: '1 0 0 0\n', expected: '0.0000', hidden: 1 }]),

  // HARD (10)
  buildProblem('python', 'PY-21', 4, 'hard', 'Binary Entanglement Entropy', 'Given squared Schmidt prob p in [0,1], output von Neumann entropy S in ebits to 4 decimals.', 'One float p', 'Float to 4 decimals', '0 <= p <= 1', '0.8', '0.7219',
    'import math\np = float(input().strip())\nh = lambda x: -x*math.log2(x) if x > 1e-12 else 0.0\nprint(f"{h(p) + h(1.0-p):.4f}")\n', 'S = -(p log2 p + (1-p) log2(1-p)).',
    [{ name: 'p=0.8', stdin: '0.8\n', expected: '0.7219', hidden: 0 }, { name: 'Hidden Bell 0.5', stdin: '0.5\n', expected: '1.0000', hidden: 1 }, { name: 'Hidden sep 1', stdin: '1\n', expected: '0.0000', hidden: 1 }]),
  buildProblem('python', 'PY-22', 4, 'hard', 'CHSH Parameter Calculator', 'Given Bob angle b (degrees) with a=0, a\'=90, print S = |cos(-b)+cos(b)+cos(90-b)-cos(90+b)| to 4 decimals.', 'One float b', 'Float to 4 decimals', '0 <= b <= 180', '45', '2.8284',
    'import math\nb = math.radians(float(input().strip()))\ns = abs(math.cos(-b)+math.cos(b)+math.cos(math.pi/2-b)-math.cos(math.pi/2+b))\nprint(f"{s:.4f}")\n', 'Peaks at Tsirelson bound 2*sqrt(2) ≈ 2.8284 at b=45.',
    [{ name: 'b=45', stdin: '45\n', expected: '2.8284', hidden: 0 }, { name: 'Hidden b=0', stdin: '0\n', expected: '2.0000', hidden: 1 }]),
  buildProblem('python', 'PY-23', 4, 'hard', 'CHSH Game Win Probability', 'Given CHSH value S, print p_win = 0.5 + S/8 to 4 decimals.', 'One float S', 'Float to 4 decimals', '0 <= S <= 4', '2.8284', '0.8536',
    's = float(input().strip())\nprint(f"{0.5 + s/8.0:.4f}")\n', 'S=2 -> 0.75; S=2*sqrt(2) -> 0.8536.',
    [{ name: 'Quantum max', stdin: '2.8284\n', expected: '0.8536', hidden: 0 }, { name: 'Hidden classical', stdin: '2\n', expected: '0.7500', hidden: 1 }]),
  buildProblem('python', 'PY-24', 5, 'hard', 'Deutsch-Jozsa Query Gap', 'Given n qubits, print (2^(n-1) + 1) - 1 = 2^(n-1).', 'One integer n', 'One integer', '1 <= n <= 30', '5', '16',
    'print(1 << (int(input().strip()) - 1))\n', 'Deterministic classical worst-case minus 1 quantum query.',
    [{ name: 'n=5', stdin: '5\n', expected: '16', hidden: 0 }, { name: 'Hidden n=10', stdin: '10\n', expected: '512', hidden: 1 }]),
  buildProblem('python', 'PY-25', 5, 'hard', 'Binary Inner Product s.x mod 2', 'Given two equal-length binary strings s and x, print sum(s_i * x_i) mod 2.', 'Two binary strings s x', '0 or 1', '1 <= len <= 100', '1011 1110', '0',
    's, x = input().split()\nprint(sum(int(a)&int(b) for a,b in zip(s,x)) % 2)\n', 'Core function of the Bernstein-Vazirani oracle.',
    [{ name: '1011 1110', stdin: '1011 1110\n', expected: '0', hidden: 0 }, { name: 'Hidden 101 100', stdin: '101 100\n', expected: '1', hidden: 1 }]),
  buildProblem('python', 'PY-26', 5, 'hard', 'Modular Period Finder', 'Given integers a and N (gcd(a,N)=1), print the smallest r > 0 such that a^r % N == 1.', 'Two integers a N', 'Smallest period r', '2 <= N <= 5000', '2 15', '4',
    'a, n = map(int, input().split())\nr, val = 1, a % n\nwhile val != 1:\n    val = (val * a) % n\n    r += 1\nprint(r)\n', 'Order-finding heart of Shor’s algorithm.',
    [{ name: '2 mod 15', stdin: '2 15\n', expected: '4', hidden: 0 }, { name: 'Hidden 7 mod 15', stdin: '7 15\n', expected: '4', hidden: 1 }]),
  buildProblem('python', 'PY-27', 3, 'hard', 'Cancel Adjacent Inverse Gates', 'Given space-separated gates from {H,X,Y,Z}, cancel adjacent identical pairs using a stack and print remaining gate count.', 'Single line of gates', 'Remaining integer count', '1 <= len <= 1000', 'H H X Z Z X', '0',
    'st = []\nfor g in input().split():\n    if st and st[-1] == g: st.pop()\n    else: st.append(g)\nprint(len(st))\n', 'Models transpiler self-inverse cancellation.',
    [{ name: 'All cancel', stdin: 'H H X Z Z X\n', expected: '0', hidden: 0 }, { name: 'Hidden H X X Z', stdin: 'H X X Z\n', expected: '2', hidden: 1 }]),
  buildProblem('python', 'PY-28', 2, 'hard', 'Minimum Purity in d-Dim', 'Given dimension d, print 1/d to 4 decimals.', 'One integer d', 'Float to 4 decimals', '1 <= d <= 10000', '4', '0.2500',
    'print(f"{1.0/int(input().strip()):.4f}")\n', 'Achieved by maximally mixed state I/d.',
    [{ name: 'd=4', stdin: '4\n', expected: '0.2500', hidden: 0 }, { name: 'Hidden d=8', stdin: '8\n', expected: '0.1250', hidden: 1 }]),
  buildProblem('python', 'PY-29', 4, 'hard', 'Missing Schmidt Coefficient', 'Given lambda1 in [0,1], print lambda2 = sqrt(1 - lambda1^2) to 4 decimals.', 'One float lambda1', 'Float to 4 decimals', '0 <= l1 <= 1', '0.8', '0.6000',
    'import math\nl = float(input().strip())\nprint(f"{math.sqrt(max(0.0, 1.0 - l*l)):.4f}")\n', 'sum(lambda_k^2) = 1.',
    [{ name: '0.8', stdin: '0.8\n', expected: '0.6000', hidden: 0 }, { name: 'Hidden 0.6', stdin: '0.6\n', expected: '0.8000', hidden: 1 }]),
  buildProblem('python', 'PY-30', 5, 'hard', 'Grover Multi-Target Iterations', 'Given N and M marked items, print floor((pi/4)*sqrt(N/M)).', 'Two integers N M', 'Single integer', '1 <= M <= N <= 10^9', '64 4', '3',
    'import math\nn, m = map(int, input().split())\nprint(int(math.floor((math.pi/4.0)*math.sqrt(n/m))))\n', 'Multiple targets reduce required Grover steps.',
    [{ name: '64 4', stdin: '64 4\n', expected: '3', hidden: 0 }, { name: 'Hidden 100 1', stdin: '100 1\n', expected: '7', hidden: 1 }]),
];

// ---------------- 30 DISTINCT JAVA PROGRAMMING PROBLEMS ----------------
const JAVA_30 = PYTHON_30.map((p, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const javaSols = {
    '01': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);System.out.println(1L<<s.nextInt());}}',
    '02': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble(),y=s.nextDouble();System.out.println(Math.abs(x*x+y*y-1)<1e-4?"YES":"NO");}}',
    '03': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble(),y=s.nextDouble();System.out.printf("%.4f%n",Math.hypot(x,y));}}',
    '04': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double t=s.nextDouble();System.out.printf("%.4f%n",Math.pow(Math.cos(Math.toRadians(t)/2),2));}}',
    '05': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double t=s.nextDouble();System.out.printf("%.4f%n",Math.pow(Math.sin(Math.toRadians(t)/2),2));}}',
    '06': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);int x=s.nextInt(),y=s.nextInt(),z=s.nextInt();System.out.println(x+" "+y+" "+(z^(x&y)));}}',
    '07': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);int x=s.nextInt(),y=s.nextInt(),z=s.nextInt();if(x==1){int t=y;y=z;z=t;}System.out.println(x+" "+y+" "+z);}}',
    '08': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);int x=s.nextInt(),y=s.nextInt();System.out.println(x+" "+(x^y));}}',
    '09': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);System.out.println(s.nextLong()-1);}}',
    '10': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);long N=s.nextLong();System.out.println((long)Math.floor((Math.PI/4)*Math.sqrt(N)));}}',
    '11': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble(),y=s.nextDouble();System.out.printf("%.4f%n",x*x+y*y);}}',
    '12': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double t=Math.toRadians(s.nextDouble()),p=Math.toRadians(s.nextDouble());System.out.printf("%.3f %.3f %.3f%n",Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t));}}',
    '13': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double r=s.nextDouble();System.out.printf("%.4f%n",(1+r*r)/2);}}',
    '14': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double c0=s.nextDouble(),c1=s.nextDouble();System.out.printf("%.4f%n",(c0-c1)/(c0+c1));}}',
    '15': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);long n=s.nextLong();double p=s.nextDouble();System.out.println(Math.round(n*p));}}',
    '16': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble();System.out.printf("%.4f%n",0.5*(1+Math.sqrt(Math.max(0,1-x*x))));}}',
    '17': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double t=s.nextDouble();int b=s.nextInt();System.out.printf("%.2f%n",t*b*1.380649e-23*Math.log(2)*1e21);}}',
    '18': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);long k=s.nextLong();System.out.println((7*k)+" "+(6*k));}}',
    '19': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble(),y=s.nextDouble(),z=s.nextDouble(),w=s.nextDouble();System.out.println(Math.abs(x*w-y*z)<1e-5?"SEPARABLE":"ENTANGLED");}}',
    '20': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble(),y=s.nextDouble(),z=s.nextDouble(),w=s.nextDouble();System.out.printf("%.4f%n",Math.min(1,2*Math.abs(x*w-y*z)));}}',
    '21': 'import java.util.*; public class Main{static double h(double x){return x>1e-12?-x*(Math.log(x)/Math.log(2)):0;}public static void main(String[] a){Scanner s=new Scanner(System.in);double p=s.nextDouble();System.out.printf("%.4f%n",h(p)+h(1-p));}}',
    '22': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double b=Math.toRadians(s.nextDouble());double v=Math.abs(Math.cos(-b)+Math.cos(b)+Math.cos(Math.PI/2-b)-Math.cos(Math.PI/2+b));System.out.printf("%.4f%n",v);}}',
    '23': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);double x=s.nextDouble();System.out.printf("%.4f%n",0.5+x/8);}}',
    '24': 'import java.util.*; public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);System.out.println(1L<<(s.nextInt()-1));}}',
    '25': 'import java.util.*; public class Main{public static void main(String[] a){Scanner sc=new Scanner(System.in);String A=sc.next(),B=sc.next();int r=0;for(int i=0;i<A.length();i++)r+=(A.charAt(i)-48)&(B.charAt(i)-48);System.out.println(r%2);}}',
    '26': 'import java.util.*; public class Main{public static void main(String[] args){Scanner sc=new Scanner(System.in);int a=sc.nextInt(),n=sc.nextInt(),r=1,v=a%n;while(v!=1){v=(v*a)%n;r++;}System.out.println(r);}}',
    '27': 'import java.util.*; public class Main{public static void main(String[] args){Scanner sc=new Scanner(System.in);Deque<String> st=new ArrayDeque<>();while(sc.hasNext()){String g=sc.next();if(!st.isEmpty()&&st.peek().equals(g))st.pop();else st.push(g);}System.out.println(st.size());}}',
    '28': 'import java.util.*; public class Main{public static void main(String[] args){Scanner sc=new Scanner(System.in);System.out.printf("%.4f%n",1.0/sc.nextInt());}}',
    '29': 'import java.util.*; public class Main{public static void main(String[] args){Scanner sc=new Scanner(System.in);double l=sc.nextDouble();System.out.printf("%.4f%n",Math.sqrt(Math.max(0,1-l*l)));}}',
    '30': 'import java.util.*; public class Main{public static void main(String[] args){Scanner sc=new Scanner(System.in);double n=sc.nextDouble(),m=sc.nextDouble();System.out.println((long)Math.floor((Math.PI/4)*Math.sqrt(n/m)));}}',
  };
  return buildProblem(
    'java', `JAVA-${num}`, p.unit, p.difficulty, `${p.title} (Java)`, p.description,
    p.input_format, p.output_format, p.constraints, p.sample_input, p.sample_output,
    javaSols[num], p.explanation, p.tests
  );
});

const CODING_60 = [...PYTHON_30, ...JAVA_30];

module.exports = { PYTHON_30, JAVA_30, CODING_60, MINIMAL_PY, MINIMAL_JAVA };
