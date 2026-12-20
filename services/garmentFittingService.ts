import type { UpperBodyLandmarks } from "./poseTrackingService";

export interface SmoothedFitTransform {
  x: number;
  y: number;
  scale: number;
  rollZ: number;
  yawY: number;
  leftArmAngle: number;
  rightArmAngle: number;
  confidence: number;
}

const SMOOTH_ALPHA = 0.28;

export function createInitialFitState(): SmoothedFitTransform {
  return {
    x: 0,
    y: -0.05,
    scale: 1.0,
    rollZ: 0,
    yawY: 0,
    leftArmAngle: 0.42,
    rightArmAngle: -0.42,
    confidence: 0,
  };
}

/**
 * Maps MediaPipe normalized landmarks (0..1) into smoothed 3D overlay coordinates:
 * - Position (X, Y)
 * - Scale from shoulder span
 * - Roll (Z) from shoulder tilt
 * - Yaw (Y) from shoulder Z-depth difference when turning sideways
 * - Left/Right sleeve angles from elbow vectors
 */
export function computeSmoothedFit(
  prev: SmoothedFitTransform,
  landmarks: UpperBodyLandmarks,
  mirrored: boolean,
  sizeMultiplier: number
): SmoothedFitTransform {
  const ls = landmarks.leftShoulder;
  const rs = landmarks.rightShoulder;
  const le = landmarks.leftElbow;
  const re = landmarks.rightElbow;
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
  const dz = (rs.z ?? 0) - (ls.z ?? 0);
  const shoulderSpan = Math.hypot(dx, dy);

  const rawScale = Math.min(2.6, Math.max(0.45, shoulderSpan * 3.8 * sizeMultiplier));
  const rawRoll = mirrored ? Math.atan2(dy, -dx) : Math.atan2(-dy, dx);
  const rawYaw = Math.max(-0.7, Math.min(0.7, Math.atan2(dz, Math.abs(dx) + 0.05) * (mirrored ? -0.85 : 0.85)));

  // Arm angles from shoulder -> elbow
  const lArmDx = (le.x - ls.x) * (mirrored ? -1 : 1);
  const lArmDy = le.y - ls.y;
  const rArmDx = (re.x - rs.x) * (mirrored ? -1 : 1);
  const rArmDy = re.y - rs.y;

  const rawLeftArm = Math.max(0.15, Math.min(1.25, Math.atan2(Math.abs(lArmDx), Math.max(0.05, lArmDy))));
  const rawRightArm = -Math.max(0.15, Math.min(1.25, Math.atan2(Math.abs(rArmDx), Math.max(0.05, rArmDy))));

  return {
    x: prev.x + (nx - prev.x) * SMOOTH_ALPHA,
    y: prev.y + (ny - prev.y) * SMOOTH_ALPHA,
    scale: prev.scale + (rawScale - prev.scale) * SMOOTH_ALPHA,
    rollZ: prev.rollZ + (rawRoll - prev.rollZ) * SMOOTH_ALPHA,
    yawY: prev.yawY + (rawYaw - prev.yawY) * SMOOTH_ALPHA,
    leftArmAngle: prev.leftArmAngle + (rawLeftArm - prev.leftArmAngle) * SMOOTH_ALPHA,
    rightArmAngle: prev.rightArmAngle + (rawRightArm - prev.rightArmAngle) * SMOOTH_ALPHA,
    confidence: landmarks.confidence,
  };
}
