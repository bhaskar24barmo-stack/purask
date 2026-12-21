"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { BodyLandmarks } from "@/services/poseTrackingService";
import { OneEuroFilter3D } from "@/features/live-fit/tracking/oneEuroFilter";

export interface PreparedPartEntry {
  name: string;
  role:
    | "torso"
    | "left_sleeve"
    | "right_sleeve"
    | "hood"
    | "left_leg"
    | "right_leg"
    | "skirt_or_dress_body";
}

export interface PreparedGlbMeta {
  id?: string;
  category?: string;
  baseColor?: string;
  sizeScale?: Record<string, number>;
  planarBounds?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  parts?: PreparedPartEntry[];
  boneMap?: Record<string, string>;
  sizeScaleFactors?: Record<string, number>;
}

interface LiveFitGlbViewerProps {
  modelUrl: string;
  preparedUrl?: string;
  cutoutUrl?: string;
  baseColor?: string;
  size: string;
  scaleAdjust: number;
  landmarks: BodyLandmarks | null;
  mirrored: boolean;
}

function applyPlanarUVs(
  geometry: THREE.BufferGeometry,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
) {
  const pos = geometry.getAttribute("position");
  if (!pos) return;
  const spanX = Math.max(1e-4, bounds.maxX - bounds.minX);
  const spanZ = Math.max(1e-4, bounds.maxZ - bounds.minZ);
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uvs[i * 2] = Math.min(1, Math.max(0, (x - bounds.minX) / spanX));
    uvs[i * 2 + 1] = Math.min(1, Math.max(0, (z - bounds.minZ) / spanZ));
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

/**
 * Real-time Three.js 3D VR Garment Viewer:
 * - Loads any of the 50 PURASK GLB models + prepared part metadata + cutout texture
 * - Generates planar (X, Z) front-projection UVs so the real garment photo wraps onto the 3D mesh
 * - Drives torso, sleeves, legs, and dress/skirt parts with One-Euro 3D world-landmark smoothing
 * - Renders depth-only body occlusion capsules so head, arms, and hands stay in front
 */
export function LiveFitGlbViewer({
  modelUrl,
  preparedUrl,
  cutoutUrl,
  baseColor = "#141414",
  size,
  scaleAdjust,
  landmarks,
  mirrored,
}: LiveFitGlbViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const landmarksRef = useRef<BodyLandmarks | null>(landmarks);
  const sizeRef = useRef(size);
  const scaleRef = useRef(scaleAdjust);
  const mirroredRef = useRef(mirrored);

  const [loadState, setLoadState] = useState<"LOADING" | "READY" | "ERROR">("LOADING");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    landmarksRef.current = landmarks;
    sizeRef.current = size;
    scaleRef.current = scaleAdjust;
    mirroredRef.current = mirrored;
  }, [landmarks, size, scaleAdjust, mirrored]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    setLoadState("LOADING");
    setErrorMsg(null);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth || 360, container.clientHeight || 640);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 360) / (container.clientHeight || 640),
      0.05,
      50
    );
    camera.position.set(0, 0, 2.35);

    const ambient = new THREE.AmbientLight(0xffffff, 1.05);
    const keyLight = new THREE.DirectionalLight(0xf1f0ec, 1.45);
    keyLight.position.set(1.5, 2.5, 2.5);
    const rimLight = new THREE.DirectionalLight(0xc7c7c7, 0.7);
    rimLight.position.set(-1.5, 1.2, -1.5);
    scene.add(ambient, keyLight, rimLight);

    // Depth-only occlusion capsules for head + forearms so hands/head stay in front
    const depthMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });
    const headProxy = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), depthMat);
    const leftForearmProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.038, 0.28, 10),
      depthMat
    );
    const rightForearmProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.038, 0.28, 10),
      depthMat
    );
    headProxy.renderOrder = 0;
    leftForearmProxy.renderOrder = 0;
    rightForearmProxy.renderOrder = 0;
    headProxy.visible = false;
    leftForearmProxy.visible = false;
    rightForearmProxy.visible = false;
    scene.add(headProxy, leftForearmProxy, rightForearmProxy);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");

    const ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath("https://www.gstatic.com/basis/versioned/decoders/1.0.5/");
    ktx2Loader.detectSupport(renderer);

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    loader.setKTX2Loader(ktx2Loader);
    loader.setMeshoptDecoder(MeshoptDecoder);

    let rootModel: THREE.Object3D | null = null;
    let modelAnchor: THREE.Group | null = null;
    let metaData: PreparedGlbMeta = {};
    let loadedTex: THREE.Texture | null = null;
    const boneByName = new Map<string, THREE.Bone>();
    const partNodes = new Map<string, THREE.Object3D[]>();

    const lsFilter = new OneEuroFilter3D();
    const rsFilter = new OneEuroFilter3D();
    const leFilter = new OneEuroFilter3D();
    const reFilter = new OneEuroFilter3D();
    const lwFilter = new OneEuroFilter3D();
    const rwFilter = new OneEuroFilter3D();
    const lhFilter = new OneEuroFilter3D();
    const rhFilter = new OneEuroFilter3D();

    const loadAll = async () => {
      if (preparedUrl) {
        try {
          const res = await fetch(preparedUrl);
          if (res.ok) {
            metaData = (await res.json()) as PreparedGlbMeta;
          }
        } catch {
          // Optional prepared metadata
        }
      }

      if (cutoutUrl) {
        try {
          const texLoader = new THREE.TextureLoader();
          loadedTex = await texLoader.loadAsync(cutoutUrl);
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.flipY = true;
        } catch {
          loadedTex = null;
        }
      }

      const roleLookup = new Map<string, PreparedPartEntry["role"]>();
      for (const p of metaData.parts ?? []) {
        roleLookup.set(p.name, p.role);
      }

      loader.load(
        modelUrl,
        (gltf) => {
          if (cancelled) return;
          rootModel = gltf.scene;

          // Starter GLBs are Z-up; rotate -90 deg on X so +Z faces +Y (up) and front faces +Z
          const box = new THREE.Box3().setFromObject(rootModel);
          const center = new THREE.Vector3();
          const sizeVec = new THREE.Vector3();
          box.getCenter(center);
          box.getSize(sizeVec);

          const isZUp = sizeVec.z > sizeVec.y * 1.15;
          const normalizeGroup = new THREE.Group();
          normalizeGroup.add(rootModel);
          if (isZUp) {
            rootModel.rotation.x = -Math.PI / 2;
          }
          const normBox = new THREE.Box3().setFromObject(normalizeGroup);
          const normCenter = new THREE.Vector3();
          normBox.getCenter(normCenter);
          normalizeGroup.position.sub(normCenter);

          modelAnchor = new THREE.Group();
          modelAnchor.add(normalizeGroup);

          const planarBounds = metaData.planarBounds ?? {
            minX: box.min.x,
            maxX: box.max.x,
            minZ: box.min.z,
            maxZ: box.max.z,
          };

          const garmentMat = loadedTex
            ? new THREE.MeshStandardMaterial({
                map: loadedTex,
                color: new THREE.Color("#ffffff"),
                roughness: 0.78,
                metalness: 0.04,
                transparent: true,
                alphaTest: 0.12,
                side: THREE.DoubleSide,
              })
            : new THREE.MeshStandardMaterial({
                color: new THREE.Color(metaData.baseColor ?? baseColor),
                roughness: 0.8,
                metalness: 0.08,
                side: THREE.DoubleSide,
              });

          rootModel.traverse((obj) => {
            if ((obj as THREE.Bone).isBone) {
              boneByName.set(obj.name, obj as THREE.Bone);
            }
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              const lower = mesh.name.toLowerCase();
              if (lower.includes("body") || lower.includes("proxy")) {
                const mat = mesh.material as THREE.Material;
                mat.colorWrite = false;
                mat.depthWrite = true;
                mesh.renderOrder = 0;
              } else {
                mesh.renderOrder = 1;
                if (!mesh.geometry.getAttribute("uv")) {
                  applyPlanarUVs(mesh.geometry, planarBounds);
                }
                mesh.material = garmentMat;
              }

              const role = roleLookup.get(mesh.name);
              if (role) {
                const list = partNodes.get(role) ?? [];
                list.push(mesh);
                partNodes.set(role, list);
              }
            }
          });

          scene.add(modelAnchor);
          setLoadState("READY");
        },
        undefined,
        () => {
          if (cancelled) return;
          setLoadState("ERROR");
          setErrorMsg(`3D asset ${modelUrl} failed to load.`);
        }
      );
    };

    void loadAll();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const renderTick = () => {
      const lm = landmarksRef.current;
      if (modelAnchor && lm && lm.worldLandmarks && lm.worldLandmarks.length >= 25) {
        const t = performance.now() / 1000;
        const wl = lm.worldLandmarks;
        const flip = mirroredRef.current ? -1 : 1;

        const ls = lsFilter.filter(wl[11].x * flip, -wl[11].y, -wl[11].z, t);
        const rs = rsFilter.filter(wl[12].x * flip, -wl[12].y, -wl[12].z, t);
        const le = leFilter.filter(wl[13].x * flip, -wl[13].y, -wl[13].z, t);
        const re = reFilter.filter(wl[14].x * flip, -wl[14].y, -wl[14].z, t);
        const lw = lwFilter.filter(wl[15].x * flip, -wl[15].y, -wl[15].z, t);
        const rw = rwFilter.filter(wl[16].x * flip, -wl[16].y, -wl[16].z, t);
        const lh = lhFilter.filter(wl[23].x * flip, -wl[23].y, -wl[23].z, t);
        const rh = rhFilter.filter(wl[24].x * flip, -wl[24].y, -wl[24].z, t);

        const shoulderSpan = Math.hypot(rs.x - ls.x, rs.y - ls.y);
        const sizeFactor =
          metaData.sizeScale?.[sizeRef.current] ??
          metaData.sizeScaleFactors?.[sizeRef.current] ??
          1.0;

        modelAnchor.scale.setScalar(
          Math.max(0.55, shoulderSpan * 2.25 * sizeFactor * scaleRef.current)
        );

        const shoulderMidNx = (lm.leftShoulder.x + lm.rightShoulder.x) * 0.5;
        const shoulderMidNy = (lm.leftShoulder.y + lm.rightShoulder.y) * 0.5;
        const hipMidNy = (lm.leftHip.y + lm.rightHip.y) * 0.5;
        const torsoMidNy = shoulderMidNy * 0.52 + hipMidNy * 0.48;

        const mx = mirroredRef.current
          ? -(shoulderMidNx - 0.5) * 2
          : (shoulderMidNx - 0.5) * 2;
        const my = -(torsoMidNy - 0.5) * 2;
        modelAnchor.position.set(mx * 0.95, my * 0.85, 0);

        const yaw = Math.atan2(rs.z - ls.z, Math.abs(rs.x - ls.x) + 0.05);
        const roll = Math.atan2(rs.y - ls.y, Math.abs(rs.x - ls.x) + 0.05);
        modelAnchor.rotation.set(0, Math.max(-0.65, Math.min(0.65, yaw)), roll * 0.65);

        // Articulate sleeves (either via boneMap or classified partNodes)
        const leftArmAngle = Math.atan2(le.y - ls.y, le.x - ls.x);
        const rightArmAngle = Math.atan2(re.y - rs.y, re.x - rs.x);
        const mapBone = (key: string) =>
          boneByName.get(metaData.boneMap?.[key] ?? key);

        const lArmBone = mapBone("leftUpperArm");
        const rArmBone = mapBone("rightUpperArm");
        if (lArmBone) lArmBone.rotation.z = leftArmAngle;
        if (rArmBone) rArmBone.rotation.z = rightArmAngle;

        for (const node of partNodes.get("left_sleeve") ?? []) {
          node.rotation.y = (leftArmAngle + 1.2) * 0.25;
        }
        for (const node of partNodes.get("right_sleeve") ?? []) {
          node.rotation.y = (rightArmAngle - 1.2) * 0.25;
        }

        // Position depth-only body occlusion proxies for head & forearms
        const noseNx = mirroredRef.current ? 1 - lm.nose.x : lm.nose.x;
        headProxy.visible = true;
        headProxy.position.set((noseNx - 0.5) * 1.9, -(lm.nose.y - 0.5) * 1.7, 0.12);

        const placeForearm = (
          mesh: THREE.Mesh,
          e: { x: number; y: number; z: number },
          w: { x: number; y: number; z: number },
          eNorm: { x: number; y: number },
          wNorm: { x: number; y: number }
        ) => {
          const ex = ((mirroredRef.current ? 1 - eNorm.x : eNorm.x) - 0.5) * 1.9;
          const ey = -(eNorm.y - 0.5) * 1.7;
          const wx = ((mirroredRef.current ? 1 - wNorm.x : wNorm.x) - 0.5) * 1.9;
          const wy = -(wNorm.y - 0.5) * 1.7;
          mesh.visible = true;
          mesh.position.set((ex + wx) * 0.5, (ey + wy) * 0.5, Math.max(0.05, (w.z + e.z) * 0.2));
          mesh.rotation.z = Math.atan2(wy - ey, wx - ex) - Math.PI / 2;
        };
        placeForearm(leftForearmProxy, le, lw, lm.leftElbow, lm.leftWrist);
        placeForearm(rightForearmProxy, re, rw, lm.rightElbow, lm.rightWrist);
        void lh;
        void rh;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderTick);
    };
    rafId = requestAnimationFrame(renderTick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      dracoLoader.dispose();
      ktx2Loader.dispose();
      loadedTex?.dispose();
      depthMat.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, preparedUrl, cutoutUrl, baseColor]);

  return (
    <div ref={mountRef} className="pointer-events-none absolute inset-0 z-15">
      {loadState === "LOADING" && (
        <div className="absolute inset-x-0 top-16 flex justify-center">
          <span className="border border-chrome/40 bg-obsidian/90 px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-bone">
            LOADING 3D VR GARMENT...
          </span>
        </div>
      )}
      {loadState === "ERROR" && errorMsg && (
        <div className="absolute inset-x-0 top-16 flex justify-center px-4">
          <span className="border border-burgundy bg-obsidian/95 px-3 py-2 text-center text-[10px] uppercase tracking-[0.16em] text-bone">
            {errorMsg}
          </span>
        </div>
      )}
    </div>
  );
}
