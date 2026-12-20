"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  portalEntered: boolean;
  scrollProgress: number;
  isMobile: boolean;
}

const TARGET_POS = new THREE.Vector3();
const TARGET_LOOK = new THREE.Vector3();
const CURRENT_LOOK = new THREE.Vector3(0, 0.2, 0);

/**
 * Smooth cinematic camera controller:
 * - Before portalEntered: orbits gently in front of the Opening Portal (z = 16 -> 8).
 * - After portalEntered: flies through the portal into Zone 01 (z = 5.5) and travels
 *   along a subtle curved Z-axis path to Zone 06 (z = -142) driven by scrollProgress.
 */
export function CameraRig({
  portalEntered,
  scrollProgress,
  isMobile,
}: CameraRigProps) {
  const initialized = useRef(false);

  useFrame((state, delta) => {
    const cam = state.camera;
    if (!initialized.current) {
      cam.position.set(0, 0.6, 17);
      cam.lookAt(0, 0.2, 8);
      initialized.current = true;
    }

    const px = isMobile ? 0 : state.pointer.x * 0.75;
    const py = isMobile ? 0 : state.pointer.y * 0.4;

    if (!portalEntered) {
      const t = state.clock.elapsedTime;
      TARGET_POS.set(Math.sin(t * 0.35) * 0.8 + px * 0.5, 0.5 + py * 0.4, 15.8);
      TARGET_LOOK.set(0, 0.2, 8);
    } else {
      // Travel from z = 6.2 (Zone 01) down to z = -141 (Zone 06)
      const z = THREE.MathUtils.lerp(6.2, -141, scrollProgress);
      const swayX = Math.sin(scrollProgress * Math.PI * 3) * 1.15 + px;
      const swayY = 0.55 + Math.cos(scrollProgress * Math.PI * 4) * 0.18 + py;

      TARGET_POS.set(swayX, swayY, z);
      TARGET_LOOK.set(px * 0.35, 0.25 + py * 0.25, z - 12);
    }

    const damping = portalEntered ? 3.5 : 2.5;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, TARGET_POS.x, damping, delta);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, TARGET_POS.y, damping, delta);
    cam.position.z = THREE.MathUtils.damp(cam.position.z, TARGET_POS.z, damping, delta);

    CURRENT_LOOK.x = THREE.MathUtils.damp(CURRENT_LOOK.x, TARGET_LOOK.x, damping, delta);
    CURRENT_LOOK.y = THREE.MathUtils.damp(CURRENT_LOOK.y, TARGET_LOOK.y, damping, delta);
    CURRENT_LOOK.z = THREE.MathUtils.damp(CURRENT_LOOK.z, TARGET_LOOK.z, damping, delta);

    cam.lookAt(CURRENT_LOOK);
  });

  return null;
}
