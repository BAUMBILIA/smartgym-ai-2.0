import { ArrowRight, CheckCircle2, Clock, Repeat, AlertTriangle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ExercisePoseDiagram } from './ExercisePoseDiagram';
import type { ExerciseCategory, ExerciseDefinition, ExerciseId } from '../types/posture';

interface ExerciseLibraryViewProps {
  exercises: ExerciseDefinition[];
  selectedExerciseId: ExerciseId;
  onStartExercise: (id: ExerciseId) => void;
}

type FilterOption = 'all' | 'reps' | 'timed' | ExerciseCategory;

const FILTERS: Array<{ id: FilterOption; label: string }> = [
  { id: 'all', label: 'Tous les exercices' },
  { id: 'reps', label: 'Répétitions' },
  { id: 'timed', label: 'Chronométré · 5 min' },
  { id: 'Haut du corps', label: 'Haut du corps' },
  { id: 'Bas du corps', label: 'Bas du corps' },
  { id: 'Gainage & Mobilité', label: 'Gainage & Mobilité' },
];

export function ExerciseLibraryView({
  exercises,
  selectedExerciseId,
  onStartExercise,
}: ExerciseLibraryViewProps) {
  const [filter, setFilter] = useState<FilterOption>('all');

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      if (filter === 'all') return true;
      if (filter === 'reps' || filter === 'timed') return ex.mode === filter;
      return ex.category === filter;
    });
  }, [exercises, filter]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Catalogue biomécanique
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Chaque exercice applique des seuils d’angles articulaires précis pour distinguer les répétitions ou secondes valides de celles à corriger.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          {filteredExercises.length} exercice{filteredExercises.length > 1 ? 's' : ''} disponible{filteredExercises.length > 1 ? 's' : ''}
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 border ${
              filter === item.id
                ? 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Exercise Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredExercises.map((ex) => {
          const isSelected = ex.id === selectedExerciseId;
          return (
            <article
              key={ex.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-colors ${
                isSelected ? 'border-blue-600' : 'border-slate-200'
              }`}
            >
              <div className="space-y-4">
                <ExercisePoseDiagram exerciseId={ex.id} className="aspect-[16/9]" />

                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span>{ex.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ex.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>Caméra {ex.orientation}</span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{ex.name}</h2>
                    <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-slate-600 shrink-0">
                      {ex.mode === 'timed' ? (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          {Math.round(ex.defaultDurationSec / 60)} min
                        </>
                      ) : (
                        <>
                          <Repeat className="w-3.5 h-3.5" />
                          {ex.defaultReps} reps
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {ex.subtitle}
                  </p>
                </div>

                {/* Good vs Bad Criteria separated cleanly without nested boxes */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Bien exécuté : </span>
                      {ex.goodCriteria}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">À corriger : </span>
                      {ex.badCriteria}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartExercise(ex.id)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                Lancer avec le coach
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
