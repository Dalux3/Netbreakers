import { required } from '../core/required';
import * as THREE from 'three';

interface Item {
  el: HTMLElement;
  pos: THREE.Vector3;
  left: number;
}

/** Texte, die an Weltpositionen hängen (Timing-Labels, Sprechblasen) */
export class Popups {
  private items: Item[] = [];
  private v = new THREE.Vector3();
  private root = required(document.getElementById('fx'), "document.getElementById('fx')");

  add(text: string, cls: string, x: number, y: number, z: number, seconds = 0.9): void {
    const el = document.createElement('div');
    el.className = `popup ${cls}`;
    el.textContent = text;
    this.root.append(el);
    this.items.push({ el, pos: new THREE.Vector3(x, y, z), left: seconds });
  }

  update(dt: number, camera: THREE.Camera): void {
    this.items = this.items.filter((it) => {
      it.left -= dt;
      if (it.left <= 0) {
        it.el.remove();
        return false;
      }
      this.v.copy(it.pos).project(camera);
      it.el.style.display = this.v.z > 1 ? 'none' : '';
      it.el.style.left = `${Math.max(6, Math.min(94, (this.v.x + 1) * 50))}%`;
      it.el.style.top = `${Math.max(8, Math.min(88, (1 - this.v.y) * 50))}%`;
      return true;
    });
  }

  clear(): void {
    for (const i of this.items) i.el.remove();
    this.items = [];
  }
}
