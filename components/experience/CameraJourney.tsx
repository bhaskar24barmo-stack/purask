"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { getProject, types } from "@theatre/core";
import * as THREE from "three";
import { PURASK_THEATRE_STATE } from "./theatreState";

interface CameraJourneyProps {
  portalEntered: boolean;
  scrollProgress: number;
  isMobile: boolean;
}

const TARGET_POS = new THREE.Vector3();
const TARGET_LOOK = new THREE.Vector3();
const CURRENT_LOOK = new THREE.Vector3(0, 0.2, 8);

/**
 * Single continuous Theatre.js-driven camera journey.
 * Maps scrollProgress (0 -> 1) to Theatre.js sequence position (0 -> 10s),
 * interpolating position and look-at target through all 5 stages.
 */
export function CameraJourney({
  portalEntered,
  scrollProgress,
  isMobile,
}: CameraJourneyProps) {
  const initialized = useRef(false);
  const camValuesRef = useRef({
    posX: 0,
    posY: 1.2,
    posZ: 6.2,
    lookX: 0,
    lookY: 0.45,
    lookZ: -4,
  });

  const sheetRef = useRef<ReturnType<ReturnType<typeof getProject>["sheet"]> | null>(null);

  useEffect(() => {
    const project = getProject("PURASK_UNIVERSE", { state: PURASK_THEATRE_STATE });
    const journeySheet = project.sheet("CameraJourney");
    sheetRef.current = journeySheet;

    const obj = journeySheet.object("CameraRig", {
      posX: types.number(0, { range: [-20, 20] }),
      posY: types.number(1.2, { range: [-10, 20] }),
      posZ: types.number(6.2, { range: [-180, 30] }),
      lookX: types.number(0, { range: [-20, 20] }),
      lookY: types.number(0.45, { range: [-10, 20] }),
      lookZ: types.number(-4, { range: [-180, 30] }),
    });

    const unsubscribe = obj.onValuesChange((vals) => {
      camValuesRef.current = vals;
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!portalEntered || !sheetRef.current) return;
    sheetRef.current.sequence.position = Math.max(0, Math.min(10, scrollProgress * 10));
  }, [portalEntered, scrollProgress]);

  useFrame((state, delta) => {
    const cam = state.camera;
    if (!initialized.current) {
      cam.position.set(0, 0.6, 17);
      cam.lookAt(0, 0.2, 8);
      initialized.current = true;
    }

    const px = isMobile ? 0 : state.pointer.x * 0.6;
    const py = isMobile ? 0 : state.pointer.y * 0.35;

    if (!portalEntered) {
      const t = state.clock.elapsedTime;
      TARGET_POS.set(Math.sin(t * 0.35) * 0.75 + px * 0.5, 0.55 + py * 0.35, 15.8);
      TARGET_LOOK.set(0, 0.25, 8);
    } else {
      const v = camValuesRef.current;
      TARGET_POS.set(v.posX + px, v.posY + py, v.posZ);
      TARGET_LOOK.set(v.lookX + px * 0.3, v.lookY + py * 0.2, v.lookZ);
    }

    const damping = portalEntered ? 4.0 : 2.5;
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
