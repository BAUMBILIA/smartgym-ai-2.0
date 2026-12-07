import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  SwitchCamera,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialRepState,
  evaluatePosture,
  generateSimulatedLandmarks,
} from '../engine/biomechanics';
import { drawPoseOverlay } from '../engine/skeletonRenderer';
import { usePoseLandmarker } from '../engine/usePoseLandmarker';
import type {
  ExerciseDefinition,
  ExerciseId,
  FaultSummary,
  PostureEvaluation,
  SessionTimelineSample,
  WorkoutSessionRecord,
} from '../types/posture';

type InputSource = 'demo' | 'camera' | 'video';

interface LiveCoachViewProps {
  exercises: ExerciseDefinition[];
  selectedExerciseId: ExerciseId;
  onSelectExercise: (id: ExerciseId) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onSaveSession: (record: WorkoutSessionRecord) => void;
}

const DURATION_OPTIONS_SEC = [
  { label: '1 min', value: 60 },
  { label: '3 min', value: 180 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
];

const REP_OPTIONS = [10, 15, 20, 30];

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LiveCoachView({
  exercises,
  selectedExerciseId,
  onSelectExercise,
  audioEnabled,
  onToggleAudio,
  onSaveSession,
}: LiveCoachViewProps) {
  const exercise = useMemo(
    () => exercises.find((e) => e.id === selectedExerciseId) ?? exercises[0],
    [exercises, selectedExerciseId]
  );

  const [source, setSource] = useState<InputSource>('demo');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [simulateFault, setSimulateFault] = useState(false);
  const [targetDurationSec, setTargetDurationSec] = useState<number>(
    exercise.defaultDurationSec
  );
  const [targetReps, setTargetReps] = useState<number>(
    exercise.defaultReps ?? 15
  );

  const [elapsedSec, setElapsedSec] = useState(0);
  const [goodReps, setGoodReps] = useState(0);
  const [badReps, setBadReps] = useState(0);
  const [goodTimeSec, setGoodTimeSec] = useState(0);
  const [badTimeSec, setBadTimeSec] = useState(0);
  const [recentEvents, setRecentEvents] = useState<
    Array<{ id: string; time: string; message: string; ok: boolean }>
  >([]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<PostureEvaluation>({
    detected: true,
    isGood: true,
    qualityScore: 95,
    primaryCue: 'Prêt pour l’analyse biomécanique',
    faultJoints: [],
    faultSegments: [],
    angles: [],
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const repStateRef = useRef(createInitialRepState());
  const faultsMapRef = useRef<Map<string, FaultSummary>>(new Map());
  const timelineRef = useRef<SessionTimelineSample[]>([]);
  const lastSpokenRef = useRef<number>(0);
  const speechUnlockedRef = useRef(false);
  const lastSampleSecRef = useRef<number>(-1);
  const lastVideoTimeRef = useRef<number>(-1);
  const evalRef = useRef<PostureEvaluation>(evaluation);
  evalRef.current = evaluation;

  const { landmarkerRef, status: modelStatus, errorMessage: modelError, initModel } =
    usePoseLandmarker();

  const unlockSpeech = useCallback((force = false) => {
    if (
      (!audioEnabled && !force) ||
      speechUnlockedRef.current ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance('Coach vocal activé');
      utter.lang = 'fr-FR';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
      speechUnlockedRef.current = true;
    } catch {
      // Speech synthesis optional
    }
  }, [audioEnabled]);

  const speakCue = useCallback(
    (text: string, urgent = false) => {
      if (!audioEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      const now = Date.now();
      const cooldown = urgent ? 3200 : 5000;
      if (now - lastSpokenRef.current < cooldown) return;
      lastSpokenRef.current = now;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'fr-FR';
        utter.rate = 1.05;
        window.speechSynthesis.speak(utter);
      } catch {
        // Speech synthesis optional
      }
    },
    [audioEnabled]
  );

  // Sync defaults when switching exercise
  useEffect(() => {
    setTargetDurationSec(exercise.defaultDurationSec);
    setTargetReps(exercise.defaultReps ?? 15);
    repStateRef.current = createInitialRepState();
    faultsMapRef.current.clear();
    timelineRef.current = [];
    lastSampleSecRef.current = -1;
    setElapsedSec(0);
    setGoodReps(0);
    setBadReps(0);
    setGoodTimeSec(0);
    setBadTimeSec(0);
    setRecentEvents([]);
    setIsRunning(false);
  }, [exercise]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current && source === 'camera') {
      videoRef.current.srcObject = null;
    }
  }, [source]);

  const startCameraStream = useCallback(
    async (mode: 'user' | 'environment') => {
      setCameraError(null);
      stopCameraStream();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Caméra non disponible sur ce navigateur. Utilisez Importer vidéo ou Démo interactive.'
        );
        return false;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        await initModel();
        return true;
      } catch {
        setCameraError(
          'Accès caméra refusé ou indisponible. Vous pouvez tester immédiatement avec la Démo interactive ou importer une vidéo.'
        );
        return false;
      }
    },
    [initModel, stopCameraStream]
  );

  const handleSourceChange = async (next: InputSource) => {
    setIsRunning(false);
    setCameraError(null);
    if (next !== 'camera') {
      stopCameraStream();
    }
    setSource(next);
    if (next === 'camera') {
      await startCameraStream(facingMode);
    } else if (next === 'video') {
      await initModel();
    }
  };

  const handleFlipCamera = async () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    if (source === 'camera') {
      await startCameraStream(nextFacing);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === viewportRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    try {
      if (document.fullscreenElement === viewport) {
        await document.exitFullscreen();
      } else if (viewport.requestFullscreen) {
        await viewport.requestFullscreen();
      } else {
        setIsFullscreen((value) => !value);
      }
    } catch {
      // iOS Safari may not expose requestFullscreen for arbitrary elements.
      setIsFullscreen((value) => !value);
    }
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
    }
    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setSource('video');
    setIsRunning(true);
    await initModel();
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
      if (uploadedVideoUrl) {
        URL.revokeObjectURL(uploadedVideoUrl);
      }
    };
  }, [stopCameraStream, uploadedVideoUrl]);

  const recordFaultOccurrence = useCallback(
    (faultKey: string, label: string, unit: 'reps' | 'sec', hint: string) => {
      const existing = faultsMapRef.current.get(faultKey);
      if (existing) {
        existing.occurrences += 1;
      } else {
        faultsMapRef.current.set(faultKey, {
          faultKey,
          label,
          occurrences: 1,
          unit,
          correctionTip: hint,
        });
      }
    },
    []
  );

  // Session 1-second ticker for timers & quality timeline
  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        const currEval = evalRef.current;

        if (currEval.detected) {
          if (currEval.isGood) {
            setGoodTimeSec((t) => t + 1);
          } else {
            setBadTimeSec((t) => t + 1);
            if (exercise.mode === 'timed' && currEval.faultKey && currEval.faultLabel) {
              const matchingCp = exercise.checkpoints[0]?.faultHint ?? currEval.primaryCue;
              recordFaultOccurrence(
                currEval.faultKey,
                currEval.faultLabel,
                'sec',
                matchingCp
              );
            }
          }

          if (next !== lastSampleSecRef.current) {
            lastSampleSecRef.current = next;
            timelineRef.current.push({
              second: next,
              quality: currEval.qualityScore,
              isGood: currEval.isGood,
              primaryAngle: currEval.angles[0]?.value ?? 0,
            });
          }
        }

        if (exercise.mode === 'timed' && next >= targetDurationSec) {
          setIsRunning(false);
          speakCue('Temps écoulé, séance terminée !', true);
        } else if (exercise.mode === 'timed' && next % 60 === 0 && next < targetDurationSec) {
          const remainingMin = Math.round((targetDurationSec - next) / 60);
          speakCue(`Il reste ${remainingMin} minute${remainingMin > 1 ? 's' : ''}`);
        }

        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    exercise.checkpoints,
    exercise.mode,
    isRunning,
    recordFaultOccurrence,
    speakCue,
    targetDurationSec,
  ]);

  // Main CV / Simulation render loop
  useEffect(() => {
    let rafId = 0;
    const startPerf = performance.now();

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const targetW = canvas.clientWidth || 720;
      const targetH = canvas.clientHeight || 540;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (source === 'demo') {
        const simSec = isRunning ? (now - startPerf) / 1000 : 0.4;
        const landmarks = generateSimulatedLandmarks(
          exercise.id,
          simSec,
          simulateFault
        );
        const res = evaluatePosture(exercise.id, landmarks, repStateRef.current);
        setEvaluation(res);

        drawPoseOverlay(ctx, canvas.width, canvas.height, landmarks, res, {
          mirror: false,
          drawStudioGrid: true,
        });

        if (isRunning && res.repEvent) {
          const timeStamp = formatClock(elapsedSec);
          if (res.repEvent.valid) {
            setGoodReps((r) => r + 1);
            setRecentEvents((ev) => [
              {
                id: `${now}-ok`,
                time: timeStamp,
                message: `Répétition validée (${res.repEvent!.peakAngle}°)`,
                ok: true,
              },
              ...ev.slice(0, 7),
            ]);
            speakCue('Bien exécuté');
          } else {
            setBadReps((r) => r + 1);
            const reason = res.repEvent.reason ?? 'Amplitude insuffisante';
            const fKey = res.repEvent.faultKey ?? 'form_error';
            recordFaultOccurrence(
              fKey,
              reason,
              'reps',
              exercise.checkpoints[0]?.faultHint ?? res.primaryCue
            );
            setRecentEvents((ev) => [
              {
                id: `${now}-bad`,
                time: timeStamp,
                message: reason,
                ok: false,
              },
              ...ev.slice(0, 7),
            ]);
            speakCue(res.primaryCue, true);
          }
        } else if (isRunning && !res.isGood && exercise.mode === 'timed') {
          speakCue(res.primaryCue, true);
        }
      } else if (
        (source === 'camera' || source === 'video') &&
        video &&
        video.readyState >= 2
      ) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw mirrored camera for front-facing selfie mode
        const shouldMirror = source === 'camera' && facingMode === 'user';
        ctx.save();
        if (shouldMirror) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        // Cover-fit video inside canvas
        const vRatio = video.videoWidth / (video.videoHeight || 1);
        const cRatio = canvas.width / (canvas.height || 1);
        let drawW = canvas.width;
        let drawH = canvas.height;
        let drawX = 0;
        let drawY = 0;
        if (vRatio > cRatio) {
          drawW = canvas.height * vRatio;
          drawX = (canvas.width - drawW) / 2;
        } else {
          drawH = canvas.width / vRatio;
          drawY = (canvas.height - drawH) / 2;
        }
        ctx.drawImage(video, drawX, drawY, drawW, drawH);
        ctx.restore();

        if (
          landmarkerRef.current &&
          video.currentTime !== lastVideoTimeRef.current
        ) {
          lastVideoTimeRef.current = video.currentTime;
          try {
            const result = landmarkerRef.current.detectForVideo(video, now);
            const landmarks = result.landmarks?.[0];
            if (landmarks) {
              const res = evaluatePosture(
                exercise.id,
                landmarks,
                repStateRef.current
              );
              setEvaluation(res);
              drawPoseOverlay(ctx, canvas.width, canvas.height, landmarks, res, {
                mirror: shouldMirror,
                drawStudioGrid: false,
              });

              if (isRunning && res.repEvent) {
                const timeStamp = formatClock(elapsedSec);
                if (res.repEvent.valid) {
                  setGoodReps((r) => r + 1);
                  setRecentEvents((ev) => [
                    {
                      id: `${now}-ok`,
                      time: timeStamp,
                      message: `Répétition validée (${res.repEvent!.peakAngle}°)`,
                      ok: true,
                    },
                    ...ev.slice(0, 7),
                  ]);
                  speakCue('Bien exécuté');
                } else {
                  setBadReps((r) => r + 1);
                  const reason = res.repEvent.reason ?? 'Posture à corriger';
                  const fKey = res.repEvent.faultKey ?? 'form_error';
                  recordFaultOccurrence(
                    fKey,
                    reason,
                    'reps',
                    exercise.checkpoints[0]?.faultHint ?? res.primaryCue
                  );
                  setRecentEvents((ev) => [
                    {
                      id: `${now}-bad`,
                      time: timeStamp,
                      message: reason,
                      ok: false,
                    },
                    ...ev.slice(0, 7),
                  ]);
                  speakCue(res.primaryCue, true);
                }
              } else if (isRunning && !res.isGood) {
                speakCue(res.primaryCue, true);
              }
            } else {
              setEvaluation((prev) => ({
                ...prev,
                detected: false,
                isGood: false,
                primaryCue: 'Corps non détecté — reculez légèrement devant la caméra',
                angles: [],
              }));
            }
          } catch {
            // Frame skipped cleanly
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    elapsedSec,
    exercise.checkpoints,
    exercise.id,
    exercise.mode,
    facingMode,
    isRunning,
    landmarkerRef,
    recordFaultOccurrence,
    simulateFault,
    source,
    speakCue,
  ]);

  const handleTogglePlay = async () => {
    if (!isRunning) {
      unlockSpeech();
      if (source === 'video' && videoRef.current) {
        await videoRef.current.play().catch(() => undefined);
      }
      setIsRunning(true);
    } else {
      if (source === 'video' && videoRef.current) {
        videoRef.current.pause();
      }
      setIsRunning(false);
    }
  };

  const handleAudioButtonClick = () => {
    if (!audioEnabled) {
      unlockSpeech(true);
    }
    onToggleAudio();
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedSec(0);
    setGoodReps(0);
    setBadReps(0);
    setGoodTimeSec(0);
    setBadTimeSec(0);
    setRecentEvents([]);
    repStateRef.current = createInitialRepState();
    faultsMapRef.current.clear();
    timelineRef.current = [];
    lastSampleSecRef.current = -1;
  };

  const handleSaveAndFinish = () => {
    setIsRunning(false);
    const totalReps = goodReps + badReps;
    const totalTime = goodTimeSec + badTimeSec;
    const qualityPercent =
      exercise.mode === 'reps'
        ? totalReps > 0
          ? Math.round((goodReps / totalReps) * 100)
          : evaluation.qualityScore
        : totalTime > 0
        ? Math.round((goodTimeSec / totalTime) * 100)
        : evaluation.qualityScore;

    const record: WorkoutSessionRecord = {
      id: `session-${Date.now()}`,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      mode: exercise.mode,
      source,
      createdAt: new Date().toISOString(),
      durationSec: Math.max(1, elapsedSec),
      targetDurationSec: exercise.mode === 'timed' ? targetDurationSec : undefined,
      goodReps,
      badReps,
      targetReps: exercise.mode === 'reps' ? targetReps : undefined,
      goodTimeSec,
      badTimeSec,
      qualityPercent,
      faults: Array.from(faultsMapRef.current.values()),
      timeline:
        timelineRef.current.length > 0
          ? [...timelineRef.current]
          : [
              {
                second: Math.max(1, elapsedSec),
                quality: qualityPercent,
                isGood: qualityPercent >= 75,
                primaryAngle: evaluation.angles[0]?.value ?? 90,
              },
            ],
    };

    onSaveSession(record);
    handleReset();
  };

  const totalReps = goodReps + badReps;
  const liveQualityPercent =
    exercise.mode === 'reps'
      ? totalReps > 0
        ? Math.round((goodReps / totalReps) * 100)
        : evaluation.qualityScore
      : goodTimeSec + badTimeSec > 0
      ? Math.round((goodTimeSec / (goodTimeSec + badTimeSec)) * 100)
      : evaluation.qualityScore;

  const remainingTimedSec = Math.max(0, targetDurationSec - elapsedSec);

  return (
    <section className="space-y-6">
      {/* Top Workspace Toolbar: Source Switcher + Exercise Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Séance guidée par vision
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {exercise.name} · {exercise.category} · Orientation {exercise.orientation}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl"
            role="tablist"
            aria-label="Source vidéo"
          >
            <button
              type="button"
              role="tab"
              aria-selected={source === 'demo'}
              onClick={() => handleSourceChange('demo')}
              className={`min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                source === 'demo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Démo interactive
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={source === 'camera'}
              onClick={() => handleSourceChange('camera')}
              className={`min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                source === 'camera'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-4 h-4" />
              Caméra
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={source === 'video'}
              onClick={() => handleSourceChange('video')}
              className={`min-h-[40px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                source === 'video'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Film className="w-4 h-4" />
              Vidéo
            </button>
          </div>
        </div>
      </div>

      {/* Main 12-col Split: Viewfinder (7 cols) + Coaching Control Rail (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Viewport */}
        <div className="lg:col-span-7 space-y-4">
          <div
            ref={viewportRef}
            className={`relative w-full bg-slate-950 overflow-hidden border border-slate-200 shadow-sm ${
              isFullscreen
                ? 'fixed inset-0 z-50 h-[100dvh] w-screen rounded-none border-0'
                : 'aspect-[4/3] rounded-2xl sm:aspect-[16/10]'
            }`}
          >
            {/* Hidden or active video element */}
            <video
              ref={videoRef}
              playsInline
              muted
              loop={source === 'video'}
              src={source === 'video' ? uploadedVideoUrl ?? undefined : undefined}
              className="hidden"
            />

            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              aria-label="Zone d'analyse squelettique en temps réel"
            />

            {/* Top HUD Scrim: Posture State + Audio/Flip Controls */}
            <div className="absolute top-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-b from-slate-950/85 via-slate-950/45 to-transparent flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 max-w-[75%]">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${
                    !evaluation.detected
                      ? 'bg-slate-800/90 text-slate-200 border border-slate-600'
                      : evaluation.isGood
                      ? 'bg-emerald-600/95 text-white'
                      : 'bg-red-600/95 text-white'
                  }`}
                >
                  {evaluation.isGood ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {!evaluation.detected
                      ? 'Hors champ'
                      : evaluation.isGood
                      ? 'Posture juste'
                      : 'À corriger'}
                  </span>
                </span>
                <p className="text-xs sm:text-sm font-medium text-white truncate drop-shadow">
                  {evaluation.primaryCue}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {source === 'camera' && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    aria-label="Changer de caméra avant ou arrière"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-900/75 text-white hover:bg-slate-800 border border-white/15 transition-colors"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>
                )}
                {source === 'camera' && (
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    aria-label={isFullscreen ? 'Quitter le plein écran' : 'Agrandir la caméra en plein écran'}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-900/75 text-white hover:bg-slate-800 border border-white/15 transition-colors"
                  >
                    {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAudioButtonClick}
                  aria-label={audioEnabled ? 'Couper le coach vocal' : 'Activer le coach vocal'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-900/75 text-white hover:bg-slate-800 border border-white/15 transition-colors"
                >
                  {audioEnabled ? (
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-slate-300" />
                  )}
                </button>
              </div>
            </div>

            {/* Video Upload Empty Overlay */}
            {source === 'video' && !uploadedVideoUrl && (
              <div className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center p-6 text-center">
                <Upload className="w-10 h-10 text-blue-400 mb-3" />
                <p className="text-base font-semibold text-white">
                  Importer une vidéo d’entraînement
                </p>
                <p className="text-sm text-slate-300 max-w-sm mt-1 mb-5">
                  Analysez une vidéo filmée avec votre téléphone (MP4, MOV, WebM) pour détecter vos erreurs de posture.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  Choisir un fichier vidéo
                </button>
              </div>
            )}

            {/* Camera Error / Loading Overlay */}
            {source === 'camera' && (cameraError || modelStatus === 'loading' || modelError) && (
              <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center p-6 text-center">
                {modelStatus === 'loading' && !cameraError ? (
                  <>
                    <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-sm font-medium text-white">
                      Chargement du moteur de vision sur votre appareil…
                    </p>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-9 h-9 text-amber-400 mb-3" />
                    <p className="text-sm text-slate-100 max-w-md mb-4">
                      {cameraError ?? modelError}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSourceChange('demo')}
                      className="min-h-[44px] px-4 py-2 bg-white text-slate-900 text-sm font-semibold rounded-xl hover:bg-slate-100 transition-colors"
                    >
                      Passer en Démo interactive
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Bottom HUD Scrim: Primary Telemetry Strip */}
            <div className="absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent">
              <div className="grid grid-cols-3 gap-3 text-white">
                {exercise.mode === 'reps' ? (
                  <div>
                    <div className="text-[11px] text-slate-300">Répétitions justes</div>
                    <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">
                      {goodReps}
                      <span className="text-sm text-slate-400"> / {targetReps}</span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-[11px] text-slate-300">Temps restant</div>
                    <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">
                      {formatClock(remainingTimedSec)}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-[11px] text-slate-300">
                    {exercise.mode === 'reps' ? 'À corriger' : 'Posture juste'}
                  </div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold">
                    {exercise.mode === 'reps' ? (
                      <span className={badReps > 0 ? 'text-red-400' : 'text-slate-100'}>
                        {badReps}
                      </span>
                    ) : (
                      <span className="text-emerald-400">{formatClock(goodTimeSec)}</span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-slate-300">Qualité technique</div>
                  <div
                    className={`font-mono tabular-nums text-xl sm:text-2xl font-semibold ${
                      liveQualityPercent >= 80
                        ? 'text-emerald-400'
                        : liveQualityPercent >= 60
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    {liveQualityPercent}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoFileSelect}
            className="hidden"
          />

          {/* Primary Action Bar — Thumb-friendly height >= 48px */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex-1 min-w-[160px] min-h-[48px] px-5 py-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm whitespace-nowrap"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  Mettre en pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  {elapsedSec > 0 ? 'Reprendre la séance' : 'Démarrer l’analyse'}
                </>
              )}
            </button>

            {source === 'demo' && (
              <button
                type="button"
                onClick={() => setSimulateFault((f) => !f)}
                className={`min-h-[48px] px-4 py-3 text-sm font-medium rounded-xl border transition-colors whitespace-nowrap flex items-center gap-2 ${
                  simulateFault
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {simulateFault ? 'Défaut simulé actif' : 'Simuler un défaut'}
              </button>
            )}

            {source === 'video' && uploadedVideoUrl && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[48px] px-4 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl whitespace-nowrap flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                Changer vidéo
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              aria-label="Réinitialiser la séance"
              className="min-h-[48px] min-w-[48px] px-3.5 py-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl transition-colors flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {(elapsedSec >= 3 || totalReps > 0) && (
              <button
                type="button"
                onClick={handleSaveAndFinish}
                className="min-h-[48px] px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Enregistrer & bilan
              </button>
            )}
          </div>
        </div>

        {/* Right Control & Biomechanical Diagnostics Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
          {/* Exercise & Target Selector */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="exercise-select"
                className="block text-xs font-semibold text-slate-500 mb-2"
              >
                Exercice analysé
              </label>
              <select
                id="exercise-select"
                value={exercise.id}
                onChange={(e) => onSelectExercise(e.target.value as ExerciseId)}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.mode === 'timed' ? 'Chronométré' : 'Répétitions'})
                  </option>
                ))}
              </select>
            </div>

            {exercise.mode === 'timed' ? (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-semibold">Durée objectif</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    Écoulé : {formatClock(elapsedSec)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {DURATION_OPTIONS_SEC.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTargetDurationSec(opt.value)}
                      className={`min-h-[40px] px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        targetDurationSec === opt.value
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span className="font-semibold">Objectif de série</span>
                  <span className="font-mono tabular-nums text-slate-700">
                    Durée : {formatClock(elapsedSec)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {REP_OPTIONS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setTargetReps(count)}
                      className={`min-h-[40px] px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        targetReps === count
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {count} reps
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <hr className="border-slate-100" />

          {/* Live Joint Angles */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Mesures articulaires en direct
            </h2>

            {evaluation.angles.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {evaluation.angles.map((angle) => (
                  <div
                    key={angle.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-800">
                        {angle.label}
                      </div>
                      <div className="text-xs text-slate-500">
                        Cible : {angle.target}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-base font-semibold text-slate-900">
                        {angle.value}°
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          angle.ok ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {angle.ok ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <AlertTriangle className="w-4 h-4" />
                        )}
                        {angle.ok ? 'OK' : 'Écart'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-2">
                {exercise.setupTip}
              </p>
            )}
          </div>

          <hr className="border-slate-100" />

          {/* Live Correction Log */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Journal technique en direct
              </h2>
              {exercise.mode === 'timed' && (
                <span className="font-mono tabular-nums text-xs text-slate-500">
                  {formatClock(badTimeSec)} hors posture
                </span>
              )}
            </div>

            {recentEvents.length > 0 ? (
              <ul className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {recentEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-2 text-xs py-1.5 border-b border-slate-100 last:border-0"
                  >
                    <span className="flex items-center gap-1.5 text-slate-800">
                      {ev.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      )}
                      {ev.message}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {ev.time}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed">
                {exercise.goodCriteria}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
