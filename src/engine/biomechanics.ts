import type {
  ExerciseId,
  MeasuredAngle,
  PoseLandmark,
  PostureEvaluation,
  RepEngineState,
} from '../types/posture';

// MediaPipe 33-landmark indices
export const LM = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export const SKELETON_CONNECTIONS: Array<[number, number]> = [
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
  [LM.LEFT_ELBOW, LM.LEFT_WRIST],
  [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
  [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
];

export function calculateAngle(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark
): number {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180) / Math.PI);
  if (angle > 180) {
    angle = 360 - angle;
  }
  return Math.round(angle);
}

function pickVisibleSide(landmarks: PoseLandmark[]) {
  const leftVis =
    (landmarks[LM.LEFT_SHOULDER]?.visibility ?? 1) +
    (landmarks[LM.LEFT_HIP]?.visibility ?? 1) +
    (landmarks[LM.LEFT_KNEE]?.visibility ?? 1);
  const rightVis =
    (landmarks[LM.RIGHT_SHOULDER]?.visibility ?? 1) +
    (landmarks[LM.RIGHT_HIP]?.visibility ?? 1) +
    (landmarks[LM.RIGHT_KNEE]?.visibility ?? 1);
  return leftVis >= rightVis ? 'left' : 'right';
}

export function createInitialRepState(): RepEngineState {
  return {
    phase: 'up',
    minAngleInRep: 180,
    maxAngleInRep: 0,
    hadPostureFaultInRep: false,
  };
}

export function evaluatePosture(
  exerciseId: ExerciseId,
  landmarks: PoseLandmark[],
  repState: RepEngineState
): PostureEvaluation {
  if (!landmarks || landmarks.length < 29) {
    return {
      detected: false,
      isGood: false,
      qualityScore: 0,
      primaryCue: 'Placez-vous entièrement dans le cadre de la caméra',
      faultJoints: [],
      faultSegments: [],
      angles: [],
    };
  }

  const side = pickVisibleSide(landmarks);
  const sIdx = side === 'left' ? LM.LEFT_SHOULDER : LM.RIGHT_SHOULDER;
  const eIdx = side === 'left' ? LM.LEFT_ELBOW : LM.RIGHT_ELBOW;
  const wIdx = side === 'left' ? LM.LEFT_WRIST : LM.RIGHT_WRIST;
  const hIdx = side === 'left' ? LM.LEFT_HIP : LM.RIGHT_HIP;
  const kIdx = side === 'left' ? LM.LEFT_KNEE : LM.RIGHT_KNEE;
  const aIdx = side === 'left' ? LM.LEFT_ANKLE : LM.RIGHT_ANKLE;

  const shoulder = landmarks[sIdx];
  const elbow = landmarks[eIdx];
  const wrist = landmarks[wIdx];
  const hip = landmarks[hIdx];
  const knee = landmarks[kIdx];
  const ankle = landmarks[aIdx];

  const angles: MeasuredAngle[] = [];
  const faultJoints: number[] = [];
  const faultSegments: Array<[number, number]> = [];
  let isGood = true;
  let qualityScore = 96;
  let primaryCue = 'Posture juste, continuez ainsi';
  let faultKey: string | undefined;
  let faultLabel: string | undefined;
  let repEvent: PostureEvaluation['repEvent'];

  if (exerciseId === 'pushups') {
    const elbowAngle = calculateAngle(shoulder, elbow, wrist);
    const bodyAlign = calculateAngle(shoulder, hip, ankle);
    const hipAboveLine = hip.y < (shoulder.y + ankle.y) / 2 - 0.055;
    const hipBelowLine = hip.y > (shoulder.y + ankle.y) / 2 + 0.055;

    const alignOk = bodyAlign >= 162 && !hipAboveLine && !hipBelowLine;
    const isBottom = elbowAngle <= 98;

    angles.push(
      {
        id: 'elbow',
        label: 'Flexion coude',
        value: elbowAngle,
        target: '≤ 95° en bas',
        ok: elbowAngle <= 105 || repState.phase === 'up',
        jointIndex: eIdx,
      },
      {
        id: 'align',
        label: 'Alignement tronc',
        value: bodyAlign,
        target: '165° – 180°',
        ok: alignOk,
        jointIndex: hIdx,
      }
    );

    if (!alignOk) {
      isGood = false;
      qualityScore = Math.max(40, bodyAlign - 95);
      faultJoints.push(hIdx);
      faultSegments.push([sIdx, hIdx], [hIdx, aIdx]);
      if (hipBelowLine) {
        primaryCue = 'Bassin affaissé : gainez les abdominaux';
        faultKey = 'pushup_hip_sag';
        faultLabel = 'Bassin affaissé pendant la pompe';
      } else {
        primaryCue = 'Hanches trop hautes : alignez le dos';
        faultKey = 'pushup_hip_high';
        faultLabel = 'Hanches trop relevées';
      }
      repState.hadPostureFaultInRep = true;
      repState.faultReasonInRep = faultLabel;
    }

    // Rep state machine
    if (repState.phase === 'up') {
      if (elbowAngle < 145) {
        repState.phase = 'down';
        repState.minAngleInRep = elbowAngle;
        if (alignOk) {
          repState.hadPostureFaultInRep = false;
          repState.faultReasonInRep = undefined;
        }
      }
    } else {
      repState.minAngleInRep = Math.min(repState.minAngleInRep, elbowAngle);
      if (elbowAngle <= 115 && elbowAngle > 98 && alignOk) {
        primaryCue = 'Descendez encore un peu la poitrine';
      } else if (isBottom && alignOk) {
        primaryCue = 'Amplitude parfaite, poussez fort';
      }
      if (elbowAngle >= 156) {
        const deepEnough = repState.minAngleInRep <= 102;
        const valid = deepEnough && !repState.hadPostureFaultInRep;
        if (!deepEnough) {
          faultJoints.push(eIdx);
          faultSegments.push([sIdx, eIdx], [eIdx, wIdx]);
        }
        repEvent = {
          valid,
          peakAngle: repState.minAngleInRep,
          reason: !deepEnough
            ? `Descente insuffisante (${repState.minAngleInRep}° au lieu de ≤ 95°)`
            : repState.faultReasonInRep,
          faultKey: !deepEnough ? 'pushup_depth' : faultKey ?? 'pushup_hip_sag',
        };
        if (!valid) {
          isGood = false;
          qualityScore = 58;
          primaryCue = !deepEnough
            ? 'Répétition trop courte : descendez à 90°'
            : 'Répétition à corriger : stabilisez le bassin';
        }
        repState.phase = 'up';
        repState.minAngleInRep = 180;
        repState.hadPostureFaultInRep = false;
        repState.faultReasonInRep = undefined;
      }
    }
  } else if (exerciseId === 'squats') {
    const kneeAngle = calculateAngle(hip, knee, ankle);
    const torsoVertical = Math.round(
      Math.abs(
        (Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x) * 180) / Math.PI
      )
    );
    // When upright, shoulder->hip angle from horizontal is around 80-95°; leaning forward drops below 50°
    const torsoOk = torsoVertical >= 48;

    angles.push(
      {
        id: 'knee',
        label: 'Flexion genou',
        value: kneeAngle,
        target: '≤ 95° en bas',
        ok: kneeAngle <= 105 || repState.phase === 'up',
        jointIndex: kIdx,
      },
      {
        id: 'torso',
        label: 'Redressement buste',
        value: torsoVertical,
        target: '≥ 50°',
        ok: torsoOk,
        jointIndex: sIdx,
      }
    );

    if (!torsoOk) {
      isGood = false;
      qualityScore = 56;
      primaryCue = 'Redressez le buste, regardez devant vous';
      faultKey = 'squat_torso_lean';
      faultLabel = 'Buste trop penché en avant';
      faultJoints.push(sIdx, hIdx);
      faultSegments.push([sIdx, hIdx]);
      repState.hadPostureFaultInRep = true;
      repState.faultReasonInRep = faultLabel;
    }

    if (repState.phase === 'up') {
      if (kneeAngle < 148) {
        repState.phase = 'down';
        repState.minAngleInRep = kneeAngle;
        if (torsoOk) {
          repState.hadPostureFaultInRep = false;
          repState.faultReasonInRep = undefined;
        }
      }
    } else {
      repState.minAngleInRep = Math.min(repState.minAngleInRep, kneeAngle);
      if (kneeAngle <= 100 && torsoOk) {
        primaryCue = 'Bonne profondeur, remontez sur les talons';
      } else if (kneeAngle < 128 && kneeAngle > 100 && torsoOk) {
        primaryCue = 'Descendez encore pour casser la parallèle';
      }
      if (kneeAngle >= 158) {
        const deepEnough = repState.minAngleInRep <= 104;
        const valid = deepEnough && !repState.hadPostureFaultInRep;
        repEvent = {
          valid,
          peakAngle: repState.minAngleInRep,
          reason: !deepEnough
            ? `Squat partiel (${repState.minAngleInRep}° au genou)`
            : repState.faultReasonInRep,
          faultKey: !deepEnough ? 'squat_depth' : 'squat_torso_lean',
        };
        if (!valid) {
          isGood = false;
          qualityScore = 60;
          primaryCue = !deepEnough
            ? 'Squat trop haut : descendez les hanches'
            : 'Redressez le dos sur la descente';
        }
        repState.phase = 'up';
        repState.minAngleInRep = 180;
        repState.hadPostureFaultInRep = false;
        repState.faultReasonInRep = undefined;
      }
    }
  } else if (exerciseId === 'plank') {
    const bodyAlign = calculateAngle(shoulder, hip, ankle);
    const shoulderStack = calculateAngle(elbow, shoulder, hip);
    const hipBelowLine = hip.y > (shoulder.y + ankle.y) / 2 + 0.05;
    const hipAboveLine = hip.y < (shoulder.y + ankle.y) / 2 - 0.05;

    const alignOk = bodyAlign >= 164 && !hipBelowLine && !hipAboveLine;
    const stackOk = shoulderStack >= 68 && shoulderStack <= 112;

    angles.push(
      {
        id: 'plank_align',
        label: 'Alignement corps',
        value: bodyAlign,
        target: '166° – 180°',
        ok: alignOk,
        jointIndex: hIdx,
      },
      {
        id: 'shoulder_stack',
        label: 'Angle épaule',
        value: shoulderStack,
        target: '75° – 105°',
        ok: stackOk,
        jointIndex: sIdx,
      }
    );

    if (!alignOk) {
      isGood = false;
      qualityScore = Math.max(38, bodyAlign - 95);
      faultJoints.push(hIdx);
      faultSegments.push([sIdx, hIdx], [hIdx, aIdx]);
      if (hipBelowLine) {
        primaryCue = 'Dos creusé : contractez abdos et fessiers';
        faultKey = 'plank_hip_sag';
        faultLabel = 'Relâchement lombaire (hanches basses)';
      } else {
        primaryCue = 'Abaissez les fesses dans l’alignement';
        faultKey = 'plank_hip_high';
        faultLabel = 'Hanches trop hautes';
      }
    } else if (!stackOk) {
      isGood = false;
      qualityScore = 72;
      faultJoints.push(sIdx);
      faultSegments.push([eIdx, sIdx], [sIdx, hIdx]);
      primaryCue = 'Replacez les épaules juste au-dessus des coudes';
      faultKey = 'plank_shoulder';
      faultLabel = 'Épaules décalées des appuis';
    } else {
      qualityScore = Math.min(99, Math.round(92 + (bodyAlign - 165) * 0.4));
      primaryCue = 'Gainage solide, respiration régulière';
    }
  } else if (exerciseId === 'lunges') {
    const leftKnee = calculateAngle(
      landmarks[LM.LEFT_HIP],
      landmarks[LM.LEFT_KNEE],
      landmarks[LM.LEFT_ANKLE]
    );
    const rightKnee = calculateAngle(
      landmarks[LM.RIGHT_HIP],
      landmarks[LM.RIGHT_KNEE],
      landmarks[LM.RIGHT_ANKLE]
    );
    const activeKnee = Math.min(leftKnee, rightKnee);
    const activeJoint =
      leftKnee <= rightKnee ? LM.LEFT_KNEE : LM.RIGHT_KNEE;
    const torsoVertical = Math.round(
      Math.abs(
        (Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x) * 180) / Math.PI
      )
    );
    const torsoOk = torsoVertical >= 68;

    angles.push(
      {
        id: 'lunge_knee',
        label: 'Flexion genou',
        value: activeKnee,
        target: '80° – 105°',
        ok: activeKnee <= 108 || repState.phase === 'up',
        jointIndex: activeJoint,
      },
      {
        id: 'lunge_torso',
        label: 'Buste vertical',
        value: torsoVertical,
        target: '≥ 70°',
        ok: torsoOk,
        jointIndex: sIdx,
      }
    );

    if (!torsoOk) {
      isGood = false;
      qualityScore = 62;
      primaryCue = 'Gardez le buste vertical pendant la fente';
      faultKey = 'lunge_torso';
      faultLabel = 'Buste penché vers l’avant';
      faultJoints.push(sIdx, hIdx);
      faultSegments.push([sIdx, hIdx]);
      repState.hadPostureFaultInRep = true;
      repState.faultReasonInRep = faultLabel;
    }

    if (repState.phase === 'up') {
      if (activeKnee < 145) {
        repState.phase = 'down';
        repState.minAngleInRep = activeKnee;
      }
    } else {
      repState.minAngleInRep = Math.min(repState.minAngleInRep, activeKnee);
      if (activeKnee <= 105 && torsoOk) {
        primaryCue = 'Fente propre à 90°, poussez sur la jambe avant';
      }
      if (activeKnee >= 156) {
        const deepEnough = repState.minAngleInRep <= 108;
        const valid = deepEnough && !repState.hadPostureFaultInRep;
        repEvent = {
          valid,
          peakAngle: repState.minAngleInRep,
          reason: !deepEnough
            ? `Fente peu profonde (${repState.minAngleInRep}°)`
            : repState.faultReasonInRep,
          faultKey: !deepEnough ? 'lunge_depth' : 'lunge_torso',
        };
        if (!valid) {
          isGood = false;
          qualityScore = 62;
          primaryCue = !deepEnough
            ? 'Fléchissez davantage le genou arrière vers le sol'
            : 'Redressez le buste sur la fente';
        }
        repState.phase = 'up';
        repState.minAngleInRep = 180;
        repState.hadPostureFaultInRep = false;
        repState.faultReasonInRep = undefined;
      }
    }
  } else if (exerciseId === 'shoulder_press') {
    const leftElbow = calculateAngle(
      landmarks[LM.LEFT_SHOULDER],
      landmarks[LM.LEFT_ELBOW],
      landmarks[LM.LEFT_WRIST]
    );
    const rightElbow = calculateAngle(
      landmarks[LM.RIGHT_SHOULDER],
      landmarks[LM.RIGHT_ELBOW],
      landmarks[LM.RIGHT_WRIST]
    );
    const avgElbow = Math.round((leftElbow + rightElbow) / 2);
    const diff = Math.abs(leftElbow - rightElbow);
    const symOk = diff <= 16;

    angles.push(
      {
        id: 'press_ext',
        label: 'Extension bras',
        value: avgElbow,
        target: '≥ 158° en haut',
        ok: avgElbow >= 155 || repState.phase === 'up',
        jointIndex: LM.LEFT_ELBOW,
      },
      {
        id: 'press_sym',
        label: 'Écart symétrie',
        value: diff,
        target: '≤ 15°',
        ok: symOk,
        jointIndex: LM.RIGHT_ELBOW,
      }
    );

    if (!symOk) {
      isGood = false;
      qualityScore = 64;
      primaryCue = 'Montez les deux bras à la même hauteur';
      faultKey = 'press_asymmetry';
      faultLabel = 'Asymétrie gauche / droite';
      faultJoints.push(LM.LEFT_ELBOW, LM.RIGHT_ELBOW);
      faultSegments.push(
        [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
        [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW]
      );
      repState.hadPostureFaultInRep = true;
      repState.faultReasonInRep = faultLabel;
    }

    if (repState.phase === 'up') {
      // Starting at bottom (~85-100°), pushing UP increases angle
      if (avgElbow > 125) {
        repState.phase = 'down';
        repState.maxAngleInRep = avgElbow;
      }
    } else {
      repState.maxAngleInRep = Math.max(repState.maxAngleInRep, avgElbow);
      if (avgElbow < 105) {
        const fullExt = repState.maxAngleInRep >= 156;
        const valid = fullExt && !repState.hadPostureFaultInRep;
        repEvent = {
          valid,
          peakAngle: repState.maxAngleInRep,
          reason: !fullExt
            ? `Extension incomplète en haut (${repState.maxAngleInRep}°)`
            : repState.faultReasonInRep,
          faultKey: !fullExt ? 'press_lockout' : 'press_asymmetry',
        };
        if (!valid) {
          isGood = false;
          qualityScore = 64;
          primaryCue = !fullExt
            ? 'Tendez davantage les bras au-dessus de la tête'
            : 'Corrigez l’asymétrie des bras';
        }
        repState.phase = 'up';
        repState.maxAngleInRep = 0;
        repState.hadPostureFaultInRep = false;
        repState.faultReasonInRep = undefined;
      }
    }
  } else if (exerciseId === 'glute_bridge') {
    const hipAngle = calculateAngle(shoulder, hip, knee);
    const kneeAngle = calculateAngle(hip, knee, ankle);
    const kneeOk = kneeAngle >= 68 && kneeAngle <= 112;

    angles.push(
      {
        id: 'bridge_hip',
        label: 'Extension hanche',
        value: hipAngle,
        target: '≥ 166° en haut',
        ok: hipAngle >= 162 || repState.phase === 'up',
        jointIndex: hIdx,
      },
      {
        id: 'bridge_knee',
        label: 'Angle genou',
        value: kneeAngle,
        target: '75° – 105°',
        ok: kneeOk,
        jointIndex: kIdx,
      }
    );

    if (!kneeOk) {
      isGood = false;
      qualityScore = 70;
      primaryCue = 'Rapprochez les talons pour placer les genoux à 90°';
      faultKey = 'bridge_foot_pos';
      faultLabel = 'Talons trop éloignés';
      faultJoints.push(kIdx);
      faultSegments.push([kIdx, aIdx]);
    }

    if (repState.phase === 'up') {
      if (hipAngle > 142) {
        repState.phase = 'down';
        repState.maxAngleInRep = hipAngle;
      }
    } else {
      repState.maxAngleInRep = Math.max(repState.maxAngleInRep, hipAngle);
      if (hipAngle < 128) {
        const fullHip = repState.maxAngleInRep >= 164;
        const valid = fullHip && kneeOk;
        repEvent = {
          valid,
          peakAngle: repState.maxAngleInRep,
          reason: !fullHip
            ? `Bassin pas assez monté (${repState.maxAngleInRep}°)`
            : 'Placement des pieds à ajuster',
          faultKey: !fullHip ? 'bridge_height' : 'bridge_foot_pos',
        };
        if (!valid) {
          isGood = false;
          qualityScore = 64;
          primaryCue = 'Montez davantage le bassin en serrant les fessiers';
        }
        repState.phase = 'up';
        repState.maxAngleInRep = 0;
      }
    }
  } else if (exerciseId === 'wall_sit') {
    const kneeAngle = calculateAngle(hip, knee, ankle);
    const torsoVertical = Math.round(
      Math.abs(
        (Math.atan2(shoulder.y - hip.y, shoulder.x - hip.x) * 180) / Math.PI
      )
    );
    const kneeOk = kneeAngle >= 80 && kneeAngle <= 105;
    const torsoOk = torsoVertical >= 74;

    angles.push(
      {
        id: 'wallsit_knee',
        label: 'Angle genou',
        value: kneeAngle,
        target: '85° – 100°',
        ok: kneeOk,
        jointIndex: kIdx,
      },
      {
        id: 'wallsit_back',
        label: 'Dos vertical',
        value: torsoVertical,
        target: '≥ 78°',
        ok: torsoOk,
        jointIndex: sIdx,
      }
    );

    if (!kneeOk) {
      isGood = false;
      qualityScore = 58;
      faultJoints.push(kIdx);
      faultSegments.push([hIdx, kIdx], [kIdx, aIdx]);
      primaryCue =
        kneeAngle > 105
          ? 'Descendez les hanches au niveau des genoux (90°)'
          : 'Remontez légèrement pour rester autour de 90°';
      faultKey = 'wallsit_angle';
      faultLabel = 'Angle des genoux hors zone (90°)';
    } else if (!torsoOk) {
      isGood = false;
      qualityScore = 70;
      faultJoints.push(sIdx);
      faultSegments.push([sIdx, hIdx]);
      primaryCue = 'Plaquez bien les omoplates et le bas du dos au mur';
      faultKey = 'wallsit_back';
      faultLabel = 'Buste décollé vers l’avant';
    } else {
      qualityScore = 96;
      primaryCue = 'Chaise à 90° parfaite, tenez bon';
    }
  } else if (exerciseId === 'warrior_two') {
    const leftArm = calculateAngle(
      landmarks[LM.RIGHT_SHOULDER],
      landmarks[LM.LEFT_SHOULDER],
      landmarks[LM.LEFT_WRIST]
    );
    const rightArm = calculateAngle(
      landmarks[LM.LEFT_SHOULDER],
      landmarks[LM.RIGHT_SHOULDER],
      landmarks[LM.RIGHT_WRIST]
    );
    const leftKnee = calculateAngle(
      landmarks[LM.LEFT_HIP],
      landmarks[LM.LEFT_KNEE],
      landmarks[LM.LEFT_ANKLE]
    );
    const rightKnee = calculateAngle(
      landmarks[LM.RIGHT_HIP],
      landmarks[LM.RIGHT_KNEE],
      landmarks[LM.RIGHT_ANKLE]
    );
    const frontKnee = Math.min(leftKnee, rightKnee);
    const armsOk = leftArm >= 162 && rightArm >= 162;
    const kneeOk = frontKnee >= 85 && frontKnee <= 125;

    angles.push(
      {
        id: 'warrior_arms',
        label: 'Ligne des bras',
        value: Math.round((leftArm + rightArm) / 2),
        target: '165° – 180°',
        ok: armsOk,
        jointIndex: LM.LEFT_SHOULDER,
      },
      {
        id: 'warrior_knee',
        label: 'Genou avant',
        value: frontKnee,
        target: '90° – 120°',
        ok: kneeOk,
        jointIndex: leftKnee <= rightKnee ? LM.LEFT_KNEE : LM.RIGHT_KNEE,
      }
    );

    if (!armsOk) {
      isGood = false;
      qualityScore = 66;
      faultJoints.push(LM.LEFT_WRIST, LM.RIGHT_WRIST);
      faultSegments.push(
        [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
        [LM.LEFT_ELBOW, LM.LEFT_WRIST],
        [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
        [LM.RIGHT_ELBOW, LM.RIGHT_WRIST]
      );
      primaryCue = 'Alignez vos deux bras à hauteur d’épaules';
      faultKey = 'warrior_arms';
      faultLabel = 'Bras relâchés sous l’horizontale';
    } else if (!kneeOk) {
      isGood = false;
      qualityScore = 68;
      faultJoints.push(leftKnee <= rightKnee ? LM.LEFT_KNEE : LM.RIGHT_KNEE);
      primaryCue = 'Fléchissez davantage le genou avant';
      faultKey = 'warrior_knee';
      faultLabel = 'Flexion de jambe insuffisante';
    } else {
      qualityScore = 95;
      primaryCue = 'Alignement Guerrier II maîtrisé';
    }
  }

  return {
    detected: true,
    isGood,
    qualityScore,
    primaryCue,
    faultKey,
    faultLabel,
    faultJoints,
    faultSegments,
    angles,
    repEvent,
  };
}

/**
 * Generates anatomically consistent 33-landmark frames for Interactive Demo mode.
 * Because these coordinates pass through the exact same `evaluatePosture` function,
 * toggling `simulateFault` visibly alters the skeleton geometry and triggers real angle faults.
 */
export function generateSimulatedLandmarks(
  exerciseId: ExerciseId,
  elapsedSec: number,
  simulateFault: boolean
): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 1,
  }));

  const setMirrorPair = (
    lIdx: number,
    rIdx: number,
    x: number,
    y: number,
    dx = 0.02
  ) => {
    pts[lIdx] = { x: x - dx, y, z: 0, visibility: 1 };
    pts[rIdx] = { x: x + dx, y, z: 0, visibility: 1 };
  };

  if (exerciseId === 'pushups') {
    // Profile pushup facing left
    const cycle = (Math.sin(elapsedSec * 2.2 - Math.PI / 2) + 1) / 2; // 0 (top) -> 1 (bottom)
    const depthScale = simulateFault ? 0.42 : 1.0;
    const dip = cycle * 0.17 * depthScale;
    const hipSag = simulateFault ? 0.075 : 0;

    const ankleX = 0.78;
    const ankleY = 0.76;
    const wristX = 0.25;
    const wristY = 0.77;

    const shoulderX = 0.27;
    const shoulderY = 0.49 + dip;
    const elbowX = 0.28 + cycle * 0.045;
    const elbowY = 0.63 + dip * 0.65;
    const hipX = 0.53;
    const hipY = 0.625 + dip * 0.5 + hipSag;
    const kneeX = 0.66;
    const kneeY = 0.695 + dip * 0.25 + hipSag * 0.45;

    pts[LM.NOSE] = { x: shoulderX - 0.06, y: shoulderY - 0.04, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.015);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, elbowX, elbowY, 0.015);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, wristX, wristY, 0.015);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.015);
    setMirrorPair(LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.015);
    setMirrorPair(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, ankleX, ankleY, 0.015);
  } else if (exerciseId === 'squats') {
    const cycle = (Math.sin(elapsedSec * 2.0 - Math.PI / 2) + 1) / 2;
    const depth = cycle * (simulateFault ? 0.45 : 1.0);
    const hipY = 0.47 + depth * 0.19;
    const hipX = 0.52 + depth * 0.07;
    const leanX = simulateFault ? -0.13 * depth : -0.05 * depth;
    const shoulderX = 0.5 + leanX;
    const shoulderY = 0.24 + depth * 0.21;
    const kneeX = 0.43 - depth * 0.04;
    const kneeY = 0.64 + depth * 0.03;

    pts[LM.NOSE] = { x: shoulderX - 0.02, y: shoulderY - 0.07, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.02);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, shoulderX - 0.06, shoulderY + 0.11, 0.02);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, shoulderX - 0.14, shoulderY + 0.06, 0.02);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, hipX, hipY, 0.02);
    setMirrorPair(LM.LEFT_KNEE, LM.RIGHT_KNEE, kneeX, kneeY, 0.02);
    setMirrorPair(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, 0.49, 0.84, 0.02);
  } else if (exerciseId === 'plank') {
    const breathe = Math.sin(elapsedSec * 1.5) * 0.005;
    const hipSag = simulateFault ? 0.085 : 0;
    const shoulderY = 0.57 + breathe;
    const hipY = 0.655 + breathe + hipSag;
    const ankleY = 0.74;

    pts[LM.NOSE] = { x: 0.21, y: shoulderY - 0.04, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, 0.27, shoulderY, 0.015);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, 0.26, 0.74, 0.015);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, 0.18, 0.75, 0.015);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, 0.53, hipY, 0.015);
    setMirrorPair(LM.LEFT_KNEE, LM.RIGHT_KNEE, 0.66, 0.70 + hipSag * 0.4, 0.015);
    setMirrorPair(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, 0.79, ankleY, 0.015);
  } else if (exerciseId === 'lunges') {
    const cycle = (Math.sin(elapsedSec * 1.8 - Math.PI / 2) + 1) / 2;
    const depth = cycle * (simulateFault ? 0.42 : 1.0);
    const hipY = 0.47 + depth * 0.17;
    const shoulderX = simulateFault ? 0.42 - depth * 0.08 : 0.49;
    const shoulderY = 0.22 + depth * 0.17;

    pts[LM.NOSE] = { x: shoulderX, y: shoulderY - 0.07, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, shoulderY, 0.02);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, shoulderX + 0.01, shoulderY + 0.13, 0.02);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, shoulderX - 0.02, shoulderY + 0.22, 0.02);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, 0.5, hipY, 0.02);
    pts[LM.LEFT_KNEE] = { x: 0.36, y: 0.63 + depth * 0.04, visibility: 1 };
    pts[LM.LEFT_ANKLE] = { x: 0.35, y: 0.84, visibility: 1 };
    pts[LM.RIGHT_KNEE] = { x: 0.58, y: 0.65 + depth * 0.12, visibility: 1 };
    pts[LM.RIGHT_ANKLE] = { x: 0.69, y: 0.83, visibility: 1 };
  } else if (exerciseId === 'shoulder_press') {
    const cycle = (Math.sin(elapsedSec * 2.1 - Math.PI / 2) + 1) / 2;
    const liftL = cycle * (simulateFault ? 0.5 : 1.0);
    const liftR = cycle * (simulateFault ? 0.85 : 1.0);

    pts[LM.NOSE] = { x: 0.5, y: 0.24, visibility: 1 };
    pts[LM.LEFT_SHOULDER] = { x: 0.42, y: 0.34, visibility: 1 };
    pts[LM.RIGHT_SHOULDER] = { x: 0.58, y: 0.34, visibility: 1 };
    pts[LM.LEFT_ELBOW] = {
      x: 0.34 + liftL * 0.05,
      y: 0.36 - liftL * 0.11,
      visibility: 1,
    };
    pts[LM.RIGHT_ELBOW] = {
      x: 0.66 - liftR * 0.05,
      y: 0.36 - liftR * 0.11,
      visibility: 1,
    };
    pts[LM.LEFT_WRIST] = {
      x: 0.34 + liftL * 0.06,
      y: 0.24 - liftL * 0.13,
      visibility: 1,
    };
    pts[LM.RIGHT_WRIST] = {
      x: 0.66 - liftR * 0.06,
      y: 0.24 - liftR * 0.13,
      visibility: 1,
    };
    pts[LM.LEFT_HIP] = { x: 0.44, y: 0.58, visibility: 1 };
    pts[LM.RIGHT_HIP] = { x: 0.56, y: 0.58, visibility: 1 };
    pts[LM.LEFT_KNEE] = { x: 0.44, y: 0.74, visibility: 1 };
    pts[LM.RIGHT_KNEE] = { x: 0.56, y: 0.74, visibility: 1 };
    pts[LM.LEFT_ANKLE] = { x: 0.44, y: 0.89, visibility: 1 };
    pts[LM.RIGHT_ANKLE] = { x: 0.56, y: 0.89, visibility: 1 };
  } else if (exerciseId === 'glute_bridge') {
    const cycle = (Math.sin(elapsedSec * 2.0 - Math.PI / 2) + 1) / 2;
    const lift = cycle * (simulateFault ? 0.4 : 1.0);
    const hipY = 0.76 - lift * 0.15;

    pts[LM.NOSE] = { x: 0.2, y: 0.72, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, 0.29, 0.74, 0.015);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, 0.38, 0.76, 0.015);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, 0.48, 0.77, 0.015);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, 0.47, hipY, 0.015);
    setMirrorPair(LM.LEFT_KNEE, LM.RIGHT_KNEE, 0.63, 0.56, 0.015);
    setMirrorPair(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, 0.67, 0.77, 0.015);
  } else if (exerciseId === 'wall_sit') {
    const breathe = Math.sin(elapsedSec * 1.4) * 0.005;
    const highHip = simulateFault ? -0.1 : 0;
    const hipY = 0.63 + highHip + breathe;
    const shoulderX = simulateFault ? 0.39 : 0.33;

    pts[LM.NOSE] = { x: shoulderX + 0.02, y: 0.28 + highHip, visibility: 1 };
    setMirrorPair(LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER, shoulderX, 0.36 + highHip, 0.015);
    setMirrorPair(LM.LEFT_ELBOW, LM.RIGHT_ELBOW, 0.36, 0.49 + highHip, 0.015);
    setMirrorPair(LM.LEFT_WRIST, LM.RIGHT_WRIST, 0.44, 0.56 + highHip, 0.015);
    setMirrorPair(LM.LEFT_HIP, LM.RIGHT_HIP, 0.34, hipY, 0.015);
    setMirrorPair(LM.LEFT_KNEE, LM.RIGHT_KNEE, 0.57, 0.64, 0.015);
    setMirrorPair(LM.LEFT_ANKLE, LM.RIGHT_ANKLE, 0.58, 0.85, 0.015);
  } else {
    // warrior_two
    const breathe = Math.sin(elapsedSec * 1.2) * 0.005;
    const armDrop = simulateFault ? 0.11 : 0;

    pts[LM.NOSE] = { x: 0.5, y: 0.24 + breathe, visibility: 1 };
    pts[LM.LEFT_SHOULDER] = { x: 0.44, y: 0.34 + breathe, visibility: 1 };
    pts[LM.RIGHT_SHOULDER] = { x: 0.56, y: 0.34 + breathe, visibility: 1 };
    pts[LM.LEFT_ELBOW] = { x: 0.33, y: 0.34 + armDrop * 0.5, visibility: 1 };
    pts[LM.RIGHT_ELBOW] = { x: 0.67, y: 0.34 + armDrop * 0.5, visibility: 1 };
    pts[LM.LEFT_WRIST] = { x: 0.22, y: 0.34 + armDrop, visibility: 1 };
    pts[LM.RIGHT_WRIST] = { x: 0.78, y: 0.34 + armDrop, visibility: 1 };
    pts[LM.LEFT_HIP] = { x: 0.45, y: 0.56, visibility: 1 };
    pts[LM.RIGHT_HIP] = { x: 0.55, y: 0.56, visibility: 1 };
    pts[LM.LEFT_KNEE] = { x: 0.32, y: 0.68, visibility: 1 };
    pts[LM.LEFT_ANKLE] = { x: 0.31, y: 0.87, visibility: 1 };
    pts[LM.RIGHT_KNEE] = { x: 0.62, y: 0.71, visibility: 1 };
    pts[LM.RIGHT_ANKLE] = { x: 0.71, y: 0.87, visibility: 1 };
  }

  return pts;
}
