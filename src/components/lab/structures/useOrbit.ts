"use client";

import { useRef } from "react";
import type { Camera } from "./scene3d";

/**
 * Drag-to-orbit for a 3-D canvas: horizontal drag turns (yaw), vertical
 * tilts (pitch, clamped). `onDown` returns true if it started an orbit, so a
 * simulator can try its own hit-test first and fall back to orbiting.
 */
export function useOrbit(initial: Camera) {
  const cam = useRef<Camera>({ ...initial });
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  return {
    cam,
    reset: (c: Partial<Camera> = {}) => {
      cam.current = { ...initial, ...c };
    },
    onDown(e: React.PointerEvent<HTMLCanvasElement>) {
      drag.current = { x: e.clientX, y: e.clientY, yaw: cam.current.yaw, pitch: cam.current.pitch };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onMove(e: React.PointerEvent<HTMLCanvasElement>) {
      const d = drag.current;
      if (!d) return;
      cam.current.yaw = d.yaw - (e.clientX - d.x) * 0.008;
      cam.current.pitch = Math.max(-0.15, Math.min(1.25, d.pitch + (e.clientY - d.y) * 0.006));
    },
    onUp() {
      drag.current = null;
    },
  };
}
