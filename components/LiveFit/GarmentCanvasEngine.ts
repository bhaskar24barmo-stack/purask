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
    const laX = mapX(landmarks.leftAnkle.x);
    const laY = mapY(landmarks.leftAnkle.y);
    const raX = mapX(landmarks.rightAnkle.x);
    const raY = mapY(landmarks.rightAnkle.y);

    const shoulderSpan = Math.hypot(rsX - lsX, rsY - lsY);
    const ankleSpan = Math.max(shoulderSpan * 0.85, Math.hypot(raX - laX, raY - laY));

    targetTopCx = (lsX + rsX) * 0.5;
    targetTopCy = (lsY + rsY) * 0.5 - shoulderSpan * 0.2;
    targetTopW = shoulderSpan * 2.0 * scaleAdjust;

    targetBotCx = (laX + raX) * 0.5;
    targetBotCy = Math.max(targetTopCy + shoulderSpan * 2.8, (laY + raY) * 0.5);
    targetBotW = ankleSpan * 1.85 * scaleAdjust;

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
    const hipSpan = Math.max(shoulderSpan * 0.72, Math.hypot(rhX - lhX, rhY - lhY));
    const torsoH = Math.max(
      shoulderSpan * 1.25,
      ((lhY + rhY) * 0.5 - (lsY + rsY) * 0.5) * 1.18
    );

    // Top edge sits cleanly at collar/shoulders so garment never covers the face
    targetTopCx = (lsX + rsX) * 0.5;
    targetTopCy = (lsY + rsY) * 0.5 - shoulderSpan * 0.1;
    targetTopW = shoulderSpan * 1.98 * scaleAdjust;

    // Bottom edge tapers to hip span below waist
    targetBotCx = (lhX + rhX) * 0.5;
    targetBotCy = targetTopCy + torsoH * 1.12 * scaleAdjust;
    targetBotW = Math.max(targetTopW * 0.82, hipSpan * 1.95 * scaleAdjust);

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
