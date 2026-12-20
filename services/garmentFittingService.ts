import type { UpperBodyLandmarks } from "./poseTrackingService";

export interface SmoothedFitTransform {
  /** Normalized screen-space center X (-1..1 for Three.js ortho/persp mapping) */
  x: number;
  /** Normalized screen-space center Y (-1..1) */
  y: number;
  /** Scale multiplier derived from shoulder width */
  scale: number;
  /** Roll angle in radians from shoulder tilt */
  rollZ: number;
  /** Confidence 0..1 */
  confidence: number;
}

const SMOOTH_ALPHA = 0.28;

export function createInitialFitState(): SmoothedFitTransform {
  return { x: 0, y: -0.05, scale: 1.0, rollZ: 0, confidence: 0 };
}

/**
 * Maps MediaPipe normalized landmarks (0..1) into smoothed 3D overlay coordinates.
 * Mirrors X when using front-facing camera so movement feels natural.
 */
export function computeSmoothedFit(
  prev: SmoothedFitTransform,
  landmarks: UpperBodyLandmarks,
  mirrored: boolean,
  sizeMultiplier: number
): SmoothedFitTransform {
  const ls = landmarks.leftShoulder;
  const rs = landmarks.rightShoulder;
  const lh = landmarks.leftHip;
  const rh = landmarks.rightHip;

  const shoulderMidX = (ls.x + rs.x) * 0.5;
  const shoulderMidY = (ls.y + rs.y) * 0.5;
  const hipMidY = (lh.y + rh.y) * 0.5;

  const torsoCenterY = shoulderMidY * 0.62 + hipMidY * 0.38;
  const nx = mirrored ? -(shoulderMidX - 0.5) * 2 : (shoulderMidX - 0.5) * 2;
  const ny = -(torsoCenterY - 0.5) * 2;

  const dx = rs.x - ls.x;
  const dy = rs.y - ls.y;
  const shoulderSpan = Math.hypot(dx, dy);

  const rawScale = Math.min(2.6, Math.max(0.45, shoulderSpan * 3.8 * sizeMultiplier));
  const rawRoll = mirrored ? Math.atan2(dy, -dx) : Math.atan2(-dy, dx);

  return {
    x: prev.x + (nx - prev.x) * SMOOTH_ALPHA,
    y: prev.y + (ny - prev.y) * SMOOTH_ALPHA,
    scale: prev.scale + (rawScale - prev.scale) * SMOOTH_ALPHA,
    rollZ: prev.rollZ + (rawRoll - prev.rollZ) * SMOOTH_ALPHA,
    confidence: landmarks.confidence,
  };
}
