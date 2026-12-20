"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";

interface WorldEnvironmentProps {
  isMobile: boolean;
  lowPower: boolean;
}

const PILLAR_COUNT = 24;

export function WorldEnvironment({ isMobile, lowPower }: WorldEnvironmentProps) {
  const spotRef = useRef<THREE.SpotLight>(null);
  const pillarsRef = useRef<THREE.InstancedMesh>(null);
  const archesRef = useRef<THREE.InstancedMesh>(null);

  // Instanced architectural monoliths & arches from z = 12 to z = -164
  useMemo(() => {
    // Matrices are applied in a ref-safe effect/frame; precompute transforms
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (spotRef.current) {
      spotRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.45) * 6;
    }
    if (pillarsRef.current && pillarsRef.current.userData.initialized !== true) {
      let idx = 0;
      for (let i = 0; i < PILLAR_COUNT / 2; i++) {
        const z = 10 - i * 15;
        // Left pillar
        dummy.position.set(-7.5, 4.2, z);
        dummy.scale.set(1.2, 12, 1.2);
        dummy.updateMatrix();
        pillarsRef.current.setMatrixAt(idx++, dummy.matrix);

        // Right pillar
        dummy.position.set(7.5, 4.2, z);
        dummy.scale.set(1.2, 12, 1.2);
        dummy.updateMatrix();
        pillarsRef.current.setMatrixAt(idx++, dummy.matrix);
      }
      pillarsRef.current.instanceMatrix.needsUpdate = true;
      pillarsRef.current.userData.initialized = true;
    }

    if (archesRef.current && archesRef.current.userData.initialized !== true) {
      for (let i = 0; i < 12; i++) {
        const z = 8 - i * 15;
        dummy.position.set(0, 7.6, z);
        dummy.scale.set(16.2, 0.45, 0.8);
        dummy.updateMatrix();
        archesRef.current.setMatrixAt(i, dummy.matrix);
      }
      archesRef.current.instanceMatrix.needsUpdate = true;
      archesRef.current.userData.initialized = true;
    }
  });

  // Floating metallic dust particles (adaptive count)
  const particleCount = isMobile || lowPower ? 120 : 320;
  const particlePositions = useMemo(() => {
    const arr = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      // Deterministic pseudo-random distribution
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.346) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      arr[i * 3] = (r1 - 0.5) * 18;
      arr[i * 3 + 1] = r2 * 7 - 1;
      arr[i * 3 + 2] = 14 - r3 * 180;
    }
    return arr;
  }, [particleCount]);

  return (
    <>
      <color attach="background" args={["#080808"]} />
      <fogExp2 attach="fog" args={["#080808", isMobile ? 0.028 : 0.022]} />

      {/* Procedural Chrome Studio Reflections (zero external HDRI fetch) */}
      <Environment resolution={isMobile ? 64 : 128}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#F1F0EC"
          position={[0, 8, -20]}
          scale={[20, 2, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#C8C8C8"
          position={[-10, 4, -50]}
          scale={[4, 12, 1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#C8C8C8"
          position={[10, 4, -50]}
          scale={[4, 12, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      <ambientLight intensity={0.28} color="#C8C8C8" />
      <directionalLight position={[6, 12, 10]} intensity={1.4} color="#F1F0EC" />
      <spotLight
        ref={spotRef}
        position={[0, 9, -30]}
        angle={0.55}
        penumbra={0.8}
        intensity={45}
        distance={80}
        color="#F1F0EC"
      />

      {/* Reflective Obsidian Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, -75]} receiveShadow>
        <planeGeometry args={[60, 220]} />
        {isMobile || lowPower ? (
          <meshStandardMaterial color="#0b0b0b" metalness={0.75} roughness={0.25} />
        ) : (
          <MeshReflectorMaterial
            blur={[260, 80]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={38}
            roughness={0.32}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0a0a0a"
            metalness={0.72}
          />
        )}
      </mesh>

      {/* Instanced Architectural Monolith Pillars */}
      <instancedMesh
        ref={pillarsRef}
        args={[undefined, undefined, PILLAR_COUNT]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#141414" metalness={0.45} roughness={0.65} />
      </instancedMesh>

      {/* Instanced Overhead Portal Beams */}
      <instancedMesh
        ref={archesRef}
        args={[undefined, undefined, 12]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#171717" metalness={0.65} roughness={0.38} />
      </instancedMesh>

      {/* Floating Chrome Dust */}
      <points>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.045}
          color="#C8C8C8"
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>
    </>
  );
}
