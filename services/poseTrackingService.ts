import { FilesetResolver, PoseLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";

export interface UpperBodyLandmarks {
  leftShoulder: NormalizedLandmark;
  rightShoulder: NormalizedLandmark;
  leftElbow: NormalizedLandmark;
  rightElbow: NormalizedLandmark;
  leftHip: NormalizedLandmark;
  rightHip: NormalizedLandmark;
  confidence: number;
}

let landmarkerInstance: PoseLandmarker | null = null;
let initPromise: Promise<PoseLandmarker> | null = null;

/**
 * Lazily loads MediaPipe PoseLandmarker only when Live Fit is started.
 * Runs 100% locally in the browser via WebAssembly/GPU.
 */
export async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (landmarkerInstance) return landmarkerInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
    );
    const landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
    landmarkerInstance = landmarker;
    return landmarker;
  })();

  return initPromise;
}

export function extractUpperBody(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): UpperBodyLandmarks | null {
  if (video.readyState < 2 || video.videoWidth === 0) return null;

  const result = landmarker.detectForVideo(video, timestampMs);
  const pose = result.landmarks?.[0];
  if (!pose || pose.length < 25) return null;

  const leftShoulder = pose[11];
  const rightShoulder = pose[12];
  const leftElbow = pose[13];
  const rightElbow = pose[14];
  const leftHip = pose[23];
  const rightHip = pose[24];

  const vis = [
    leftShoulder.visibility ?? 0.5,
    rightShoulder.visibility ?? 0.5,
    leftHip.visibility ?? 0.4,
    rightHip.visibility ?? 0.4,
  ];
  const confidence = vis.reduce((a, b) => a + b, 0) / vis.length;

  return {
    leftShoulder,
    rightShoulder,
    leftElbow,
    rightElbow,
    leftHip,
    rightHip,
    confidence,
  };
}
