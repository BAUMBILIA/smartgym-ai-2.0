import { HelpCircle, ShieldCheck, Smartphone, Sun, Video } from 'lucide-react';
import type { ExerciseDefinition } from '../types/posture';

interface TechniqueGuideViewProps {
  exercises: ExerciseDefinition[];
  onReplayOnboarding: () => void;
}

export function TechniqueGuideView({ exercises, onReplayOnboarding }: TechniqueGuideViewProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          Installation & repères biomécaniques
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Optimisez la précision de détection de votre smartphone, tablette ou ordinateur portable en suivant ces règles simples de cadrage.
        </p>
        </div>
        <button
          type="button"
          onClick={onReplayOnboarding}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-xl border border-amber-500/50 px-4 py-2 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-neutral-800"
        >
          <HelpCircle className="h-4 w-4" />
          Revoir le guide
        </button>
      </div>

      {/* 4 Setup Tips Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
          <Smartphone className="w-5 h-5 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Distance de 1,5 m à 2 m
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Posez votre téléphone contre un mur ou sur un trépied bas afin que la tête, les mains et les chevilles restent visibles dans le cadre.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
          <Video className="w-5 h-5 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Angle profil vs face
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Pompes, squats, fentes et gainage se filment idéalement de profil pour mesurer la flexion et l’alignement du dos.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
          <Sun className="w-5 h-5 text-blue-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Éclairage homogène
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Évitez d’avoir une fenêtre lumineuse juste derrière vous et portez des vêtements contrastés par rapport au mur ou au tapis.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Analyse 100 % locale
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Le modèle de vision tourne directement dans votre navigateur : aucune image ni vidéo de vos séances n’est transmise à un serveur.
          </p>
        </div>
      </div>

      {/* Angle Threshold Reference Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Seuils d’évaluation utilisés par le coach
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-5">Exercice</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Cadrage</th>
                <th className="py-3 px-4">Critères mesurés</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exercises.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {ex.name}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {ex.mode === 'timed'
                      ? `Chrono (${Math.round(ex.defaultDurationSec / 60)} min)`
                      : `Répétitions (${ex.defaultReps})`}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {ex.orientation}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    {ex.checkpoints
                      .map((cp) => `${cp.label} (${cp.targetText})`)
                      .join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
