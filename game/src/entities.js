// entities.js — the things that live in the void: the Kestrel skiff,
// lumen orbs, surge orbs, void mines, drifting shards, seeker drones
// and explosion particles. Each factory returns a plain object with
// its own small update step; the world owns the collections.

import { ARENA, MINE, ORB, PLAYER, SEEKER, SHARD, SURGE_ORB } from './config.js';

export function randomInArena(margin) {
  return {
    x: ARENA.margin + margin + Math.random() * (ARENA.width - 2 * (ARENA.margin + margin)),
    y: ARENA.margin + margin + Math.random() * (ARENA.height - 2 * (ARENA.margin + margin)),
  };
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function createPlayer() {
  const start = { x: ARENA.width / 2, y: ARENA.height / 2 };
  return {
    kind: 'player',
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    invulnerableUntil: 0,
    dashUntil: 0,
    dashCooldownUntil: 0,
    dashX: 0,
    dashY: 0,
    trail: [],
    reset() {
      this.x = start.x;
      this.y = start.y;
      this.vx = 0;
      this.vy = 0;
      this.angle = -Math.PI / 2;
      this.lives = PLAYER.startLives;
      this.invulnerableUntil = 0;
      this.dashUntil = 0;
      this.dashCooldownUntil = 0;
      this.trail = [];
    },
  };
}

export function createLumenOrb() {
  const pos = randomInArena(ORB.radius + 12);
  return {
    kind: 'orb',
    x: pos.x,
    y: pos.y,
    radius: ORB.radius,
    phase: Math.random() * Math.PI * 2,
    age: 0,
    // Orbs drift slowly so the field never feels frozen.
    vx: (Math.random() - 0.5) * 12,
    vy: (Math.random() - 0.5) * 12,
  };
}

export function createSurgeOrbNear(mines) {
  // Risk/reward by construction: the surge orb spawns within reach of
  // a mine, so grabbing it means flying close to something deadly.
  const anchor = mines.length > 0
    ? mines[Math.floor(Math.random() * mines.length)]
    : { x: ARENA.width / 2, y: ARENA.height / 2 };
  const angle = Math.random() * Math.PI * 2;
  const dist = 46 + Math.random() * (SURGE_ORB.nearMineDistance - 46);
  const x = Math.min(ARENA.width - ARENA.margin - 16, Math.max(ARENA.margin + 16, anchor.x + Math.cos(angle) * dist));
  const y = Math.min(ARENA.height - ARENA.margin - 16, Math.max(ARENA.margin + 16, anchor.y + Math.sin(angle) * dist));
  return {
    kind: 'surge',
    x,
    y,
    radius: SURGE_ORB.radius,
    phase: Math.random() * Math.PI * 2,
    age: 0,
    lifetime: SURGE_ORB.lifetime,
  };
}

export function createMine(speedScale) {
  const pos = randomInArena(MINE.radius + 20);
  const angle = Math.random() * Math.PI * 2;
  const speed = (MINE.driftMin + Math.random() * (MINE.driftMax - MINE.driftMin)) * speedScale;
  return {
    kind: 'mine',
    x: pos.x,
    y: pos.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: MINE.radius,
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * MINE.spinSpeed * 2,
    blink: Math.random() * Math.PI * 2,
  };
}

export function createShard(speedScale) {
  // Shards enter from a random arena edge and streak straight across.
  const edge = Math.floor(Math.random() * 4);
  const speed = (SHARD.speedMin + Math.random() * (SHARD.speedMax - SHARD.speedMin)) * speedScale;
  const angle = Math.random() * Math.PI * 2;
  let x = 0;
  let y = 0;
  if (edge === 0) { x = Math.random() * ARENA.width; y = ARENA.margin; }
  if (edge === 1) { x = Math.random() * ARENA.width; y = ARENA.height - ARENA.margin; }
  if (edge === 2) { x = ARENA.margin; y = Math.random() * ARENA.height; }
  if (edge === 3) { x = ARENA.width - ARENA.margin; y = Math.random() * ARENA.height; }
  return {
    kind: 'shard',
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: SHARD.radius,
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * 6,
  };
}

export function createSeeker() {
  // Seekers spawn at a random edge and slowly home in on the player.
  const edge = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  if (edge === 0) { x = Math.random() * ARENA.width; y = ARENA.margin; }
  if (edge === 1) { x = Math.random() * ARENA.width; y = ARENA.height - ARENA.margin; }
  if (edge === 2) { x = ARENA.margin; y = Math.random() * ARENA.height; }
  if (edge === 3) { x = ARENA.width - ARENA.margin; y = Math.random() * ARENA.height; }
  return {
    kind: 'seeker',
    x,
    y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: SEEKER.radius,
    pulse: Math.random() * Math.PI * 2,
  };
}

export function createExplosion(x, y, color, count) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 260;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.5 + Math.random() * 0.6,
      age: 0,
      size: 1.5 + Math.random() * 3.5,
      color,
    });
  }
  return particles;
}
