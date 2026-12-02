"use client";

import { useEffect, useRef } from "react";
import { LAB_LOAD_EVENT } from "./LabPyqs";

/** Runs `apply` when a PYQ's "Load into the lab" button sends values to the simulator. */
export function useLabLoad(apply: (values: Record<string, number>) => void) {
  const ref = useRef(apply);
  ref.current = apply;
  useEffect(() => {
    const on = (e: Event) => ref.current((e as CustomEvent<Record<string, number>>).detail);
    window.addEventListener(LAB_LOAD_EVENT, on);
    return () => window.removeEventListener(LAB_LOAD_EVENT, on);
  }, []);
}
