import { useState, useMemo } from 'react';
import { RotateCcw, Play, Zap, ShieldCheck, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  GATES_1Q,
  stateFromBloch,
  blochFromState,
  densityFromBloch,
  purityFromDensity,
  matVec,
  isUnitary,
  fmtComplex,
  sampleBornShots,
  C,
  schmidt2Q,
  partialTraceB2Q,
  simulateOracleAlgorithm,
  simulateGrover,
  type Vec,
} from '../lib/quantumMath';
import { MathBlock } from './MathText';
import { Badge } from './StatusStates';

// ---------------- UNIT 1: BLOCH SPHERE, GATES & PURITY ----------------
export function Unit1BlochLab() {
  const [thetaDeg, setThetaDeg] = useState(60);
  const [phiDeg, setPhiDeg] = useState(45);
  const [purityRadius, setPurityRadius] = useState(1.0);
  const [lastGate, setLastGate] = useState<string>('None');

  const theta = (thetaDeg * Math.PI) / 180;
  const phi = (phiDeg * Math.PI) / 180;

  const psi = useMemo(() => stateFromBloch(theta, phi), [theta, phi]);
  const coords = useMemo(() => {
    const b = blochFromState(psi);
    return { x: b.x * purityRadius, y: b.y * purityRadius, z: b.z * purityRadius };
  }, [psi, purityRadius]);

  const rho = useMemo(() => densityFromBloch(coords.x, coords.y, coords.z), [coords]);
  const purity = useMemo(() => purityFromDensity(rho), [rho]);

  const applyGate = (gateName: string) => {
    const M = GATES_1Q[gateName];
    if (!M) return;
    const next = matVec(M, psi);
    const b = blochFromState(next);
    setThetaDeg(Math.round((b.theta * 180) / Math.PI));
    setPhiDeg(Math.round((b.phi * 180) / Math.PI) % 360);
    setLastGate(`${gateName} (U†U = I: ${isUnitary(M) ? 'Verified' : 'No'})`);
  };

  const reset = () => {
    setThetaDeg(0);
    setPhiDeg(0);
    setPurityRadius(1);
    setLastGate('Reset to |0⟩');
  };

  // Isometric 3D -> 2D projection for SVG Bloch sphere
  const cx = 170;
  const cy = 165;
  const R = 115;
  const proj = (x: number, y: number, z: number) => ({
    px: cx + (y * 0.92 - x * 0.42) * R,
    py: cy - (z * 0.95 - x * 0.25 - y * 0.1) * R,
  });

  const tip = proj(coords.x, coords.y, coords.z);
  const pX = proj(1.18, 0, 0);
  const pY = proj(0, 1.18, 0);
  const pZ = proj(0, 0, 1.18);
  const pZm = proj(0, 0, -1.18);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="cyan">Actual Simulation (Pure/Mixed Bloch Ball)</Badge>
          <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            Interactive 3D Bloch Sphere, Pauli/Hadamard Gates & Purity
          </h3>
        </div>
        <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
          <RotateCcw className="h-3.5 w-3.5" /> Reset to |0⟩
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-950/95 p-4 text-white">
          <svg viewBox="0 0 340 330" className="w-full max-w-[340px]">
            <defs>
              <radialGradient id="blochGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#1e40af" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
              </radialGradient>
            </defs>
            <circle cx={cx} cy={cy} r={R} fill="url(#blochGrad)" stroke="#fde047" strokeOpacity="0.4" strokeWidth="1.5" />
            <ellipse cx={cx} cy={cy} rx={R} ry={R * 0.28} fill="none" stroke="#64748b" strokeDasharray="4 4" strokeWidth="1" />
            <ellipse cx={cx} cy={cy} rx={R * 0.42} ry={R} fill="none" stroke="#475569" strokeDasharray="3 4" strokeWidth="0.9" />
            {/* Axes */}
            <line x1={cx} y1={cy} x2={pZ.px} y2={pZ.py} stroke="#94a3b8" strokeWidth="1.2" />
            <line x1={cx} y1={cy} x2={pZm.px} y2={pZm.py} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
            <line x1={cx} y1={cy} x2={pX.px} y2={pX.py} stroke="#f59e0b" strokeOpacity="0.7" strokeWidth="1.2" />
            <line x1={cx} y1={cy} x2={pY.px} y2={pY.py} stroke="#10b981" strokeOpacity="0.7" strokeWidth="1.2" />
            {/* Labels */}
            <text x={pZ.px - 12} y={pZ.py - 6} fill="#e2e8f0" fontSize="13" fontWeight="600">|0⟩ (+Z)</text>
            <text x={pZm.px - 14} y={pZm.py + 14} fill="#94a3b8" fontSize="12">|1⟩ (−Z)</text>
            <text x={pX.px - 14} y={pX.py + 12} fill="#fbbf24" fontSize="12">|+⟩ (X)</text>
            <text x={pY.px + 4} y={pY.py + 4} fill="#34d399" fontSize="12">|+i⟩ (Y)</text>
            {/* Projection line */}
            <line x1={tip.px} y1={tip.py} x2={tip.px} y2={cy} stroke="#fde047" strokeDasharray="2 3" strokeOpacity="0.45" />
            {/* State vector arrow */}
            <line x1={cx} y1={cy} x2={tip.px} y2={tip.py} stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx={cx} cy={cy} r="3.5" fill="#94a3b8" />
            <circle cx={tip.px} cy={tip.py} r="7" fill="#fde047" stroke="#fff" strokeWidth="2" />
          </svg>
          <p className="text-xs text-slate-400">
            Last gate: <span className="text-amber-300 font-medium">{lastGate}</span>
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-4">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Polar angle θ (latitude)</span>
                <span className="font-mono text-quantum-500">{thetaDeg}°</span>
              </div>
              <input type="range" min={0} max={180} value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))} className="w-full accent-quantum-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Azimuthal phase φ (longitude)</span>
                <span className="font-mono text-quantum-500">{phiDeg}°</span>
              </div>
              <input type="range" min={0} max={360} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="w-full accent-quantum-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span>Bloch Radius r (1 = Pure, &lt;1 = Mixed)</span>
                <span className="font-mono text-quantum-500">{purityRadius.toFixed(2)}</span>
              </div>
              <input type="range" min={0} max={1} step={0.05} value={purityRadius} onChange={(e) => setPurityRadius(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
          </div>

          <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-4">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">Apply Unitary Gate (rotates pure state):</p>
            <div className="flex flex-wrap gap-2">
              {['X', 'Y', 'Z', 'H', 'S', 'T'].map((g) => (
                <button key={g} onClick={() => applyGate(g)} className="rounded-lg bg-quantum-600 hover:bg-quantum-500 px-3.5 py-1.5 text-sm font-bold text-neutral-950 shadow-sm transition">
                  {g}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: '|0⟩', t: 0, p: 0 },
                { label: '|1⟩', t: 180, p: 0 },
                { label: '|+⟩', t: 90, p: 0 },
                { label: '|-⟩', t: 90, p: 180 },
                { label: '|+i⟩', t: 90, p: 90 },
                { label: '|-i⟩', t: 90, p: 270 },
              ].map((preset) => (
                <button key={preset.label} onClick={() => { setThetaDeg(preset.t); setPhiDeg(preset.p); setPurityRadius(1); setLastGate(`Preset ${preset.label}`); }} className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800">
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3">
              <div className="text-slate-500 dark:text-slate-400">Bloch Vector (x, y, z)</div>
              <div className="mt-1 font-mono font-semibold">({coords.x.toFixed(2)}, {coords.y.toFixed(2)}, {coords.z.toFixed(2)})</div>
            </div>
            <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3">
              <div className="text-slate-500 dark:text-slate-400">Purity Tr(ρ²)</div>
              <div className="mt-1 font-mono font-semibold text-amber-500">
                {purity.toFixed(3)} ({purity > 0.999 ? 'Pure' : 'Mixed'})
              </div>
            </div>
          </div>

          <MathBlock
            latex={`|\\psi\\rangle = (${fmtComplex(psi[0], 2)})|0\\rangle + (${fmtComplex(psi[1], 2)})|1\\rangle \\quad \\rho = \\begin{pmatrix} ${fmtComplex(rho[0][0], 2)} & ${fmtComplex(rho[0][1], 2)} \\\\ ${fmtComplex(rho[1][0], 2)} & ${fmtComplex(rho[1][1], 2)} \\end{pmatrix}`}
          />
        </div>
      </div>
    </div>
  );
}

// ---------------- UNIT 2: BORN RULE, OBSERVABLES & NO-CLONING ----------------
export function Unit2MeasurementLab() {
  const [thetaDeg, setThetaDeg] = useState(60);
  const [phiDeg, setPhiDeg] = useState(0);
  const [basis, setBasis] = useState<'Z' | 'X' | 'Y'>('Z');
  const [shots, setShots] = useState(1000);
  const [seedTick, setSeedTick] = useState(0);

  const psi = useMemo(() => stateFromBloch((thetaDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180), [thetaDeg, phiDeg]);
  const sim = useMemo(() => sampleBornShots(psi, basis, shots), [psi, basis, shots, seedTick]);

  const labels = basis === 'Z' ? ['|0⟩ (+1)', '|1⟩ (−1)'] : basis === 'X' ? ['|+⟩ (+1)', '|-⟩ (−1)'] : ['|+i⟩ (+1)', '|-i⟩ (−1)'];
  const chartData = [
    { outcome: labels[0], Theoretical: Number((sim.p0 * 100).toFixed(1)), Simulated: Number(((sim.c0 / shots) * 100).toFixed(1)), count: sim.c0 },
    { outcome: labels[1], Theoretical: Number((sim.p1 * 100).toFixed(1)), Simulated: Number(((sim.c1 / shots) * 100).toFixed(1)), count: sim.c1 },
  ];

  // No-Cloning demo overlap
  const overlap = Math.abs(Math.cos((thetaDeg * Math.PI) / 360));
  const helstrom = 0.5 * (1 + Math.sqrt(Math.max(0, 1 - overlap * overlap)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="cyan">Actual Simulation (Monte Carlo Born Rule)</Badge>
          <h3 className="mt-1 text-lg font-bold">Born Rule Simulator, Pauli Observables & State Discrimination</h3>
        </div>
        <button onClick={() => setSeedTick((t) => t + 1)} className="inline-flex items-center gap-1.5 rounded-lg bg-quantum-600 hover:bg-quantum-500 px-3.5 py-1.5 text-xs font-semibold text-neutral-950">
          <Play className="h-3.5 w-3.5" /> Re-run {shots} Shots
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1"><span>State Angle θ</span><span className="font-mono">{thetaDeg}°</span></div>
              <input type="range" min={0} max={180} value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))} className="w-full accent-quantum-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1"><span>Relative Phase φ</span><span className="font-mono">{phiDeg}°</span></div>
              <input type="range" min={0} max={360} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="w-full accent-quantum-500" />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium">Observable Basis:</span>
              {(['Z', 'X', 'Y'] as const).map((b) => (
                <button key={b} onClick={() => setBasis(b)} className={`rounded-lg px-3 py-1 text-xs font-bold border ${basis === b ? 'bg-quantum-400 text-neutral-950 border-quantum-600' : 'border-slate-300 dark:border-slate-700'}`}>
                  Pauli-{b}
                </button>
              ))}
              <select value={shots} onChange={(e) => setShots(Number(e.target.value))} className="ml-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs">
                <option value={100}>100 shots</option>
                <option value={1000}>1,000 shots</option>
                <option value={5000}>5,000 shots</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3">
              <div className="text-slate-500">Expectation ⟨{basis}⟩</div>
              <div className="mt-1 font-mono text-lg font-bold text-quantum-500">{sim.exp.toFixed(3)}</div>
            </div>
            <div className="rounded-xl border border-yellow-200 dark:border-yellow-900/60 p-3">
              <div className="text-slate-500">Counts ({shots} shots)</div>
              <div className="mt-1 font-mono text-lg font-bold text-amber-500">{sim.c0} / {sim.c1}</div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-300/60 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
              <Info className="h-4 w-4" /> No-Cloning & Helstrom Discrimination vs |0⟩
            </div>
            <p>Overlap |⟨0|ψ⟩| = <b>{overlap.toFixed(3)}</b>. Required cloning equality |⟨0|ψ⟩| = |⟨0|ψ⟩|² = <b>{(overlap * overlap).toFixed(3)}</b> →{' '}
              <b>{Math.abs(overlap - overlap * overlap) < 0.01 ? 'Clonable (orthogonal/identical)' : 'Cloning IMPOSSIBLE!'}</b>
            </p>
            <p>Optimal Helstrom success probability to distinguish |0⟩ and |ψ⟩: <b>{(helstrom * 100).toFixed(2)}%</b></p>
          </div>
        </div>

        <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 bg-white dark:bg-navy-900 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Theoretical Born Probability vs Simulated Histogram (%)
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="outcome" fontSize={12} />
                <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                <Tooltip />
                <Bar dataKey="Theoretical" fill="#eab308" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Simulated" fill="#facc15" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <MathBlock className="mt-3" latex={`p(m) = |\\langle m|\\psi\\rangle|^2, \\quad \\langle ${basis}\\rangle = (+1)(${sim.p0.toFixed(2)}) + (-1)(${sim.p1.toFixed(2)}) = ${sim.exp.toFixed(2)}`} />
        </div>
      </div>
    </div>
  );
}

// ---------------- UNIT 3: REVERSIBLE GATES, CIRCUIT & LANDAUER ----------------
export function Unit3CircuitLab() {
  const [seq, setSeq] = useState<string[]>(['H', 'T', 'H']);
  const [inputKet, setInputKet] = useState<'0' | '1'>('0');
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [c, setC] = useState(0);
  const [tempK, setTempK] = useState(300);

  const outputState = useMemo(() => {
    let v: Vec = inputKet === '0' ? [C(1), C(0)] : [C(0), C(1)];
    for (const g of seq) {
      if (GATES_1Q[g]) v = matVec(GATES_1Q[g], v);
    }
    return v;
  }, [seq, inputKet]);

  // Verify round-trip U† U |in> = |in>
  const reversedMatches = useMemo(() => {
    let v = [...outputState];
    for (let i = seq.length - 1; i >= 0; i--) {
      const g = seq[i];
      const inv = g === 'T' ? 'Tdg' : g === 'Tdg' ? 'T' : g === 'S' ? 'S' : g;
      if (g === 'S') {
        v = matVec([[C(1), C(0)], [C(0), C(0, -1)]], v);
      } else if (GATES_1Q[inv]) {
        v = matVec(GATES_1Q[inv], v);
      }
    }
    const target: Vec = inputKet === '0' ? [C(1), C(0)] : [C(0), C(1)];
    return Math.abs(v[0].re - target[0].re) < 1e-4 && Math.abs(v[1].re - target[1].re) < 1e-4;
  }, [outputState, seq, inputKet]);

  // Reversible 3-qubit gates
  const toffoliOut = [a, b, c ^ (a & b)];
  const fredkinOut = a === 1 ? [a, c, b] : [a, b, c];
  const landauerJ = 1.380649e-23 * tempK * Math.LN2;
  const tCount = seq.filter((g) => g === 'T' || g === 'Tdg').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="cyan">Actual Simulation (Unitary & Reversible Gate Logic)</Badge>
          <h3 className="mt-1 text-lg font-bold">Gate Sequence Reversibility, Toffoli/Fredkin & Landauer Lab</h3>
        </div>
        <button onClick={() => setSeq([])} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800">
          <RotateCcw className="h-3.5 w-3.5" /> Clear Circuit
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold">Input:</span>
            {(['0', '1'] as const).map((k) => (
              <button key={k} onClick={() => setInputKet(k)} className={`rounded-md px-2.5 py-1 text-xs font-mono font-bold border ${inputKet === k ? 'bg-quantum-400 text-neutral-950 border-quantum-600' : 'border-slate-300 dark:border-slate-700'}`}>
                |{k}⟩
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-500">Depth: <b>{seq.length}</b> • T-count: <b>{tCount}</b></span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['H', 'X', 'Y', 'Z', 'S', 'T', 'Tdg'].map((g) => (
              <button key={g} onClick={() => seq.length < 10 && setSeq([...seq, g])} className="rounded-lg bg-slate-800 text-amber-300 hover:bg-slate-700 px-3 py-1.5 text-xs font-mono font-bold">
                + {g === 'Tdg' ? 'T†' : g}
              </button>
            ))}
          </div>

          {/* Wire visualization */}
          <div className="overflow-x-auto rounded-xl bg-slate-950 p-4">
            <div className="flex items-center gap-2 min-w-max">
              <span className="font-mono text-sm text-amber-300">|{inputKet}⟩ ─</span>
              {seq.length === 0 && <span className="text-xs text-slate-500 italic">empty wire</span>}
              {seq.map((g, i) => (
                <button key={i} onClick={() => setSeq(seq.filter((_, idx) => idx !== i))} title="Click to remove" className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/50 bg-quantum-900/70 font-mono text-sm font-bold text-white hover:bg-rose-700 transition">
                  {g === 'Tdg' ? 'T†' : g}
                </button>
              ))}
              <span className="font-mono text-sm text-emerald-300">─ |ψ_out⟩</span>
            </div>
          </div>

          <MathBlock latex={`|\\psi_{\\text{out}}\\rangle = (${fmtComplex(outputState[0], 3)})|0\\rangle + (${fmtComplex(outputState[1], 3)})|1\\rangle`} />
          <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            <ShieldCheck className="h-4 w-4" />
            Inverse Circuit Check (U†U|{inputKet}⟩ = |{inputKet}⟩): {reversedMatches ? 'VERIFIED (100% Reversible)' : 'Mismatch'}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-3">
            <h4 className="text-sm font-bold">Toffoli (CCNOT) & Fredkin (CSWAP) Truth Tester</h4>
            <div className="flex gap-3">
              {[{ label: 'a (ctrl 1)', val: a, set: setA }, { label: 'b (ctrl/t1)', val: b, set: setB }, { label: 'c (t2)', val: c, set: setC }].map((bit) => (
                <button key={bit.label} onClick={() => bit.set(bit.val ? 0 : 1)} className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2 text-center hover:bg-slate-100 dark:hover:bg-slate-800">
                  <div className="text-[11px] text-slate-500">{bit.label}</div>
                  <div className="font-mono text-xl font-bold text-quantum-500">{bit.val}</div>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
                <div className="text-slate-500">Toffoli |{a}{b}{c}⟩ →</div>
                <div className="mt-1 text-base font-bold text-emerald-500">|{toffoliOut.join('')}⟩</div>
              </div>
              <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
                <div className="text-slate-500">Fredkin |{a}{b}{c}⟩ →</div>
                <div className="mt-1 text-base font-bold text-amber-500">|{fredkinOut.join('')}⟩</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Landauer Erasure Heat Bound</span>
              <span className="font-mono text-amber-500">{tempK} K</span>
            </div>
            <input type="range" min={1} max={500} value={tempK} onChange={(e) => setTempK(Number(e.target.value))} className="w-full accent-amber-500" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Minimum heat per erased bit: <span className="font-mono font-semibold text-slate-900 dark:text-white">{landauerJ.toExponential(3)} J</span>
            </p>
            <MathBlock latex="Q_{\min} = k_B T \ln 2" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- UNIT 4: BELL STATES, CHSH & SCHMIDT SVD ----------------
export function Unit4EntanglementLab() {
  const [mixAngle, setMixAngle] = useState(45);
  const [preset, setPreset] = useState<'Phi+' | 'Phi-' | 'Psi+' | 'Psi-' | 'custom'>('Phi+');
  const [bAngleDeg, setBAngleDeg] = useState(45);

  const psi: Vec = useMemo(() => {
    const s = 1 / Math.sqrt(2);
    if (preset === 'Phi+') return [C(s), C(0), C(0), C(s)];
    if (preset === 'Phi-') return [C(s), C(0), C(0), C(-s)];
    if (preset === 'Psi+') return [C(0), C(s), C(s), C(0)];
    if (preset === 'Psi-') return [C(0), C(s), C(-s), C(0)];
    const th = (mixAngle * Math.PI) / 180;
    return [C(Math.cos(th)), C(0), C(0), C(Math.sin(th))];
  }, [preset, mixAngle]);

  const sch = useMemo(() => schmidt2Q(psi), [psi]);
  const rhoA = useMemo(() => partialTraceB2Q(psi), [psi]);

  // CHSH parameter S(a=0, a'=pi/2, b=bAngle, b'=-bAngle) for |Phi+>
  const bRad = (bAngleDeg * Math.PI) / 180;
  const chshS = Math.abs(Math.cos(0 - bRad) + Math.cos(0 + bRad) + Math.cos(Math.PI / 2 - bRad) - Math.cos(Math.PI / 2 + bRad));
  const winProb = 0.5 + chshS / 8;

  return (
    <div className="space-y-6">
      <div>
        <Badge tone="cyan">Actual Simulation (Partial Trace, SVD Schmidt & CHSH)</Badge>
        <h3 className="mt-1 text-lg font-bold">Bell States, Schmidt Decomposition & CHSH Violation Lab</h3>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['Phi+', 'Phi-', 'Psi+', 'Psi-', 'custom'] as const).map((p) => (
              <button key={p} onClick={() => setPreset(p)} className={`rounded-lg px-3 py-1.5 text-xs font-bold border ${preset === p ? 'bg-quantum-400 text-neutral-950 border-quantum-600' : 'border-slate-300 dark:border-slate-700'}`}>
                {p === 'custom' ? 'cos θ|00⟩+sin θ|11⟩' : `|${p}⟩`}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div>
              <div className="flex justify-between text-xs mb-1"><span>Entanglement angle θ (0° = separable, 45° = Bell)</span><span className="font-mono">{mixAngle}°</span></div>
              <input type="range" min={0} max={90} value={mixAngle} onChange={(e) => setMixAngle(Number(e.target.value))} className="w-full accent-quantum-500" />
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-slate-500">Schmidt λ₁, λ₂</div>
              <div className="mt-1 font-mono font-bold">{sch.lambdas[0].toFixed(3)}, {sch.lambdas[1].toFixed(3)}</div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-slate-500">Entropy S(ρ_A)</div>
              <div className="mt-1 font-mono font-bold text-amber-500">{sch.entropy.toFixed(3)} ebits</div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-slate-500">Concurrence</div>
              <div className="mt-1 font-mono font-bold text-emerald-500">{sch.concurrence.toFixed(3)}</div>
            </div>
          </div>

          <MathBlock
            latex={`\\rho_A = \\operatorname{Tr}_B(|\\psi\\rangle\\langle\\psi|) = \\begin{pmatrix} ${fmtComplex(rhoA[0][0], 2)} & ${fmtComplex(rhoA[0][1], 2)} \\\\ ${fmtComplex(rhoA[1][0], 2)} & ${fmtComplex(rhoA[1][1], 2)} \\end{pmatrix}`}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Classification: <b className={sch.entropy > 0.01 ? 'text-amber-500' : 'text-amber-500'}>{sch.entropy > 0.99 ? 'Maximally Entangled (1 ebit)' : sch.entropy > 0.01 ? 'Partially Entangled' : 'Separable Product State'}</b>
          </p>
        </div>

        <div className="rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold flex items-center gap-1.5"><Zap className="h-4 w-4 text-amber-400" /> CHSH Inequality Explorer</h4>
            <Badge tone={chshS > 2 ? 'green' : 'slate'}>{chshS > 2 ? 'BELL VIOLATION!' : 'Classical Region'}</Badge>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Bob’s measurement angle b (optimal = 45° or 135°)</span>
              <span className="font-mono">{bAngleDeg}°</span>
            </div>
            <input type="range" min={0} max={180} value={bAngleDeg} onChange={(e) => setBAngleDeg(Number(e.target.value))} className="w-full accent-emerald-500" />
          </div>

          {/* Visual CHSH meter */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono">
              <span>0</span>
              <span className="text-amber-500">Classical = 2.0</span>
              <span className="text-amber-400">Tsirelson = 2.828</span>
              <span>4.0</span>
            </div>
            <div className="relative h-5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-amber-500 z-10" />
              <div className="absolute top-0 bottom-0 left-[70.7%] w-0.5 bg-amber-400 z-10" />
              <div
                className={`h-full transition-all duration-150 ${chshS > 2 ? 'bg-gradient-to-r from-quantum-500 to-emerald-400' : 'bg-slate-500'}`}
                style={{ width: `${Math.min(100, (chshS / 4) * 100)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-slate-500">CHSH Parameter S</div>
              <div className="mt-1 font-mono text-xl font-bold text-quantum-500">{chshS.toFixed(4)}</div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 p-3">
              <div className="text-slate-500">Game Win Probability</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-500">{(winProb * 100).toFixed(1)}%</div>
            </div>
          </div>
          <MathBlock latex="S = |E(a,b) + E(a,b') + E(a',b) - E(a',b')| \le 2 \text{ (LHV)} \le 2\sqrt{2} \text{ (QM)}" />
        </div>
      </div>
    </div>
  );
}

// ---------------- UNIT 5: BQP, DEUTSCH-JOZSA, BV & GROVER ----------------
export function Unit5ComplexityLab() {
  const [algoTab, setAlgoTab] = useState<'oracle' | 'grover'>('oracle');
  const [oracleMode, setOracleMode] = useState<'dj-constant' | 'dj-balanced' | 'bv'>('bv');
  const [secret, setSecret] = useState('101');
  const [groverIter, setGroverIter] = useState(1);
  const [groverTarget, setGroverTarget] = useState(5);

  const oracleRes = useMemo(() => simulateOracleAlgorithm(3, oracleMode, secret), [oracleMode, secret]);
  const groverRes = useMemo(() => simulateGrover(3, groverTarget, groverIter), [groverTarget, groverIter]);

  const oracleData = oracleRes.labels.map((label, i) => ({ state: `|${label}⟩`, prob: Number((oracleRes.state[i] * 100).toFixed(1)) }));
  const groverData = groverRes.labels.map((label, i) => ({ state: `|${label}⟩`, prob: Number((groverRes.probs[i] * 100).toFixed(1)), isTarget: i === groverTarget }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="cyan">Actual Statevector Simulator (3-Qubit n = 3, N = 8)</Badge>
          <h3 className="mt-1 text-lg font-bold">BQP Complexity, Deutsch-Jozsa, Bernstein-Vazirani & Grover Lab</h3>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAlgoTab('oracle')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${algoTab === 'oracle' ? 'bg-quantum-400 text-neutral-950' : 'border border-slate-300 dark:border-slate-700'}`}>
            DJ / Bernstein-Vazirani
          </button>
          <button onClick={() => setAlgoTab('grover')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${algoTab === 'grover' ? 'bg-quantum-400 text-neutral-950' : 'border border-slate-300 dark:border-slate-700'}`}>
            Grover Search (√N)
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Complexity diagram */}
        <div className="lg:col-span-2 rounded-2xl border border-yellow-200 dark:border-yellow-900/60 bg-slate-950 p-4 flex flex-col items-center justify-center">
          <svg viewBox="0 0 300 220" className="w-full max-w-[300px]">
            <ellipse cx="150" cy="110" rx="138" ry="96" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
            <text x="150" y="34" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">PSPACE</text>
            <ellipse cx="165" cy="118" rx="95" ry="66" fill="#1e3a8a" fillOpacity="0.35" stroke="#fde047" strokeWidth="1.8" />
            <text x="218" y="82" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="700">BQP</text>
            <ellipse cx="122" cy="126" rx="68" ry="52" fill="#4c1d95" fillOpacity="0.3" stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="82" y="100" textAnchor="middle" fill="#c4b5fd" fontSize="11" fontWeight="700">NP</text>
            <ellipse cx="135" cy="134" rx="46" ry="30" fill="#065f46" fillOpacity="0.4" stroke="#34d399" strokeWidth="1.5" />
            <text x="135" y="124" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">BPP</text>
            <ellipse cx="135" cy="142" rx="22" ry="13" fill="#047857" stroke="#a7f3d0" strokeWidth="1.2" />
            <text x="135" y="146" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">P</text>
          </svg>
          <p className="mt-1 text-[11px] text-slate-400 text-center">
            Proven: <b>P ⊆ BPP ⊆ BQP ⊆ PSPACE</b> (Illustrative diagram; NP vs BQP overlap is open).
          </p>
        </div>

        {/* Live statevector simulator */}
        <div className="lg:col-span-3 rounded-2xl border border-yellow-200 dark:border-yellow-900/60 p-4 space-y-4">
          {algoTab === 'oracle' ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {([
                  { key: 'bv', label: 'Bernstein-Vazirani' },
                  { key: 'dj-constant', label: 'DJ: Constant' },
                  { key: 'dj-balanced', label: 'DJ: Balanced' },
                ] as const).map((m) => (
                  <button key={m.key} onClick={() => setOracleMode(m.key)} className={`rounded-lg px-3 py-1 text-xs font-medium border ${oracleMode === m.key ? 'bg-amber-600 text-white border-amber-600' : 'border-slate-300 dark:border-slate-700'}`}>
                    {m.label}
                  </button>
                ))}
                {oracleMode === 'bv' && (
                  <select value={secret} onChange={(e) => setSecret(e.target.value)} className="ml-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs font-mono">
                    {['001', '010', '011', '101', '110', '111'].map((s) => (
                      <option key={s} value={s}>Secret s = {s}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={oracleData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="state" fontSize={11} />
                    <YAxis domain={[0, 100]} unit="%" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="prob" fill="#facc15" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Measured in <b>1 oracle query</b>: <span className="font-mono font-bold text-quantum-500">|{oracleRes.measured}⟩</span>{' '}
                {oracleMode === 'bv'
                  ? `(Recovers secret s=${secret} with 100% probability vs 3 classical queries!)`
                  : oracleMode === 'dj-constant'
                    ? '(P(|000⟩) = 100% → Constant!)'
                    : '(P(|000⟩) = 0% → Balanced!)'}
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2">
                  Target:
                  <select value={groverTarget} onChange={(e) => setGroverTarget(Number(e.target.value))} className="rounded border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 font-mono">
                    {groverRes.labels.map((l, i) => <option key={l} value={i}>|{l}⟩</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-2 flex-1">
                  Grover Iterations: <b className="font-mono">{groverIter}</b> (optimal = {groverRes.optimalK})
                  <input type="range" min={0} max={5} value={groverIter} onChange={(e) => setGroverIter(Number(e.target.value))} className="flex-1 accent-emerald-500" />
                </label>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groverData}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                    <XAxis dataKey="state" fontSize={11} />
                    <YAxis domain={[0, 100]} unit="%" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="prob" radius={[5, 5, 0, 0]}>
                      {groverData.map((d, i) => (
                        <Cell key={i} fill={d.isTarget ? '#10b981' : '#334155'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Marked state probability: <b className="text-emerald-500 font-mono">{(groverRes.targetProb * 100).toFixed(1)}%</b> after {groverIter} Grover iteration(s) (vs classical worst-case 8 queries). Notice over-rotating past k* reduces probability!
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function UnitVisualizer({ unitNumber }: { unitNumber: number }) {
  if (unitNumber === 1) return <Unit1BlochLab />;
  if (unitNumber === 2) return <Unit2MeasurementLab />;
  if (unitNumber === 3) return <Unit3CircuitLab />;
  if (unitNumber === 4) return <Unit4EntanglementLab />;
  return <Unit5ComplexityLab />;
}
