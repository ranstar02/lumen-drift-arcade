// config.js — every tunable number for LUMEN DRIFT in one place.
// The arena, the player skiff, the pickups, the hazards and the waves
// all read their numbers from here, so balancing is a one-file job.

export const ARENA = {
  width: 960,
  height: 640,
  // A soft glowing border the skiff bounces off of; nothing may leave it.
  margin: 26,
};

export const PALETTE = {
  backgroundTop: '#0a0626',
  backgroundBottom: '#150a3d',
  starDim: '#8f7fd6',
  starBright: '#e8e4ff',
  cyan: '#37f5e8',
  cyanDim: '#1d8f88',
  magenta: '#ff3df0',
  gold: '#ffd23d',
  red: '#ff4d5e',
  white: '#f4f2ff',
  hudPanel: 'rgba(10, 6, 38, 0.55)',
};

export const PLAYER = {
  radius: 15,
  accel: 1500,
  drag: 2.6,
  maxSpeed: 330,
  // Dash: a short burst with brief invulnerability, on a cooldown.
  dashSpeed: 760,
  dashTime: 0.16,
  dashCooldown: 1.5,
  invulnerableAfterHit: 1.6,
  startLives: 3,
};

export const ORB = {
  radius: 9,
  points: 10,
  // A fresh orb appears this long after one is collected.
  respawnDelay: 0.7,
  // How many plain lumen orbs drift around at once.
  targetCount: 7,
  pulseSpeed: 3.2,
};

export const SURGE_ORB = {
  radius: 12,
  points: 50,
  // Surge orbs are the risk/reward pickup: they always spawn close to a mine.
  nearMineDistance: 120,
  lifetime: 9,
};

export const MINE = {
  radius: 15,
  pointsWhenDashed: 25,
  driftMin: 14,
  driftMax: 46,
  // Mines slowly wander and wrap around the arena edges.
  spinSpeed: 0.9,
};

export const SHARD = {
  radius: 8,
  speedMin: 90,
  speedMax: 170,
  pointsWhenDashed: 25,
};

export const SEEKER = {
  radius: 13,
  speed: 88,
  turnRate: 2.4,
  // Seekers only join from this wave onward.
  firstWave: 3,
  pointsWhenDashed: 40,
};

export const WAVE = {
  // Seconds of calm between one wave's clear and the next wave's banner.
  breakSeconds: 2.5,
  // Extra mines per wave beyond the base count.
  minesBase: 4,
  minesPerWave: 2,
  maxMines: 16,
  // Extra shards from wave 2 onward.
  shardsBase: 1,
  shardsPerWave: 1,
  maxShards: 8,
  // Wave speed multiplier, applied to mine drift and shard speed.
  speedPerWave: 0.09,
  // A wave is cleared once the player collects this many orbs.
  orbsToClear: 8,
};

export const COMBO = {
  // Each pickup in a row without taking a hit adds one combo step.
  step: 0.5,
  maxMultiplier: 5,
  // The combo meter drains after this many seconds without a pickup.
  decaySeconds: 4,
};

export const FX = {
  particleCount: 26,
  shakeOnHit: 14,
  shakeDecay: 34,
  flashOnHit: 0.22,
};

export const AUDIO = {
  masterGain: 0.16,
};
