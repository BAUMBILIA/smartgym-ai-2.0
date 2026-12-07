import { LM, SKELETON_CONNECTIONS } from './biomechanics';
import type { PoseLandmark, PostureEvaluation } from '../types/posture';

function isFaultSegment(
  a: number,
  b: number,
  faultSegments: Array<[number, number]>
): boolean {
  return faultSegments.some(
    ([fa, fb]) => (fa === a && fb === b) || (fa === b && fb === a)
  );
}

export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: PoseLandmark[],
  evaluation: PostureEvaluation,
  options: { mirror?: boolean; drawStudioGrid?: boolean } = {}
) {
  const { mirror = false, drawStudioGrid = false } = options;

  if (drawStudioGrid) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    // Subtle calibration floor & reference grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
    ctx.lineWidth = 1;
    const step = Math.max(36, Math.round(width / 12));
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Ground horizon line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.08, height * 0.87);
    ctx.lineTo(width * 0.92, height * 0.87);
    ctx.stroke();
  }

  if (!landmarks || landmarks.length < 29) return;

  const toCanvas = (lm: PoseLandmark) => ({
    x: (mirror ? 1 - lm.x : lm.x) * width,
    y: lm.y * height,
  });

  // Draw head-to-shoulder neck line
  const nose = landmarks[LM.NOSE];
  const lShoulder = landmarks[LM.LEFT_SHOULDER];
  const rShoulder = landmarks[LM.RIGHT_SHOULDER];
  if (nose && lShoulder && rShoulder) {
    const midShoulder = {
      x: (lShoulder.x + rShoulder.x) / 2,
      y: (lShoulder.y + rShoulder.y) / 2,
    };
    const pNose = toCanvas(nose);
    const pMid = toCanvas(midShoulder);
    ctx.strokeStyle = evaluation.isGood ? '#10B981' : '#F59E0B';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pNose.x, pNose.y);
    ctx.lineTo(pMid.x, pMid.y);
    ctx.stroke();

    // Head circle
    ctx.beginPath();
    ctx.arc(pNose.x, pNose.y, Math.max(11, width * 0.022), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = evaluation.isGood ? '#10B981' : '#F59E0B';
    ctx.stroke();
  }

  // Draw skeleton connections
  for (const [idxA, idxB] of SKELETON_CONNECTIONS) {
    const a = landmarks[idxA];
    const b = landmarks[idxB];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue;

    const pA = toCanvas(a);
    const pB = toCanvas(b);
    const faulty = isFaultSegment(idxA, idxB, evaluation.faultSegments);

    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.lineWidth = faulty ? 5 : 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = faulty
      ? '#EF4444'
      : evaluation.isGood
      ? '#10B981'
      : '#34D399';
    ctx.stroke();
  }

  // Draw joint keypoints
  const keyIndices = [
    LM.LEFT_SHOULDER,
    LM.RIGHT_SHOULDER,
    LM.LEFT_ELBOW,
    LM.RIGHT_ELBOW,
    LM.LEFT_WRIST,
    LM.RIGHT_WRIST,
    LM.LEFT_HIP,
    LM.RIGHT_HIP,
    LM.LEFT_KNEE,
    LM.RIGHT_KNEE,
    LM.LEFT_ANKLE,
    LM.RIGHT_ANKLE,
  ];

  for (const idx of keyIndices) {
    const lm = landmarks[idx];
    if (!lm || (lm.visibility ?? 1) < 0.3) continue;
    const p = toCanvas(lm);
    const isFault = evaluation.faultJoints.includes(idx);

    ctx.beginPath();
    ctx.arc(p.x, p.y, isFault ? 7.5 : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = isFault ? '#EF4444' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isFault ? '#FEE2E2' : '#059669';
    ctx.stroke();
  }

  // Draw live angle callouts near tracked joints
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';

  for (const angle of evaluation.angles) {
    const joint = landmarks[angle.jointIndex];
    if (!joint) continue;
    const p = toCanvas(joint);
    const text = `${angle.value}°`;
    const metrics = ctx.measureText(text);
    const boxW = metrics.width + 14;
    const boxH = 22;
    const bx = Math.min(width - boxW - 8, Math.max(8, p.x + 12));
    const by = Math.min(height - boxH - 8, Math.max(8, p.y - 12));

    ctx.fillStyle = angle.ok
      ? 'rgba(6, 78, 59, 0.88)'
      : 'rgba(127, 29, 29, 0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();

    ctx.strokeStyle = angle.ok ? '#34D399' : '#F87171';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(text, bx + 7, by + boxH / 2 + 0.5);
  }
}
