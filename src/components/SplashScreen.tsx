import { useEffect, useRef } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const completedRef = useRef(false);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(onComplete, 7000);
    return () => window.clearTimeout(fallbackTimer);
  }, [onComplete]);

  const complete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  return (
    <main className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-hidden bg-black">
      <video
        className="absolute inset-0 h-full w-full object-contain sm:object-cover"
        src={`${import.meta.env.BASE_URL}splash.mp4`}
        autoPlay
        muted
        playsInline
        onEnded={complete}
        aria-label="Animation de démarrage de SmartGym AI"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/20" />
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-end px-6 pb-10 text-center">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.45em] text-white/85">
          SmartGym AI
        </p>
        <button
          type="button"
          onClick={complete}
          className="min-h-[44px] rounded-full border border-white/30 bg-black/35 px-5 py-2 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/55"
        >
          Passer l’introduction
        </button>
      </div>
    </main>
  );
}
