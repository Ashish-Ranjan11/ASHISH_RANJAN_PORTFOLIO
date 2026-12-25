"use client";
import { Component, useSyncExternalStore, type ReactNode } from "react";

let can: boolean | null = null;
/** Can this browser draw 3D at all? Some office machines and privacy browsers have it switched off. */
function probe() {
  if (can === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      can = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { can = false; }
  }
  return can;
}
const never = () => () => {};
export const useCan3D = () => useSyncExternalStore(never, probe, () => true);

/** Holds a 3D scene. If the browser can't draw it, or it falls over, the flat version takes its place and the page carries on. */
export default function Scene({ flat, children }: { flat: ReactNode; children: ReactNode }) {
  return useCan3D() ? <Catch flat={flat}>{children}</Catch> : flat;
}
class Catch extends Component<{ flat: ReactNode; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.flat : this.props.children; }
}
