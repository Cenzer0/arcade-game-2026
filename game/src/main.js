// NOVA SALVAGE — boot and frame loop. The game runs on a fixed 1/60 s
// step with an accumulator, so play speed never depends on the display.
// With ?shot=title|play|combo|over in the URL the page stages that scene
// from a fixed seed, draws one frame and raises window.__shotReady: that
// is how the screenshots in screenshots/ were taken, straight from this
// code running in desktop Chrome.
import { WORLD_H, WORLD_W } from './entities.js';
import { createInput, consumeOneShots } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { STEP, createWorld, startGame, stepWorld } from './world.js';
import { toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261202') >>> 0;

let world;
if (shotName) {
  world = stageShot(shotName, seed);
  render(ctx, world);
  window.__shotReady = true;
} else {
  world = createWorld((Date.now() % 2147483647) >>> 0);
  const input = createInput(canvas);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;

    if (input.mutePressed) toggleMute();
    if (input.pausePressed && world.state === 'play') {
      world.paused = !world.paused;
    }
    if (world.state === 'title' && (input.confirmPressed || input.firePressed)) {
      unlockAudio();
      startGame(world);
    } else if (world.state === 'over' && world.overTimer > 0.6 && (input.confirmPressed || input.firePressed)) {
      unlockAudio();
      startGame(world);
    }
    if (input.firePressed) unlockAudio();

    while (acc >= STEP) {
      stepWorld(world, input, STEP);
      acc -= STEP;
    }
    if (world.state === 'over') world.overTimer += dt;
    consumeOneShots(input);
    render(ctx, world);
    requestAnimationFrame(frame);
  }

  // Keep the canvas the size the layout promises, whatever the window.
  function fit() {
    const scale = Math.min(window.innerWidth / WORLD_W, window.innerHeight / WORLD_H);
    canvas.style.width = `${Math.floor(WORLD_W * scale)}px`;
    canvas.style.height = `${Math.floor(WORLD_H * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();
  requestAnimationFrame(frame);
}
