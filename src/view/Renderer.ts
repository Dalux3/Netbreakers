import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type Quality = 'high' | 'medium' | 'low';

export const isTouchDevice = (): boolean => window.matchMedia('(pointer: coarse)').matches;
export const detectQuality = (): Quality =>
  isTouchDevice() || (navigator.hardwareConcurrency ?? 4) <= 4 ? 'medium' : 'high';

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 250);
  private composer: EffectComposer | null = null;
  quality: Quality = 'high';
  drawCalls = 0;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.gl.info.autoReset = false;
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => this.resize());
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.composer?.passes.forEach((pass) => pass.dispose());
    this.composer?.dispose();
    this.composer = null;
    if (q === 'high') {
      this.composer = new EffectComposer(
        this.gl,
        new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
      );
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.18, 1.02));
      this.composer.addPass(new OutputPass());
    }
    this.resize();
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cap = this.quality === 'high' ? 2 : this.quality === 'medium' ? 1.5 : 1;
    const ratio = Math.min(
      window.devicePixelRatio,
      cap,
      Math.sqrt((this.quality === 'high' ? 2304000 : this.quality === 'medium' ? 1600000 : 900000) / (w * h)),
    );
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h);
    this.composer?.setPixelRatio(ratio);
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.gl.info.reset();
    if (this.composer) this.composer.render();
    else this.gl.render(this.scene, this.camera);
    this.drawCalls = this.gl.info.render.calls;
  }
}
