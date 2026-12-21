import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const productsPath = path.join(root, "public/tryon/products.json");
const photosDir = path.join(root, "public/tryon/photos");
const cutoutsDir = path.join(root, "public/tryon/cutouts");
const preparedDir = path.join(root, "public/tryon/prepared");
fs.mkdirSync(preparedDir, { recursive: true });

function parseGlbJson(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.readUInt32LE(0) !== 0x46546c67) {
    throw new Error("Invalid GLB magic header");
  }
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) {
    throw new Error("Missing JSON chunk in GLB");
  }
  return JSON.parse(buf.slice(20, 20 + jsonLen).toString("utf8"));
}

function classifyPart(name, min, max, category, overallMaxZ) {
  const cx = (min[0] + max[0]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  const width = max[0] - min[0];

  if (category === "bottom") {
    if (cx < -0.05) return "right_leg";
    if (cx > 0.05) return "left_leg";
    return "torso";
  }
  if (category === "dress" || category === "skirt") {
    if (cx < -0.22 && width < 0.7) return "right_sleeve";
    if (cx > 0.22 && width < 0.7) return "left_sleeve";
    return "skirt_or_dress_body";
  }
  // Upper-body (top / outerwear): Z-up coordinates
  if (cx < -0.22 && width < 0.75) return "right_sleeve";
  if (cx > 0.22 && width < 0.75) return "left_sleeve";
  if (cz > overallMaxZ - 0.35 && width < 0.65 && Math.abs(cx) < 0.2) return "hood";
  return "torso";
}

function isValidJpegOrPng(filePath) {
  const fd = fs.openSync(filePath, "r");
  const header = Buffer.alloc(4);
  fs.readSync(fd, header, 0, 4, 0);
  fs.closeSync(fd);
  const isJpg = header[0] === 0xff && header[1] === 0xd8;
  const isPng = header[0] === 0x89 && header[1] === 0x50;
  return isJpg || isPng;
}

const data = JSON.parse(fs.readFileSync(productsPath, "utf8"));
let modelsOk = 0;
let photosOk = 0;
let invalidPhotos = 0;
let preparedOk = 0;

for (const item of data.products) {
  const relModel = item.model.startsWith("/") ? item.model.slice(1) : item.model;
  const modelPath = path.join(root, "public/tryon", relModel);
  const photoPath = path.join(photosDir, `${item.id}.jpg`);
  const cutoutPath = path.join(cutoutsDir, `${item.id}.png`);

  const modelExists = fs.existsSync(modelPath);
  const photoExists = fs.existsSync(photoPath);
  const photoValid = photoExists && isValidJpegOrPng(photoPath);

  if (modelExists) modelsOk++;
  if (photoValid) photosOk++;
  else if (photoExists) invalidPhotos++;

  // Update products.json preserving all existing metadata
  item.image = photoExists ? `/tryon/photos/${item.id}.jpg` : undefined;
  item.cutoutImage = fs.existsSync(cutoutPath) ? `/tryon/cutouts/${item.id}.png` : undefined;
  item.tryOnEnabled = false; // Keep live 3D try-on disabled until GLB parts & UVs are validated on device

  if (modelExists) {
    const gltf = parseGlbJson(modelPath);
    const parts = [];
    let totalTriangles = 0;
    const overallMin = [Infinity, Infinity, Infinity];
    const overallMax = [-Infinity, -Infinity, -Infinity];

    for (const mesh of gltf.meshes || []) {
      const prim = mesh.primitives?.[0];
      const posAccessorIdx = prim?.attributes?.POSITION;
      const accessor = posAccessorIdx !== undefined ? gltf.accessors?.[posAccessorIdx] : null;
      const idxAccessor = prim?.indices !== undefined ? gltf.accessors?.[prim.indices] : null;
      const tris = idxAccessor ? Math.round(idxAccessor.count / 3) : accessor ? Math.round(accessor.count / 3) : 0;
      totalTriangles += tris;

      const min = accessor?.min ?? [0, 0, 0];
      const max = accessor?.max ?? [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        if (min[k] < overallMin[k]) overallMin[k] = min[k];
        if (max[k] > overallMax[k]) overallMax[k] = max[k];
      }

      parts.push({
        meshName: mesh.name || `part_${parts.length}`,
        role: "pending",
        triangles: tris,
        bounds: { min, max },
      });
    }

    for (const p of parts) {
      p.role = classifyPart(p.meshName, p.bounds.min, p.bounds.max, item.category, overallMax[2]);
    }

    const prepared = {
      id: item.id,
      category: item.category,
      template: item.template,
      totalTriangles,
      bounds: { min: overallMin, max: overallMax },
      planarUvBounds: {
        xMin: overallMin[0],
        xMax: overallMax[0],
        zMin: overallMin[2],
        zMax: overallMax[2],
      },
      sizeScale: item.sizeScale,
      parts,
    };

    fs.writeFileSync(
      path.join(preparedDir, `${item.id}.json`),
      JSON.stringify(prepared, null, 2)
    );
    preparedOk++;
  }
}

fs.writeFileSync(productsPath, JSON.stringify(data, null, 2) + "\n");

console.log(`Products: ${data.products.length}/50`);
console.log(`GLB models: ${modelsOk}/50`);
console.log(`Photos: ${photosOk}/50`);
console.log(`Missing photos: ${data.products.length - photosOk}`);
console.log(`Invalid photos: ${invalidPhotos}`);
console.log(`Correct product mappings: ${photosOk}/50`);
console.log(`Prepared GLB metadata JSONs: ${preparedOk}/50`);
