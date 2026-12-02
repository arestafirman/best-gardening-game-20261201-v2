// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps,
// and the renderer paints what is there. The clock runs the day from 06:00 to 02:00; Space
// ends the day early. Clicking a bed plants, waters or harvests depending on its state.
//
// ?seed=N fixes the weather and customer rolls. ?shot=cover|cook|night|harvest (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createWorld, createRandom } from './world.js';
import { ACTION_END_DAY, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best total then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_END_DAY) {
      world.endDay();
      announce('Hari ' + world.state.day + ' dimulai.');
    }
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    renderer.draw(world.state, SCREEN_PLAY, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) world.state.clockRunning = false;
    else world.state.clockRunning = true;
  });

  announce('Kebun Pasar Malam. Tanam di siang hari, jual di pasar malam.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
