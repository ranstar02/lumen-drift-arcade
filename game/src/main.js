// main.js — LUMEN DRIFT entry point.
// Wires the canvas, input, sound bank, world and renderer together and
// runs the fixed-step loop. Also exposes the debug hook the screenshots
// and play-tests use to stage a scene from the real game code.

import { ARENA } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createWorld, PHASE } from './world.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const input = createInput(canvas);
const sound = createSoundBank();
const world = createWorld(sound);
const renderer = createRenderer(canvas);

// A few ambient orbs drift behind the title screen.
world.debug.setWave(1);
world.state.phase = PHASE.TITLE;
world.state.orbs = world.state.orbs.slice(0, 5);
world.state.mines = [];
world.state.shards = [];
world.state.seekers = [];

let lastTimestamp = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;

function handlePhaseKeys() {
  if (input.wasPressed('KeyM')) sound.toggleMute();
  if (world.state.phase === PHASE.TITLE) {
    if (input.wasPressed('Enter') || input.mouseWasClicked() || input.dashRequested()) {
      sound.unlock();
      world.startGame();
    }
    return;
  }
  if (world.state.phase === PHASE.GAME_OVER) {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.mouseWasClicked()) {
      sound.unlock();
      world.startGame();
    }
    return;
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    world.togglePause();
    return;
  }
  if (input.wasPressed('KeyR')) {
    world.startGame();
    return;
  }
  if (input.wasPressed('Enter')) sound.unlock();
}

function frame(timestamp) {
  const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  handlePhaseKeys();
  accumulator += elapsed;
  let steps = 0;
  while (accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
    world.update(STEP, input);
    accumulator -= STEP;
    steps += 1;
  }
  if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;
  renderer.render(world, world.state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Debug hook: staging helpers for screenshots and automated play-tests.
// Everything here drives the real world object — nothing is faked.
window.__lumen = {
  state: () => world.debug.state(),
  positions: () => world.debug.positions(),
  start: () => world.startGame(),
  setWave: (wave) => world.debug.setWave(wave),
  setScore: (score) => world.debug.setScore(score),
  setCombo: (combo) => world.debug.setCombo(combo),
  forceGameOver: (score, wave, bestCombo) => world.debug.forceGameOver(score, wave, bestCombo),
  pause: () => world.togglePause(),
};

requestAnimationFrame(frame);
