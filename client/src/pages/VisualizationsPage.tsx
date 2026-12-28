import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { UnitVisualizer } from '../components/QuantumViz';

const UNIT_TABS = [
  { num: 1, title: 'Unit 1: Bloch Sphere & Gates' },
  { num: 2, title: 'Unit 2: Born Rule & Observables' },
  { num: 3, title: 'Unit 3: Reversible Gates & Landauer' },
  { num: 4, title: 'Unit 4: Bell States, Schmidt & CHSH' },
  { num: 5, title: 'Unit 5: BQP, DJ, BV & Grover' },
];

export function VisualizationsPage() {
  const [unitNum, setUnitNum] = useState(1);

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
          <FlaskConical className="h-4 w-4" /> Interactive Simulation Lab
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Quantum Visualizations (Units 1–5)</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Every simulator uses real complex linear algebra, density matrices, Monte Carlo sampling, SVD Schmidt decomposition, or statevector evolution.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {UNIT_TABS.map((t) => (
          <button
            key={t.num}
            onClick={() => setUnitNum(t.num)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              unitNum === t.num
                ? 'bg-quantum-400 text-neutral-950 shadow-sm'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 hover:border-quantum-400'
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div className="glass-card p-6">
        <UnitVisualizer unitNumber={unitNum} />
      </div>
    </div>
  );
}
