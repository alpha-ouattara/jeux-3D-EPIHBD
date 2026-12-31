import * as THREE from 'three';

export interface PlayerControllerOptions {
  domElement: HTMLElement;
  joystickZone: HTMLElement;
  joystickBase: HTMLElement;
  joystickKnob: HTMLElement;
  onInteractKey: () => void;
}

export interface MovementResult {
  moveX: number;
  moveZ: number;
  speedRatio: number;
}

/**
 * Gère de manière unifiée :
 * - Clavier (ZQSD / WASD / Flèches + E / Espace)
 * - Joystick tactile mobile (multi-touch propre par identifier)
 * - Orientation caméra orbitale (glisser doigt / souris) avec lissage lerp
 */
export class PlayerController {
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private joyTouchId: number | null = null;
  private dragTouchId: number | null = null;
  private isMouseDragging = false;
  private lastDrag = { x: 0, y: 0 };

  // Angles de la caméra 3e personne
  public yaw = 0; // 0 = derrière le joueur vers -Z
  public pitch = 0.22; // Radians au-dessus de l'horizontale
  private readonly camDist = 4.9;
  private currentCamPos = new THREE.Vector3(0, 5.5, 28);
  private currentLookAt = new THREE.Vector3(0, 1.5, 20);

  private enabled = false;
  private opts: PlayerControllerOptions;

  constructor(opts: PlayerControllerOptions) {
    this.opts = opts;
    this.bindKeyboard();
    this.bindJoystick();
    this.bindCameraOrbit();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.keys.clear();
      this.resetJoystick();
      this.isMouseDragging = false;
      this.dragTouchId = null;
    }
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'e' || k === ' ') {
        this.opts.onInteractKey();
        return;
      }
      this.keys.add(k);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  private bindJoystick(): void {
    const { joystickZone, joystickBase, joystickKnob } = this.opts;
    const maxRadius = 42;

    const updateFromClient = (clientX: number, clientY: number) => {
      const rect = joystickBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxRadius);
      const angle = Math.atan2(dy, dx);

      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      joystickKnob.style.transform = `translate(${kx}px, ${ky}px)`;

      this.joyVec.x = kx / maxRadius;
      this.joyVec.y = ky / maxRadius;
    };

    joystickZone.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        updateFromClient(t.clientX, t.clientY);
      },
      { passive: false }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (this.joyTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joyTouchId) {
            updateFromClient(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: true }
    );

    const endJoy = (e: TouchEvent) => {
      if (this.joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          this.resetJoystick();
          break;
        }
      }
    };
    window.addEventListener('touchend', endJoy);
    window.addEventListener('touchcancel', endJoy);
  }

  private resetJoystick(): void {
    this.joyTouchId = null;
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.opts.joystickKnob.style.transform = 'translate(0px, 0px)';
  }

  private bindCameraOrbit(): void {
    const el = this.opts.domElement;

    // Souris (PC)
    el.addEventListener('mousedown', (e) => {
      if (!this.enabled || e.button !== 0) return;
      this.isMouseDragging = true;
      this.lastDrag.x = e.clientX;
      this.lastDrag.y = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.enabled || !this.isMouseDragging) return;
      const dx = e.clientX - this.lastDrag.x;
      const dy = e.clientY - this.lastDrag.y;
      this.lastDrag.x = e.clientX;
      this.lastDrag.y = e.clientY;

      this.yaw -= dx * 0.0065;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, 0.06, 0.88);
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDragging = false;
    });

    // Tactile (glisser le doigt hors joystick)
    el.addEventListener(
      'touchstart',
      (e) => {
        if (!this.enabled) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier !== this.joyTouchId && this.dragTouchId === null) {
            this.dragTouchId = t.identifier;
            this.lastDrag.x = t.clientX;
            this.lastDrag.y = t.clientY;
            break;
          }
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (!this.enabled || this.dragTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.dragTouchId) {
            const dx = t.clientX - this.lastDrag.x;
            const dy = t.clientY - this.lastDrag.y;
            this.lastDrag.x = t.clientX;
            this.lastDrag.y = t.clientY;

            this.yaw -= dx * 0.0075;
            this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.005, 0.06, 0.88);
            break;
          }
        }
      },
      { passive: true }
    );

    const endDrag = (e: TouchEvent) => {
      if (this.dragTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.dragTouchId) {
          this.dragTouchId = null;
          break;
        }
      }
    };
    window.addEventListener('touchend', endDrag);
    window.addEventListener('touchcancel', endDrag);
  }

  /** Calcule le vecteur de déplacement dans le repère de la caméra */
  public getMovement(): MovementResult {
    if (!this.enabled) {
      return { moveX: 0, moveZ: 0, speedRatio: 0 };
    }

    let inputX = this.joyVec.x;
    let inputY = this.joyVec.y;

    if (this.keys.has('z') || this.keys.has('w') || this.keys.has('arrowup')) inputY -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) inputY += 1;
    if (this.keys.has('q') || this.keys.has('a') || this.keys.has('arrowleft')) inputX -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) inputX += 1;

    const len = Math.hypot(inputX, inputY);
    if (len < 0.06) {
      return { moveX: 0, moveZ: 0, speedRatio: 0 };
    }

    const clampedLen = Math.min(1, len);
    const nx = inputX / len;
    const ny = inputY / len;

    // Projection relative à l'orientation yaw de la caméra
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    // Avant = (-sinY, -cosY), Droite = (cosY, -sinY)
    const moveX = (nx * cosY + ny * sinY) * clampedLen;
    const moveZ = (-nx * sinY + ny * cosY) * clampedLen;

    return { moveX, moveZ, speedRatio: clampedLen };
  }

  /** Met à jour la caméra 3e personne avec lissage lerp propre */
  public updateFollowCamera(camera: THREE.PerspectiveCamera, targetPos: THREE.Vector3, dt: number): void {
    const horizDist = Math.cos(this.pitch) * this.camDist;
    const vertHeight = Math.sin(this.pitch) * this.camDist + 1.45;

    const desiredPos = new THREE.Vector3(
      targetPos.x + Math.sin(this.yaw) * horizDist,
      Math.max(0.85, targetPos.y + vertHeight),
      targetPos.z + Math.cos(this.yaw) * horizDist
    );

    const desiredLook = new THREE.Vector3(targetPos.x, targetPos.y + 1.35, targetPos.z);

    const alpha = 1 - Math.exp(-7.5 * dt);
    this.currentCamPos.lerp(desiredPos, alpha);
    this.currentLookAt.lerp(desiredLook, alpha);

    camera.position.copy(this.currentCamPos);
    camera.lookAt(this.currentLookAt);
  }
}
