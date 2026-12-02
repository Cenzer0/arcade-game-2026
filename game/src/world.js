// The rules of NOVA SALVAGE: waves, scoring, the combo chain, hull loss,
// near misses and the tether. One fixed step (STEP = 1/60 s) moves the
// world; the render loop in main.js feeds it real time in fixed slices.
import { makeRng, pick, range } from './rng.js';
import {
  SHIP_RADIUS,
  WORLD_H,
  WORLD_W,
  makeCore,
  makeDebris,
  makeFloatText,
  makeShip,
  makeSpark,
  stepFx,
} from './entities.js';
import { sfxCollect, sfxFire, sfxGameOver, sfxHit, sfxNearMiss, sfxWaveClear } from './audio.js';

export const STEP = 1 / 60;
export const CHAIN_WINDOW = 3.0;
export const MAX_MULTIPLIER = 5;
export const TETHER_RANGE = 330;
export const BOLT_SPEED = 920;

const EDGES = ['left', 'right', 'top', 'bottom'];

/** How many cores a wave asks for before it clears. */
export function waveQuota(wave) {
  return 6 + wave * 2;
}

/** How many rocks drift in a wave (capped so the field stays readable). */
export function waveDebris(wave) {
  return Math.min(26, 5 + wave * 3);
}

/** A fresh world: title screen, no score, best read from local storage. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      speed: range(rng, 4, 18),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: range(rng, 120, 260),
      hue: pick(rng, [265, 200, 320, 20]),
    });
  }
  let best = 0;
  try {
    best = Number(window.localStorage.getItem('nova-salvage-best') || 0) || 0;
  } catch {
    best = 0;
  }
  return {
    rng,
    seed,
    state: 'title',
    paused: false,
    ship: makeShip(),
    debris: [],
    cores: [],
    particles: [],
    floats: [],
    stars,
    nebulae,
    wave: 1,
    score: 0,
    best,
    collected: 0,
    multiplier: 1,
    chain: 0,
    waveClearTimer: 0,
    shake: 0,
    time: 0,
    banner: '',
    bannerTimer: 0,
    overTimer: 0,
  };
}

/** Start wave `wave`: fresh rocks at the edges, cores scattered inside. */
export function startWave(world, wave) {
  world.wave = wave;
  world.collected = 0;
  world.debris = [];
  world.cores = [];
  const n = waveDebris(wave);
  for (let i = 0; i < n; i += 1) {
    world.debris.push(makeDebris(world.rng, wave, EDGES[i % EDGES.length]));
  }
  const cores = Math.min(6, waveQuota(wave));
  for (let i = 0; i < cores; i += 1) {
    world.cores.push(makeCore(world.rng, wave));
  }
  world.banner = `WAVE ${wave}`;
  world.bannerTimer = 2.0;
}

/** Begin a run from the title screen. */
export function startGame(world) {
  world.ship = makeShip();
  world.score = 0;
  world.multiplier = 1;
  world.chain = 0;
  world.particles = [];
  world.floats = [];
  world.shake = 0;
  world.state = 'play';
  world.paused = false;
  startWave(world, 1);
}

/** Keep a body inside the field, bouncing softly off the walls. */
function bounce(body, r) {
  if (body.x < r) {
    body.x = r;
    body.vx = Math.abs(body.vx) * 0.8;
  } else if (body.x > WORLD_W - r) {
    body.x = WORLD_W - r;
    body.vx = -Math.abs(body.vx) * 0.8;
  }
  if (body.y < r) {
    body.y = r;
    body.vy = Math.abs(body.vy) * 0.8;
  } else if (body.y > WORLD_H - r) {
    body.y = WORLD_H - r;
    body.vy = -Math.abs(body.vy) * 0.8;
  }
}

/** Fire the tether bolt toward the mouse aim. */
function fireBolt(world) {
  const ship = world.ship;
  if (ship.boltCooldown > 0 || ship.bolt) return;
  ship.bolt = {
    x: ship.x + Math.cos(ship.aim) * 20,
    y: ship.y + Math.sin(ship.aim) * 20,
    vx: Math.cos(ship.aim) * BOLT_SPEED,
    vy: Math.sin(ship.aim) * BOLT_SPEED,
    travelled: 0,
  };
  ship.boltCooldown = 0.35;
  sfxFire();
}

/** A core is reeled in: pay its value times the combo multiplier. */
function collectCore(world, core) {
  const gained = core.value * world.multiplier;
  world.score += gained;
  world.floats.push(makeFloatText(core.x, core.y - 14, `+${gained}`, core.color));
  world.particles.push(...makeSpark(world.rng, core.x, core.y, core.color, 14, 190));
  if (world.chain > 0) {
    world.multiplier = Math.min(MAX_MULTIPLIER, world.multiplier + 1);
  }
  world.chain = CHAIN_WINDOW;
  world.collected += 1;
  sfxCollect(world.multiplier);
  if (world.collected >= waveQuota(world.wave)) {
    const bonus = 100 * world.wave;
    world.score += bonus;
    world.floats.push(makeFloatText(WORLD_W / 2, WORLD_H / 2 - 60, `WAVE BONUS +${bonus}`, '#ffd166'));
    world.state = 'waveclear';
    world.waveClearTimer = 2.4;
    sfxWaveClear();
  } else if (world.cores.length < Math.min(6, waveQuota(world.wave) - world.collected)) {
    world.cores.push(makeCore(world.rng, world.wave));
  }
}

/** A rock hit the skiff: lose a hull, or end the run. */
function hitShip(world, rock) {
  const ship = world.ship;
  ship.hulls -= 1;
  ship.invuln = 2.0;
  world.shake = 14;
  world.multiplier = 1;
  world.chain = 0;
  world.particles.push(...makeSpark(world.rng, ship.x, ship.y, '#ff6b6b', 26, 320));
  world.floats.push(makeFloatText(ship.x, ship.y - 26, 'HULL BREACH!', '#ff6b6b'));
  // Shove the rock away so it cannot hit twice in one pass.
  const dx = rock.x - ship.x;
  const dy = rock.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  rock.vx = (dx / d) * 160;
  rock.vy = (dy / d) * 160;
  sfxHit();
  if (ship.hulls <= 0) {
    world.state = 'over';
    world.overTimer = 0;
    world.particles.push(...makeSpark(world.rng, ship.x, ship.y, '#ffd166', 60, 420));
    if (world.score > world.best) {
      world.best = world.score;
      try {
        window.localStorage.setItem('nova-salvage-best', String(world.best));
      } catch {
        // Storage may be unavailable; the score still shows this run.
      }
    }
    sfxGameOver();
  }
}

/** One fixed step of play: thrust, tether, rocks, cores, collisions. */
export function stepWorld(world, input, dt = STEP) {
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  stepFx(world, dt);

  if (world.state === 'waveclear') {
    world.waveClearTimer -= dt;
    for (const rock of world.debris) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
      bounce(rock, rock.r);
    }
    if (world.waveClearTimer <= 0) startWave(world, world.wave + 1);
    return;
  }
  if (world.state !== 'play' || world.paused) return;

  const ship = world.ship;
  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.boltCooldown > 0) ship.boltCooldown -= dt;
  if (world.chain > 0) {
    world.chain -= dt;
    if (world.chain <= 0) world.multiplier = 1;
  }

  // Aim follows the mouse; thrust follows WASD / arrows.
  ship.aim = Math.atan2(input.mouseY - ship.y, input.mouseX - ship.x);
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  ship.thrusting = ax !== 0 || ay !== 0;
  ship.boosting = false;
  if (ship.thrusting) {
    const len = Math.hypot(ax, ay) || 1;
    let accel = 430;
    if (input.boost && ship.energy > 8) {
      accel = 720;
      ship.boosting = true;
      ship.energy = Math.max(0, ship.energy - 46 * dt);
    }
    ship.vx += (ax / len) * accel * dt;
    ship.vy += (ay / len) * accel * dt;
    if (ship.boosting) {
      world.particles.push(...makeSpark(world.rng, ship.x, ship.y, '#7ef0c1', 1, 60));
    }
  }
  if (!ship.boosting) ship.energy = Math.min(100, ship.energy + 17 * dt);
  const drag = Math.exp(-0.9 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  const maxSpeed = ship.boosting ? 660 : 430;
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  bounce(ship, SHIP_RADIUS);

  if (input.firePressed || input.mouseDown) fireBolt(world);

  // The tether bolt flies out, hooks the first core it nears, and dies.
  if (ship.bolt) {
    const b = ship.bolt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.travelled += BOLT_SPEED * dt;
    let hooked = null;
    for (const core of world.cores) {
      if (!core.reeled && Math.hypot(core.x - b.x, core.y - b.y) < core.r + 14) {
        hooked = core;
        break;
      }
    }
    if (hooked) {
      hooked.reeled = true;
      ship.bolt = null;
    } else if (b.travelled > TETHER_RANGE || b.x < 0 || b.x > WORLD_W || b.y < 0 || b.y > WORLD_H) {
      ship.bolt = null;
    }
  }

  // Reeled cores fly to the skiff; the rest drift and shimmer.
  for (const core of world.cores) {
    core.pulse += dt * 4;
    if (core.reeled) {
      const dx = ship.x - core.x;
      const dy = ship.y - core.y;
      const d = Math.hypot(dx, dy) || 1;
      core.x += (dx / d) * 720 * dt;
      core.y += (dy / d) * 720 * dt;
      if (d < SHIP_RADIUS + 8) {
        core.collected = true;
        collectCore(world, core);
      }
    } else {
      core.x += core.vx * dt;
      core.y += core.vy * dt;
      bounce(core, core.r + 6);
    }
  }
  world.cores = world.cores.filter((c) => !c.collected);

  // Rocks tumble on; a graze that misses by a hair pays for the risk.
  for (const rock of world.debris) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    bounce(rock, rock.r);
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (ship.invuln <= 0 && d < rock.r + SHIP_RADIUS - 2) {
      hitShip(world, rock);
      if (world.state !== 'play') return;
    } else if (!rock.grazed && ship.invuln <= 0 && d < rock.r + SHIP_RADIUS + 26) {
      rock.grazed = true;
      world.score += 25;
      world.floats.push(makeFloatText(ship.x, ship.y - 30, 'CLOSE CALL +25', '#9ecbff'));
      sfxNearMiss();
    }
    if (d > rock.r + SHIP_RADIUS + 90) rock.grazed = false;
  }
}
