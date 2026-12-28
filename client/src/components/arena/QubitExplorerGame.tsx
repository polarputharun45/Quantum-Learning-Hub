import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Target, RotateCcw, Sparkles, ArrowRight, Lightbulb } from 'lucide-react';
import { BlochSphere3D } from '../BlochSphere3D';
import { GATES_1Q, stateFromBloch, blochFromState, matVec, fmtComplex, cAbs2, cAdd, cConj, cMul } from '../../lib/quantumMath';
import { MathBlock } from '../MathText';
import { soundFx } from '../../lib/sound';

interface Props {
  challenge: any;
  muted: boolean;
  onSubmit: (payload: any) => Promise<any>;
  onNext: () => void;
  hasNext: boolean;
  lastResult: any;
}

export function QubitExplorerGame({ challenge, muted, onSubmit, onNext, hasNext, lastResult }: Props) {
  const [thetaDeg, setThetaDeg] = useState(0);
  const [phiDeg, setPhiDeg] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [checking, setChecking] = useState(false);

  const psi = useMemo(() => stateFromBloch((thetaDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180), [thetaDeg, phiDeg]);
  const target = useMemo(() => stateFromBloch((challenge.targetTheta * Math.PI) / 180, (challenge.targetPhi * Math.PI) / 180), [challenge]);
  const fidelity = useMemo(() => {
    const ip = cAdd(cMul(cConj(target[0]), psi[0]), cMul(cConj(target[1]), psi[1]));
    return Math.max(0, Math.min(1, cAbs2(ip)));
  }, [psi, target]);

  const applyGate = (g: string) => {
    const next = matVec(GATES_1Q[g], psi);
    const b = blochFromState(next);
    setThetaDeg(Math.round((b.theta * 180) / Math.PI));
    setPhiDeg(Math.round((b.phi * 180) / Math.PI) % 360);
    soundFx.gate(muted);
  };

  const handleCheck = async () => {
    setChecking(true);
    try {
      const res = await onSubmit({ thetaDeg, phiDeg });
      if (res?.passed) soundFx.success(muted);
      else soundFx.fail(muted);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-500/30 bg-violet-950/30 px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" /> Mission Objective
          </div>
          <div className="text-sm font-bold text-white">{challenge.label}</div>
        </div>
        <button onClick={() => setShowHint(!showHint)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-2.5 py-1 text-xs text-amber-300 hover:bg-amber-950/50">
          <Lightbulb className="h-3.5 w-3.5" /> Hint
        </button>
      </div>

      {showHint && challenge.hint && (
        <div className="rounded-xl bg-amber-950/40 border border-amber-700/50 px-3.5 py-2 text-xs text-amber-200">{challenge.hint}</div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <BlochSphere3D
          thetaDeg={thetaDeg}
          phiDeg={phiDeg}
          targetThetaDeg={challenge.targetTheta}
          targetPhiDeg={challenge.targetPhi}
          height={340}
        />

        <div className="space-y-4">
          {/* Live Fidelity Meter */}
          <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-4 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-300">Overlap Fidelity |⟨ψ_target|ψ⟩|²</span>
              <span className={`font-mono ${fidelity >= 0.96 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {(fidelity * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
              <motion.div
                className={`h-full ${fidelity >= 0.96 ? 'bg-gradient-to-r from-emerald-400 to-amber-300' : 'bg-gradient-to-r from-yellow-500 to-violet-500'}`}
                animate={{ width: `${Math.round(fidelity * 100)}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>

          {/* Sliders */}
          <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-4 space-y-3 text-xs text-slate-200">
            <div>
              <div className="flex justify-between mb-1"><span>Polar angle θ (latitude)</span><span className="font-mono text-amber-300">{thetaDeg}°</span></div>
              <input type="range" min={0} max={180} value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))} className="w-full accent-amber-400" />
            </div>
            <div>
              <div className="flex justify-between mb-1"><span>Azimuthal phase φ (longitude)</span><span className="font-mono text-violet-300">{phiDeg}°</span></div>
              <input type="range" min={0} max={360} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="w-full accent-violet-400" />
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <span className="text-slate-400">Pulse Gates:</span>
              {['X', 'Y', 'Z', 'H', 'S', 'T'].map((g) => (
                <button key={g} onClick={() => applyGate(g)} className="rounded-lg bg-yellow-600 hover:bg-yellow-500 px-3 py-1 font-mono font-bold text-neutral-950 transition active:scale-95">
                  {g}
                </button>
              ))}
              <button onClick={() => { setThetaDeg(0); setPhiDeg(0); }} className="ml-auto rounded-lg border border-slate-600 px-2.5 py-1 text-slate-300 hover:bg-slate-800 inline-flex items-center gap-1">
                <RotateCcw className="h-3 w-3" /> |0⟩
              </button>
            </div>
          </div>

          <MathBlock latex={`|\\psi\\rangle = (${fmtComplex(psi[0], 2)})|0\\rangle + (${fmtComplex(psi[1], 2)})|1\\rangle`} />

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleCheck} disabled={checking} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-amber-500/20">
              <Sparkles className="h-4 w-4" /> {checking ? 'Verifying...' : 'Lock & Verify State'}
            </button>
            {lastResult?.passed && hasNext && (
              <button onClick={onNext} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white">
                Next Stage <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
