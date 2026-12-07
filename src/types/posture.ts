export type ExerciseId =
  | 'pushups'
  | 'squats'
  | 'plank'
  | 'lunges'
  | 'shoulder_press'
  | 'glute_bridge'
  | 'wall_sit'
  | 'warrior_two';

export type TrackingMode = 'reps' | 'timed';

export type ExerciseCategory =
  | 'Haut du corps'
  | 'Bas du corps'
  | 'Gainage & Mobilité';

export type CameraOrientation = 'Profil' | 'Face' | 'Profil ou 3/4';

export interface BiomechanicalCheckpoint {
  id: string;
  label: string;
  targetText: string;
  faultHint: string;
}

export interface ExerciseDefinition {
  id: ExerciseId;
  name: string;
  subtitle: string;
  category: ExerciseCategory;
  mode: TrackingMode;
  difficulty: 'Accessible' | 'Intermédiaire' | 'Avancé';
  orientation: CameraOrientation;
  defaultReps?: number;
  defaultDurationSec: number; // e.g., 300s (5 min) for timed exercises
  muscles: string;
  setupTip: string;
  checkpoints: BiomechanicalCheckpoint[];
  goodCriteria: string;
  badCriteria: string;
}

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface MeasuredAngle {
  id: string;
  label: string;
  value: number;
  target: string;
  ok: boolean;
  jointIndex: number;
}

export interface RepEngineState {
  phase: 'up' | 'down';
  minAngleInRep: number;
  maxAngleInRep: number;
  hadPostureFaultInRep: boolean;
  faultReasonInRep?: string;
}

export interface PostureEvaluation {
  detected: boolean;
  isGood: boolean;
  qualityScore: number; // 0 - 100
  primaryCue: string;
  faultKey?: string;
  faultLabel?: string;
  faultJoints: number[];
  faultSegments: Array<[number, number]>;
  angles: MeasuredAngle[];
  repEvent?: {
    valid: boolean;
    reason?: string;
    faultKey?: string;
    peakAngle: number;
  };
}

export interface FaultSummary {
  faultKey: string;
  label: string;
  occurrences: number; // reps or seconds
  unit: 'reps' | 'sec';
  correctionTip: string;
}

export interface SessionTimelineSample {
  second: number;
  quality: number;
  isGood: boolean;
  primaryAngle: number;
}

export interface WorkoutSessionRecord {
  id: string;
  exerciseId: ExerciseId;
  exerciseName: string;
  mode: TrackingMode;
  source: 'camera' | 'video' | 'demo';
  createdAt: string; // ISO string
  durationSec: number;
  targetDurationSec?: number;
  goodReps: number;
  badReps: number;
  targetReps?: number;
  goodTimeSec: number;
  badTimeSec: number;
  qualityPercent: number;
  faults: FaultSummary[];
  timeline: SessionTimelineSample[];
  isBaselineSample?: boolean;
}
