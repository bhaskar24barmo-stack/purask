import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import type { BodyLandmarks } from "@/services/poseTrackingService";
import type { TryOnRegion } from "@/services/tryOnProvider";

const garmentSpriteCache = new Map<string, HTMLCanvasElement>();

/**
 * Loads a product's front/flat-lay image and removes the studio backdrop
 * using multi-corner color sampling with soft edge feathering.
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
    const w = canvas.width;
    const h = canvas.height;

    // If PNG already has native transparent corners, preserve it without re-keying
    const hasNativeAlpha =
      px[3] < 245 && px[((w - 1) * 4) + 3] < 245;

    if (!hasNativeAlpha) {
      // Edge-connected flood-fill backdrop removal so dark interior garment pixels are preserved
      const bgR = px[0];
      const bgG = px[1];
      const bgB = px[2];
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const pushIfBg = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        const i = p * 4;
        const dr = px[i] - bgR;
        const dg = px[i + 1] - bgG;
        const db = px[i + 2] - bgB;
        if (dr * dr + dg * dg + db * db < 38 * 38) {
          visited[p] = 1;
          queue[tail++] = p;
        }
      };

      for (let x = 0; x < w; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfBg(0, y);
        pushIfBg(w - 1, y);
      }

      while (head < tail) {
        const p = queue[head++];
        px[p * 4 + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;
        pushIfBg(x + 1, y);
        pushIfBg(x - 1, y);
        pushIfBg(x, y + 1);
        pushIfBg(x, y - 1);
      }
      ctx.putImageData(data, 0, 0);
    }
  } catch {
    // Keep intact if canvas cannot be read
  }

  garmentSpriteCache.set(imageUrl, canvas);
  return canvas;
}

export interface SmoothedBodyQuad {
  topCx: number;
  topCy: number;
  topW: number;
  botCx: number;
  botCy: number;
  botW: number;
  angle: number;
}

/**
 * Fallback centered draw before Pose landmarks lock in.
 */
/**
 * Layer 4 Occlusion: Composites actual live camera pixels of raised/crossing hands
 * and forearms in front of the virtual garment using MediaPipe HandLandmarker + Pose depth.
 */
export function drawForegroundHandsAndArms(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  pose: BodyLandmarks,
  hands: NormalizedLandmark[][],
  canvasW: number,
  canvasH: number,
  mirrored: boolean,
  maskCanvas?: HTMLCanvasElement | null
): void {
  const mapX = (nx: number) => (mirrored ? 1 - nx : nx) * canvasW;
  const mapY = (ny: number) => ny * canvasH;

  const shoulderMidX = (mapX(pose.leftShoulder.x) + mapX(pose.rightShoulder.x)) * 0.5;
  const shoulderMidY = (mapY(pose.leftShoulder.y) + mapY(pose.rightShoulder.y)) * 0.5;
  const shoulderSpan = Math.hypot(
    mapX(pose.rightShoulder.x) - mapX(pose.leftShoulder.x),
    mapY(pose.rightShoulder.y) - mapY(pose.leftShoulder.y)
  );
  const shoulderMidZ = ((pose.leftShoulder.z ?? 0) + (pose.rightShoulder.z ?? 0)) * 0.5;
  const leftArmInFront = (pose.leftWrist.z ?? 0) < shoulderMidZ + 0.02;
  const rightArmInFront = (pose.rightWrist.z ?? 0) < shoulderMidZ + 0.02;

  const fgMask = document.createElement("canvas");
  fgMask.width = canvasW;
  fgMask.height = canvasH;
  const mctx = fgMask.getContext("2d");
  if (!mctx) return;

  mctx.fillStyle = "#ffffff";
  mctx.strokeStyle = "#ffffff";
  mctx.lineCap = "round";
  mctx.lineJoin = "round";

  // 1. Protect Head & Neck above collarbone so clothing always stays behind head/neck
  const noseX = mapX(pose.nose.x);
  const noseY = mapY(pose.nose.y);
  const headR = Math.max(24, shoulderSpan * 0.34);
  mctx.beginPath();
  mctx.ellipse(noseX, noseY - headR * 0.1, headR * 0.85, headR * 1.15, 0, 0, Math.PI * 2);
  mctx.fill();
  // Neck bridge down to collarbone
  mctx.lineWidth = headR * 0.85;
  mctx.beginPath();
  mctx.moveTo(noseX, noseY + headR * 0.4);
  mctx.lineTo(shoulderMidX, shoulderMidY - shoulderSpan * 0.06);
  mctx.stroke();

  const armWidth = Math.max(18, shoulderSpan * 0.2);

  // 2. Forearm capsules when wrists/arms are beside or in front of torso
  if (leftArmInFront) {
    mctx.lineWidth = armWidth;
    mctx.beginPath();
    mctx.moveTo(mapX(pose.leftElbow.x), mapY(pose.leftElbow.y));
    mctx.lineTo(mapX(pose.leftWrist.x), mapY(pose.leftWrist.y));
    mctx.stroke();
  }
  if (rightArmInFront) {
    mctx.lineWidth = armWidth;
    mctx.beginPath();
    mctx.moveTo(mapX(pose.rightElbow.x), mapY(pose.rightElbow.y));
    mctx.lineTo(mapX(pose.rightWrist.x), mapY(pose.rightWrist.y));
    mctx.stroke();
  }

  // 3. HandLandmarker 21-point hand hulls
  for (const hand of hands) {
    if (hand.length < 21) continue;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const pt of hand) {
      const px = mapX(pt.x);
      const py = mapY(pt.y);
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const pad = Math.max(12, Math.hypot(maxX - minX, maxY - minY) * 0.14);
    mctx.beginPath();
    mctx.ellipse(
      (minX + maxX) * 0.5,
      (minY + maxY) * 0.5,
      (maxX - minX) * 0.5 + pad,
      (maxY - minY) * 0.5 + pad,
      0,
      0,
      Math.PI * 2
    );
    mctx.fill();
  }

  // Intersect with person segmentation mask if available so background never bleeds through
  if (maskCanvas) {
    mctx.globalCompositeOperation = "source-in";
    mctx.drawImage(maskCanvas, 0, 0, canvasW, canvasH);
    mctx.globalCompositeOperation = "source-over";
  }

  // Composite real live camera pixels for head, neck, arms, and hands over Layer 3 garment
  const fgLayer = document.createElement("canvas");
  fgLayer.width = canvasW;
  fgLayer.height = canvasH;
  const fctx = fgLayer.getContext("2d");
  if (!fctx) return;

  fctx.drawImage(fgMask, 0, 0);
  fctx.globalCompositeOperation = "source-in";
  if (mirrored) {
    fctx.translate(canvasW, 0);
    fctx.scale(-1, 1);
  }
  fctx.drawImage(video, 0, 0, canvasW, canvasH);

  ctx.drawImage(fgLayer, 0, 0);
}

export function drawBodySkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: BodyLandmarks,
  canvasW: number,
  canvasH: number,
  mirrored: boolean
): void {
  const mapX = (nx: number) => (mirrored ? 1 - nx : nx) * canvasW;
  const mapY = (ny: number) => ny * canvasH;

  const pairs: Array<[typeof landmarks.leftShoulder, typeof landmarks.rightShoulder]> = [
    [landmarks.leftShoulder, landmarks.rightShoulder],
    [landmarks.leftShoulder, landmarks.leftElbow],
    [landmarks.leftElbow, landmarks.leftWrist],
    [landmarks.rightShoulder, landmarks.rightElbow],
    [landmarks.rightElbow, landmarks.rightWrist],
    [landmarks.leftShoulder, landmarks.leftHip],
    [landmarks.rightShoulder, landmarks.rightHip],
    [landmarks.leftHip, landmarks.rightHip],
    [landmarks.leftHip, landmarks.leftKnee],
    [landmarks.leftKnee, landmarks.leftAnkle],
    [landmarks.rightHip, landmarks.rightKnee],
    [landmarks.rightKnee, landmarks.rightAnkle],
  ];

  ctx.save();
  ctx.strokeStyle = "rgba(241, 240, 236, 0.82)";
  ctx.lineWidth = 2.5;
  for (const [a, b] of pairs) {
    ctx.beginPath();
    ctx.moveTo(mapX(a.x), mapY(a.y));
    ctx.lineTo(mapX(b.x), mapY(b.y));
    ctx.stroke();
  }

  const joints = [
    landmarks.leftShoulder,
    landmarks.rightShoulder,
    landmarks.leftElbow,
    landmarks.rightElbow,
    landmarks.leftWrist,
    landmarks.rightWrist,
    landmarks.leftHip,
    landmarks.rightHip,
    landmarks.leftKnee,
    landmarks.rightKnee,
    landmarks.leftAnkle,
    landmarks.rightAnkle,
  ];
  ctx.fillStyle = "#791e29";
  for (const j of joints) {
    ctx.beginPath();
    ctx.arc(mapX(j.x), mapY(j.y), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGarmentCentered(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  region: TryOnRegion,
  canvasW: number,
  canvasH: number,
  scaleAdjust: number
) {
  const aspect = sprite.width / Math.max(1, sprite.height);
  const targetW = canvasW * 0.44 * scaleAdjust;
  const targetH = targetW / Math.max(0.4, aspect);
  const cx = canvasW * 0.5;
  const cy = canvasH * (region === "lower-body" ? 0.68 : 0.48);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
  ctx.restore();
}

/**
 * Warps the garment sprite in horizontal mesh strips from shoulder-line to hip-line
 * (or hip-line to ankle-line) so it conforms to body taper, torso length, and tilt.
 */
export function drawGarmentWarpedOnBody(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  landmarks: BodyLandmarks,
  region: TryOnRegion,
  canvasW: number,
  canvasH: number,
  mirrored: boolean,
  scaleAdjust: number,
  prevQuad: SmoothedBodyQuad | null,
  maskCanvas?: HTMLCanvasElement | null
): SmoothedBodyQuad {
  const mapX = (nx: number) => (mirrored ? 1 - nx : nx) * canvasW;
  const mapY = (ny: number) => ny * canvasH;

  let targetTopCx = canvasW * 0.5;
  let targetTopCy = canvasH * 0.35;
  let targetTopW = canvasW * 0.42;
  let targetBotCx = canvasW * 0.5;
  let targetBotCy = canvasH * 0.68;
  let targetBotW = canvasW * 0.36;
  let targetAngle = 0;

  if (region === "lower-body") {
    const lhX = mapX(landmarks.leftHip.x);
    const lhY = mapY(landmarks.leftHip.y);
    const rhX = mapX(landmarks.rightHip.x);
    const rhY = mapY(landmarks.rightHip.y);
    const laX = mapX(landmarks.leftAnkle.x);
    const laY = mapY(landmarks.leftAnkle.y);
    const raX = mapX(landmarks.rightAnkle.x);
    const raY = mapY(landmarks.rightAnkle.y);

    const hipSpan = Math.hypot(rhX - lhX, rhY - lhY);
    const ankleSpan = Math.max(hipSpan * 0.9, Math.hypot(raX - laX, raY - laY));

    targetTopCx = (lhX + rhX) * 0.5;
    targetTopCy = (lhY + rhY) * 0.5 - hipSpan * 0.1;
    targetTopW = hipSpan * 1.95 * scaleAdjust;

    targetBotCx = (laX + raX) * 0.5;
    targetBotCy = Math.max(targetTopCy + hipSpan * 1.5, (laY + raY) * 0.5);
    targetBotW = ankleSpan * 1.75 * scaleAdjust;

    const dx = rhX - lhX;
    const dy = rhY - lhY;
    targetAngle = Math.atan2(dy, dx);
    if (dx < 0) targetAngle += Math.PI;
  } else if (region === "full-body") {
    const lsX = mapX(landmarks.leftShoulder.x);
    const lsY = mapY(landmarks.leftShoulder.y);
    const rsX = mapX(landmarks.rightShoulder.x);
    const rsY = mapY(landmarks.rightShoulder.y);
    const shoulderSpan = Math.hypot(rsX - lsX, rsY - lsY);
    const shoulderMidX = (lsX + rsX) * 0.5;
    const shoulderMidY = (lsY + rsY) * 0.5;

    const hipsVisible =
      (landmarks.leftHip.visibility ?? 0) > 0.35 &&
      (landmarks.rightHip.visibility ?? 0) > 0.35;
    const lhX = hipsVisible ? mapX(landmarks.leftHip.x) : shoulderMidX - shoulderSpan * 0.44;
    const lhY = hipsVisible ? mapY(landmarks.leftHip.y) : shoulderMidY + shoulderSpan * 1.42;
    const rhX = hipsVisible ? mapX(landmarks.rightHip.x) : shoulderMidX + shoulderSpan * 0.44;
    const rhY = hipsVisible ? mapY(landmarks.rightHip.y) : shoulderMidY + shoulderSpan * 1.42;

    const yawZ = (landmarks.rightShoulder.z ?? 0) - (landmarks.leftShoulder.z ?? 0);
    const yawScale = Math.max(0.65, Math.min(1.0, Math.cos(yawZ * 2.1)));
    const hipSpan = Math.max(shoulderSpan * 0.78, Math.hypot(rhX - lhX, rhY - lhY));
    const hipMidY = (lhY + rhY) * 0.5;
    const torsoH = Math.max(shoulderSpan * 1.25, hipMidY - shoulderMidY);

    const lkVis = landmarks.leftKnee.visibility ?? 0;
    const rkVis = landmarks.rightKnee.visibility ?? 0;
    const kneesVisible = lkVis > 0.4 && rkVis > 0.4;
    const kneeMidX = (mapX(landmarks.leftKnee.x) + mapX(landmarks.rightKnee.x)) * 0.5;
    const kneeMidY = (mapY(landmarks.leftKnee.y) + mapY(landmarks.rightKnee.y)) * 0.5;

    targetTopCx = shoulderMidX;
    targetTopCy = shoulderMidY - shoulderSpan * 0.06;
    targetTopW = shoulderSpan * 1.85 * yawScale * scaleAdjust;

    const hemY = kneesVisible
      ? Math.max(hipMidY + torsoH * 0.65, kneeMidY + torsoH * 0.35)
      : hipMidY + torsoH * 1.12;
    targetBotCx = kneesVisible ? kneeMidX : (lhX + rhX) * 0.5;
    targetBotCy = targetTopCy + (hemY - targetTopCy) * scaleAdjust;
    targetBotW = Math.max(targetTopW * 1.18, hipSpan * 2.35 * yawScale * scaleAdjust);

    const dx = rsX - lsX;
    const dy = rsY - lsY;
    targetAngle = Math.atan2(dy, dx);
    if (dx < 0) targetAngle += Math.PI;
  } else {
    const lsX = mapX(landmarks.leftShoulder.x);
    const lsY = mapY(landmarks.leftShoulder.y);
    const rsX = mapX(landmarks.rightShoulder.x);
    const rsY = mapY(landmarks.rightShoulder.y);
    const lhX = mapX(landmarks.leftHip.x);
    const lhY = mapY(landmarks.leftHip.y);
    const rhX = mapX(landmarks.rightHip.x);
    const rhY = mapY(landmarks.rightHip.y);

    const shoulderSpan = Math.hypot(rsX - lsX, rsY - lsY);
    const yawZ = (landmarks.rightShoulder.z ?? 0) - (landmarks.leftShoulder.z ?? 0);
    const yawScale = Math.max(0.62, Math.min(1.0, Math.cos(yawZ * 2.2)));
    const hipSpan = Math.max(shoulderSpan * 0.72, Math.hypot(rhX - lhX, rhY - lhY));
    const torsoH = Math.max(
      shoulderSpan * 1.28,
      ((lhY + rhY) * 0.5 - (lsY + rsY) * 0.5) * 1.18
    );

    // Top edge sits cleanly at collar/shoulders with perspective yaw compression
    targetTopCx = (lsX + rsX) * 0.5;
    targetTopCy = (lsY + rsY) * 0.5 - shoulderSpan * 0.08;
    targetTopW = shoulderSpan * 1.95 * yawScale * scaleAdjust;

    // Bottom edge tapers to hip span below waist
    targetBotCx = (lhX + rhX) * 0.5;
    targetBotCy = targetTopCy + torsoH * 1.12 * scaleAdjust;
    targetBotW = Math.max(targetTopW * 0.82, hipSpan * 1.9 * yawScale * scaleAdjust);

    const dx = rsX - lsX;
    const dy = rsY - lsY;
    targetAngle = Math.atan2(dy, dx);
    if (dx < 0) targetAngle += Math.PI;
  }

  const alpha = 0.3;
  const quad: SmoothedBodyQuad = prevQuad
    ? {
        topCx: prevQuad.topCx + (targetTopCx - prevQuad.topCx) * alpha,
        topCy: prevQuad.topCy + (targetTopCy - prevQuad.topCy) * alpha,
        topW: prevQuad.topW + (targetTopW - prevQuad.topW) * alpha,
        botCx: prevQuad.botCx + (targetBotCx - prevQuad.botCx) * alpha,
        botCy: prevQuad.botCy + (targetBotCy - prevQuad.botCy) * alpha,
        botW: prevQuad.botW + (targetBotW - prevQuad.botW) * alpha,
        angle: prevQuad.angle + (targetAngle - prevQuad.angle) * alpha,
      }
    : {
        topCx: targetTopCx,
        topCy: targetTopCy,
        topW: targetTopW,
        botCx: targetBotCx,
        botCy: targetBotCy,
        botW: targetBotW,
        angle: targetAngle,
      };

  // Render warped garment strips onto an offscreen layer if masking is active
  const renderStrips = (targetCtx: CanvasRenderingContext2D) => {
    const STRIPS = 18;
    const srcH = sprite.height;
    const stripSrcH = srcH / STRIPS;
    const totalH = Math.max(20, quad.botCy - quad.topCy);
    const stripDstH = totalH / STRIPS;

    // Anatomic garment silhouette clip so upper-body assets never render as rectangular photos
    if (region === "upper-body") {
      targetCtx.save();
      const hwTop = quad.topW * 0.5;
      const hwBot = quad.botW * 0.5;
      const neckR = hwTop * 0.24;
      targetCtx.beginPath();
      // Start left collar, curve down U-neck, then right collar
      targetCtx.moveTo(quad.topCx - neckR, quad.topCy + totalH * 0.02);
      targetCtx.quadraticCurveTo(
        quad.topCx,
        quad.topCy + totalH * 0.13,
        quad.topCx + neckR,
        quad.topCy + totalH * 0.02
      );
      // Right shoulder -> sleeve -> waist -> hem
      targetCtx.lineTo(quad.topCx + hwTop * 0.82, quad.topCy + totalH * 0.06);
      targetCtx.quadraticCurveTo(
        quad.topCx + hwTop,
        quad.topCy + totalH * 0.28,
        quad.topCx + hwTop * 0.88,
        quad.topCy + totalH * 0.44
      );
      targetCtx.lineTo(quad.botCx + hwBot * 0.78, quad.botCy);
      targetCtx.lineTo(quad.botCx - hwBot * 0.78, quad.botCy);
      // Left waist -> sleeve -> shoulder -> left collar
      targetCtx.lineTo(quad.topCx - hwTop * 0.88, quad.topCy + totalH * 0.44);
      targetCtx.quadraticCurveTo(
        quad.topCx - hwTop,
        quad.topCy + totalH * 0.28,
        quad.topCx - hwTop * 0.82,
        quad.topCy + totalH * 0.06
      );
      targetCtx.closePath();
      targetCtx.clip();
    }

    for (let i = 0; i < STRIPS; i++) {
      const t = i / (STRIPS - 1);
      const cx = quad.topCx + (quad.botCx - quad.topCx) * t;
      const cy = quad.topCy + stripDstH * i;
      const w = quad.topW + (quad.botW - quad.topW) * t;

      targetCtx.save();
      targetCtx.translate(cx, cy);
      targetCtx.rotate(quad.angle * (1 - t * 0.4));
      targetCtx.drawImage(
        sprite,
        0,
        i * stripSrcH,
        sprite.width,
        stripSrcH + 1,
        -w * 0.5,
        0,
        w,
        stripDstH + 1.5
      );

      // Subtle cylindrical edge shading so garment contours to torso
      const shade = targetCtx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
      shade.addColorStop(0, "rgba(0,0,0,0.22)");
      shade.addColorStop(0.18, "rgba(0,0,0,0)");
      shade.addColorStop(0.82, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.22)");
      targetCtx.fillStyle = shade;
      targetCtx.fillRect(-w * 0.5, 0, w, stripDstH + 1.5);

      targetCtx.restore();
    }
    if (region === "upper-body") {
      targetCtx.restore();
    }
  };

  if (maskCanvas) {
    // Clip garment cleanly to the person's segmented body silhouette
    const comp = document.createElement("canvas");
    comp.width = canvasW;
    comp.height = canvasH;
    const cctx = comp.getContext("2d");
    if (cctx) {
      cctx.drawImage(maskCanvas, 0, 0, canvasW, canvasH);
      cctx.globalCompositeOperation = "source-in";
      renderStrips(cctx);
      ctx.drawImage(comp, 0, 0);
      return quad;
    }
  }

  renderStrips(ctx);
  return quad;
}

/**
 * Composites hair, face, neck, and exposed arms/hands from a multiclass
 * skin+hair mask over the virtual garment so the person appears naturally inside it.
 */
export function drawMulticlassForegroundOcclusion(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  skinHairMaskCanvas: HTMLCanvasElement,
  canvasW: number,
  canvasH: number,
  mirrored: boolean
) {
  const comp = document.createElement("canvas");
  comp.width = canvasW;
  comp.height = canvasH;
  const cctx = comp.getContext("2d");
  if (!cctx) return;

  cctx.drawImage(skinHairMaskCanvas, 0, 0, canvasW, canvasH);
  cctx.globalCompositeOperation = "source-in";
  cctx.save();
  if (mirrored) {
    cctx.translate(canvasW, 0);
    cctx.scale(-1, 1);
  }
  cctx.drawImage(source, 0, 0, canvasW, canvasH);
  cctx.restore();

  ctx.drawImage(comp, 0, 0);
}

/**
 * Converts a MediaPipe ImageSegmenter category mask into two reusable canvases:
 * - bodyMask: all person pixels (category > 0)
 * - skinHairMask: hair (1), body-skin/arms/hands (2), face-skin (3) when multiclass
 */
export function buildSegmentationMasks(
  maskData: Uint8Array,
  w: number,
  h: number,
  isMulticlass: boolean,
  mirrored: boolean
): { bodyMask: HTMLCanvasElement; skinHairMask: HTMLCanvasElement | null } {
  const bodyMask = document.createElement("canvas");
  bodyMask.width = w;
  bodyMask.height = h;
  const bCtx = bodyMask.getContext("2d");

  let skinHairMask: HTMLCanvasElement | null = null;
  let sCtx: CanvasRenderingContext2D | null = null;
  if (isMulticlass) {
    skinHairMask = document.createElement("canvas");
    skinHairMask.width = w;
    skinHairMask.height = h;
    sCtx = skinHairMask.getContext("2d");
  }

  if (bCtx) {
    const bodyImg = bCtx.createImageData(w, h);
    const skinImg = sCtx ? sCtx.createImageData(w, h) : null;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const srcX = mirrored ? w - 1 - x : x;
        const cat = maskData[y * w + srcX];
        const dstIdx = (y * w + x) * 4;
        if (cat > 0) {
          bodyImg.data[dstIdx] = 255;
          bodyImg.data[dstIdx + 1] = 255;
          bodyImg.data[dstIdx + 2] = 255;
          bodyImg.data[dstIdx + 3] = 255;
        }
        if (skinImg && (cat === 1 || cat === 2 || cat === 3)) {
          skinImg.data[dstIdx] = 255;
          skinImg.data[dstIdx + 1] = 255;
          skinImg.data[dstIdx + 2] = 255;
          skinImg.data[dstIdx + 3] = 255;
        }
      }
    }
    bCtx.putImageData(bodyImg, 0, 0);
    if (sCtx && skinImg) {
      sCtx.putImageData(skinImg, 0, 0);
    }
  }

  return { bodyMask, skinHairMask };
}
