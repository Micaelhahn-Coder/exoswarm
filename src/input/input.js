export class InputManager {
  constructor(targetEl = document.body) {
    this.targetEl = targetEl;
    this.keys = new Set();
    this.yaw = 0;
    this.pitch = 0;
    this.locked = false;
    this.mouseLeft = false;
    this.grenadeQueued = false;

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.locked && e.code === 'KeyG' && !e.repeat) {
        this.grenadeQueued = true;
      }
    });

    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.targetEl.addEventListener('click', () => {
      if (!this.locked) this.targetEl.requestPointerLock();
    });

    window.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) this.mouseLeft = true;
      if (e.button === 2) this.grenadeQueued = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseLeft = false;
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.locked) e.preventDefault();
    });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.targetEl;
      if (!this.locked) {
        this.mouseLeft = false;
        this.grenadeQueued = false;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      const sens = 0.0022;
      this.yaw -= e.movementX * sens;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - e.movementY * sens));
    });
  }

  getSnapshot() {
    const moveF = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const moveR = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const throwGrenade = this.grenadeQueued;
    this.grenadeQueued = false;

    return {
      moveF,
      moveR,
      jump: this.keys.has('Space'),
      crouch: this.keys.has('ControlLeft') || this.keys.has('KeyC'),
      fire: this.locked && this.mouseLeft,
      throwGrenade,
      reload: this.keys.has('KeyR'),
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}
