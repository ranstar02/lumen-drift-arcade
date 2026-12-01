// render.js — every pixel of LUMEN DRIFT, drawn from code.
// Vector sprites only: the Kestrel skiff, orbs, mines, shards and
// seekers are all canvas paths and gradients. The HUD is drawn here
// too, so a screenshot always shows score, lives and wave together.

import { ARENA, COMBO, FX, PALETTE, PLAYER } from './config.js';

function drawBackground(ctx, stars, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  gradient.addColorStop(0, PALETTE.backgroundTop);
  gradient.addColorStop(1, PALETTE.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  for (const star of stars) {
    const alpha = 0.35 + 0.45 * Math.abs(Math.sin(star.twinkle + time));
    ctx.globalAlpha = alpha * (0.5 + star.layer * 0.25);
    ctx.fillStyle = star.layer === 2 ? PALETTE.starBright : PALETTE.starDim;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawArenaBorder(ctx, time) {
  const pulse = 0.45 + 0.2 * Math.sin(time * 1.8);
  ctx.save();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 2;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.strokeRect(ARENA.margin, ARENA.margin, ARENA.width - ARENA.margin * 2, ARENA.height - ARENA.margin * 2);
  ctx.restore();
}

function drawPlayer(ctx, player, now) {
  const invulnerable = now < player.invulnerableUntil;
  const dashing = now < player.dashUntil;
  // Engine trail ribbon.
  for (let i = player.trail.length - 1; i >= 1; i -= 1) {
    const dot = player.trail[i];
    const fade = 1 - dot.age / 0.25;
    if (fade <= 0) continue;
    ctx.globalAlpha = fade * 0.5;
    ctx.fillStyle = dashing ? PALETTE.gold : PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 3 + fade * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  if (invulnerable && Math.floor(now * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.shadowColor = dashing ? PALETTE.gold : PALETTE.cyan;
  ctx.shadowBlur = dashing ? 26 : 16;
  // Kestrel skiff: a swept dart with twin wings and a bright core.
  ctx.fillStyle = '#bffcf7';
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-10, -13);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.lineTo(-10, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  if (dashing) {
    ctx.save();
    ctx.strokeStyle = PALETTE.gold;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawOrb(ctx, orb) {
  const pulse = 1 + 0.18 * Math.sin(orb.phase);
  const radius = orb.radius * pulse;
  ctx.save();
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 18;
  const gradient = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, radius);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.45, '#9ffcf3');
  gradient.addColorStop(1, 'rgba(55, 245, 232, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawSurgeOrb(ctx, surge) {
  const pulse = 1 + 0.25 * Math.sin(surge.phase);
  const radius = surge.radius * pulse;
  const blink = surge.lifetime - surge.age < 3 ? (Math.floor(surge.age * 8) % 2 === 0 ? 1 : 0.45) : 1;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 26;
  const gradient = ctx.createRadialGradient(surge.x, surge.y, 1, surge.x, surge.y, radius * 1.6);
  gradient.addColorStop(0, '#fff7cc');
  gradient.addColorStop(0.4, PALETTE.gold);
  gradient.addColorStop(1, 'rgba(255, 210, 61, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(surge.x, surge.y, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(surge.x, surge.y);
  ctx.rotate(surge.phase * 0.4);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.moveTo(Math.cos(a) * radius * 0.6, Math.sin(a) * radius * 0.6);
    ctx.lineTo(Math.cos(a) * radius * 1.5, Math.sin(a) * radius * 1.5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  const blink = 0.55 + 0.45 * Math.sin(mine.blink);
  ctx.shadowColor = PALETTE.red;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#2a0a18';
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 2;
  // Spiked void mine: a dark core with eight rotating spikes.
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = mine.spin + (i * Math.PI) / 4;
    const tip = i % 2 === 0 ? mine.radius + 7 : mine.radius + 2;
    ctx.lineTo(Math.cos(a) * tip, Math.sin(a) * tip);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 77, 94, ${0.55 + blink * 0.45})`;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.spin);
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ff9df7';
  ctx.strokeStyle = PALETTE.magenta;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSeeker(ctx, seeker) {
  ctx.save();
  ctx.translate(seeker.x, seeker.y);
  ctx.rotate(seeker.angle);
  const pulse = 1 + 0.12 * Math.sin(seeker.pulse);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 18;
  // Seeker drone: a magenta eye with a hunting cone.
  ctx.fillStyle = 'rgba(255, 61, 240, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(34, -9);
  ctx.lineTo(34, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d0a38';
  ctx.strokeStyle = PALETTE.magenta;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, seeker.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.magenta;
  ctx.beginPath();
  ctx.arc(4, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(5.5, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * fade + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  for (const f of floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawSkiffIcon(ctx, x, y, scale, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alive ? 1 : 0.25;
  ctx.fillStyle = alive ? PALETTE.cyan : '#5a5478';
  ctx.shadowColor = alive ? PALETTE.cyan : 'transparent';
  ctx.shadowBlur = alive ? 8 : 0;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, player) {
  ctx.save();
  // Score, big and centred at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 14;
  ctx.fillText(String(state.score).padStart(6, '0'), ARENA.width / 2, 40);
  ctx.shadowBlur = 0;
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#b9b3e6';
  ctx.fillText('S C O R E', ARENA.width / 2, 58);
  // Lives: skiff icons in the top-left corner.
  ctx.textAlign = 'left';
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#b9b3e6';
  ctx.fillText('LIVES', 34, 30);
  for (let i = 0; i < PLAYER.startLives; i += 1) {
    drawSkiffIcon(ctx, 44 + i * 26, 48, 1, i < player.lives);
  }
  // Wave in the top-right corner.
  ctx.textAlign = 'right';
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#b9b3e6';
  ctx.fillText('WAVE', ARENA.width - 34, 30);
  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 10;
  ctx.fillText(String(state.wave), ARENA.width - 34, 56);
  ctx.shadowBlur = 0;
  // Combo meter under the score.
  if (state.combo > 1) {
    const mult = 1 + Math.min(state.combo, 8) * COMBO.step;
    const barWidth = 120;
    const frac = state.comboTimer / COMBO.decaySeconds;
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = PALETTE.magenta;
    ctx.shadowColor = PALETTE.magenta;
    ctx.shadowBlur = 8;
    ctx.fillText(`COMBO x${mult.toFixed(1)}  (${state.combo})`, ARENA.width / 2, 82);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 61, 240, 0.25)';
    ctx.fillRect(ARENA.width / 2 - barWidth / 2, 90, barWidth, 5);
    ctx.fillStyle = PALETTE.magenta;
    ctx.fillRect(ARENA.width / 2 - barWidth / 2, 90, barWidth * frac, 5);
  }
  // Dash cooldown pip, bottom-left.
  const now = state.time;
  const cooldownLeft = Math.max(0, player.dashCooldownUntil - now);
  const ready = cooldownLeft <= 0;
  ctx.textAlign = 'left';
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = ready ? PALETTE.gold : '#8a84b3';
  ctx.fillText(ready ? 'DASH READY  [SPACE]' : 'DASH ...', 34, ARENA.height - 34);
  ctx.fillStyle = 'rgba(255, 210, 61, 0.25)';
  ctx.fillRect(34, ARENA.height - 28, 90, 5);
  ctx.fillStyle = PALETTE.gold;
  const dashFrac = ready ? 1 : 1 - cooldownLeft / PLAYER.dashCooldown;
  ctx.fillRect(34, ARENA.height - 28, 90 * dashFrac, 5);
  // Wave progress, bottom-right: orbs collected toward the clear.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b9b3e6';
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`ORBS ${Math.min(state.orbsCollectedThisWave, 8)} / 8`, ARENA.width - 34, ARENA.height - 34);
  ctx.restore();
}

function drawTitle(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 3, 24, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 30;
  ctx.font = '800 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LUMEN DRIFT', ARENA.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.magenta;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('pilot the Kestrel through the void — harvest the light', ARENA.width / 2, 292);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / arrows — fly      SPACE / click — dash through mines', ARENA.width / 2, 350);
  ctx.fillText('Collect lumen orbs  +10  ·  Surge orbs  +50  ·  Dash a mine  +25', ARENA.width / 2, 378);
  ctx.fillText('Chain pickups for a combo multiplier  ·  3 lives  ·  P pauses', ARENA.width / 2, 406);
  const blink = 0.55 + 0.45 * Math.sin(time * 3.2);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', ARENA.width / 2, 470);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 3, 24, 0.65)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 8);
  ctx.font = '500 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#b9b3e6';
  ctx.fillText('Press P to resume  ·  R to restart', ARENA.width / 2, ARENA.height / 2 + 30);
  ctx.restore();
}

function drawWaveClear(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 22;
  ctx.font = '800 46px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave} CLEAR!`, ARENA.width / 2, ARENA.height / 2 - 10);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.white;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Best combo x${(1 + Math.min(state.bestCombo, 8) * COMBO.step).toFixed(1)}  ·  next wave in ${Math.ceil(state.waveBreakTimer)}…`, ARENA.width / 2, ARENA.height / 2 + 28);
  ctx.restore();
}

function drawGameOver(ctx, state, player) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 2, 20, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.red;
  ctx.shadowColor = PALETTE.red;
  ctx.shadowBlur = 26;
  ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', ARENA.width / 2, 230);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#b9b3e6';
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 290);
  ctx.fillStyle = PALETTE.white;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 20;
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score), ARENA.width / 2, 368);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`reached WAVE ${state.wave}  ·  best combo ${state.bestCombo}`, ARENA.width / 2, 412);
  const blink = 0.55 + 0.45 * Math.sin(state.time * 3.2);
  ctx.globalAlpha = blink;
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R TO RESTART', ARENA.width / 2, 480);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  return {
    render(world, now) {
      const { state, player } = world;
      ctx.save();
      // Screen shake on hits.
      if (state.shake > 0.2) {
        const mag = state.shake;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      drawBackground(ctx, state.stars, state.time);
      drawArenaBorder(ctx, state.time);
      if (state.phase !== 'title') {
        for (const orb of state.orbs) drawOrb(ctx, orb);
        if (state.surge) drawSurgeOrb(ctx, state.surge);
        for (const mine of state.mines) drawMine(ctx, mine);
        for (const shard of state.shards) drawShard(ctx, shard);
        for (const seeker of state.seekers) drawSeeker(ctx, seeker);
        drawParticles(ctx, state.particles);
        drawPlayer(ctx, player, now);
        drawFloaters(ctx, state.floaters);
      }
      ctx.restore();
      // Red flash overlay right after a hit.
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255, 40, 70, ${state.flash * 0.9})`;
        ctx.fillRect(0, 0, ARENA.width, ARENA.height);
      }
      if (state.phase === 'title') {
        // A few drifting orbs behind the title so it feels alive.
        for (const orb of state.orbs) drawOrb(ctx, orb);
        drawTitle(ctx, state.time);
      } else if (state.phase === 'paused') {
        drawHud(ctx, state, player);
        drawPaused(ctx);
      } else if (state.phase === 'wave-clear') {
        drawHud(ctx, state, player);
        drawWaveClear(ctx, state);
      } else if (state.phase === 'game-over') {
        drawGameOver(ctx, state, player);
      } else {
        drawHud(ctx, state, player);
      }
    },
  };
}
