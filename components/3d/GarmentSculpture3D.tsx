"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GarmentSilhouette } from "@/lib/catalog";

interface GarmentSculpture3DProps {
  silhouette: GarmentSilhouette;
  colorHex: string;
  position?: [number, number, number];
  scale?: number;
  autoRotate?: boolean;
  onClick?: () => void;
  showPedestal?: boolean;
}

/**
 * Procedural 3D garment prototype sculpture.
 * Replaceable with real GLTF/GLB garment scans when provided.
 */
export function GarmentSculpture3D({
  silhouette,
  colorHex,
  position = [0, 0, 0],
  scale = 1,
  autoRotate = true,
  onClick,
  showPedestal = true,
}: GarmentSculpture3DProps) {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    if (autoRotate) {
      meshRef.current.rotation.y += delta * (hovered ? 0.9 : 0.35);
    }
    const targetScale = hovered ? scale * 1.06 : scale;
    const s = THREE.MathUtils.damp(meshRef.current.scale.x, targetScale, 6, delta);
    meshRef.current.scale.setScalar(s);
    meshRef.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 1.4 + position[0]) * 0.06;
  });

  const isCargo = silhouette === "cargo";
  const isHoodie = silhouette === "hoodie";
  const isKnit = silhouette === "knit";

  return (
    <group position={[position[0], 0, position[2]]}>
      <group
        ref={meshRef}
        position={[0, position[1], 0]}
        scale={scale}
        onClick={(e) => {
          if (onClick) {
            e.stopPropagation();
            onClick();
          }
        }}
        onPointerOver={(e) => {
          if (!onClick) return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        {/* Sculpted torso */}
        <mesh castShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[0.42, isCargo ? 0.5 : 0.46, 1.15, 16]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={isCargo ? 0.42 : 0.72}
            metalness={isCargo ? 0.25 : 0.08}
          />
        </mesh>

        {/* Left & Right sleeves */}
        <mesh
          castShadow
          position={[-0.56, isHoodie || isKnit ? 0.14 : 0.28, 0]}
          rotation={[0, 0, 0.38]}
        >
          <cylinderGeometry
            args={[0.14, 0.12, isHoodie || isKnit || isCargo ? 0.85 : 0.42, 12]}
          />
          <meshStandardMaterial
            color={colorHex}
            roughness={isCargo ? 0.42 : 0.72}
            metalness={isCargo ? 0.25 : 0.08}
          />
        </mesh>
        <mesh
          castShadow
          position={[0.56, isHoodie || isKnit ? 0.14 : 0.28, 0]}
          rotation={[0, 0, -0.38]}
        >
          <cylinderGeometry
            args={[0.14, 0.12, isHoodie || isKnit || isCargo ? 0.85 : 0.42, 12]}
          />
          <meshStandardMaterial
            color={colorHex}
            roughness={isCargo ? 0.42 : 0.72}
            metalness={isCargo ? 0.25 : 0.08}
          />
        </mesh>

        {/* Hood / Collar */}
        {isHoodie ? (
          <mesh position={[0, 0.68, -0.06]}>
            <sphereGeometry args={[0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            <meshStandardMaterial color={colorHex} roughness={0.74} metalness={0.08} />
          </mesh>
        ) : (
          <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.05, 10, 24]} />
            <meshStandardMaterial color={colorHex} roughness={0.65} metalness={0.12} />
          </mesh>
        )}

        {/* Chrome hardware accent / chest bar */}
        <mesh position={[0, 0.22, 0.44]}>
          <boxGeometry args={[0.28, 0.03, 0.02]} />
          <meshStandardMaterial
            color="#C8C8C8"
            metalness={0.96}
            roughness={0.12}
            emissive={hovered ? "#F1F0EC" : "#000000"}
            emissiveIntensity={hovered ? 0.35 : 0}
          />
        </mesh>
      </group>

      {/* Industrial graphite pedestal */}
      {showPedestal && (
        <group position={[0, -1.65, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[0.85, 0.95, 0.3, 24]} />
            <meshStandardMaterial color="#171717" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.85, 0.015, 8, 48]} />
            <meshStandardMaterial
              color={hovered ? "#F1F0EC" : "#C8C8C8"}
              metalness={0.95}
              roughness={0.15}
              emissive={hovered ? "#F1F0EC" : "#6E6E6E"}
              emissiveIntensity={hovered ? 0.6 : 0.15}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
