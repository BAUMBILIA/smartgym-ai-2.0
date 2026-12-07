import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatClock } from './LiveCoachView';
import type { FaultSummary, WorkoutSessionRecord } from '../types/posture';

interface StatsDashboardViewProps {
  sessions: WorkoutSessionRecord[];
  onDeleteSession: (id: string) => void;
  onStartNewSession: () => void;
}

function QualityRing({ percent }: { percent: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;
  const strokeColor =
    percent >= 80 ? '#059669' : percent >= 60 ? '#D97706' : '#DC2626';

  return (
    <svg width="64" height="64" viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="6"
      />
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 32 32)"
      />
      <text
        x="32"
        y="36"
        textAnchor="middle"
        className="fill-slate-900 font-mono text-xs font-semibold"
      >
        {percent}%
      </text>
    </svg>
  );
}

export function StatsDashboardView({
  sessions,
  onDeleteSession,
  onStartNewSession,
}: StatsDashboardViewProps) {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    sessions[0]?.id ?? ''
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null,
    [sessions, selectedSessionId]
  );

  const totals = useMemo(() => {
    if (sessions.length === 0) {
      return {
        avgQuality: 0,
        goodReps: 0,
        badReps: 0,
        goodTimeSec: 0,
        badTimeSec: 0,
        topFault: null as FaultSummary | null,
        rankedFaults: [] as FaultSummary[],
        byExercise: [] as Array<{
          exerciseName: string;
          goodScore: number;
          badScore: number;
          sessionsCount: number;
          qualityPercent: number;
        }>,
      };
    }

    let goodReps = 0;
    let badReps = 0;
    let goodTimeSec = 0;
    let badTimeSec = 0;
    let qualitySum = 0;

    const faultAggregate = new Map<string, FaultSummary>();
    const exerciseAgg = new Map<
      string,
      { name: string; qualityTotal: number; count: number }
    >();

    for (const s of sessions) {
      goodReps += s.goodReps;
      badReps += s.badReps;
      goodTimeSec += s.goodTimeSec;
      badTimeSec += s.badTimeSec;
      qualitySum += s.qualityPercent;

      const exEntry = exerciseAgg.get(s.exerciseId);
      if (exEntry) {
        exEntry.qualityTotal += s.qualityPercent;
        exEntry.count += 1;
      } else {
        exerciseAgg.set(s.exerciseId, {
          name: s.exerciseName,
          qualityTotal: s.qualityPercent,
          count: 1,
        });
      }

      for (const f of s.faults) {
        const prev = faultAggregate.get(f.faultKey);
        if (prev) {
          prev.occurrences += f.occurrences;
        } else {
          faultAggregate.set(f.faultKey, { ...f });
        }
      }
    }

    const rankedFaults = Array.from(faultAggregate.values()).sort(
      (a, b) => b.occurrences - a.occurrences
    );

    const byExercise = Array.from(exerciseAgg.values()).map((e) => {
      const avg = Math.round(e.qualityTotal / e.count);
      return {
        exerciseName: e.name,
        goodScore: avg,
        badScore: 100 - avg,
        sessionsCount: e.count,
        qualityPercent: avg,
      };
    });

    return {
      avgQuality: Math.round(qualitySum / sessions.length),
      goodReps,
      badReps,
      goodTimeSec,
      badTimeSec,
      topFault: rankedFaults[0] ?? null,
      rankedFaults,
      byExercise,
    };
  }, [sessions]);

  const handleExportCsv = () => {
    if (sessions.length === 0) return;
    const headers = [
      'Date',
      'Exercice',
      'Mode',
      'Source',
      'Duree(s)',
      'Reps_Valides',
      'Reps_A_Corriger',
      'Temps_Juste(s)',
      'Temps_Mauvais(s)',
      'Qualite(%)',
      'Erreurs',
    ];
    const rows = sessions.map((s) => [
      new Date(s.createdAt).toLocaleString('fr-FR'),
      s.exerciseName,
      s.mode,
      s.source,
      s.durationSec,
      s.goodReps,
      s.badReps,
      s.goodTimeSec,
      s.badTimeSec,
      s.qualityPercent,
      s.faults.map((f) => `${f.label} (${f.occurrences} ${f.unit})`).join(' | '),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `formelab-statistiques-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (sessions.length === 0) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4">
        <TrendingUp className="w-10 h-10 text-slate-400 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          Aucune séance enregistrée pour le moment
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Lancez une séance avec votre caméra, une vidéo ou la démo interactive pour analyser vos répétitions et obtenir votre bilan postural.
        </p>
        <button
          type="button"
          onClick={onStartNewSession}
          className="min-h-[44px] px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          Démarrer une séance
        </button>
      </section>
    );
  }

  // Prepare SVG fatigue/quality curve points for activeSession
  const timeline = activeSession?.timeline ?? [];
  const chartW = 540;
  const chartH = 160;
  const padX = 28;
  const padY = 18;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;

  const polylinePoints = timeline
    .map((pt, i) => {
      const x =
        timeline.length <= 1
          ? padX + plotW / 2
          : padX + (i / (timeline.length - 1)) * plotW;
      const y = padY + (1 - pt.quality / 100) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Statistiques & diagnostic postural
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Suivi détaillé des répétitions validées, du temps en mauvaise posture et des erreurs techniques à corriger.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Exporter CSV
        </button>
      </div>

      {/* Top 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Qualité technique globale
            </div>
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
              {totals.avgQuality}%
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Sur {sessions.length} séance{sessions.length > 1 ? 's' : ''}
            </div>
          </div>
          <QualityRing percent={totals.avgQuality} />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">
            Répétitions : Bien vs Mal
          </div>
          <div className="flex items-baseline gap-2 mt-1 font-mono tabular-nums">
            <span className="text-2xl font-bold text-emerald-700">
              {totals.goodReps}
            </span>
            <span className="text-sm text-slate-400">/</span>
            <span className="text-xl font-bold text-red-600">
              {totals.badReps}
            </span>
          </div>
          <div className="text-xs text-slate-600 mt-1.5">
            {totals.goodReps} valides · {totals.badReps} à corriger
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">
            Temps sous contrôle postural
          </div>
          <div className="flex items-baseline gap-2 mt-1 font-mono tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              {formatClock(totals.goodTimeSec)}
            </span>
            <span className="text-sm text-red-600 font-semibold">
              ({formatClock(totals.badTimeSec)} mal)
            </span>
          </div>
          <div className="text-xs text-slate-600 mt-1.5">
            Temps juste vs hors alignement
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-medium text-slate-500">
            Défaut technique prioritaire
          </div>
          <div className="text-base font-bold text-slate-900 mt-1.5 line-clamp-2">
            {totals.topFault ? totals.topFault.label : 'Aucun défaut majeur'}
          </div>
          <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {totals.topFault
              ? `${totals.topFault.occurrences} ${totals.topFault.unit} détectées`
              : 'Exécution propre'}
          </div>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Ranked Errors & Per-Exercise Breakdown */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Ce qui a été mal exécuté
            </h2>
            {totals.rankedFaults.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {totals.rankedFaults.map((fault) => (
                  <div key={fault.faultKey} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span className="text-sm font-semibold text-slate-900">
                          {fault.label}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-red-700 shrink-0">
                        {fault.occurrences} {fault.unit}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pl-6 leading-relaxed">
                      Correction : {fault.correctionTip}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-emerald-700 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Aucune erreur biomécanique significative enregistrée.
              </div>
            )}
          </div>

          {/* Per-Exercise Quality Bars */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Répartition par exercice
              </h2>
              <div className="text-xs text-slate-500">
                Bien · À corriger
              </div>
            </div>

            <div className="space-y-4">
              {totals.byExercise.map((item) => (
                <div key={item.exerciseName} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-800">
                      {item.exerciseName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {item.goodScore}% juste · {item.badScore}% défaut
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-red-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 transition-all"
                      style={{ width: `${item.goodScore}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Session Timeline Chart & Session History */}
        <div className="lg:col-span-6 space-y-6">
          {activeSession && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Courbe de tenue posturale — {activeSession.exerciseName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {new Date(activeSession.createdAt).toLocaleString('fr-FR', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · Durée {formatClock(activeSession.durationSec)}
                    {activeSession.isBaselineSample ? ' · Séance de référence' : ''}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                  {activeSession.qualityPercent}% juste
                </span>
              </div>

              {/* SVG Chart */}
              <div className="w-full overflow-hidden">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-44 block"
                  role="img"
                  aria-label="Évolution du score postural au cours de la séance"
                >
                  {/* 75% threshold guide line */}
                  <line
                    x1={padX}
                    y1={padY + (1 - 0.75) * plotH}
                    x2={chartW - padX}
                    y2={padY + (1 - 0.75) * plotH}
                    stroke="#CBD5E1"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padX}
                    y={padY + (1 - 0.75) * plotH - 5}
                    className="fill-slate-400 font-mono text-[10px]"
                  >
                    Seuil 75%
                  </text>

                  {/* Horizontal baseline */}
                  <line
                    x1={padX}
                    y1={chartH - padY}
                    x2={chartW - padX}
                    y2={chartH - padY}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />

                  {timeline.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={polylinePoints}
                    />
                  )}

                  {timeline.map((pt, i) => {
                    const x =
                      timeline.length <= 1
                        ? padX + plotW / 2
                        : padX + (i / (timeline.length - 1)) * plotW;
                    const y = padY + (1 - pt.quality / 100) * plotH;
                    return (
                      <g key={i}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4.5"
                          fill={pt.isGood ? '#059669' : '#DC2626'}
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                <span>Début (00:00)</span>
                <span>Points verts = posture juste · Points rouges = défaut détecté</span>
                <span>Fin ({formatClock(activeSession.durationSec)})</span>
              </div>
            </div>
          )}

          {/* Session History List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Historique des séances
            </h2>

            <div className="divide-y divide-slate-100">
              {sessions.map((s) => {
                const isSelected = activeSession?.id === s.id;
                return (
                  <div
                    key={s.id}
                    className={`py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 rounded-lg transition-colors ${
                      isSelected ? 'bg-slate-50 px-2.5 -mx-2.5' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedSessionId(s.id)}
                      className="flex-1 text-left min-h-[44px] py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span>{s.exerciseName}</span>
                        <span className="font-mono tabular-nums text-xs font-medium text-slate-500">
                          · {s.qualityPercent}%
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                        {s.mode === 'reps'
                          ? `${s.goodReps} bien / ${s.badReps} mal`
                          : `${formatClock(s.goodTimeSec)} juste / ${formatClock(s.badTimeSec)} mal`}{' '}
                        · {formatClock(s.durationSec)}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSession(s.id)}
                      aria-label={`Supprimer la séance ${s.exerciseName}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
