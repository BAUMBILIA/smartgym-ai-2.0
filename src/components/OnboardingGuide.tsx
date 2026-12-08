import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Dumbbell,
  Maximize2,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';

interface OnboardingGuideProps {
  onComplete: () => void;
}

const STEPS = [
  {
    icon: Dumbbell,
    title: 'Choisissez votre exercice',
    text: 'Commencez par sélectionner un exercice dans la liste. Chaque exercice indique le bon angle de cadrage et les critères suivis par le coach.',
  },
  {
    icon: Camera,
    title: 'Cadrez tout votre corps',
    text: 'Placez le téléphone à environ 1,5 à 2 mètres. Gardez la tête, les mains et les chevilles visibles. Autorisez la caméra lorsque le navigateur le demande.',
  },
  {
    icon: CheckCircle2,
    title: 'Lancez l’analyse',
    text: 'Appuyez sur « Démarrer l’analyse ». Le modèle fonctionne directement dans votre navigateur et les images ne sont pas envoyées à un serveur.',
  },
  {
    icon: Volume2,
    title: 'Utilisez les aides',
    text: 'Activez la voix du coach avec le bouton audio. Vous pouvez aussi importer une vidéo ou agrandir la caméra avec le bouton plein écran.',
    extraIcon: Maximize2,
  },
];

export function OnboardingGuide({ onComplete }: OnboardingGuideProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <section className="relative w-full max-w-lg rounded-3xl border border-amber-400/30 bg-white p-6 shadow-2xl sm:p-8 dark:bg-neutral-900">
        <button
          type="button"
          onClick={onComplete}
          aria-label="Fermer le guide"
          className="absolute right-4 top-4 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-neutral-800 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}smartgym-logo.png`}
            alt="SmartGym AI"
            className="h-12 w-20 rounded-xl bg-black object-contain"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">
              Bienvenue
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Guide rapide de démarrage
            </p>
          </div>
        </div>

        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400 text-black">
          <Icon className="h-8 w-8" />
        </div>
        <h2 id="onboarding-title" className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {current.title}
        </h2>
        <p className="mt-3 min-h-[84px] text-sm leading-6 text-slate-600 dark:text-slate-300">
          {current.text}
        </p>
        {current.extraIcon && (
          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300">
            <current.extraIcon className="h-4 w-4" />
            Disponible dans la barre de commandes de la caméra.
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Étape ${step + 1} sur ${STEPS.length}`}>
            {STEPS.map((item, index) => (
              <span
                key={item.title}
                className={`h-2 rounded-full transition-all ${
                  index === step ? 'w-7 bg-amber-500' : 'w-2 bg-slate-200 dark:bg-neutral-700'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((value) => value - 1)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-700 dark:text-slate-200 dark:hover:bg-neutral-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Retour
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onComplete() : setStep((value) => value + 1))}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-bold text-black transition-colors hover:bg-amber-300"
            >
              {isLast ? 'Commencer' : 'Suivant'}
              {!isLast && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
