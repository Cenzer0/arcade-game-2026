// The moving things in NOVA SALVAGE: the salvage skiff, tumbling debris
// rocks, glowing cores to reel in, the tether bolt, sparks and floating
// score text. Plain data plus the small updates each kind needs; the
// wave rules that spawn them live in world.js.
import { angle, pick, range } from './rng.js';

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const SHIP_RADIUS = 14;

const CORE_COLORS = ['#ffd166', '#7ef0c1', '#ff8fa3', '#9ecbff'];

/** The player's skiff, parked mid-field at the start of a run. */
export function makeShip() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    vx: 0,
    vy: 0,
    aim: -Math.PI / 2,
    hulls: 3,
    invuln: 0,
    energy: 100,
    boosting: false,
    thrusting: false,
    bolt: null,
    boltCooldown: 0,
  };
}

/** A tumbling rock: a jagged polygon with a spin and a drift. */
export function makeDebris(rng, wave, edge) {
  const r = range(rng, 14, 30) + Math.min(8, wave);
  const speed = range(rng, 24, 62) + wave * 4;
  let x;
  let y;
  let a = angle(rng);
  if (edge === 'left') {
    x = -r - 10;
    y = range(rng, 0, WORLD_H);
    a = range(rng, -0.9, 0.9);
  } else if (edge === 'right') {
    x = WORLD_W + r + 10;
    y = range(rng, 0, WORLD_H);
    a = Math.PI + range(rng, -0.9, 0.9);
  } else if (edge === 'top') {
    x = range(rng, 0, WORLD_W);
    y = -r - 10;
    a = Math.PI / 2 + range(rng, -0.9, 0.9);
  } else {
    x = range(rng, 0, WORLD_W);
    y = WORLD_H + r + 10;
    a = -Math.PI / 2 + range(rng, -0.9, 0.9);
  }
  const verts = [];
  const n = 7 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i += 1) {
    verts.push(range(rng, 0.72, 1.12));
  }
  return {
    kind: 'debris',
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    r,
    rot: angle(rng),
    spin: range(rng, -1.4, 1.4),
    verts,
    shade: pick(rng, ['#8a7f8d', '#7a6f7d', '#9a8f96', '#6e6470']),
    grazed: false,
  };
}

/** A glowing salvage core, drifting slowly until the tether reels it in. */
export function makeCore(rng, wave) {
  const margin = 90;
  return {
    kind: 'core',
    x: range(rng, margin, WORLD_W - margin),
    y: range(rng, margin, WORLD_H - margin),
    vx: range(rng, -14, 14),
    vy: range(rng, -14, 14),
    r: 11,
    color: pick(rng, CORE_COLORS),
    pulse: range(rng, 0, Math.PI * 2),
    reeled: false,
    value: 50 + wave * 10,
  };
}

/** A short-lived spark from a hit, a pickup or an engine flare. */
export function makeSpark(rng, x, y, color, count, speed) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = angle(rng);
    const s = range(rng, speed * 0.3, speed);
    out.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(rng, 0.3, 0.7),
      maxLife: 0.7,
      color,
      size: range(rng, 1.5, 3.5),
    });
  }
  return out;
}

/** Text that rises and fades where a score event happened. */
export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

/** Step every particle and floating text forward; drop the dead ones. */
export function stepFx(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.floats) {
    t.y -= 34 * dt;
    t.life -= dt;
  }
  world.floats = world.floats.filter((t) => t.life > 0);
}
