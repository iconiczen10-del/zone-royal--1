import { CONFIG, ZONE_PHASES, NEON_BOT_COLORS, WEAPON_TRAILS } from './config.js';
import { WeaponDefs } from './WeaponDefs.js';
import { RenderChat } from './chat/RenderChat.js';

export class RendererNeon {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;

    // Internal state for visual effects without touching Game/Entity logic
    this.ambientParticles = []; // 80 floating sparkles
    this.muzzleFlashes = [];    // active muzzle flashes
    this.hitImpacts = [];       // active hit impacts
    this.killExplosions = [];   // active kill explosions
    this.customParticles = [];  // sparks from muzzle/hits/kills

    this.screenFlashTime = 0;   // kill / lightning flash timestamp
    this.screenFlashDuration = 0;
    this.screenFlashType = 'white'; // 'white', 'rainbow'

    this.screenShakeEndTime = 0;

    this.nextLightningTime = performance.now() + 20000 + Math.random() * 20000;

    this.entityStateMap = new WeakMap(); // store prev state (hp, alive, lastFireTime, damageFlash)
    this.initAmbientParticles();
  }

  initAmbientParticles() {
    this.ambientParticles = [];
    const colors = ['#00ffff', '#ff00ff', '#ffdd00', '#88ff00'];
    for (let i = 0; i < 80; i++) {
      this.ambientParticles.push({
        x: Math.random() * CONFIG.MAP_SIZE,
        y: Math.random() * CONFIG.MAP_SIZE,
        size: 1 + Math.random() * 2,
        color: colors[i % colors.length],
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: -0.2 - Math.random() * 0.3,
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }
  }

  render(game) {
    const ctx = this.ctx;
    const cam = game.camera;
    const now = performance.now();

    // Track entity state changes for muzzle flash, hit impacts, kill explosions, screen shake
    this.updateEntityEvents(game, now);

    // Occasional lightning strike (every 20-40s for 200ms)
    if (now > this.nextLightningTime) {
      this.screenFlashTime = now;
      this.screenFlashDuration = 200;
      this.screenFlashType = 'white';
      this.nextLightningTime = now + 20000 + Math.random() * 20000;
    }

    // Screen shake offset calculation (3px offset on damage)
    let shakeX = 0, shakeY = 0;
    if (now < this.screenShakeEndTime) {
      shakeX = (Math.random() - 0.5) * 6;
      shakeY = (Math.random() - 0.5) * 6;
    }

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

    this.drawGround(game, cam);
    this.drawMapBorder();
    this.drawBuildings(game, cam);
    this.drawBushes(game, cam);
    this.drawTrees(game, cam);
    this.drawCrates(game, cam);
    this.drawLoot(game, cam);
    this.drawAmbientParticles(game, cam, now);
    this.drawEntities(game, cam, now);
    this.drawMuzzleFlashes(now);
    this.drawBullets(game);
    this.drawHitImpacts(now);
    this.drawKillExplosions(now);
    this.drawParticles(game, now);
    this.drawZone(game, now);
    RenderChat.render(game);

    ctx.restore();

    // Screen Overlays (Vignette, Flashes)
    this.drawScreenVignette();
    this.drawScreenFlashes(now, game.player);

    // HUD
    game.ui.drawHUD(game);
  }

  updateEntityEvents(game, now) {
    const allEntities = [game.player, ...game.bots];

    for (const entity of allEntities) {
      if (!entity) continue;

      // Assign neon color palette to bots if not set
      if (!entity.isPlayer && !entity._neonColor) {
        let hash = 0;
        for (let i = 0; i < entity.name.length; i++) hash += entity.name.charCodeAt(i);
        const colorIdx = Math.abs(hash) % NEON_BOT_COLORS.length;
        entity._neonColor = NEON_BOT_COLORS[colorIdx];
        entity.bodyColor = entity._neonColor.start;
      }

      let prev = this.entityStateMap.get(entity);
      if (!prev) {
        prev = {
          hp: entity.hp,
          alive: entity.alive,
          lastFireTime: entity.lastFireTime || 0,
          damageFlash: entity.damageFlash || 0,
        };
        this.entityStateMap.set(entity, prev);
        continue;
      }

      // Detect shot fired -> Muzzle Flash
      if (entity.lastFireTime > prev.lastFireTime && entity.alive) {
        this.spawnMuzzleFlash(entity, now);
      }

      // Detect hit -> Hit Impact & Screen Shake
      if (entity.damageFlash > 0 && prev.damageFlash === 0 && entity.alive) {
        this.spawnHitImpact(entity, now);
        if (entity.isPlayer) {
          this.screenShakeEndTime = now + 120;
        }
      }

      // Detect kill -> Kill Explosion & Screen Flash
      if (prev.alive && !entity.alive) {
        this.spawnKillExplosion(entity, now);
        this.screenFlashTime = now;
        this.screenFlashDuration = 150;
        this.screenFlashType = 'rainbow';
      }

      // Store current state
      prev.hp = entity.hp;
      prev.alive = entity.alive;
      prev.lastFireTime = entity.lastFireTime || 0;
      prev.damageFlash = entity.damageFlash || 0;
    }
  }

  spawnMuzzleFlash(entity, now) {
    const wDef = entity.currentWeaponDef || { color: '#ffcc00' };
    const bx = entity.x + Math.cos(entity.angle) * 22;
    const by = entity.y + Math.sin(entity.angle) * 22;

    this.muzzleFlashes.push({
      x: bx,
      y: by,
      angle: entity.angle,
      color: wDef.color,
      startTime: now,
      duration: 120,
    });

    // 3 small sparks
    for (let i = 0; i < 3; i++) {
      const spd = 2 + Math.random() * 4;
      const ang = entity.angle + (Math.random() - 0.5) * 0.6;
      this.customParticles.push({
        x: bx,
        y: by,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.5 + Math.random() * 2,
        color: ['#ffffff', wDef.color, '#ffff00'][i % 3],
        life: 12,
        maxLife: 12,
      });
    }
  }

  spawnHitImpact(entity, now) {
    const sparkColors = ['#ffffff', '#ffff00', '#00ffff', '#ff00ff'];
    const sparkCount = 8 + Math.floor(Math.random() * 3);
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 4.5;
      this.customParticles.push({
        x: entity.x,
        y: entity.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 2,
        color: sparkColors[i % sparkColors.length],
        life: 16,
        maxLife: 16,
      });
    }

    const ringColor = entity.bodyColor || '#ff0055';
    this.hitImpacts.push({
      x: entity.x,
      y: entity.y,
      color: ringColor,
      startTime: now,
      duration: 150,
      maxRadius: 15,
    });
  }

  spawnKillExplosion(entity, now) {
    const bodyColor = entity._neonColor ? entity._neonColor.start : (entity.bodyColor || '#ff00ff');

    // 20 particles in victim's body color
    for (let i = 0; i < 20; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 6;
      this.customParticles.push({
        x: entity.x,
        y: entity.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 3.5,
        color: bodyColor,
        life: 25,
        maxLife: 25,
      });
    }

    // 10 particles in gold/white
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 5;
      this.customParticles.push({
        x: entity.x,
        y: entity.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + Math.random() * 3,
        color: Math.random() > 0.5 ? '#ffcc00' : '#ffffff',
        life: 22,
        maxLife: 22,
      });
    }

    // Expanding rainbow ring
    this.killExplosions.push({
      x: entity.x,
      y: entity.y,
      startTime: now,
      duration: 300,
      maxRadius: 45,
    });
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
        const x = tx * CONFIG.TILE_SIZE;
        const y = ty * CONFIG.TILE_SIZE;

        // Alternating tiles: #0a001a (deep purple) and #050010 (near black)
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#0a001a' : '#050010';
        ctx.fillRect(x, y, CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);

        // Thin grid lines: #ff00ff at 12% opacity
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, CONFIG.TILE_SIZE, CONFIG.TILE_SIZE);
      }
    }
  }

  drawMapBorder() {
    const ctx = this.ctx;
    const t = performance.now() / 500;
    // Map border: pulsing between #ff0000 and #ff6600
    const g = Math.floor(102 * (0.5 + 0.5 * Math.sin(t)));
    const color = `rgb(255, ${g}, 0)`;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.strokeRect(0, 0, CONFIG.MAP_SIZE, CONFIG.MAP_SIZE);
    ctx.restore();
  }

  drawBuildings(game, cam) {
    const ctx = this.ctx;
    const now = performance.now();

    for (const b of game.buildings) {
      if (b.x + b.w < cam.x - 50 || b.x > cam.x + this.canvas.width + 50) continue;
      if (b.y + b.h < cam.y - 50 || b.y > cam.y + this.canvas.height + 50) continue;

      // Gradient body: #1a0040 to #0d0020
      const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      grad.addColorStop(0, '#1a0040');
      grad.addColorStop(1, '#0d0020');

      ctx.save();
      ctx.shadowColor = '#ff00ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = grad;
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.strokeStyle = '#ff00ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.restore();

      // Windows: randomly #ffcc00 (gold) or #00ffff (cyan), pulsing
      const winSeed = Math.abs(Math.sin(b.x * 12.9898 + b.y * 78.233));
      const winCount = 2 + Math.floor(winSeed * 3);
      for (let i = 0; i < winCount; i++) {
        const wxSeed = Math.sin(b.x + i * 37.1);
        const wySeed = Math.cos(b.y + i * 19.3);
        const wx = b.x + 10 + Math.abs(wxSeed) * (b.w - 28);
        const wy = b.y + 10 + Math.abs(wySeed) * (b.h - 28);
        const isCyan = (i + Math.floor(winSeed * 10)) % 2 === 0;
        const winColor = isCyan ? '#00ffff' : '#ffcc00';
        const pulseAlpha = 0.4 + 0.6 * Math.sin(now / 400 + i + b.x);

        ctx.save();
        ctx.shadowColor = winColor;
        ctx.shadowBlur = 8;
        ctx.fillStyle = winColor;
        ctx.globalAlpha = pulseAlpha;
        ctx.fillRect(wx, wy, 8, 8);
        ctx.restore();
      }

      // Door: #00ff00 (lime) with glow
      ctx.save();
      ctx.shadowColor = '#00ff00';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(b.x + b.w / 2 - 8, b.y + b.h - 5, 16, 5);
      ctx.restore();
    }
  }

  drawBushes(game, cam) {
    const ctx = this.ctx;
    const now = performance.now();
    for (const bush of game.bushes) {
      if (Math.abs(bush.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;

      const shimmerAlpha = 0.2 + 0.2 * Math.sin(now / 400 + bush.x + bush.y);

      ctx.save();
      ctx.fillStyle = '#00cc44';
      ctx.beginPath();
      ctx.arc(bush.x, bush.y, bush.r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle #ffff00 shimmer
      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 6;
      ctx.fillStyle = `rgba(255, 255, 0, ${shimmerAlpha})`;
      ctx.beginPath();
      ctx.arc(bush.x - 3, bush.y - 3, bush.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawTrees(game, cam) {
    const ctx = this.ctx;
    for (const t of game.trees) {
      if (Math.abs(t.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;

      // Trunk: #331100
      ctx.fillStyle = '#331100';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Canopy: #00ff66 (spring green) with #00ffcc (teal) edge glow
      ctx.save();
      ctx.shadowColor = '#00ffcc';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#00ff66';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawCrates(game, cam) {
    const ctx = this.ctx;
    for (const crate of game.crates) {
      if (crate.opened) continue;
      if (Math.abs(crate.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;

      ctx.save();
      ctx.shadowColor = '#ff0088';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#1a0033';
      ctx.fillRect(crate.x - 12, crate.y - 12, 24, 24);

      ctx.strokeStyle = '#ff0088';
      ctx.lineWidth = 2;
      ctx.strokeRect(crate.x - 12, crate.y - 12, 24, 24);

      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(crate.x - 6, crate.y); ctx.lineTo(crate.x + 6, crate.y);
      ctx.moveTo(crate.x, crate.y - 6); ctx.lineTo(crate.x, crate.y + 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawLoot(game, cam) {
    const ctx = this.ctx;
    for (const item of game.lootItems) {
      if (Math.abs(item.x - cam.x - this.canvas.width / 2) > this.canvas.width) continue;
      let color, label;
      switch (item.type) {
        case 'weapon':
          color = WeaponDefs[item.subtype]?.color || '#ff00ff';
          label = item.subtype[0].toUpperCase();
          break;
        case 'heal':
          color = item.subtype === 'medkit' ? '#ff0088' : '#88ff00';
          label = item.subtype === 'medkit' ? '+' : 'b';
          break;
        case 'armor':
          color = '#00ccff';
          label = 'A';
          break;
        case 'ammo':
          color = '#ffdd00';
          label = '•';
          break;
      }

      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color + '44';
      ctx.beginPath(); ctx.arc(item.x, item.y, 14, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(item.x, item.y, 8, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, item.x, item.y);
      ctx.restore();
    }
  }

  drawAmbientParticles(game, cam, now) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    for (const p of this.ambientParticles) {
      p.x += p.speedX;
      p.y += p.speedY;

      if (p.x < cam.x - 50) p.x = cam.x + w + 50;
      if (p.x > cam.x + w + 50) p.x = cam.x - 50;
      if (p.y < cam.y - 50) p.y = cam.y + h + 50;
      if (p.y > cam.y + h + 50) p.y = cam.y - 50;

      const alpha = 0.3 + 0.5 * Math.sin(now / 400 + p.pulseOffset);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawEntities(game, cam, now) {
    for (const bot of game.bots) if (bot.alive) this.drawEntity(bot, bot === game.currentLeader, now);
    if (game.player.alive) this.drawEntity(game.player, game.player === game.currentLeader, now);
  }

  drawEntity(entity, isLeader = false, now = performance.now()) {
    const ctx = this.ctx;

    // Leader Glow: Rainbow cycling over 2 seconds
    if (isLeader) {
      const hue = (now / 2000 * 360) % 360;
      const rainbowColor = `hsl(${hue}, 100%, 50%)`;
      ctx.save();
      ctx.shadowColor = rainbowColor;
      ctx.shadowBlur = 22;
      ctx.fillStyle = rainbowColor;
      ctx.globalAlpha = 0.5 + Math.sin(now / 200) * 0.2;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(entity.x + 2, entity.y + 4, entity.radius, entity.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body Fill & Glow
    ctx.save();
    if (entity.damageFlash > 0) {
      // Pure white damage flash for 4 frames
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#ffffff';
    } else if (entity.isPlayer) {
      // Player: Radial gradient #0099ff center → #00ffff edge
      const radGrad = ctx.createRadialGradient(entity.x, entity.y, 0, entity.x, entity.y, entity.radius);
      radGrad.addColorStop(0, '#0099ff');
      radGrad.addColorStop(1, '#00ffff');
      ctx.shadowColor = '#00aaff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = radGrad;
    } else {
      // Bots: 10 neon color pairs with matching glow
      const neon = entity._neonColor || NEON_BOT_COLORS[0];
      const radGrad = ctx.createRadialGradient(entity.x, entity.y, 0, entity.x, entity.y, entity.radius);
      radGrad.addColorStop(0, neon.start);
      radGrad.addColorStop(1, neon.end);
      ctx.shadowColor = neon.glow;
      ctx.shadowBlur = 12;
      ctx.fillStyle = radGrad;
    }

    ctx.beginPath();
    ctx.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#050010';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Player Rim Light: white crescent on top-right
    if (entity.isPlayer) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius - 1, -Math.PI / 4, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Weapon held
    const wDef = entity.currentWeaponDef || { color: '#ffffff' };
    ctx.save();
    ctx.shadowColor = wDef.color;
    ctx.shadowBlur = 6;
    ctx.strokeStyle = wDef.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(entity.x, entity.y);
    ctx.lineTo(entity.x + Math.cos(entity.angle) * 22, entity.y + Math.sin(entity.angle) * 22);
    ctx.stroke();
    ctx.restore();

    // Eyes: white with cyan/neon lens flare
    const eyeOffX = Math.cos(entity.angle) * 5;
    const eyeOffY = Math.sin(entity.angle) * 5;
    const eye1X = entity.x + eyeOffX - Math.sin(entity.angle) * 3;
    const eye1Y = entity.y + eyeOffY + Math.cos(entity.angle) * 3;
    const eye2X = entity.x + eyeOffX + Math.sin(entity.angle) * 3;
    const eye2Y = entity.y + eyeOffY - Math.cos(entity.angle) * 3;

    ctx.save();
    ctx.shadowColor = entity.isPlayer ? '#00ffff' : (entity._neonColor?.glow || '#ff00ff');
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(eye1X, eye1Y, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(eye2X, eye2Y, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Bot health bar
    if (!entity.isPlayer) {
      const barW = 30, barH = 4;
      const hpPct = Math.max(0, entity.hp / entity.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(entity.x - barW / 2, entity.y - entity.radius - 10, barW, barH);
      ctx.fillStyle = hpPct > 0.5 ? '#00ff88' : hpPct > 0.25 ? '#ffdd00' : '#ff0055';
      ctx.fillRect(entity.x - barW / 2, entity.y - entity.radius - 10, barW * hpPct, barH);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(entity.name, entity.x, entity.y - entity.radius - 14);

    // Heal Ring: #ffdd00 (gold) instead of green
    if (entity.healing) {
      const progress = (now - entity.healStart) / entity.healDuration;
      ctx.save();
      ctx.shadowColor = '#ffdd00';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#ffdd00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 6, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Reload Ring: #ff0088 (hot pink) instead of orange
    if (entity.reloading) {
      const wDef2 = WeaponDefs[entity.weapons[entity.currentWeapon]?.type || 'fists'];
      const progress = (now - entity.reloadStart) / (wDef2.reloadTime || 1000);
      ctx.save();
      ctx.shadowColor = '#ff0088';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#ff0088';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(entity.x, entity.y, entity.radius + 6, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBullets(game) {
    const ctx = this.ctx;
    for (const b of game.bullets) {
      let trailColor = b.color || '#ffcc00';
      let trailLength = 8;
      let shadowBlur = 6;

      if (b.color === '#ffcc00') {        // Pistol
        trailColor = '#ffcc00'; trailLength = 8;
      } else if (b.color === '#ff6600') { // Shotgun
        trailColor = '#ff4400'; trailLength = 6;
      } else if (b.color === '#ff3300') { // Shotgun Pro
        trailColor = '#ff0000'; trailLength = 5;
      } else if (b.color === '#00ff88') { // Rifle
        trailColor = '#00ff88'; trailLength = 12;
      } else if (b.color === '#ff0066') { // Sniper
        trailColor = '#ff0088'; trailLength = 20;
      }

      const speed = Math.hypot(b.vx, b.vy) || 1;
      const endX = b.x - (b.vx / speed) * trailLength;
      const endY = b.y - (b.vy / speed) * trailLength;

      // Colored glow trail
      ctx.save();
      ctx.shadowColor = trailColor;
      ctx.shadowBlur = shadowBlur;
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // White core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawMuzzleFlashes(now) {
    const ctx = this.ctx;
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      const mf = this.muzzleFlashes[i];
      const elapsed = now - mf.startTime;
      if (elapsed >= mf.duration) {
        this.muzzleFlashes.splice(i, 1);
        continue;
      }
      const p = elapsed / mf.duration;
      const radius = 2 + p * 14;
      const alpha = 1 - p;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = mf.color;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = p < 0.3 ? '#ffffff' : mf.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mf.x, mf.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawHitImpacts(now) {
    const ctx = this.ctx;
    for (let i = this.hitImpacts.length - 1; i >= 0; i--) {
      const hi = this.hitImpacts[i];
      const elapsed = now - hi.startTime;
      if (elapsed >= hi.duration) {
        this.hitImpacts.splice(i, 1);
        continue;
      }
      const p = elapsed / hi.duration;
      const radius = p * hi.maxRadius;
      const alpha = 1 - p;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = hi.color;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = hi.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hi.x, hi.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawKillExplosions(now) {
    const ctx = this.ctx;
    for (let i = this.killExplosions.length - 1; i >= 0; i--) {
      const ke = this.killExplosions[i];
      const elapsed = now - ke.startTime;
      if (elapsed >= ke.duration) {
        this.killExplosions.splice(i, 1);
        continue;
      }
      const p = elapsed / ke.duration;
      const radius = p * ke.maxRadius;
      const alpha = 1 - p;

      ctx.save();
      ctx.globalAlpha = alpha;
      const hue = (now / 5 + i * 60) % 360;
      const ringColor = `hsl(${hue}, 100%, 60%)`;
      ctx.shadowColor = ringColor;
      ctx.shadowBlur = 15;
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ke.x, ke.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(game, now) {
    const ctx = this.ctx;

    for (const pt of game.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 6;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.5, pt.size * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = this.customParticles.length - 1; i >= 0; i--) {
      const pt = this.customParticles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) {
        this.customParticles.splice(i, 1);
        continue;
      }
      const alpha = pt.life / pt.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = pt.color;
      ctx.shadowBlur = 6;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.5, pt.size * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawZone(game, now) {
    const ctx = this.ctx;
    const zone = game.zone;

    // Dark exterior tint
    ctx.fillStyle = 'rgba(20, 0, 40, 0.35)';
    ctx.beginPath();
    ctx.rect(-500, -500, CONFIG.MAP_SIZE + 1000, CONFIG.MAP_SIZE + 1000);
    ctx.arc(zone.cx, zone.cy, zone.currentRadius, 0, Math.PI * 2, true);
    ctx.fill();

    // Hot pink glowing border: #ff0066 with shadowBlur: 20px, pulsing
    const pulseBlur = 20 + Math.sin(now / 250) * 6;
    ctx.save();
    ctx.shadowColor = '#ff0066';
    ctx.shadowBlur = pulseBlur;
    ctx.strokeStyle = '#ff0066';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(zone.cx, zone.cy, zone.currentRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 20 Orbiting sparkles: cyan, magenta, yellow mixed
    const baseAngle = now / 1500;
    const sparkleColors = ['#00ffff', '#ff00ff', '#ffff00'];
    for (let i = 0; i < 20; i++) {
      const ang = baseAngle + (i / 20) * Math.PI * 2;
      const sx = zone.cx + Math.cos(ang) * zone.currentRadius;
      const sy = zone.cy + Math.sin(ang) * zone.currentRadius;
      const color = sparkleColors[i % 3];

      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Next zone preview: #ffff00 holographic ring
    if (!zone.shrinking && zone.phase < ZONE_PHASES.length) {
      ctx.save();
      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(zone.nextCx, zone.nextCy, zone.targetRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawScreenVignette() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    const grad = ctx.createRadialGradient(
      w / 2, h / 2, Math.min(w, h) * 0.35,
      w / 2, h / 2, Math.max(w, h) * 0.75
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(15, 0, 30, 0.65)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawScreenFlashes(now, player) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Damage flash: red tint 100ms
    if (player && player.damageFlash > 0) {
      ctx.fillStyle = `rgba(255, 0, 50, ${Math.min(0.35, player.damageFlash * 0.04)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Kill flash / Lightning flash
    if (now - this.screenFlashTime < this.screenFlashDuration) {
      const elapsed = now - this.screenFlashTime;
      const alpha = 1 - (elapsed / this.screenFlashDuration);

      if (this.screenFlashType === 'rainbow') {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.25 * alpha})`;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = `hsl(${(now / 2) % 360}, 100%, 60%)`;
        ctx.lineWidth = 12 * alpha;
        ctx.strokeRect(0, 0, w, h);
      } else {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.7 * alpha})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }
}
