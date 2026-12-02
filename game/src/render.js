// Everything NOVA SALVAGE draws: the starfield, the dying star, the
// skiff, rocks, cores, tether, sparks, the HUD (score top centre, hulls
// top left, wave top right) and the title / pause / game-over screens.
// One canvas, no images: every sprite is drawn from paths and gradients.
import { WORLD_H, WORLD_W } from './entities.js';
import { CHAIN_WINDOW, MAX_MULTIPLIER, waveQuota } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, '#0b0620');
  g.addColorStop(0.55, '#120a33');
  g.addColorStop(1, '#1a0b2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  for (const n of world.nebulae) {
    const ng = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    ng.addColorStop(0, `hsla(${n.hue}, 70%, 42%, 0.20)`);
    ng.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // The dying star the field orbits: a hot disc low on the right.
  const sx = 1090;
  const sy = 620;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 190);
  sg.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  sg.addColorStop(0.35, 'rgba(255, 120, 60, 0.28)');
  sg.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 190, sy - 190, 380, 380);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
  ctx.beginPath();
  ctx.arc(sx, sy, 22, 0, Math.PI * 2);
  ctx.fill();

  for (const s of world.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 0.8 + s.tw));
    ctx.fillStyle = `rgba(230, 235, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCores(ctx, world) {
  for (const core of world.cores) {
    const pulse = 1 + 0.18 * Math.sin(core.pulse);
    const glow = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, 34 * pulse);
    glow.addColorStop(0, core.color);
    glow.addColorStop(0.4, core.color + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(core.x, core.y, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(core.x, core.y);
    ctx.rotate(core.pulse * 0.6);
    ctx.fillStyle = core.color;
    ctx.beginPath();
    ctx.moveTo(0, -11 * pulse);
    ctx.lineTo(8 * pulse, 0);
    ctx.lineTo(0, 11 * pulse);
    ctx.lineTo(-8 * pulse, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDebris(ctx, world) {
  for (const rock of world.debris) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = rock.shade;
    ctx.strokeStyle = 'rgba(20, 12, 26, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    rock.verts.forEach((v, i) => {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const px = Math.cos(a) * rock.r * v;
      const py = Math.sin(a) * rock.r * v;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(-rock.r * 0.25, rock.r * 0.15, rock.r * 0.22, 0, Math.PI * 2);
    ctx.arc(rock.r * 0.3, -rock.r * 0.2, rock.r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (world.state === 'over') return;
  if (ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.aim);
  if (ship.thrusting) {
    const flame = 16 + Math.sin(world.time * 42) * 5 + (ship.boosting ? 12 : 0);
    const fg = ctx.createLinearGradient(-12, 0, -12 - flame, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#1d3a5f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7ef0c1';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 240, 193, 0.9)';
  ctx.beginPath();
  ctx.moveTo(-10, -11);
  ctx.lineTo(-16, -15);
  ctx.moveTo(-10, 11);
  ctx.lineTo(-16, 15);
  ctx.stroke();
  ctx.restore();

  if (ship.bolt) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.bolt.x, ship.bolt.y);
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(ship.bolt.x, ship.bolt.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const core of world.cores) {
    if (!core.reeled) continue;
    ctx.strokeStyle = core.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(core.x, core.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawFx(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  for (const t of world.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / t.maxLife));
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHullPips(ctx, x, y, hulls) {
  for (let i = 0; i < 3; i += 1) {
    const px = x + i * 30;
    ctx.save();
    ctx.translate(px, y);
    ctx.fillStyle = i < hulls ? '#ff5d7a' : 'rgba(255, 93, 122, 0.22)';
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-11, -3, -6, -11, 0, -5);
    ctx.bezierCurveTo(6, -11, 11, -3, 0, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, always visible while playing.
  ctx.fillStyle = 'rgba(8, 6, 18, 0.55)';
  roundRect(ctx, WORLD_W / 2 - 150, 10, 300, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S C O R E', WORLD_W / 2, 28);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), WORLD_W / 2, 62);
  if (world.multiplier > 1) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier}`, WORLD_W / 2, 92);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.fillRect(WORLD_W / 2 - 60, 98, 120, 4);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(WORLD_W / 2 - 60, 98, 120 * Math.max(0, world.chain / CHAIN_WINDOW), 4);
  }

  // Hulls (lives), top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HULL', 24, 28);
  drawHullPips(ctx, 34, 48, world.ship.hulls);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', WORLD_W - 24, 28);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(world.wave), WORLD_W - 24, 62);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(`cores ${world.collected}/${waveQuota(world.wave)}`, WORLD_W - 24, 84);

  // Boost energy, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('BOOST  [SHIFT]', 24, WORLD_H - 34);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 24, WORLD_H - 26, 150, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.ship.energy > 25 ? '#7ef0c1' : '#ff8fa3';
  roundRect(ctx, 24, WORLD_H - 26, 150 * (world.ship.energy / 100), 10, 5);
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('P pause · M mute', WORLD_W - 24, WORLD_H - 18);

  if (world.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(world.banner, WORLD_W / 2, WORLD_H / 2 - 120);
    ctx.globalAlpha = 1;
  }
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(6, 4, 16, 0.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 8, 26, 0.92)';
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, world) {
  dim(ctx);
  panel(ctx, 290, 96, 700, 528);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('NOVA SALVAGE', WORLD_W / 2, 178);
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Reel the light out of a dying star — without kissing the rocks.', WORLD_W / 2, 214);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'WASD / ARROWS — thrust your skiff',
    'MOUSE — aim the tether · CLICK / SPACE — fire it and reel a core in',
    'SHIFT — boost (drains energy) · Chain pickups within 3 s to raise the combo to x5',
    'Graze a rock without touching it: CLOSE CALL +25 · A rock hit costs one hull',
    'Clear a wave’s core quota to advance — the field gets faster and thicker',
  ];
  lines.forEach((line, i) => ctx.fillText(line, WORLD_W / 2, 262 + i * 30));
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ENTER or CLICK to launch', WORLD_W / 2, 448);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Best score: ${world.best}`, WORLD_W / 2, 486);
  ctx.fillText('3 hulls · endless waves · how far can you salvage?', WORLD_W / 2, 516);
  ctx.fillText('An original arcade game — no borrowed ships, no borrowed levels.', WORLD_W / 2, 556);
}

function drawWaveClear(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave} CLEARED`, WORLD_W / 2, WORLD_H / 2 - 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Bonus banked — the field thickens next wave.`, WORLD_W / 2, WORLD_H / 2 + 4);
}

function drawGameOver(ctx, world) {
  dim(ctx);
  panel(ctx, 340, 150, 600, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('GAME OVER', WORLD_W / 2, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('The field keeps the skiff this time.', WORLD_W / 2, 272);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), WORLD_W / 2, 366);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE`, WORLD_W / 2, 312);
  ctx.fillText(`Wave reached: ${world.wave}    ·    Cores salvaged: ${world.collected}`, WORLD_W / 2, 392);
  ctx.fillText(`Best: ${world.best}`, WORLD_W / 2, 424);
  ctx.fillStyle = '#7ef0c1';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ENTER or CLICK to salvage again', WORLD_W / 2, 492);
}

function drawPaused(ctx) {
  dim(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', WORLD_W / 2, WORLD_H / 2 - 10);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Press P to keep salvaging', WORLD_W / 2, WORLD_H / 2 + 30);
}

/** Draw the whole frame for the world's current state. */
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawCores(ctx, world);
  drawDebris(ctx, world);
  drawShip(ctx, world);
  drawFx(ctx, world);
  ctx.restore();

  if (world.state === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawHud(ctx, world);
  if (world.state === 'waveclear') drawWaveClear(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
  if (world.paused && world.state === 'play') drawPaused(ctx);
}
