import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const MEDIAPIPE_WASM_PATH = `${import.meta.env.BASE_URL}mediapipe-wasm`;

export function usePoseLandmarker() {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const [status, setStatus] = useState<ModelStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initModel = useCallback(async () => {
    if (landmarkerRef.current) {
      setStatus('ready');
      return landmarkerRef.current;
    }

    setStatus('loading');
    setErrorMessage(null);

    try {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);
      const instance = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      landmarkerRef.current = instance;
      setStatus('ready');
      return instance;
    } catch {
      // Retry on CPU delegate if GPU delegate fails on older mobile browsers
      try {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);
        const instance = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        landmarkerRef.current = instance;
        setStatus('ready');
        return instance;
      } catch (err) {
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? 'Impossible de charger le modèle de vision (vérifiez votre connexion).'
            : 'Erreur lors du chargement du modèle de vision.'
        );
        return null;
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  return {
    landmarkerRef,
    status,
    errorMessage,
    initModel,
  };
}
