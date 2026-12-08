import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Moon,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { LiveCoachView } from './components/LiveCoachView';
import { OnboardingGuide } from './components/OnboardingGuide';
import { SplashScreen } from './components/SplashScreen';
import { StatsDashboardView } from './components/StatsDashboardView';
import { TechniqueGuideView } from './components/TechniqueGuideView';
import { EXERCISES, INITIAL_BASELINE_SESSIONS } from './data/exercises';
import type { ExerciseId, WorkoutSessionRecord } from './types/posture';

type AppTab = 'coach' | 'exercises' | 'stats' | 'guide';
type Theme = 'light' | 'dark';

const STORAGE_KEY = 'formelab_sessions_v1';
const THEME_STORAGE_KEY = 'smartgym-theme';
const ONBOARDING_STORAGE_KEY = 'smartgym-onboarding-complete';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('coach');
  const [selectedExerciseId, setSelectedExerciseId] =
    useState<ExerciseId>('pushups');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(
    () => window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true'
  );
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [sessions, setSessions] = useState<WorkoutSessionRecord[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkoutSessionRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to baseline
    }
    return INITIAL_BASELINE_SESSIONS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Storage quota safe ignore
    }
  }, [sessions]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'dark' : 'light'));

  const completeOnboarding = () => {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    setShowOnboarding(false);
  };

  const handleSaveSession = (record: WorkoutSessionRecord) => {
    setSessions((prev) => [record, ...prev]);
    setActiveTab('stats');
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleStartExercise = (id: ExerciseId) => {
    setSelectedExerciseId(id);
    setActiveTab('coach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof Activity;
  }> = [
    { id: 'coach', label: 'Entraînement', mobileLabel: 'Séance', icon: Activity },
    { id: 'exercises', label: 'Exercices', mobileLabel: 'Exercices', icon: Compass },
    { id: 'stats', label: 'Statistiques', mobileLabel: 'Stats', icon: BarChart3 },
    { id: 'guide', label: 'Guide technique', mobileLabel: 'Guide', icon: BookOpen },
  ];

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 transition-colors">
      {/* Desktop 3-Zone Top Bar */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('coach')}
            className="flex items-center gap-3 font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
          >
            <img src={`${import.meta.env.BASE_URL}smartgym-logo.png`} alt="" className="h-10 w-16 rounded-lg bg-black object-contain" />
            SmartGym AI
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-amber-600 border-amber-500 font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Activer le mode nuit' : 'Activer le mode jour'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-amber-500/40 text-amber-600 hover:bg-amber-50 transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coach')}
              className="px-4 py-2 text-xs font-semibold text-black bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Lancer une séance
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Sticky Top Bar (52px) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="px-4 h-[52px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('coach')}
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img src={`${import.meta.env.BASE_URL}smartgym-logo.png`} alt="" className="h-8 w-12 rounded-md bg-black object-contain" />
            <span>SmartGym AI</span>
          </button>
          <span className="text-sm font-semibold text-slate-700 truncate">
            {navItems.find((n) => n.id === activeTab)?.label}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Activer le mode nuit' : 'Activer le mode jour'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-amber-600 rounded-xl"
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'coach' && (
          <LiveCoachView
            exercises={EXERCISES}
            selectedExerciseId={selectedExerciseId}
            onSelectExercise={setSelectedExerciseId}
            audioEnabled={audioEnabled}
            onToggleAudio={() => setAudioEnabled((a) => !a)}
            onSaveSession={handleSaveSession}
          />
        )}

        {activeTab === 'exercises' && (
          <ExerciseLibraryView
            exercises={EXERCISES}
            selectedExerciseId={selectedExerciseId}
            onStartExercise={handleStartExercise}
          />
        )}

        {activeTab === 'stats' && (
          <StatsDashboardView
            sessions={sessions}
            onDeleteSession={handleDeleteSession}
            onStartNewSession={() => setActiveTab('coach')}
          />
        )}

        {activeTab === 'guide' && (
          <TechniqueGuideView exercises={EXERCISES} onReplayOnboarding={() => setShowOnboarding(true)} />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px, <= 15% total sticky height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        aria-label="Navigation principale mobile"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      {showOnboarding && <OnboardingGuide onComplete={completeOnboarding} />}
    </div>
  );
}
