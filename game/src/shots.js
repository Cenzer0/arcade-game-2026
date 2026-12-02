// The screenshot scenes behind ?shot=title|play|combo|over. Each one
// plays the real rules forward from a fresh world, steered by a simple
// autopilot — thrust toward the nearest core, fire the tether when roughly
// aimed — so every frame is what the real game looks like, and the same
// seed always gives the same frame.
import { STEP, createWorld, startGame, stepWorld } from './world.js';

/** The autopilot's input for one step: chase the nearest loose core. */
function autopilot(world) {
  const ship = world.ship;
  let target = null;
  let best = Infinity;
  for (const core of world.cores) {
    if (core.reeled) continue;
    const d = Math.hypot(core.x - ship.x, core.y - ship.y);
    if (d < best) {
      best = d;
      target = core;
    }
  }
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    mouseX: ship.x,
    mouseY: ship.y - 100,
    mouseDown: false,
    firePressed: false,
    pausePressed: false,
    mutePressed: false,
    confirmPressed: false,
  };
  if (!target) return input;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  input.right = dx > 24;
  input.left = dx < -24;
  input.down = dy > 24;
  input.up = dy < -24;
  input.mouseX = target.x;
  input.mouseY = target.y;
  const aim = Math.atan2(dy, dx);
  const aimDiff = Math.abs(((aim - ship.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  if (best < 330 && aimDiff < 0.25 && !ship.bolt) input.firePressed = true;
  return input;
}

/** Step the world with the autopilot until `stop` says enough, or the cap. */
function flyFor(world, seconds, stop) {
  const maxSteps = Math.floor(seconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    stepWorld(world, autopilot(world));
    if (world.state !== 'play') break;
    if (stop && stop(world)) break;
  }
}

/** Set `world` to the named scene. Returns the seed used, for the record. */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'title') {
    // Title over a live field: one wave staged behind the panel.
    startGame(world);
    flyFor(world, 6);
    world.state = 'title';
    world.ship = world.ship;
    return world;
  }
  if (name === 'play') {
    // Mid-wave-one action: cores reeled, rocks closing in, score ticking.
    startGame(world);
    flyFor(world, 14, (w) => w.score >= 150);
    return world;
  }
  if (name === 'combo') {
    // A hot chain: multiplier at x4, several cores reeled in a row.
    startGame(world);
    flyFor(world, 40, (w) => w.multiplier >= 4 && w.score >= 400);
    return world;
  }
  // over: fly with no dodging — hold still and let the rocks come.
  startGame(world);
  const maxSteps = Math.floor(120 / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    stepWorld(world, {
      up: false,
      down: false,
      left: false,
      right: false,
      boost: false,
      mouseX: world.ship.x,
      mouseY: world.ship.y - 100,
      mouseDown: false,
      firePressed: false,
      pausePressed: false,
      mutePressed: false,
      confirmPressed: false,
    });
    if (world.state === 'over') break;
  }
  return world;
}
