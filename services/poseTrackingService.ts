import {
  FilesetResolver,
  HandLandmarker,
  ImageSegmenter,
  PoseLandmarker,
  type Landmark,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

export interface BodyLandmarks {
  nose: NormalizedLandmark;
  leftShoulder: NormalizedLandmark;
  rightShoulder: NormalizedLandmark;
  leftElbow: NormalizedLandmark;
  rightElbow: NormalizedLandmark;
  leftWrist: NormalizedLandmark;
  rightWrist: NormalizedLandmark;
  leftHip: NormalizedLandmark;
  rightHip: NormalizedLandmark;
  leftKnee: NormalizedLandmark;
  rightKnee: NormalizedLandmark;
  leftAnkle: NormalizedLandmark;
  rightAnkle: NormalizedLandmark;
  worldLandmarks?: Landmark[];
  confidence: number;
}

let landmarkerInstance: PoseLandmarker | null = null;
let handLandmarkerInstance: HandLandmarker | null = null;
let segmenterInstance: ImageSegmenter | null = null;
let segmenterMulticlassFlag = false;
let activeDelegate: "GPU" | "CPU" = "GPU";
let initPromise: Promise<{
  landmarker: PoseLandmarker;
  handLandmarker: HandLandmarker | null;
  segmenter: ImageSegmenter | null;
  segmenterIsMulticlass: boolean;
  delegate: "GPU" | "CPU";
}> | null = null;

let imageLandmarkerInstance: PoseLandmarker | null = null;
let imageSegmenterInstance: ImageSegmenter | null = null;
let imageSegmenterMulticlass = false;
let imageInitPromise: Promise<{
  landmarker: PoseLandmarker;
  segmenter: ImageSegmenter | null;
  segmenterIsMulticlass: boolean;
}> | null = null;

const WASM_URL = "/mediapipe/wasm";
const POSE_FULL_MODEL_URL = "/mediapipe/models/pose_landmarker_full.task";
const POSE_LITE_MODEL_URL = "/mediapipe/models/pose_landmarker_lite.task";
const HAND_MODEL_URL = "/mediapipe/models/hand_landmarker.task";
const MULTICLASS_SEGMENTER_URL = "/mediapipe/models/selfie_multiclass_256x256.tflite";
const SEGMENTER_MODEL_URL = "/mediapipe/models/selfie_segmenter.tflite";

/**
 * Lazily loads MediaPipe PoseLandmarker Full (with Lite + GPU->CPU fallback),
 * HandLandmarker, and Multiclass ImageSegmenter (hair/skin/face/clothes/bg)
 * for local browser-only AR compositing.
 */
export async function initBodyTracking(): Promise<{
  landmarker: PoseLandmarker;
  handLandmarker: HandLandmarker | null;
  segmenter: ImageSegmenter | null;
  segmenterIsMulticlass: boolean;
  delegate: "GPU" | "CPU";
}> {
  if (landmarkerInstance) {
    return {
      landmarker: landmarkerInstance,
      handLandmarker: handLandmarkerInstance,
      segmenter: segmenterInstance,
      segmenterIsMulticlass: segmenterMulticlassFlag,
      delegate: activeDelegate,
    };
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      let delegate: "GPU" | "CPU" = "GPU";
      let landmarker: PoseLandmarker | null = null;

      for (const modelUrl of [POSE_FULL_MODEL_URL, POSE_LITE_MODEL_URL]) {
        try {
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: modelUrl, delegate: "GPU" },
            runningMode: "VIDEO",
            numPoses: 1,
            minPoseDetectionConfidence: 0.45,
            minPosePresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });
          delegate = "GPU";
          break;
        } catch {
          try {
            landmarker = await PoseLandmarker.createFromOptions(vision, {
              baseOptions: { modelAssetPath: modelUrl, delegate: "CPU" },
              runningMode: "VIDEO",
              numPoses: 1,
              minPoseDetectionConfidence: 0.45,
              minPosePresenceConfidence: 0.45,
              minTrackingConfidence: 0.45,
            });
            delegate = "CPU";
            break;
          } catch {
            // Try next model fallback
          }
        }
      }
      if (!landmarker) {
        throw new Error("Unable to load PoseLandmarker Full or Lite model.");
      }

      let segmenter: ImageSegmenter | null = null;
      let isMulticlass = false;
      try {
        segmenter = await ImageSegmenter.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MULTICLASS_SEGMENTER_URL, delegate },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: false,
        });
        isMulticlass = true;
      } catch {
        try {
          segmenter = await ImageSegmenter.createFromOptions(vision, {
            baseOptions: { modelAssetPath: SEGMENTER_MODEL_URL, delegate },
            runningMode: "VIDEO",
            outputCategoryMask: true,
            outputConfidenceMasks: false,
          });
        } catch {
          segmenter = null;
        }
      }

      let handLandmarker: HandLandmarker | null = null;
      try {
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.45,
          minHandPresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
      } catch {
        handLandmarker = null;
      }

      landmarkerInstance = landmarker;
      handLandmarkerInstance = handLandmarker;
      segmenterInstance = segmenter;
      segmenterMulticlassFlag = isMulticlass;
      activeDelegate = delegate;
      return {
        landmarker,
        handLandmarker,
        segmenter,
        segmenterIsMulticlass: isMulticlass,
        delegate,
      };
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

/**
 * IMAGE-mode PoseLandmarker + Multiclass ImageSegmenter for instant local fitting
 * on a single visitor-uploaded photo.
 */
export async function initImageBodyTracking(): Promise<{
  landmarker: PoseLandmarker;
  segmenter: ImageSegmenter | null;
  segmenterIsMulticlass: boolean;
}> {
  if (imageLandmarkerInstance) {
    return {
      landmarker: imageLandmarkerInstance,
      segmenter: imageSegmenterInstance,
      segmenterIsMulticlass: imageSegmenterMulticlass,
    };
  }
  if (imageInitPromise) return imageInitPromise;

  imageInitPromise = (async () => {
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      let landmarker: PoseLandmarker;
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: POSE_FULL_MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          numPoses: 1,
          minPoseDetectionConfidence: 0.35,
          minPosePresenceConfidence: 0.35,
        });
      } catch {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: POSE_LITE_MODEL_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          numPoses: 1,
          minPoseDetectionConfidence: 0.35,
          minPosePresenceConfidence: 0.35,
        });
      }

      let segmenter: ImageSegmenter | null = null;
      let isMulticlass = false;
      try {
        segmenter = await ImageSegmenter.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MULTICLASS_SEGMENTER_URL, delegate: "CPU" },
          runningMode: "IMAGE",
          outputCategoryMask: true,
          outputConfidenceMasks: false,
        });
        isMulticlass = true;
      } catch {
        segmenter = null;
      }

      imageLandmarkerInstance = landmarker;
      imageSegmenterInstance = segmenter;
      imageSegmenterMulticlass = isMulticlass;
      return { landmarker, segmenter, segmenterIsMulticlass: isMulticlass };
    } catch (err) {
      imageInitPromise = null;
      throw err;
    }
  })();

  return imageInitPromise;
}

export function extractBodyLandmarks(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): BodyLandmarks | null {
  if (video.readyState < 2 || video.videoWidth === 0) return null;

  const result = landmarker.detectForVideo(video, timestampMs);
  const pose = result.landmarks?.[0];
  if (!pose || pose.length < 29) return null;

  const lsVis = pose[11].visibility ?? 0.6;
  const rsVis = pose[12].visibility ?? 0.6;
  const confidence = (lsVis + rsVis) * 0.5;

  return {
    nose: pose[0],
    leftShoulder: pose[11],
    rightShoulder: pose[12],
    leftElbow: pose[13],
    rightElbow: pose[14],
    leftWrist: pose[15],
    rightWrist: pose[16],
    leftHip: pose[23],
    rightHip: pose[24],
    leftKnee: pose[25],
    rightKnee: pose[26],
    leftAnkle: pose[27],
    rightAnkle: pose[28],
    worldLandmarks: result.worldLandmarks?.[0],
    confidence,
  };
}

export function extractHandLandmarks(
  handLandmarker: HandLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): NormalizedLandmark[][] {
  const result = handLandmarker.detectForVideo(video, timestampMs);
  return result.landmarks ?? [];
}

export function extractBodyLandmarksFromImage(
  landmarker: PoseLandmarker,
  image: HTMLImageElement | HTMLCanvasElement
): BodyLandmarks | null {
  const result = landmarker.detect(image);
  const pose = result.landmarks?.[0];
  if (!pose || pose.length < 29) return null;

  const lsVis = pose[11].visibility ?? 0.6;
  const rsVis = pose[12].visibility ?? 0.6;
  const confidence = (lsVis + rsVis) * 0.5;

  return {
    nose: pose[0],
    leftShoulder: pose[11],
    rightShoulder: pose[12],
    leftElbow: pose[13],
    rightElbow: pose[14],
    leftWrist: pose[15],
    rightWrist: pose[16],
    leftHip: pose[23],
    rightHip: pose[24],
    leftKnee: pose[25],
    rightKnee: pose[26],
    leftAnkle: pose[27],
    rightAnkle: pose[28],
    worldLandmarks: result.worldLandmarks?.[0],
    confidence,
  };
}
