"use client";

import { Suspense, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

interface PhotoSculpture3DProps {
  frontUrl: string;
  backUrl?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  size?: [number, number];
  autoRotate?: boolean;
  showPedestal?: boolean;
  onClick?: () => void;
}

function PhotoPlanes({
  frontUrl,
  backUrl,
  size,
}: {
  frontUrl: string;
  backUrl: string;
  size: [number, number];
}) {
  const [frontTex, backTex] = useTexture([frontUrl, backUrl]);
  return (
    <>
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={frontTex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.055]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={backTex} toneMapped={false} />
      </mesh>
    </>
  );
}

/**
 * 3D Chrome-Framed Editorial Display showcasing real PURASK photography
 * on both front and back faces, with hover tilt, rotation, and optional pedestal.
 */
export function PhotoSculpture3D({
  frontUrl,
  backUrl,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  size = [1.55, 2.05],
  autoRotate = true,
  showPedestal = true,
  onClick,
}: PhotoSculpture3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    if (autoRotate) {
      groupRef.current.rotation.y += delta * (hovered ? 0.65 : 0.25);
    }
    const targetScale = hovered ? scale * 1.05 : scale;
    const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 6, delta);
    groupRef.current.scale.setScalar(s);
    groupRef.current.position.y =
      position[1] + Math.sin(state.clock.elapsedTime * 1.3 + position[0]) * 0.06;
  });

  const [w, h] = size;

  return (
    <group position={[position[0], 0, position[2]]} rotation={rotation}>
      <group
        ref={groupRef}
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
        {/* Obsidian & Chrome Monolith Core */}
        <mesh castShadow>
          <boxGeometry args={[w + 0.14, h + 0.14, 0.09]} />
          <meshStandardMaterial
            color="#141414"
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Brushed Chrome Outer Trim */}
        <mesh>
          <boxGeometry args={[w + 0.18, h + 0.18, 0.04]} />
          <meshStandardMaterial
            color={hovered ? "#F1F0EC" : "#C8C8C8"}
            metalness={0.96}
            roughness={0.12}
            emissive={hovered ? "#F1F0EC" : "#000000"}
            emissiveIntensity={hovered ? 0.25 : 0}
          />
        </mesh>

        {/* Real Front & Back Streetwear Photos */}
        <Suspense fallback={null}>
          <PhotoPlanes
            frontUrl={frontUrl}
            backUrl={backUrl ?? frontUrl}
            size={size}
          />
        </Suspense>
      </group>

      {/* Industrial Pedestal */}
      {showPedestal && (
        <group position={[0, -1.65, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[0.85, 0.98, 0.28, 24]} />
            <meshStandardMaterial color="#171717" metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.85, 0.016, 8, 48]} />
            <meshStandardMaterial
              color={hovered ? "#F1F0EC" : "#C8C8C8"}
              metalness={0.95}
              roughness={0.14}
              emissive={hovered ? "#F1F0EC" : "#6E6E6E"}
              emissiveIntensity={hovered ? 0.6 : 0.18}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
