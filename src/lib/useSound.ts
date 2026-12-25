"use client";
import { useCallback, useSyncExternalStore } from "react";
import { isMuted, onMute, startAudio, toggleMute } from "./audio";

/** One switch for the site's music, shared by the gramophone, the menu and the footer deck. */
export function useSound() {
  const on = useSyncExternalStore((cb) => onMute(cb), () => !isMuted(), () => false);
  const toggle = useCallback(async () => { await startAudio(); toggleMute(); }, []);
  return { on, toggle };
}
