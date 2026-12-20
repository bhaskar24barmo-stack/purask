import type { BodyLandmarks } from "@/services/poseTrackingService";
import type { TryOnRegion } from "@/services/tryOnProvider";

const garmentSpriteCache = new Map<string, HTMLCanvasElement>();

/**
 * Loads a product's front/flat-lay image and strips uniform dark/neutral
 * studio background pixels into a transparent offscreen canvas sprite.
 */
export async function loadTransparentGarmentSprite(
  imageUrl: string
): Promise<HTMLCanvasElement> {
  const cached = garmentSpriteCache.get(imageUrl);
  if (cached) return cached;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    if (imageUrl.startsWith("http")) {
      el.crossOrigin = "anonymous";
    }
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to load ${imageUrl}`));
    el.src = imageUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 400;
  canvas.height = img.naturalHeight || 500;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  try {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = data.data;
    const bgR = px[0];
    const bgG = px[1];
    const bgB = px[2];

    for (let i = 0; i < px.length; i += 4) {
      const dr = px[i] - bgR;
      const dg = px[i + 1] - bgG;
      const db = px[i + 2] - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < 28) {
        px[i + 3] = 0;
      } else if (dist < 48) {
        px[i + 3] = Math.round(((dist - 28) / 20) * 255);
      }
    }
    ctx.putImageData(data, 0, 0);
  } catch {
    // If tainted canvas, keep original image intact rather than failing
  }

  garmentSpriteCache.set(imageUrl, canvas);
  return canvas;
}

export interface SmoothedPoseBox {
  cx: number;
  cy: number;
  width: number;
  height: number;
  angle: number;
}

/**
 * Fallback/initial draw before Pose landmarks lock in so the selected
 * garment is ALWAYS visible over the live camera feed.
 */
export function drawGarmentCentered(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  region: TryOnRegion,
  canvasW: number,
  canvasH: number,
  scaleAdjust: number,
  offsetXNorm = 0,
  offsetYNorm = 0
) {
  const aspect = sprite.width / Math.max(1, sprite.height);
  const targetW = canvasW * 0.44 * scaleAdjust;
  const targetH = targetW / Math.max(0.4, aspect);
  const cx = canvasW * (0.5 + offsetXNorm);
  const cy =
    canvasH * ((region === "lower-body" ? 0.68 : 0.48) + offsetYNorm);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
  ctx.restore();
}

export function drawGarmentOnBody(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  landmarks: BodyLandmarks,
  region: TryOnRegion,
  canvasW: number,
  canvasH: number,
  mirrored: boolean,
  scaleAdjust: number,
  prevBox: SmoothedPoseBox | null
): SmoothedPoseBox {
  const mapX = (nx: number) => (mirrored ? 1 - nx : nx) * canvasW;
  const mapY = (ny: number) => ny * canvasH;

  let targetCx = canvasW * 0.5;
  let targetCy = canvasH * 0.5;
  let targetW = canvasW * 0.45;
  let targetH = canvasH * 0.45;
  let targetAngle = 0;

  if (region === "lower-body") {
    const lhX = mapX(landmarks.leftHip.x);
    const lhY = mapY(landmarks.leftHip.y);
    const rhX = mapX(landmarks.rightHip.x);
    const rhY = mapY(landmarks.rightHip.y);
    const laY = mapY(landmarks.leftAnkle.y);
    const raY = mapY(landmarks.rightAnkle.y);

    const hipSpan = Math.hypot(rhX - lhX, rhY - lhY);
    const legLen = Math.max(
      hipSpan * 1.8,
      ((laY + raY) * 0.5 - (lhY + rhY) * 0.5) * 1.08
    );
    targetCx = (lhX + rhX) * 0.5;
    targetCy = (lhY + rhY) * 0.5 + legLen * 0.45;
    targetW = hipSpan * 2.1 * scaleAdjust;
    targetH = legLen * scaleAdjust;
    targetAngle = Math.atan2(rhY - lhY, rhX - lhX);
  } else {
    const lsX = mapX(landmarks.leftShoulder.x);
    const lsY = mapY(landmarks.leftShoulder.y);
    const rsX = mapX(landmarks.rightShoulder.x);
    const rsY = mapY(landmarks.rightShoulder.y);
    const lhY = mapY(landmarks.leftHip.y);
    const rhY = mapY(landmarks.rightHip.y);

    const shoulderSpan = Math.hypot(rsX - lsX, rsY - lsY);
    const torsoH = Math.max(
      shoulderSpan * 1.25,
      ((lhY + rhY) * 0.5 - (lsY + rsY) * 0.5) * 1.28
    );

    targetCx = (lsX + rsX) * 0.5;
    targetCy = (lsY + rsY) * 0.5 + torsoH * 0.42;
    targetW = shoulderSpan * 2.05 * scaleAdjust;
    targetH = torsoH * 1.22 * scaleAdjust;
    const dx = rsX - lsX;
    const dy = rsY - lsY;
    targetAngle = Math.atan2(dy, dx);
    if (dx < 0) targetAngle += Math.PI;
  }

  const alpha = 0.32;
  const box: SmoothedPoseBox = prevBox
    ? {
        cx: prevBox.cx + (targetCx - prevBox.cx) * alpha,
        cy: prevBox.cy + (targetCy - prevBox.cy) * alpha,
        width: prevBox.width + (targetW - prevBox.width) * alpha,
        height: prevBox.height + (targetH - prevBox.height) * alpha,
        angle: prevBox.angle + (targetAngle - prevBox.angle) * alpha,
      }
    : {
        cx: targetCx,
        cy: targetCy,
        width: targetW,
        height: targetH,
        angle: targetAngle,
      };

  ctx.save();
  ctx.translate(box.cx, box.cy);
  ctx.rotate(box.angle);
  ctx.drawImage(sprite, -box.width * 0.5, -box.height * 0.5, box.width, box.height);
  ctx.restore();

  return box;
}
