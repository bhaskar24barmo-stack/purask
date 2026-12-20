"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GarmentSilhouette } from "@/lib/catalog";
import type { SmoothedFitTransform } from "@/services/garmentFittingService";

interface LiveFitGarment3DProps {
  silhouette: GarmentSilhouette;
  colorHex: string;
  fit: SmoothedFitTransform;
  customText?: string;
  jerseyNumber?: string;
  isJersey?: boolean;
  scaleNudge?: number;
  fallbackMode?: boolean;
}

/**
 * Live 3D garment overlay aligned to MediaPipe upper-body landmarks:
 * - Position, scale, roll, and 3D yaw when turning sideways
 * - Articulated sleeves reacting to elbow tracking
 * - Dynamic CanvasTexture for real-time text & jersey number updates
 */
export function LiveFitGarment3D({
  silhouette,
  colorHex,
  fit,
  customText = "PURASK",
  jerseyNumber = "",
  isJersey = false,
  scaleNudge = 1,
  fallbackMode = false,
}: LiveFitGarment3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftSleeveRef = useRef<THREE.Mesh>(null);
  const rightSleeveRef = useRef<THREE.Mesh>(null);

  const decalTexture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 512);
    const contrast = colorHex.toUpperCase() === "#F1F0EC" ? "#080808" : "#F1F0EC";

    if (isJersey) {
      ctx.strokeStyle = contrast;
      ctx.lineWidth = 6;
      ctx.strokeRect(48, 48, 416, 416);
      ctx.fillStyle = contrast;
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PURASK ATHLETIC // 2026", 256, 110);
    }

    if (customText.trim()) {
      ctx.fillStyle = contrast;
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        customText.trim().toUpperCase().slice(0, 18),
        256,
        isJersey ? 185 : 210
      );
    }

    if (jerseyNumber.trim()) {
      ctx.fillStyle = contrast;
      ctx.font = "900 160px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(jerseyNumber.trim().slice(0, 3), 256, 355);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [colorHex, customText, jerseyNumber, isJersey]);

  useEffect(() => {
    return () => {
      decalTexture?.dispose();
    };
  }, [decalTexture]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (fallbackMode) {
      groupRef.current.position.set(0, 0, 0);
      groupRef.current.scale.setScalar(1.15 * scaleNudge);
      groupRef.current.rotation.z = 0;
      groupRef.current.rotation.y += delta * 0.45;
      return;
    }

    const worldX = fit.x * 2.1;
    const worldY = fit.y * 1.35;
    groupRef.current.position.x = THREE.MathUtils.damp(groupRef.current.position.x, worldX, 12, delta);
    groupRef.current.position.y = THREE.MathUtils.damp(groupRef.current.position.y, worldY, 12, delta);
    groupRef.current.rotation.z = THREE.MathUtils.damp(groupRef.current.rotation.z, fit.rollZ, 10, delta);
    groupRef.current.rotation.y = THREE.MathUtils.damp(groupRef.current.rotation.y, fit.yawY, 10, delta);
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, fit.scale * scaleNudge, 10, delta);
    groupRef.current.scale.setScalar(s);

    if (leftSleeveRef.current) {
      leftSleeveRef.current.rotation.z = THREE.MathUtils.damp(
        leftSleeveRef.current.rotation.z,
        fit.leftArmAngle,
        10,
        delta
      );
    }
    if (rightSleeveRef.current) {
      rightSleeveRef.current.rotation.z = THREE.MathUtils.damp(
        rightSleeveRef.current.rotation.z,
        fit.rightArmAngle,
        10,
        delta
      );
    }
  });

  const isHoodie = silhouette === "hoodie";
  const isCargo = silhouette === "cargo";
  const isKnit = silhouette === "knit";

  return (
    <group ref={groupRef}>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.46, isCargo ? 0.54 : 0.48, 1.22, 20]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={isJersey ? 0.45 : 0.72}
          metalness={isJersey ? 0.18 : 0.08}
        />
      </mesh>

      <mesh
        ref={leftSleeveRef}
        position={[-0.6, isHoodie || isKnit ? 0.1 : 0.25, 0]}
        rotation={[0, 0, 0.42]}
      >
        <cylinderGeometry args={[0.15, 0.13, isHoodie || isKnit || isCargo ? 0.86 : 0.44, 14]} />
        <meshStandardMaterial color={colorHex} roughness={0.7} metalness={0.08} />
      </mesh>
      <mesh
        ref={rightSleeveRef}
        position={[0.6, isHoodie || isKnit ? 0.1 : 0.25, 0]}
        rotation={[0, 0, -0.42]}
      >
        <cylinderGeometry args={[0.15, 0.13, isHoodie || isKnit || isCargo ? 0.86 : 0.44, 14]} />
        <meshStandardMaterial color={colorHex} roughness={0.7} metalness={0.08} />
      </mesh>

      {isHoodie ? (
        <mesh position={[0, 0.66, -0.06]}>
          <sphereGeometry args={[0.29, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
          <meshStandardMaterial color={colorHex} roughness={0.74} />
        </mesh>
      ) : (
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.05, 10, 24]} />
          <meshStandardMaterial
            color={isJersey ? "#C8C8C8" : colorHex}
            roughness={0.5}
            metalness={isJersey ? 0.7 : 0.1}
          />
        </mesh>
      )}

      {decalTexture && (
        <mesh position={[0, 0.02, 0.49]}>
          <planeGeometry args={[0.68, 0.68]} />
          <meshBasicMaterial map={decalTexture} transparent toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}
