"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PuraskEmblem3DProps {
  position?: [number, number, number];
  scale?: number;
  interactive?: boolean;
}

/**
 * Original procedural 3D PURASK chrome emblem.
 * Sharp beveled monolithic blades + split orbital ring + obsidian core.
 */
export function PuraskEmblem3D({
  position = [0, 0, 0],
  scale = 1,
  interactive = true,
}: PuraskEmblem3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);

  const bladeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.9);
    shape.lineTo(0.24, 0.24);
    shape.lineTo(1.9, 0);
    shape.lineTo(0.24, -0.24);
    shape.lineTo(0, -1.9);
    shape.lineTo(-0.24, -0.24);
    shape.lineTo(-1.9, 0);
    shape.lineTo(-0.24, 0.24);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.28;
    if (interactive) {
      const targetX = state.pointer.y * 0.18;
      const targetZ = -state.pointer.x * 0.12;
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        targetX,
        4,
        delta
      );
      groupRef.current.rotation.z = THREE.MathUtils.damp(
        groupRef.current.rotation.z,
        targetZ,
        4,
        delta
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.18;
      ringRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.15;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Main chrome star-blade */}
      <mesh geometry={bladeGeo} castShadow>
        <meshStandardMaterial
          color="#C8C8C8"
          metalness={0.96}
          roughness={0.14}
          envMapIntensity={1.6}
        />
      </mesh>

      {/* Obsidian core */}
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial color="#080808" metalness={0.6} roughness={0.2} />
      </mesh>

      {/* Inner bone highlight */}
      <mesh scale={0.45}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color="#F1F0EC"
          emissive="#F1F0EC"
          emissiveIntensity={0.45}
          metalness={0.8}
          roughness={0.1}
        />
      </mesh>

      {/* Split orbital ring */}
      <group ref={ringRef}>
        <mesh rotation={[0.25, 0, 0.2]}>
          <torusGeometry args={[1.65, 0.032, 12, 64, Math.PI * 0.78]} />
          <meshStandardMaterial color="#C8C8C8" metalness={0.95} roughness={0.15} />
        </mesh>
        <mesh rotation={[0.25, 0, Math.PI + 0.2]}>
          <torusGeometry args={[1.65, 0.032, 12, 64, Math.PI * 0.78]} />
          <meshStandardMaterial color="#C8C8C8" metalness={0.95} roughness={0.15} />
        </mesh>
      </group>
    </group>
  );
}
