// world.js — the game state and its rules.
// Owns the player, the hazard and pickup collections, the score and
// combo, the wave flow and every collision. Rendering never touches
// these numbers directly; it reads the snapshot this module exposes.

import {
  ARENA, COMBO, FX, MINE, ORB, PLAYER, SEEKER, SHARD, SURGE_ORB, WAVE,
} from './config.js';
import {
  createExplosion, createLumenOrb, createMine, createPlayer,
  createSeeker, createShard, createSurgeOrbNear, distance,
} from './entities.js';

export const PHASE = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  WAVE_CLEAR: 'wave-clear',
  GAME_OVER: 'game-over',
};

export function createWorld(sound) {
  const player = createPlayer();
  const state = {
    phase: PHASE.TITLE,
    time: 0,
    score: 0,
    bestCombo: 0,
    combo: 0,
    comboTimer: 0,
    wave: 1,
    orbsCollectedThisWave: 0,
    waveBreakTimer: 0,
    shake: 0,
    flash: 0,
    orbs: [],
    surge: null,
    surgeTimer: 5,
    mines: [],
    shards: [],
    seekers: [],
    particles: [],
    stars: [],
    orbRespawnTimer: 0,
    floaters: [],
  };

  // Three parallax star layers, built once and scrolled forever.
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 46 - layer * 10; i += 1) {
      state.stars.push({
        x: Math.random() * ARENA.width,
        y: Math.random() * ARENA.height,
        layer,
        size: 0.6 + layer * 0.7 + Math.random() * 0.8,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }

  function speedScale() {
    return 1 + (state.wave - 1) * WAVE.speedPerWave;
  }

  function mineCountForWave(wave) {
    return Math.min(WAVE.maxMines, WAVE.minesBase + (wave - 1) * WAVE.minesPerWave);
  }

  function shardCountForWave(wave) {
    if (wave < 2) return 0;
    return Math.min(WAVE.maxShards, WAVE.shardsBase + (wave - 2) * WAVE.shardsPerWave);
  }

  function seekerCountForWave(wave) {
    if (wave < SEEKER.firstWave) return 0;
    return Math.min(3, wave - SEEKER.firstWave + 1);
  }

  function spawnWave(wave) {
    state.mines = [];
    state.shards = [];
    state.seekers = [];
    state.orbs = [];
    state.surge = null;
    state.orbsCollectedThisWave = 0;
    for (let i = 0; i < mineCountForWave(wave); i += 1) state.mines.push(createMine(speedScale()));
    for (let i = 0; i < shardCountForWave(wave); i += 1) state.shards.push(createShard(speedScale()));
    for (let i = 0; i < seekerCountForWave(wave); i += 1) state.seekers.push(createSeeker());
    for (let i = 0; i < ORB.targetCount; i += 1) state.orbs.push(createLumenOrb());
    state.surgeTimer = 5;
  }

  function multiplier() {
    return 1 + Math.min(state.combo, 8) * COMBO.step;
  }

  function addScore(base) {
    const gained = Math.round(base * multiplier());
    state.score += gained;
    return gained;
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, age: 0, life: 0.9 });
  }

  function burst(x, y, color, count) {
    state.particles.push(...createExplosion(x, y, color, count));
  }

  function startDash(now) {
    if (now < player.dashCooldownUntil || state.phase !== PHASE.PLAYING) return;
    const moving = Math.hypot(player.vx, player.vy) > 20;
    const dx = moving ? player.vx / Math.hypot(player.vx, player.vy) : Math.cos(player.angle);
    const dy = moving ? player.vy / Math.hypot(player.vx, player.vy) : Math.sin(player.angle);
    player.dashX = dx;
    player.dashY = dy;
    player.dashUntil = now + PLAYER.dashTime;
    player.dashCooldownUntil = now + PLAYER.dashCooldown;
    player.invulnerableUntil = Math.max(player.invulnerableUntil, now + PLAYER.dashTime + 0.08);
    sound.dash();
  }

  function hitPlayer(now) {
    if (now < player.invulnerableUntil) return;
    player.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = FX.shakeOnHit;
    state.flash = FX.flashOnHit;
    burst(player.x, player.y, '#ff4d5e', FX.particleCount);
    sound.explosion();
    if (player.lives <= 0) {
      state.phase = PHASE.GAME_OVER;
      sound.gameOver();
      return;
    }
    player.invulnerableUntil = now + PLAYER.invulnerableAfterHit;
    player.x = ARENA.width / 2;
    player.y = ARENA.height / 2;
    player.vx = 0;
    player.vy = 0;
  }

  function destroyHazard(list, index, points, now) {
    const target = list[index];
    list.splice(index, 1);
    const gained = addScore(points);
    addFloater(target.x, target.y, `+${gained}`, '#ffd23d');
    burst(target.x, target.y, '#ffd23d', 18);
    sound.mineDestroyed();
    if (target.kind === 'mine') state.mines.push(createMine(speedScale()));
    if (target.kind === 'shard') state.shards.push(createShard(speedScale()));
    if (target.kind === 'seeker') state.seekers.push(createSeeker());
  }

  function updatePlayer(dt, input, now) {
    const move = input.moveVector();
    player.vx += move.x * PLAYER.accel * dt;
    player.vy += move.y * PLAYER.accel * dt;
    const dragFactor = Math.max(0, 1 - PLAYER.drag * dt);
    player.vx *= dragFactor;
    player.vy *= dragFactor;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed && now >= player.dashUntil) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    if (now < player.dashUntil) {
      player.vx = player.dashX * PLAYER.dashSpeed;
      player.vy = player.dashY * PLAYER.dashSpeed;
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (speed > 24) player.angle = Math.atan2(player.vy, player.vx);
    // Soft bounce off the arena border.
    if (player.x < ARENA.margin + player.radius) { player.x = ARENA.margin + player.radius; player.vx = Math.abs(player.vx) * 0.5; }
    if (player.x > ARENA.width - ARENA.margin - player.radius) { player.x = ARENA.width - ARENA.margin - player.radius; player.vx = -Math.abs(player.vx) * 0.5; }
    if (player.y < ARENA.margin + player.radius) { player.y = ARENA.margin + player.radius; player.vy = Math.abs(player.vy) * 0.5; }
    if (player.y > ARENA.height - ARENA.margin - player.radius) { player.y = ARENA.height - ARENA.margin - player.radius; player.vy = -Math.abs(player.vy) * 0.5; }
    // Engine trail: a fading ribbon behind the skiff.
    player.trail.unshift({ x: player.x, y: player.y, age: 0 });
    if (player.trail.length > 14) player.trail.pop();
    for (const dot of player.trail) dot.age += dt;
    if (input.dashRequested()) startDash(now);
  }

  function wrapInside(entity) {
    if (entity.x < ARENA.margin - 24) entity.x = ARENA.width - ARENA.margin + 20;
    if (entity.x > ARENA.width - ARENA.margin + 24) entity.x = ARENA.margin - 20;
    if (entity.y < ARENA.margin - 24) entity.y = ARENA.height - ARENA.margin + 20;
    if (entity.y > ARENA.height - ARENA.margin + 24) entity.y = ARENA.margin - 20;
  }

  function updateHazards(dt, now) {
    for (const mine of state.mines) {
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      mine.spin += mine.spinSpeed * dt;
      mine.blink += dt * 2.4;
      wrapInside(mine);
    }
    for (const shard of state.shards) {
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.spin += shard.spinSpeed * dt;
      wrapInside(shard);
    }
    for (const seeker of state.seekers) {
      const targetAngle = Math.atan2(player.y - seeker.y, player.x - seeker.x);
      let diff = targetAngle - seeker.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-SEEKER.turnRate * dt, Math.min(SEEKER.turnRate * dt, diff));
      seeker.angle += turn;
      const speed = SEEKER.speed * speedScale();
      seeker.vx = Math.cos(seeker.angle) * speed;
      seeker.vy = Math.sin(seeker.angle) * speed;
      seeker.x += seeker.vx * dt;
      seeker.y += seeker.vy * dt;
      seeker.pulse += dt * 5;
      // Seekers bounce off the border instead of wrapping.
      if (seeker.x < ARENA.margin + seeker.radius) { seeker.x = ARENA.margin + seeker.radius; seeker.angle = Math.PI - seeker.angle; }
      if (seeker.x > ARENA.width - ARENA.margin - seeker.radius) { seeker.x = ARENA.width - ARENA.margin - seeker.radius; seeker.angle = Math.PI - seeker.angle; }
      if (seeker.y < ARENA.margin + seeker.radius) { seeker.y = ARENA.margin + seeker.radius; seeker.angle = -seeker.angle; }
      if (seeker.y > ARENA.height - ARENA.margin - seeker.radius) { seeker.y = ARENA.height - ARENA.margin - seeker.radius; seeker.angle = -seeker.angle; }
    }
  }

  function updatePickups(dt) {
    for (const orb of state.orbs) {
      orb.age += dt;
      orb.phase += dt * ORB.pulseSpeed;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < ARENA.margin + orb.radius || orb.x > ARENA.width - ARENA.margin - orb.radius) orb.vx *= -1;
      if (orb.y < ARENA.margin + orb.radius || orb.y > ARENA.height - ARENA.margin - orb.radius) orb.vy *= -1;
    }
    state.surgeTimer -= dt;
    if (!state.surge && state.surgeTimer <= 0 && state.mines.length > 0) {
      state.surge = createSurgeOrbNear(state.mines);
    }
    if (state.surge) {
      state.surge.age += dt;
      state.surge.phase += dt * 5;
      if (state.surge.age > state.surge.lifetime) {
        state.surge = null;
        state.surgeTimer = 6;
      }
    }
    state.orbRespawnTimer -= dt;
    if (state.orbs.length < ORB.targetCount && state.orbRespawnTimer <= 0) {
      state.orbs.push(createLumenOrb());
      state.orbRespawnTimer = ORB.respawnDelay;
    }
  }

  function checkCollisions(now) {
    const dashing = now < player.dashUntil;
    // Pickups first: a dash through an orb still collects it.
    for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
      const orb = state.orbs[i];
      if (distance(player, orb) < player.radius + orb.radius + 4) {
        state.orbs.splice(i, 1);
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.comboTimer = COMBO.decaySeconds;
        const gained = addScore(ORB.points);
        addFloater(orb.x, orb.y, `+${gained}`, '#37f5e8');
        burst(orb.x, orb.y, '#37f5e8', 10);
        sound.pickup(state.combo);
        state.orbsCollectedThisWave += 1;
        state.orbRespawnTimer = ORB.respawnDelay;
      }
    }
    if (state.surge && distance(player, state.surge) < player.radius + state.surge.radius + 4) {
      const gained = addScore(SURGE_ORB.points);
      addFloater(state.surge.x, state.surge.y, `SURGE +${gained}`, '#ffd23d');
      burst(state.surge.x, state.surge.y, '#ffd23d', 22);
      sound.surgePickup();
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.comboTimer = COMBO.decaySeconds;
      state.surge = null;
      state.surgeTimer = 6;
      state.orbsCollectedThisWave += 1;
    }
    // Hazards: dashing destroys them, otherwise they cost a life.
    const hazardLists = [
      { list: state.mines, points: MINE.pointsWhenDashed },
      { list: state.shards, points: SHARD.pointsWhenDashed },
      { list: state.seekers, points: SEEKER.pointsWhenDashed },
    ];
    for (const { list, points } of hazardLists) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const hazard = list[i];
        if (distance(player, hazard) < player.radius + hazard.radius - 2) {
          if (dashing) destroyHazard(list, i, points, now);
          else hitPlayer(now);
          if (state.phase !== PHASE.PLAYING) return;
        }
      }
    }
  }

  function updateFx(dt) {
    state.shake = Math.max(0, state.shake - FX.shakeDecay * dt);
    state.flash = Math.max(0, state.flash - dt);
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.max(0, 1 - 2.2 * dt);
      p.vy *= Math.max(0, 1 - 2.2 * dt);
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.age += dt;
      f.y -= 34 * dt;
      if (f.age >= f.life) state.floaters.splice(i, 1);
    }
    for (const star of state.stars) {
      star.twinkle += dt * 1.6;
      star.x -= (0.4 + star.layer * 1.1) * dt;
      if (star.x < 0) star.x = ARENA.width;
    }
    if (state.combo > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
  }

  function startGame() {
    player.reset();
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.comboTimer = 0;
    state.wave = 1;
    state.particles = [];
    state.floaters = [];
    state.shake = 0;
    state.flash = 0;
    spawnWave(1);
    state.phase = PHASE.PLAYING;
  }

  return {
    state,
    player,
    PHASE,

    startGame,

    togglePause() {
      if (state.phase === PHASE.PLAYING) state.phase = PHASE.PAUSED;
      else if (state.phase === PHASE.PAUSED) state.phase = PHASE.PLAYING;
    },

    update(dt, input) {
      const now = state.time;
      state.time += dt;
      if (state.phase === PHASE.PLAYING) {
        updatePlayer(dt, input, now);
        updateHazards(dt, now);
        updatePickups(dt);
        checkCollisions(now);
        updateFx(dt);
        if (state.phase === PHASE.PLAYING && state.orbsCollectedThisWave >= WAVE.orbsToClear) {
          state.phase = PHASE.WAVE_CLEAR;
          state.waveBreakTimer = WAVE.breakSeconds;
          sound.waveClear();
        }
      } else if (state.phase === PHASE.WAVE_CLEAR) {
        updateFx(dt);
        for (const orb of state.orbs) orb.phase += dt * ORB.pulseSpeed;
        state.waveBreakTimer -= dt;
        if (state.waveBreakTimer <= 0) {
          state.wave += 1;
          spawnWave(state.wave);
          state.phase = PHASE.PLAYING;
        }
      } else if (state.phase === PHASE.TITLE || state.phase === PHASE.GAME_OVER) {
        updateFx(dt);
        for (const orb of state.orbs) orb.phase += dt * ORB.pulseSpeed;
      }
    },

    // Debug hook for screenshots and play-tests: lets a script set up
    // a busy scene or force a game-over render from the real game code.
    debug: {
      startGame,
      setWave(wave) {
        state.wave = wave;
        spawnWave(wave);
        state.phase = PHASE.PLAYING;
      },
      setScore(score) {
        state.score = score;
      },
      setCombo(combo) {
        state.combo = combo;
        state.comboTimer = COMBO.decaySeconds;
      },
      forceGameOver(score, wave, bestCombo = 6) {
        startGame();
        state.score = score;
        state.wave = wave;
        state.bestCombo = bestCombo;
        player.lives = 0;
        state.phase = PHASE.GAME_OVER;
        burst(player.x, player.y, '#ff4d5e', FX.particleCount);
      },
      positions() {
        return {
          player: { x: player.x, y: player.y },
          orbs: state.orbs.map((o) => ({ x: o.x, y: o.y })),
        };
      },
      state() {
        return {
          phase: state.phase,
          score: state.score,
          wave: state.wave,
          lives: player.lives,
          combo: state.combo,
          orbs: state.orbs.length,
          mines: state.mines.length,
          shards: state.shards.length,
          seekers: state.seekers.length,
        };
      },
    },
  };
}
