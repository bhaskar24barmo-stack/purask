"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { BodyLandmarks } from "@/services/poseTrackingService";
import { OneEuroFilter3D } from "@/features/live-fit/tracking/oneEuroFilter";

export interface PuraskGlbConfig {
  boneMap?: Record<string, string>;
  sizeScaleFactors?: Record<string, number>;
}

interface LiveFitGlbViewerProps {
  modelUrl?: string;
  configUrl?: string;
  size: string;
  scaleAdjust: number;
  landmarks: BodyLandmarks | null;
  mirrored: boolean;
}

/**
 * Real-time Three.js GLB hoodie renderer with Draco/Meshopt/KTX2 support,
 * One-Euro 3D world-landmark bone driving, and depth-only body proxy occlusion.
 * Displays an explicit error if /public/models/purask-hoodie.glb is missing.
 */
export function LiveFitGlbViewer({
  modelUrl = "/models/purask-hoodie.glb",
  configUrl = "/models/purask-hoodie.json",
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
    camera.position.set(0, 0, 2.2);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xf1f0ec, 1.6);
    keyLight.position.set(1.5, 2.5, 2.5);
    scene.add(ambient, keyLight);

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
    let configData: PuraskGlbConfig = {};
    const boneByName = new Map<string, THREE.Bone>();

    const lsFilter = new OneEuroFilter3D();
    const rsFilter = new OneEuroFilter3D();
    const leFilter = new OneEuroFilter3D();
    const reFilter = new OneEuroFilter3D();

    const loadAll = async () => {
      try {
        const cfgRes = await fetch(configUrl);
        if (cfgRes.ok) {
          configData = (await cfgRes.json()) as PuraskGlbConfig;
        }
      } catch {
        // Optional config JSON
      }

      loader.load(
        modelUrl,
        (gltf) => {
          if (cancelled) return;
          rootModel = gltf.scene;
          rootModel.traverse((obj) => {
            if ((obj as THREE.Bone).isBone) {
              boneByName.set(obj.name, obj as THREE.Bone);
            }
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              const lower = mesh.name.toLowerCase();
              // Depth-only body proxy for hand & arm occlusion
              if (lower.includes("body") || lower.includes("proxy")) {
                const mat = mesh.material as THREE.Material;
                mat.colorWrite = false;
                mat.depthWrite = true;
                mesh.renderOrder = 0;
              } else {
                mesh.renderOrder = 1;
              }
            }
          });
          scene.add(rootModel);
          setLoadState("READY");
        },
        undefined,
        () => {
          if (cancelled) return;
          setLoadState("ERROR");
          setErrorMsg(
            `3D asset ${modelUrl} not found. Run the Blender asset pipeline first to generate the rigged GLB.`
          );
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
      if (rootModel && lm && lm.worldLandmarks && lm.worldLandmarks.length >= 25) {
        const t = performance.now() / 1000;
        const wl = lm.worldLandmarks;
        const ls = lsFilter.filter(wl[11].x, -wl[11].y, -wl[11].z, t);
        const rs = rsFilter.filter(wl[12].x, -wl[12].y, -wl[12].z, t);
        const le = leFilter.filter(wl[13].x, -wl[13].y, -wl[13].z, t);
        const re = reFilter.filter(wl[14].x, -wl[14].y, -wl[14].z, t);

        const shoulderSpan = Math.hypot(rs.x - ls.x, rs.y - ls.y);
        const sizeFactor = configData.sizeScaleFactors?.[sizeRef.current] ?? 1.0;
        rootModel.scale.setScalar(
          Math.max(0.6, shoulderSpan * 2.1 * sizeFactor * scaleRef.current)
        );

        const mx = mirroredRef.current ? -(lm.leftShoulder.x + lm.rightShoulder.x - 1) : (lm.leftShoulder.x + lm.rightShoulder.x - 1);
        const my = -(lm.leftShoulder.y + lm.rightShoulder.y - 1);
        rootModel.position.set(mx * 0.9, my * 0.7 - 0.15, 0);

        const mapBone = (key: string) =>
          boneByName.get(configData.boneMap?.[key] ?? key);
        const chest = mapBone("chest");
        if (chest) {
          const yaw = Math.atan2(rs.z - ls.z, rs.x - ls.x);
          chest.rotation.y = yaw;
        }
        const lArm = mapBone("leftUpperArm");
        if (lArm) {
          lArm.rotation.z = Math.atan2(le.y - ls.y, le.x - ls.x);
        }
        const rArm = mapBone("rightUpperArm");
        if (rArm) {
          rArm.rotation.z = Math.atan2(re.y - rs.y, re.x - rs.x);
        }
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
  }, [modelUrl, configUrl]);

  return (
    <div ref={mountRef} className="pointer-events-none absolute inset-0 z-15">
      {loadState === "LOADING" && (
        <div className="absolute inset-x-0 top-16 flex justify-center">
          <span className="border border-chrome/40 bg-obsidian/90 px-3 py-1.5 text-[9px] uppercase tracking-[0.2em] text-bone">
            LOADING 3D HOODIE GLB...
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
