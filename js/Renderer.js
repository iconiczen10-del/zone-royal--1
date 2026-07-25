import { CONFIG, ZONE_PHASES } from './config.js';
import { WeaponDefs } from './WeaponDefs.js';
import { RenderChat } from './chat/RenderChat.js';

export class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
  }

  render(game) {
    const ctx = this.ctx;
    const cam = game.camera;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    this.drawGround(game, cam);
    this.drawMapBorder();
    this.drawBuildings(game, cam);
    this.drawBushes(game, cam);
    this.drawTrees(game, cam);
    this.drawCrates(game, cam);
    this.drawLoot(game);
    this.drawEntities(game);
    this.drawBullets(game);
    this.drawParticles(game);
    this.drawZone(game);
    RenderChat.render(game);

    ctx.restore();

    // Damage flash screen overlay
    if (game.player.alive && game.player.damageFlash > 0) {
      ctx.fillStyle = `rgba(255, 0, 0, ${game.player.damageFlash * 0.03})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // HUD
    game.ui.drawHUD(game);
  }

  drawGround(game, cam) {
    const ctx = this.ctx;
    const startTX = Math.floor(cam.x / CONFIG.TILE_SIZE);
    const startTY = Math.floor(cam.y / CONFIG.TILE_SIZE);
    const endTX = Math.ceil((cam.x + this.canvas.width) / CONFIG.TILE_SIZE);
    const endTY = Math.ceil((cam.y + this.canvas.height) / CONFIG.TILE_SIZE);

    for (let tx = startTX; tx <= endTX; tx++) {
      for (let ty = startTY; ty <= endTY; ty++) {
        if (tx < 0 || ty < 0 || tx >= CONFIG.MAP_SIZE / CONFIG.TILE_SIZE || ty >= CONFIG.MAP_SIZE / CONFIG.TILE_SIZE) continue;
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2d5a1e' : '#326321';
        ctx.fillRect(tx * CONFIG.TILE_SIZE, ty * CONFIG.TILE_SIZE, CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);
      }
    }
  }

  drawMapBorder() {
    const ctx = this.ctx;
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, CONFIG.MAP_SIZE, CONFIG.MAP_SIZE);
  }

  drawBuildings(game, cam) {
    const ctx = this.ctx;
    for (const b of game.buildings) {
      if (b.x + b.w < cam.x - 50 || b.x > cam.x + this.canvas.width + 50) continue;
      if (b.y + b.h < cam.y - 50 || b.y > cam.y + this.canvas.height + 50) continue;

      ctx.fillStyle = '#4a4a4a';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Windows
      const winSeed = Math.abs(Math.sin(b.x * 12.9898 + b.y * 78.233));
      const winCount = 2 + Math.floor(winSeed * 3);
      for (let i = 0; i < winCount; i++) {
        const wx = b.x + 10 + Math.abs(Math.sin(b.x + i * 37.1)) * (b.w - 28);
        const wy = b.y + 10 + Math.abs(Math.cos(b.y + i * 19.3)) * (b.h - 28);
        ctx.fillStyle = '#6688aa';
        ctx.fillRect(wx, wy, 8, 8);
      }

      // Door
      ctx.fillStyle = '#664422';
      ctx.fillRect(b.x + b.w / 2 - 8, b.y + b.h - 5, 16, 5);
    }
  }

  drawBushes(game, cam) {
    const ctx = this.ctx;
    for (const bush of game.bushes) {
      if (Math.abs(bush.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;
      ctx.fillStyle = '#1e521e';
      ctx.beginPath();
      ctx.arc(bush.x, bush.y, bush.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTrees(game, cam) {
    const ctx = this.ctx;
    for (const t of game.trees) {
      if (Math.abs(t.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;

      // Trunk
      ctx.fillStyle = '#5c4033';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Canopy
      ctx.fillStyle = '#2d6a2e';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCrates(game, cam) {
    const ctx = this.ctx;
    for (const crate of game.crates) {
      if (crate.opened) continue;
      if (Math.abs(crate.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;

      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(crate.x - 12, crate.y - 12, 24, 24);
      ctx.strokeStyle = '#5c3a1e';
      ctx.lineWidth = 2;
      ctx.strokeRect(crate.x - 12, crate.y - 12, 24, 24);

      ctx.beginPath();
      ctx.moveTo(crate.x - 12, crate.y - 12); ctx.lineTo(crate.x + 12, crate.y + 12);
      ctx.moveTo(crate.x + 12, crate.y - 12); ctx.lineTo(crate.x - 12, crate.y + 12);
      ctx.stroke();
    }
  }

  drawLoot(game) {
    const ctx = this.ctx;
    for (const item of game.lootItems) {
      let color, label;
      switch (item.type) {
        case 'weapon':
          color = WeaponDefs[item.subtype]?.color || '#ff00ff';
          label = item.subtype[0].toUpperCase();
          break;
        case 'heal':
          color = item.subtype === 'medkit' ? '#cc3333' : '#44cc44';
          label = item.subtype === 'medkit' ? '+' : 'b';
          break;
        case 'armor':
          color = '#4488ff';
          label = 'A';
          break;
        case 'ammo':
          color = '#ffcc00';
          label = '•';
          break;
      }

      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(item.x, item.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, item.x, item.y);
    }
  }

  drawEntities(game) {
    for (const bot of game.bots) if (bot.alive) this.drawEntity(bot, bot === game.currentLeader);
    if (game.player.alive) this.drawEntity(game.player, game.player === game.currentLeader);
  }

  drawEntity(entity, isLeader = false) {
    const ctx = this.ctx;

    // Leader glow (gold)
    if (isLeader) {
      ctx.fillStyle = 'rgba(255, 204, 0, 0.4)';
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(entity.x + 2, entity.y + 4, entity.radius, entity.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = entity.damageFlash > 0 ? '#ffffff' : entity.bodyColor;
    ctx.beginPath();
    ctx.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Weapon held line
    const wDef = entity.currentWeaponDef || { color: '#ffffff' };
    ctx.strokeStyle = wDef.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(entity.x, entity.y);
    ctx.lineTo(entity.x + Math.cos(entity.angle) * 22, entity.y + Math.sin(entity.angle) * 22);
    ctx.stroke();

    // Eyes
    const eyeOffX = Math.cos(entity.angle) * 5;
    const eyeOffY = Math.sin(entity.angle) * 5;
    const eye1X = entity.x + eyeOffX - Math.sin(entity.angle) * 3;
    const eye1Y = entity.y + eyeOffY + Math.cos(entity.angle) * 3;
    const eye2X = entity.x + eyeOffX + Math.sin(entity.angle) * 3;
    const eye2Y = entity.y + eyeOffY - Math.cos(entity.angle) * 3;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(eye1X, eye1Y, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(eye2X, eye2Y, 2, 0, Math.PI * 2); ctx.fill();

    // Bot health bar
    if (!entity.isPlayer) {
      const barW = 30, barH = 4;
      const hpPct = Math.max(0, entity.hp / entity.maxHp);
      ctx.fillStyle = '#333333';
      ctx.fillRect(entity.x - barW / 2, entity.y - entity.radius - 10, barW, barH);
      ctx.fillStyle = hpPct > 0.5 ? '#44cc44' : hpPct > 0.25 ? '#ccaa00' : '#cc3333';
      ctx.fillRect(entity.x - barW / 2, entity.y - entity.radius - 10, barW * hpPct, barH);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(entity.name, entity.x, entity.y - entity.radius - 14);

    // Heal ring (green)
    if (entity.healing) {
      const now = performance.now();
      const progress = (now - entity.healStart) / entity.healDuration;
      ctx.strokeStyle = '#00ff00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 4, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }

    // Reload ring (orange)
    if (entity.reloading) {
      const now = performance.now();
      const wDef2 = WeaponDefs[entity.weapons[entity.currentWeapon]?.type || 'fists'];
      const progress = (now - entity.reloadStart) / (wDef2.reloadTime || 1000);
      ctx.strokeStyle = '#ffaa00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 4, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }
  }

  drawBullets(game) {
    const ctx = this.ctx;
    for (const b of game.bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius || 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticles(game) {
    const ctx = this.ctx;
    for (const pt of game.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  }

  drawZone(game) {
    const ctx = this.ctx;
    const zone = game.zone;

    // Outer dark zone
    ctx.fillStyle = 'rgba(0, 50, 150, 0.2)';
    ctx.beginPath();
    ctx.rect(-500, -500, CONFIG.MAP_SIZE + 1000, CONFIG.MAP_SIZE + 1000);
    ctx.arc(zone.cx, zone.cy, zone.currentRadius, 0, Math.PI * 2, true);
    ctx.fill();

    // Zone border: Blue dashed circle
    ctx.strokeStyle = 'rgba(50, 150, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zone.cx, zone.cy, zone.currentRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Next zone preview: White dashed circle
    if (!zone.shrinking && zone.phase < ZONE_PHASES.length) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(zone.nextCx, zone.nextCy, zone.targetRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
