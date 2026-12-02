import { getMaxFloorInRadius } from './map.js';

const RADIUS = 0.42;
const STEP_HEIGHT = 0.8;
const GRAVITY = 22;
const JUMP_VEL = 7.2;

export function updatePlayer(p, input, dt) {
  p.prevX = p.x;
  p.prevY = p.y;
  p.prevZ = p.z;
  p.prevEye = p.eye;

  p.yaw = input.yaw;
  p.pitch = input.pitch;
  p.crouching = input.crouch;

  const speed = p.crouching ? 3.6 : 6.8;
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);

  let dx = (-sin * input.moveF) + (cos * input.moveR);
  let dz = (-cos * input.moveF) + (-sin * input.moveR);
  const len = Math.hypot(dx, dz);
  if (len > 0) {
    dx = (dx / len) * speed * dt;
    dz = (dz / len) * speed * dt;
  }

  // Colisão separada por eixo (desliza nas paredes)
  if (getMaxFloorInRadius(p.x + dx, p.z, RADIUS) <= p.y + STEP_HEIGHT) p.x += dx;
  if (getMaxFloorInRadius(p.x, p.z + dz, RADIUS) <= p.y + STEP_HEIGHT) p.z += dz;

  // Gravidade, pulo e subida de degraus
  const floorY = getMaxFloorInRadius(p.x, p.z, RADIUS);
  if (input.jump && p.onGround) {
    p.vy = JUMP_VEL;
    p.onGround = false;
  }

  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;

  if (p.y <= floorY) {
    p.y = floorY;
    p.vy = 0;
    p.onGround = true;
  } else {
    p.onGround = false;
  }

  const targetEye = p.crouching ? 1.0 : 1.65;
  p.eye += (targetEye - p.eye) * Math.min(1, dt * 15);
}