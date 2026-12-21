import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const data = JSON.parse(
  fs.readFileSync(path.join(root, "public/tryon/products.json"), "utf8")
);

const photosDir = path.join(root, "public/tryon/photos");
const hasPhotosDir = fs.existsSync(photosDir);

let modelsOk = 0;
let photosOk = 0;
const report = [];

for (const item of data.products) {
  const relModel = item.model.startsWith("/") ? item.model.slice(1) : item.model;
  const modelPath = path.join(root, "public/tryon", relModel);
  const modelExists = fs.existsSync(modelPath);
  if (modelExists) modelsOk++;

  const pngPath = path.join(photosDir, `${item.id}.png`);
  const jpgPath = path.join(photosDir, `${item.id}.jpg`);
  const photoExists = fs.existsSync(pngPath) || fs.existsSync(jpgPath);
  if (photoExists) photosOk++;

  report.push({
    id: item.id,
    name: item.name,
    category: item.category,
    template: item.template,
    modelExists,
    photoExists,
    tryOnEnabled: modelExists && photoExists,
  });
}

console.log("Notice:", data.notice);
console.log(
  `Total: ${data.products.length} | Models OK: ${modelsOk} | Photos OK: ${photosOk} | /public/tryon/photos exists: ${hasPhotosDir}`
);
console.log("Missing photos:", report.filter((r) => !r.photoExists).map((r) => r.id).join(", "));
console.log("Missing models:", report.filter((r) => !r.modelExists).map((r) => r.id).join(", "));
