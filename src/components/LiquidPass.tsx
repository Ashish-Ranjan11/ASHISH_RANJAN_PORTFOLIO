"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Fluid, LIQUID_GLSL } from "@/lib/fluid";

/**
 * Draws a scene into a texture and then onto the screen through a real fluid, so the
 * pointer (or a finger) pushes the whole picture about like something under water, with a
 * colour split where it bends and light on the surface. Also adds the finishing touches: glow, vignette, a fade to a colour.
 */
export type LiquidState = { wave: number; fade: number };

const QUAD = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const COMPOSE = /* glsl */ `varying vec2 vUv; uniform sampler2D scene, vel, dye;
  uniform float wave, time, fade, glow, vignette; uniform vec3 fadeTo;
  ${LIQUID_GLSL}
  void main(){
    vec2 slope; float thick;
    vec2 o = liquid(vel, dye, vUv, slope, thick) + vec2(sin(vUv.y * 9. + time * 1.4), cos(vUv.x * 7. - time * 1.1)) * wave * .006;
    float k = min(length(o) * 1.3, .05); // how far the colours part
    vec4 c = texture2D(scene, vUv - o);
    if (wet > 0.) { c.r = texture2D(scene, vUv - o * (1.03 + k)).r; c.b = texture2D(scene, vUv - o * (.97 - k)).b; }
    if (glow > 0.) {
      // the target keeps mipmaps, so a wide blur is just a few reads of the small ones
      vec3 g = textureLod(scene, vUv - o, 3.).rgb + textureLod(scene, vUv - o, 4.5).rgb + textureLod(scene, vUv - o, 6.).rgb;
      c.rgb += max(g / 3. - .32, 0.) * glow;
    }
    c.rgb += gloss(slope, thick);
    vec2 q = vUv - .5;
    c.rgb *= 1. - vignette * smoothstep(.18, .75, dot(q, q) * 1.7);
    gl_FragColor = c;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fadeTo, fade);
  }`;

function build(gl: THREE.WebGLRenderer, glow: number, vignette: number, fadeTo: string) {
  const fluid = new Fluid(gl.getContext() as WebGL2RenderingContext, matchMedia("(pointer: coarse)").matches);
  gl.resetState();
  const vel = new THREE.ExternalTexture(fluid.velocity), dye = new THREE.ExternalTexture(fluid.dye);
  const paper = new THREE.Color(fadeTo).convertLinearToSRGB(); // mixed in after the colour conversion
  const outMat = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: COMPOSE, transparent: true,
    uniforms: { scene: { value: null }, vel: { value: vel }, dye: { value: dye }, wet: { value: 0 }, wave: { value: 0 }, time: { value: 0 }, fade: { value: 0 }, glow: { value: glow }, vignette: { value: vignette }, fadeTo: { value: paper } } });
  const outScene = new THREE.Scene();
  outScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), outMat));
  return {
    cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fluid, vel, dye, outMat, outScene,
    target: new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: matchMedia("(pointer: coarse)").matches ? 0 : 2,
      generateMipmaps: glow > 0, minFilter: glow > 0 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter }),
    ptr: { x: 0.5, y: 0.5, on: false },
  };
}

type Props = { state: React.RefObject<LiquidState>; glow?: number; vignette?: number; fadeTo?: string };

export default function LiquidPass({ state, glow = 0, vignette = 0, fadeTo = "#000000" }: Props) {
  const { gl, size, viewport } = useThree();
  const pass = useRef<ReturnType<typeof build> | null>(null);
  const dpr = viewport.dpr;

  useEffect(() => {
    const p = (pass.current ??= build(gl, glow, vignette, fadeTo));
    p.target.setSize(Math.round(size.width * dpr), Math.round(size.height * dpr));
  }, [gl, size, dpr, glow, vignette, fadeTo]);

  // listen on the window, so words lying over the canvas don't stop the liquid
  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => { const p = pass.current, r = el.getBoundingClientRect(); if (p) p.ptr = { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, on: true }; };
    const lift = (e: PointerEvent) => { if (e.pointerType !== "mouse" && pass.current) pass.current.ptr.on = false; };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", lift); addEventListener("pointercancel", lift);
    return () => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", lift); removeEventListener("pointercancel", lift);
      const p = pass.current; if (p) { p.fluid.dispose(); p.target.dispose(); p.outMat.dispose(); }
      pass.current = null;
    };
  }, [gl]);

  useFrame((s, dt) => {
    const p = pass.current;
    if (!p) return;
    const wave = state.current!.wave;
    p.fluid.step(dt, p.ptr, s.size.width / s.size.height, wave);
    p.vel.sourceTexture = p.fluid.velocity; p.dye.sourceTexture = p.fluid.dye;
    s.gl.resetState();

    s.gl.setRenderTarget(p.target);
    s.gl.clear();
    s.gl.render(s.scene, s.camera);

    s.gl.setRenderTarget(null);
    const u = p.outMat.uniforms;
    u.scene.value = p.target.texture;
    u.wave.value = wave; u.wet.value = p.fluid.wet;
    u.fade.value = state.current!.fade;
    u.time.value = s.clock.elapsedTime;
    s.gl.clear();
    s.gl.render(p.outScene, p.cam);
  }, 1);
  return null;
}
