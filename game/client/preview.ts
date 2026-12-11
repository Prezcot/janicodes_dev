import { useEffect, useRef } from "react";
import * as THREE from "three";
import { discard } from "./world";

export type PreviewProps = { colour: number; skin: number; minimized: boolean };
type CreatePreview = (view: HTMLCanvasElement, redraw: () => void) => {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  show(colour: number, skin: number): void;
  /** Return true while the model is moving. */
  animate(dt: number, still: boolean): boolean;
  cleanup?(): void;
};

/** Keep the model and camera when minimized. A still preview only needs a frame when it changes. */
export function usePreview({ colour, skin, minimized }: PreviewProps, create: CreatePreview) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<{ show(colour: number, skin: number): void; pause(value: boolean): void } | null>(null);

  useEffect(() => {
    const view = canvas.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true });
    } catch {
      return; // The lobby still works without WebGL.
    }

    let paused = true, resize = true, last = performance.now();
    let frame: number | null = null;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const redraw = () => {
      if (!paused && !document.hidden && frame === null) frame = requestAnimationFrame(draw);
    };
    const preview = create(view, redraw);
    const { camera, scene } = preview;
    function draw(now: number) {
      frame = null;
      if (paused || document.hidden) return;
      if (resize) {
        const width = view.clientWidth, height = view.clientHeight;
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        resize = false;
      }
      const moving = preview.animate(Math.min(0.1, (now - last) / 1000), motion.matches);
      last = now;
      renderer.render(scene, camera);
      if (moving) redraw();
    }
    const refresh = () => {
      resize = true;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      redraw();
    };
    controls.current = {
      show(next, nextSkin) { preview.show(next, nextSkin); redraw(); },
      pause(value) { paused = value; refresh(); },
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(view);
    motion.addEventListener("change", redraw);
    view.addEventListener("webglcontextrestored", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controls.current = null;
      paused = true;
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", redraw);
      view.removeEventListener("webglcontextrestored", refresh);
      document.removeEventListener("visibilitychange", refresh);
      preview.cleanup?.();
      discard(scene);
      renderer.dispose();
    };
  }, [create]);

  useEffect(() => { controls.current?.show(colour, skin); }, [colour, skin, create]);
  useEffect(() => { controls.current?.pause(minimized); }, [minimized, create]);
  return canvas;
}
