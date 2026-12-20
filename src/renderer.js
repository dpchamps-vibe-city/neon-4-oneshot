// Crisp Pixel-Art Canvas Renderer: Baked Chunks, Y-Sorted Entities, Dynamic Lighting, Weather & Minimap

import { CHAR, MAP, TILE_SIZE } from './sprites.js';
import { BIOMES, MATERIALS, RARITIES } from './content.js';
import { CHUNK_SIZE } from './world.js';
import { getPlayerAppearance } from './entities.js';

export const PIXEL_SCALE = 3; // Desktop default: 16px tiles * 3 = 48px screen pixels
export const DRAW_TILE = TILE_SIZE * PIXEL_SCALE;

export class Renderer {
  constructor(canvas, minimapCanvas, atlas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.mctx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.atlas = atlas;
    this.drawTile = DRAW_TILE;

    // Offscreen dynamic lighting buffer (rendered at half resolution for silky 60fps!)
    this.lightCanvas = document.createElement('canvas');
    this.lctx = this.lightCanvas.getContext('2d');

    // Weather particles in screen/world space
    this.weatherParticles = [];
    this.ambientCritters = []; // butterflies / fireflies!
    this.lightningAlpha = 0;

    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    // Adaptive integer-friendly pixel scale so phones get generous visibility!
    const minDim = Math.min(w, h);
    this.drawTile = minDim < 460 ? 34 : minDim < 700 ? 40 : DRAW_TILE;

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    this.lightCanvas.width = Math.max(160, Math.floor(w * 0.4));
    this.lightCanvas.height = Math.max(90, Math.floor(h * 0.4));
  }

  // Bake static terrain layer of a 16x16 chunk once into an offscreen canvas!
  bakeChunkTerrain(chunk) {
    const c = document.createElement('canvas');
    c.width = CHUNK_SIZE * TILE_SIZE;
    c.height = CHUNK_SIZE * TILE_SIZE;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const t = chunk.tiles[ly * CHUNK_SIZE + lx];
        const px = lx * TILE_SIZE;
        const py = ly * TILE_SIZE;
        if (t.ground) this.atlas.drawMapTile(ctx, t.ground, px, py, TILE_SIZE);
        if (t.overlay && !t.solid) this.atlas.drawMapTile(ctx, t.overlay, px, py, TILE_SIZE);
      }
    }
    chunk.bakedCanvas = c;
    return c;
  }

  bakeDungeonTerrain(dungeon) {
    const c = document.createElement('canvas');
    c.width = dungeon.width * TILE_SIZE;
    c.height = dungeon.height * TILE_SIZE;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e0f17';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < dungeon.height; y++) {
      for (let x = 0; x < dungeon.width; x++) {
        const t = dungeon.tiles[y * dungeon.width + x];
        if (t.void) continue;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        if (t.ground) this.atlas.drawMapTile(ctx, t.ground, px, py, TILE_SIZE);
        if (t.overlay) this.atlas.drawMapTile(ctx, t.overlay, px, py, TILE_SIZE);
      }
    }
    dungeon.bakedCanvas = c;
    return c;
  }

  render(game, dt) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const { world, player, camera } = game;
    const W = this.width;
    const H = this.height;
    const time = game.time;

    // Clear backdrop
    ctx.fillStyle = world.mode === 'dungeon' ? '#0b0c14' : '#18242e';
    ctx.fillRect(0, 0, W, H);

    // Camera transform with subtle screen shake
    const tilePx = this.drawTile;
    const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 22 : 0;
    const shakeY = game.shake > 0 ? (Math.random() - 0.5) * game.shake * 22 : 0;
    const camPx = camera.x * tilePx - W * 0.5 + shakeX;
    const camPy = camera.y * tilePx - H * 0.5 + shakeY;

    const minTx = Math.floor(camPx / tilePx) - 2;
    const maxTx = Math.ceil((camPx + W) / tilePx) + 2;
    const minTy = Math.floor(camPy / tilePx) - 2;
    const maxTy = Math.ceil((camPy + H) / tilePx) + 2;

    const toScreenX = (wx) => Math.round(wx * tilePx - camPx);
    const toScreenY = (wy) => Math.round(wy * tilePx - camPy);

    // Collect drawables for Y-sorting + Overhead layer + Lights
    const ySorted = [];
    const overhead = [];
    const activeLights = [];

    // 1. Draw Terrain Layer (Baked chunks or Dungeon map!)
    if (world.mode === 'dungeon' && world.dungeon) {
      const d = world.dungeon;
      if (!d.bakedCanvas) this.bakeDungeonTerrain(d);
      ctx.drawImage(
        d.bakedCanvas,
        0, 0, d.bakedCanvas.width, d.bakedCanvas.height,
        toScreenX(0), toScreenY(0), d.width * tilePx, d.height * tilePx
      );

      for (let ty = Math.max(0, minTy); ty <= Math.min(d.height - 1, maxTy); ty++) {
        for (let tx = Math.max(0, minTx); tx <= Math.min(d.width - 1, maxTx); tx++) {
          const t = d.tiles[ty * d.width + tx];
          if (t.void || !t.prop) continue;
          const animProp = this._animateTile(t.prop, time, tx + ty);
          ySorted.push({ y: ty + 0.95, draw: () => this.atlas.drawMapTile(ctx, animProp, toScreenX(tx), toScreenY(ty), tilePx) });
        }
      }
      for (const l of d.lights) activeLights.push(l);
    } else {
      const minCx = Math.floor(minTx / CHUNK_SIZE);
      const maxCx = Math.floor(maxTx / CHUNK_SIZE);
      const minCy = Math.floor(minTy / CHUNK_SIZE);
      const maxCy = Math.floor(maxTy / CHUNK_SIZE);

      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const chunk = world.getChunk(cx, cy);
          if (!chunk.bakedCanvas) this.bakeChunkTerrain(chunk);
          const dx = toScreenX(cx * CHUNK_SIZE);
          const dy = toScreenY(cy * CHUNK_SIZE);
          ctx.drawImage(
            chunk.bakedCanvas,
            0, 0, chunk.bakedCanvas.width, chunk.bakedCanvas.height,
            dx, dy, CHUNK_SIZE * tilePx, CHUNK_SIZE * tilePx
          );

          // Collect props, animated water sparkles, roofs & lights
          for (let ly = 0; ly < CHUNK_SIZE; ly++) {
            const ty = cy * CHUNK_SIZE + ly;
            if (ty < minTy || ty > maxTy) continue;
            for (let lx = 0; lx < CHUNK_SIZE; lx++) {
              const tx = cx * CHUNK_SIZE + lx;
              if (tx < minTx || tx > maxTx) continue;
              const t = chunk.tiles[ly * CHUNK_SIZE + lx];

              // Gentle animated water sparkle!
              if (t.isWater && ((tx * 7 + ty * 13) % 11 === 0)) {
                const wave = Math.sin(time * 2.4 + tx * 0.7 + ty * 0.5);
                if (wave > 0.65) {
                  ctx.fillStyle = 'rgba(225, 250, 255, 0.35)';
                  ctx.fillRect(toScreenX(tx) + 8, toScreenY(ty) + 14, 10, 3);
                }
              }

              if (t.prop) {
                const animProp = this._animateTile(t.prop, time, tx * 3 + ty);
                const overlayWin = t.solid ? t.overlay : null;
                ySorted.push({
                  y: ty + 0.92,
                  draw: () => {
                    const sx = toScreenX(tx);
                    const sy = toScreenY(ty);
                    this.atlas.drawMapTile(ctx, animProp, sx, sy, tilePx);
                    if (overlayWin) this.atlas.drawMapTile(ctx, overlayWin, sx, sy, tilePx);
                  },
                });
              }

              if (t.tallTop) {
                overhead.push({ tx, ty: ty - 1, tile: t.tallTop });
              }
              if (t.roof) {
                overhead.push({ tx, ty, tile: t.roof });
              }
            }
          }

          for (const l of chunk.lights) activeLights.push(l);
        }
      }
    }

    // 2. Interactive World Objects (Herbs, Ore Crystals, Waystone Auras, Chest sparkles)
    for (const obj of game.activeObjects) {
      if (obj.tx < minTx || obj.tx > maxTx || obj.ty < minTy || obj.ty > maxTy) continue;
      if (obj.harvested) continue;

      if (obj.kind === 'herb') {
        const mat = MATERIALS[obj.itemId];
        const coord = MAP[mat?.icon] || MAP.FLOWER_RED;
        const bob = Math.sin(time * 3 + obj.tx) * 2;
        ySorted.push({
          y: obj.ty + 0.75,
          draw: () => {
            const sx = toScreenX(obj.tx);
            const sy = toScreenY(obj.ty) + bob;
            this.atlas.drawMapTile(ctx, coord, sx, sy, tilePx);
            this._drawSparkle(ctx, sx + tilePx * 0.5, sy + tilePx * 0.35, time + obj.tx, '#fff6a6');
          },
        });
      } else if (obj.kind === 'ore') {
        const mat = MATERIALS[obj.itemId];
        const coord = MAP[mat?.icon] || MAP.ROCK_GREY_A;
        const sparkleColor = obj.itemId === 'arcane_crystal' ? '#d985ff' : obj.itemId === 'mythril_ore' ? '#7cecff' : obj.itemId === 'gold_ore' ? '#ffd85e' : '#d2dce6';
        ySorted.push({
          y: obj.ty + 0.88,
          draw: () => {
            const sx = toScreenX(obj.tx);
            const sy = toScreenY(obj.ty);
            this.atlas.drawMapTile(ctx, coord, sx, sy, tilePx);
            this._drawSparkle(ctx, sx + tilePx * 0.55, sy + tilePx * 0.35, time * 1.3 + obj.ty, sparkleColor);
          },
        });
        if (obj.itemId === 'arcane_crystal') {
          activeLights.push({ tx: obj.tx + 0.5, ty: obj.ty + 0.5, radius: 2.8, color: '#c46eff', flicker: 0.12 });
        }
      } else if (obj.kind === 'waystone') {
        const purified = !!obj.purified;
        ySorted.push({
          y: obj.ty + 0.98,
          draw: () => {
            const sx = toScreenX(obj.tx + 0.5);
            const sy = toScreenY(obj.ty + 0.5);
            const pulse = 0.55 + Math.sin(time * 3.2) * 0.25;
            ctx.save();
            ctx.strokeStyle = purified ? `rgba(110, 232, 255, ${pulse})` : `rgba(205, 105, 255, ${pulse})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(sx, sy + 12, 22, 10, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          },
        });
      } else if (obj.kind === 'chest' && !obj.opened) {
        ySorted.push({
          y: obj.ty + 0.99,
          draw: () => this._drawSparkle(ctx, toScreenX(obj.tx + 0.5), toScreenY(obj.ty + 0.25), time * 1.4, '#ffe169'),
        });
      }
    }

    // 3. Ground Loot Drops & Fallen Soul Beacon (Corpse Run!)
    if (game.corpseBeacon && game.world.mode === game.corpseBeacon.mode) {
      const cb = game.corpseBeacon;
      ySorted.push({
        y: cb.y + 0.25,
        draw: () => {
          const sx = toScreenX(cb.x);
          const sy = toScreenY(cb.y);
          const pulse = 0.55 + Math.sin(time * 5) * 0.3;
          ctx.save();
          const grad = ctx.createLinearGradient(sx, sy - 64, sx, sy + 12);
          grad.addColorStop(0, 'rgba(255,220,100,0)');
          grad.addColorStop(1, `rgba(255,210,85,${pulse})`);
          ctx.fillStyle = grad;
          ctx.fillRect(sx - 10, sy - 64, 20, 74);
          ctx.strokeStyle = '#ffe57a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 10, 18, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fff1b5';
          ctx.fillText(`🔥 ${cb.gold}g`, sx, sy - 20);
          ctx.restore();
        },
      });
      activeLights.push({ tx: cb.x, ty: cb.y, radius: 4.0, color: '#ffd966', flicker: 0.15 });
    }
    for (const drop of game.lootDrops) {
      if (drop.x < minTx || drop.x > maxTx || drop.y < minTy || drop.y > maxTy) continue;
      ySorted.push({
        y: drop.y + 0.2,
        draw: () => this._drawLootDrop(ctx, drop, toScreenX(drop.x), toScreenY(drop.y), time),
      });
    }

    // 4. NPCs
    for (const npc of game.npcs) {
      if (npc.x < minTx || npc.x > maxTx || npc.y < minTy || npc.y > maxTy) continue;
      ySorted.push({
        y: npc.y + 0.4,
        draw: () => this._drawNpc(ctx, npc, toScreenX(npc.x), toScreenY(npc.y), time, game),
      });
    }

    // 5. Active Companion
    if (game.companion) {
      const comp = game.companion;
      ySorted.push({
        y: comp.y + 0.4,
        draw: () => this._drawCompanion(ctx, comp, toScreenX(comp.x), toScreenY(comp.y), time),
      });
    }

    // 6. Enemies & Bosses
    for (const en of game.enemies) {
      if (en.x < minTx - 2 || en.x > maxTx + 2 || en.y < minTy - 2 || en.y > maxTy + 2) continue;
      ySorted.push({
        y: en.y + 0.4,
        draw: () => this._drawEnemy(ctx, en, toScreenX(en.x), toScreenY(en.y), time),
      });
    }

    // 7. Player (and Dash afterimages!)
    if (!game.titlePreview) {
      ySorted.push({
        y: player.y + 0.4,
        draw: () => this._drawPlayer(ctx, game, toScreenX(player.x), toScreenY(player.y), time),
      });
      // Player warm lantern light!
      const lanternR = player.equipment.relic?.baseId === 'amber_ring' ? 7.2 : 5.4;
      activeLights.push({ tx: player.x, ty: player.y, radius: lanternR, color: '#ffd996', flicker: 0.06 });
    }

    // Execute Y-sorted midground draw!
    ySorted.sort((a, b) => a.y - b.y);
    for (const item of ySorted) item.draw();

    // 8. Overhead Layer (Tree Canopies & Roofs — fade translucent when player walks behind them!)
    for (const ov of overhead) {
      const dist = game.titlePreview ? 99 : Math.hypot(ov.tx + 0.5 - player.x, ov.ty + 0.5 - player.y);
      const sx = toScreenX(ov.tx);
      const sy = toScreenY(ov.ty);
      if (dist < 1.9) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        this.atlas.drawMapTile(ctx, ov.tile, sx, sy, tilePx);
        ctx.restore();
      } else {
        this.atlas.drawMapTile(ctx, ov.tile, sx, sy, tilePx);
      }
    }

    // 9. Combat VFX: Slash Arcs, Shockwave Rings, Lightning Bolts, Projectiles, Particles
    for (const sl of game.slashes) {
      const p = 1 - sl.life / sl.maxLife;
      const sx = toScreenX(sl.x);
      const sy = toScreenY(sl.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(3, 14 * (1 - p));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(sx, sy, sl.radius * tilePx * (0.75 + p * 0.25), sl.angle - sl.arc * 0.5, sl.angle + sl.arc * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    for (const rg of game.rings) {
      const p = 1 - rg.life / rg.maxLife;
      const sx = toScreenX(rg.x);
      const sy = toScreenY(rg.y);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(2, 8 * (1 - p));
      ctx.beginPath();
      ctx.arc(sx, sy, (rg.r + (rg.maxR - rg.r) * p) * tilePx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const b of game.bolts) {
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const x1 = toScreenX(b.x1), y1 = toScreenY(b.y1);
      const x2 = toScreenX(b.x2), y2 = toScreenY(b.y2);
      const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * 18;
      const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * 18;
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pr of game.projectiles) {
      const sx = toScreenX(pr.x);
      const sy = toScreenY(pr.y);
      ctx.save();
      if (pr.kind === 'arrow') {
        ctx.translate(sx, sy);
        ctx.rotate(pr.angle);
        ctx.fillStyle = '#5e3c1b';
        ctx.fillRect(-12, -1.5, 22, 3);
        ctx.fillStyle = pr.color;
        ctx.fillRect(6, -3, 7, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-13, -3, 5, 6);
      } else {
        ctx.fillStyle = pr.color;
        ctx.shadowColor = pr.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        activeLights.push({ tx: pr.x, ty: pr.y, radius: 2.2, color: pr.color, flicker: 0 });
      }
      ctx.restore();
    }

    for (const pt of game.particles) {
      const sx = toScreenX(pt.x);
      const sy = toScreenY(pt.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(sx - pt.size * 0.5, sy - pt.size * 0.5, pt.size, pt.size);
      ctx.restore();
    }

    // 10. Biome Ambient Tint + Dynamic Weather & Ambient Critters (Fireflies / Petals / Rain / Snow!)
    const curBiome = world.getBiome(player.x, player.y);
    if (curBiome.ambientTint) {
      ctx.fillStyle = curBiome.ambientTint;
      ctx.fillRect(0, 0, W, H);
    }
    this._updateAndDrawWeather(ctx, game, dt, toScreenX, toScreenY);

    // 11. Real-Time Day/Night & Dynamic 2D Lighting Overlay!
    this._renderLighting(ctx, game, activeLights, camPx, camPy, time);

    // 11b. Low-HP Danger Vignette (tense pulsing crimson edge below 35% HP!)
    if (!game.titlePreview && game.stats && player.hp > 0) {
      const hpRatio = player.hp / Math.max(1, game.stats.maxHp);
      if (hpRatio < 0.38) {
        const urgency = (0.38 - hpRatio) / 0.38;
        const pulse = 0.22 + (0.28 + Math.sin(time * 7.5) * 0.14) * urgency;
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
        vg.addColorStop(0, 'rgba(180, 15, 25, 0)');
        vg.addColorStop(1, `rgba(185, 14, 28, ${pulse})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 12. Floating Damage Numbers & World Interact Prompt
    for (const ft of game.floatingTexts) {
      const sx = toScreenX(ft.x);
      const sy = toScreenY(ft.y);
      const alpha = Math.min(1, ft.life / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${Math.round(16 * (ft.scale || 1))}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(12, 10, 18, 0.9)';
      ctx.strokeText(ft.text, sx, sy);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sx, sy);
      ctx.restore();
    }

    // Crisp Floating [E] / [Tap] Interact Prompt above nearest interactive object or NPC!
    if (!game.titlePreview && game.nearestInteract) {
      const it = game.nearestInteract;
      const sx = toScreenX(it.x);
      const sy = toScreenY(it.y) - 34 + Math.sin(time * 4.5) * 3;
      this._drawInteractPrompt(ctx, sx, sy, it.label, game.touchEnabled);
    }

    // Subtle Edge Compass Arrow toward Tracked Quest Target!
    if (!game.titlePreview && world.mode === 'overworld') {
      this._drawQuestEdgeArrow(ctx, game, camPx, camPy);
    }

    // 13. Live Minimap!
    if (this.mctx && !game.titlePreview) {
      this._renderMinimap(game);
    }
  }

  _animateTile(coord, time, phase) {
    const f = Math.floor(time * 5 + phase) % 2;
    if (coord === MAP.CAMPFIRE_A) return f === 0 ? MAP.CAMPFIRE_A : MAP.CAMPFIRE_B;
    if (coord === MAP.TORCH_A) return f === 0 ? MAP.TORCH_A : MAP.TORCH_B;
    if (coord === MAP.FORGE_A) return f === 0 ? MAP.FORGE_A : MAP.FORGE_B;
    if (coord === MAP.LANTERN_A) return f === 0 ? MAP.LANTERN_A : MAP.LANTERN_B;
    return coord;
  }

  _drawSparkle(ctx, x, y, t, color) {
    const s = Math.sin(t * 4.5);
    if (s < 0.25) return;
    const r = (s - 0.25) * 6;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - r, y - 1, r * 2, 2);
    ctx.fillRect(x - 1, y - r, 2, r * 2);
    ctx.restore();
  }

  _drawShadow(ctx, sx, sy, rx = 14, ry = 6) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 18, 0.38)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 16, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawPlayer(ctx, game, sx, sy, time) {
    const { player } = game;
    const tilePx = this.drawTile;
    this._drawShadow(ctx, sx, sy, tilePx * 0.29, tilePx * 0.13);

    const bob = Math.sin(player.walkAnim) * (Math.hypot(player.vx, player.vy) > 0.2 ? 2.5 : 0);
    let swingAngle = 0;
    if (player.swingTimer > 0) {
      const p = 1 - player.swingTimer / (player.swingDuration || 0.2);
      swingAngle = (-1.1 + p * 2.2) * player.swingDir;
    }

    ctx.save();
    if (player.dashTimer > 0) ctx.globalAlpha = 0.65;
    if (player.hurtFlash > 0 && Math.floor(time * 30) % 2 === 0) {
      ctx.filter = 'brightness(2.4)';
    }
    this.atlas.drawPaperDoll(
      ctx,
      getPlayerAppearance(player),
      sx - tilePx * 0.5,
      sy - tilePx * 0.55,
      tilePx,
      { flipX: player.flipX, bob, swingAngle, alert: game.inCombat }
    );
    ctx.restore();

    // Counterstrike glow ring after Perfect Dodge!
    if (player.counterBuffTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#7be8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, tilePx * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCompanion(ctx, comp, sx, sy, time) {
    const tilePx = this.drawTile;
    this._drawShadow(ctx, sx, sy, tilePx * 0.27, tilePx * 0.11);
    const bob = Math.sin(comp.walkAnim) * 2;
    ctx.save();
    if (comp.downedTimer > 0) ctx.globalAlpha = 0.4;
    if (comp.hurtFlash > 0) ctx.filter = 'brightness(2.2)';
    this.atlas.drawPaperDoll(
      ctx,
      comp.appearance,
      sx - tilePx * 0.5,
      sy - tilePx * 0.55,
      tilePx,
      { flipX: comp.flipX, bob, swingAngle: comp.swingTimer > 0 ? 1.1 : 0 }
    );
    ctx.restore();

    // Nameplate & mini HP bar
    this._drawTinyBar(ctx, sx, sy - tilePx * 0.6, 34, comp.hp / comp.maxHp, '#5ce68a');
    if (comp.speechTimer > 0 && comp.speechBubble) {
      this._drawSpeechBubble(ctx, sx, sy - tilePx * 0.88, comp.speechBubble);
    }
  }

  _drawNpc(ctx, npc, sx, sy, time, game) {
    const tilePx = this.drawTile;
    this._drawShadow(ctx, sx, sy, tilePx * 0.27, tilePx * 0.11);
    const bob = Math.sin(time * 2.5 + npc.homeX) * 1.2;
    this.atlas.drawPaperDoll(
      ctx,
      npc.appearance,
      sx - tilePx * 0.5,
      sy - tilePx * 0.55,
      tilePx,
      { flipX: npc.flipX, bob }
    );

    // Subtle floating name + role badge
    ctx.save();
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 12, 18, 0.85)';
    const label = `${npc.icon} ${npc.name}`;
    ctx.strokeText(label, sx, sy - tilePx * 0.56);
    ctx.fillStyle = npc.rel.affinity >= 85 ? '#ff9cc2' : '#ffe8a8';
    ctx.fillText(label, sx, sy - tilePx * 0.56);
    ctx.restore();

    // Quest availability marker!
    const hasActive = game.quests.quests.some((q) => q.giverId === npc.id && q.status === 'active');
    if (!hasActive && npc.services.includes('quest') && Math.hypot(npc.x - game.player.x, npc.y - game.player.y) < 12) {
      const qy = sy - tilePx * 0.88 + Math.sin(time * 4) * 2;
      ctx.save();
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1b1307';
      ctx.lineWidth = 3;
      ctx.strokeText('!', sx, qy);
      ctx.fillStyle = '#ffd54a';
      ctx.fillText('!', sx, qy);
      ctx.restore();
    }
  }

  _drawEnemy(ctx, en, sx, sy, time) {
    const tilePx = this.drawTile;
    const size = Math.round(tilePx * en.scale);
    this._drawShadow(ctx, sx, sy + (en.scale - 1) * 8, tilePx * 0.29 * en.scale, tilePx * 0.13 * en.scale);

    // Progressive Attack Telegraph warning ring (fills inward/outward so you can time Perfect Dodges!)
    if (en.state === 'windup') {
      const p = 1 - Math.max(0, en.stateTimer) / Math.max(0.1, en.windupDuration || 0.4);
      const maxR = (en.windupMode === 'slam' ? 2.75 : en.range * 0.48 + 0.55) * tilePx;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 72, 72, 0.92)';
      ctx.fillStyle = `rgba(255, 58, 58, ${0.12 + p * 0.24})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy + 6, maxR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Filling inner danger circle!
      ctx.strokeStyle = 'rgba(255, 225, 110, 0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy + 6, Math.max(4, maxR * p), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Elite Champion Violet Aura & Boss Golden/Enraged Crimson Aura!
    if (en.boss) {
      const col = en.bossPhase >= 2 ? `rgba(255, 65, 65, ${0.65 + Math.sin(time * 8) * 0.3})` : `rgba(255, 195, 70, ${0.45 + Math.sin(time * 4) * 0.25})`;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = en.bossPhase >= 2 ? 4 : 3;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 18, 24 * en.scale, 10 * en.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (en.elite) {
      ctx.save();
      ctx.strokeStyle = `rgba(210, 110, 255, ${0.55 + Math.sin(time * 5) * 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 16, 19 * en.scale, 8 * en.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (en.hurtFlash > 0) ctx.filter = 'brightness(2.8)';
    else if (en.chillTimer > 0) ctx.filter = 'hue-rotate(170deg) saturate(1.6)';

    if (en.kind === 'humanoid' && en.appearance) {
      const bob = Math.sin(en.animTime * 7) * 2;
      this.atlas.drawPaperDoll(
        ctx,
        en.appearance,
        sx - size * 0.5,
        sy - size * 0.55,
        size,
        { flipX: en.flipX, bob, alert: en.state !== 'idle', swingAngle: en.state === 'windup' ? -0.9 : 0 }
      );
    } else if (en.kind === 'slime') {
      const squash = Math.sin(en.animTime * 6) * 3;
      ctx.fillStyle = en.colorDark;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 6, 15 + squash * 0.6, 11 - squash * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = en.color;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, 12 + squash * 0.5, 9 - squash * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(sx - 6, sy - 2, 4, 3);
      ctx.fillStyle = '#181c24';
      ctx.fillRect(sx - 5, sy + 3, 3, 3);
      ctx.fillRect(sx + 2, sy + 3, 3, 3);
    } else if (en.kind === 'wolf') {
      const bob = Math.abs(Math.sin(en.animTime * 9)) * 3;
      const dir = en.flipX ? -1 : 1;
      ctx.save();
      ctx.translate(sx, sy + 2 - bob);
      ctx.scale(dir, 1);
      ctx.fillStyle = en.colorDark;
      ctx.fillRect(-14, -4, 24, 12);
      ctx.fillStyle = en.color;
      ctx.fillRect(-12, -6, 20, 11);
      ctx.fillRect(6, -11, 11, 10); // head
      ctx.fillRect(8, -15, 3, 5);   // ears
      ctx.fillRect(13, -15, 3, 5);
      ctx.fillStyle = '#ffdf5e';
      ctx.fillRect(12, -8, 3, 3);   // glowing eye
      ctx.fillStyle = en.colorDark;
      ctx.fillRect(-10, 5, 4, 7);   // legs
      ctx.fillRect(4, 5, 4, 7);
      ctx.restore();
    } else if (en.kind === 'scorpion') {
      const w = Math.sin(en.animTime * 8) * 2;
      ctx.fillStyle = en.colorDark;
      ctx.fillRect(sx - 13, sy - 2, 24, 11);
      ctx.fillStyle = en.color;
      ctx.fillRect(sx - 10, sy - 5, 18, 10);
      ctx.fillRect(sx - 16, sy - 12 + w, 6, 10); // tail
      ctx.fillStyle = '#ff6b4a';
      ctx.fillRect(sx - 17, sy - 14 + w, 4, 4);  // stinger
      ctx.fillStyle = en.colorDark;
      ctx.fillRect(sx + 8, sy - 6, 8, 4);        // pincers
      ctx.fillRect(sx + 8, sy + 2, 8, 4);
    } else {
      // Glowing floating Wisp / Wraith
      const hover = Math.sin(en.animTime * 4.5) * 5;
      ctx.fillStyle = en.color;
      ctx.shadowColor = en.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(sx, sy - 4 + hover, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy - 5 + hover, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Status icons (Burn / Poison / Stun)
    if (en.burnTimer > 0) this._drawSparkle(ctx, sx - 10, sy - 16, time * 2, '#ff8833');
    if (en.poisonTimer > 0) this._drawSparkle(ctx, sx + 10, sy - 16, time * 2, '#6eff73');
    if (en.stunTimer > 0) this._drawSparkle(ctx, sx, sy - 26, time * 3, '#ffe95c');

    // Health Bar (always shown when damaged, Elite, or Boss!)
    if (en.hp < en.maxHp || en.boss || en.elite) {
      const barCol = en.boss ? (en.bossPhase >= 2 ? '#ff3b3b' : '#ffae38') : en.elite ? '#d478ff' : '#ff5263';
      this._drawTinyBar(ctx, sx, sy - size * 0.58 - 6, en.boss ? 56 : en.elite ? 44 : 36, en.hp / en.maxHp, barCol);
      if (en.elite) {
        ctx.save();
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(10,10,18,0.9)';
        ctx.lineWidth = 3;
        ctx.strokeText(`★ ${en.name}`, sx, sy - size * 0.58 - 12);
        ctx.fillStyle = '#e7b5ff';
        ctx.fillText(`★ ${en.name}`, sx, sy - size * 0.58 - 12);
        ctx.restore();
      }
    }
  }

  _drawLootDrop(ctx, drop, sx, sy, time) {
    const bob = Math.sin(time * 4 + drop.x * 3) * 3;
    if (drop.kind === 'equip') {
      // Glowing Rarity Light Pillar!
      const col = drop.rarityColor || '#fff';
      ctx.save();
      const grad = ctx.createLinearGradient(sx, sy - 42, sx, sy + 8);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, col);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 6, sy - 42, 12, 48);
      ctx.restore();

      const coord = drop.item.sprite
        ? (CHAR.WEAPONS[drop.item.sprite] || CHAR.ARMORS[drop.item.sprite] || CHAR.HELMETS[drop.item.sprite] || CHAR.SHIELDS[drop.item.sprite])
        : null;
      if (coord) {
        this.atlas.drawCharTile(ctx, coord, sx - 18, sy - 22 + bob, 36);
      } else {
        this.atlas.drawMapTile(ctx, MAP[drop.item.icon] || MAP.GEM_GOLD, sx - 16, sy - 18 + bob, 32);
      }
    } else if (drop.kind === 'gold') {
      this.atlas.drawMapTile(ctx, drop.amount > 40 ? MAP.GOLD_PILE_B : MAP.COINS, sx - 14, sy - 14 + bob, 28);
    } else if (drop.kind === 'consumable') {
      this.atlas.drawMapTile(ctx, MAP.POTION_RED, sx - 14, sy - 16 + bob, 28);
    } else {
      const m = MATERIALS[drop.itemId];
      this.atlas.drawMapTile(ctx, MAP[m?.icon] || MAP.GEM_CYAN, sx - 14, sy - 16 + bob, 28);
    }
  }

  _drawTinyBar(ctx, cx, y, w, pct, fill) {
    const p = Math.max(0, Math.min(1, pct));
    ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
    ctx.fillRect(cx - w * 0.5 - 1, y - 1, w + 2, 7);
    ctx.fillStyle = fill;
    ctx.fillRect(cx - w * 0.5, y, Math.round(w * p), 5);
  }

  _drawSpeechBubble(ctx, sx, sy, text) {
    ctx.save();
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(20, 22, 32, 0.9)';
    ctx.strokeStyle = 'rgba(240, 205, 130, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx - tw * 0.5, sy - 18, tw, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8f2dc';
    ctx.textAlign = 'center';
    ctx.fillText(text, sx, sy - 3);
    ctx.restore();
  }

  _drawInteractPrompt(ctx, sx, sy, label, isTouch = false) {
    ctx.save();
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    const text = isTouch ? `Tap: ${label}` : `[E] ${label}`;
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(16, 18, 28, 0.92)';
    ctx.strokeStyle = '#f2c15a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sx - w * 0.5, sy - 15, w, 26, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5d6';
    ctx.textAlign = 'center';
    ctx.fillText(text, sx, sy + 2);
    ctx.restore();
  }

  _drawQuestEdgeArrow(ctx, game, camPx, camPy) {
    const q = game.quests.getTrackedQuest();
    if (!q?.target) return;
    const tilePx = this.drawTile;
    const tx = q.target.tx * tilePx - camPx;
    const ty = q.target.ty * tilePx - camPy;
    const W = this.width, H = this.height;
    if (tx > 70 && tx < W - 70 && ty > 70 && ty < H - 70) {
      // Draw pulsing waypoint beacon on target!
      ctx.save();
      const pulse = 0.6 + Math.sin(game.time * 4) * 0.3;
      ctx.strokeStyle = `rgba(255, 218, 92, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 26 + Math.sin(game.time * 4) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const angle = Math.atan2(ty - H * 0.5, tx - W * 0.5);
    const pad = 64;
    const ex = Math.max(pad, Math.min(W - pad, W * 0.5 + Math.cos(angle) * (W * 0.44)));
    const ey = Math.max(pad + 30, Math.min(H - pad - 40, H * 0.5 + Math.sin(angle) * (H * 0.40)));
    const distTiles = Math.round(Math.hypot(q.target.tx - game.player.x, q.target.ty - game.player.y));

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = '#ffd54a';
    ctx.strokeStyle = '#1b1409';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-9, -8);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(12,12,18,0.9)';
    ctx.strokeText(`${distTiles}m`, ex, ey + 20);
    ctx.fillStyle = '#ffe580';
    ctx.fillText(`${distTiles}m`, ex, ey + 20);
    ctx.restore();
  }

  // Real-time 2D Day/Night Atmosphere & Radial Flickering Lights!
  _renderLighting(ctx, game, lights, camPx, camPy, time) {
    const isDungeon = game.world.mode === 'dungeon';
    const dayPhase = game.dayTime; // 0..1 (0.25=dawn, 0.5=noon, 0.78=dusk, 0.95/0.05=midnight)

    let darkness = 0;
    let tintR = 14, tintG = 18, tintB = 42;

    if (isDungeon) {
      darkness = 0.72;
      tintR = 10; tintG = 11; tintB = 24;
    } else {
      // Smooth continuous day/night curve!
      const sun = Math.sin((dayPhase - 0.25) * Math.PI * 2); // -1 midnight .. +1 noon
      if (sun < 0.15) {
        const nightAmt = Math.min(1, (0.15 - sun) / 0.85);
        darkness = nightAmt * 0.62;
        // Sunset/Dawn warm amber blend near horizon!
        const duskGlow = Math.max(0, 1 - Math.abs(sun + 0.08) * 3.5);
        tintR = Math.round(14 + duskGlow * 68);
        tintG = Math.round(18 + duskGlow * 24);
        tintB = Math.round(44 - duskGlow * 20);
      } else {
        // Subtle warm golden hour glow!
        const golden = Math.max(0, 1 - (sun - 0.15) * 2.5);
        if (golden > 0.05) {
          ctx.fillStyle = `rgba(255, 190, 95, ${golden * 0.09})`;
          ctx.fillRect(0, 0, this.width, this.height);
        }
        return;
      }
    }

    if (game.weather === 'rain' || game.weather === 'storm') {
      darkness = Math.min(0.75, darkness + 0.12);
    }

    if (darkness <= 0.02) return;

    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const lctx = this.lctx;
    const sxScale = lw / this.width;
    const syScale = lh / this.height;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(${tintR}, ${tintG}, ${tintB}, ${darkness})`;
    lctx.fillRect(0, 0, lw, lh);

    // Punch warm light holes with destination-out!
    const tilePx = this.drawTile;
    lctx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const lx = (l.tx * tilePx - camPx) * sxScale;
      const ly = (l.ty * tilePx - camPy) * syScale;
      const flick = l.flicker ? (1 + Math.sin(time * 9 + l.tx * 7) * l.flicker * 0.5) : 1;
      const r = l.radius * tilePx * sxScale * flick;
      if (lx + r < 0 || lx - r > lw || ly + r < 0 || ly - r > lh) continue;
      const g = lctx.createRadialGradient(lx, ly, r * 0.08, lx, ly, r);
      g.addColorStop(0, 'rgba(255,255,255,0.98)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(lx, ly, r, 0, Math.PI * 2);
      lctx.fill();
    }

    ctx.save();
    ctx.drawImage(this.lightCanvas, 0, 0, this.width, this.height);

    // Add soft warm additive glow halos around campfires/lanterns/crystals!
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) {
      const sx = l.tx * tilePx - camPx;
      const sy = l.ty * tilePx - camPy;
      const r = l.radius * tilePx * 0.65;
      if (sx + r < 0 || sx - r > this.width || sy + r < 0 || sy - r > this.height) continue;
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
      g.addColorStop(0, this._hexToRgba(l.color, 0.16 * darkness));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Thunder flash!
    if (this.lightningAlpha > 0.01) {
      ctx.fillStyle = `rgba(220, 238, 255, ${this.lightningAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
      this.lightningAlpha *= 0.85;
    }
  }

  _updateAndDrawWeather(ctx, game, dt, toScreenX, toScreenY) {
    const W = this.width, H = this.height;
    const isNight = game.world.mode === 'overworld' && Math.sin((game.dayTime - 0.25) * Math.PI * 2) < -0.05;
    const wType = game.world.mode === 'dungeon' ? 'spores' : game.weather;

    // Maintain ~45 subtle weather particles
    const targetCount = wType === 'clear' ? (isNight ? 28 : 10) : wType === 'rain' || wType === 'storm' ? 90 : 42;
    while (this.weatherParticles.length < targetCount) {
      this.weatherParticles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 35,
        vy: 30 + Math.random() * 55,
        size: 2 + Math.random() * 3,
        phase: Math.random() * 6.28,
      });
    }
    if (this.weatherParticles.length > targetCount) {
      this.weatherParticles.length = targetCount;
    }

    if (wType === 'storm' && Math.random() < dt * 0.12) {
      this.lightningAlpha = 0.55;
    }

    ctx.save();
    for (const p of this.weatherParticles) {
      p.phase += dt * 2.5;
      if (wType === 'rain' || wType === 'storm') {
        p.x -= 130 * dt;
        p.y += 460 * dt;
        ctx.strokeStyle = 'rgba(175, 215, 255, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 5, p.y + 15);
        ctx.stroke();
      } else if (wType === 'snow') {
        p.x += Math.sin(p.phase) * 28 * dt - 18 * dt;
        p.y += 65 * dt;
        ctx.fillStyle = 'rgba(240, 248, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      } else if (wType === 'leaves') {
        p.x += Math.sin(p.phase) * 45 * dt - 32 * dt;
        p.y += 42 * dt;
        ctx.fillStyle = p.phase % 2 > 1 ? '#e88b35' : '#f2c144';
        ctx.fillRect(p.x, p.y, p.size + 1, p.size);
      } else if (wType === 'petals') {
        p.x += Math.sin(p.phase) * 30 * dt + 14 * dt;
        p.y += 22 * dt;
        ctx.fillStyle = p.phase % 2 > 1 ? 'rgba(255, 224, 238, 0.75)' : 'rgba(255, 246, 190, 0.7)';
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
      } else if (wType === 'sand') {
        p.x -= 220 * dt;
        p.y += Math.sin(p.phase) * 20 * dt;
        ctx.fillStyle = 'rgba(235, 200, 130, 0.32)';
        ctx.fillRect(p.x, p.y, 12, 2);
      } else if (wType === 'spores' || isNight) {
        // Bioluminescent Fireflies / Arcane Spores!
        p.x += Math.cos(p.phase * 0.7) * 24 * dt;
        p.y += Math.sin(p.phase) * 18 * dt;
        const glow = 0.35 + Math.sin(p.phase * 1.8) * 0.35;
        ctx.fillStyle = wType === 'spores' ? `rgba(205, 130, 255, ${glow})` : `rgba(220, 255, 125, ${glow})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Gentle sunlit pollen motes & occasional fluttering meadow butterflies!
        p.x += Math.sin(p.phase) * 20 * dt;
        p.y -= 10 * dt;
        if (p.size > 4.2) {
          const wing = Math.abs(Math.sin(p.phase * 4.5)) * 4 + 1;
          ctx.fillStyle = p.phase % 2 > 1 ? '#ffe078' : '#a8e8ff';
          ctx.fillRect(p.x - wing, p.y, wing, 3);
          ctx.fillRect(p.x + 1, p.y, wing, 3);
        } else {
          ctx.fillStyle = 'rgba(255, 252, 215, 0.48)';
          ctx.fillRect(p.x, p.y, 2, 2);
        }
      }

      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20;
      if (p.y > H + 20) p.y = -20;
    }
    ctx.restore();
  }

  _renderMinimap(game) {
    const mctx = this.mctx;
    const MW = this.minimapCanvas.width;
    const MH = this.minimapCanvas.height;
    const { world, player } = game;

    mctx.fillStyle = '#0d111a';
    mctx.fillRect(0, 0, MW, MH);

    const scale = 3; // 3px per tile -> shows ~44x44 tiles around hero!
    const halfW = Math.floor(MW / (2 * scale));
    const halfH = Math.floor(MH / (2 * scale));
    const ptx = Math.floor(player.x);
    const pty = Math.floor(player.y);

    for (let dy = -halfH; dy <= halfH; dy++) {
      for (let dx = -halfW; dx <= halfW; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const t = world.getTileAt(tx, ty);
        if (!t || t.void) continue;
        let col = BIOMES[t.biomeId]?.minimapColor || '#5c8c42';
        if (t.isWater) col = '#3c8dc2';
        else if (t.ground === MAP.COBBLE || t.ground === MAP.FLOOR_STONE) col = '#8c94a3';
        else if (t.ground === MAP.DIRT_A || t.ground === MAP.DIRT_B) col = '#9c784c';
        if (t.solid && !t.isWater) col = world.mode === 'dungeon' ? '#363b4d' : '#2d4c2c';
        mctx.fillStyle = col;
        mctx.fillRect((dx + halfW) * scale, (dy + halfH) * scale, scale, scale);
      }
    }

    // Plot NPCs (green), Enemies (red), Bosses (gold), Chests/Waystones (cyan)
    const dot = (wx, wy, color, r = 2.5) => {
      const mx = (wx - player.x + halfW) * scale;
      const my = (wy - player.y + halfH) * scale;
      if (mx < 0 || my < 0 || mx > MW || my > MH) return;
      mctx.fillStyle = color;
      mctx.beginPath();
      mctx.arc(mx, my, r, 0, Math.PI * 2);
      mctx.fill();
    };

    for (const o of game.activeObjects) {
      if (o.kind === 'waystone') dot(o.tx + 0.5, o.ty + 0.5, o.purified ? '#5ceeff' : '#d578ff', 3.5);
      else if (o.kind === 'dungeon_entrance' || o.kind === 'dungeon_deeper') dot(o.tx + 0.5, o.ty + 0.5, '#ff9c47', 3.5);
      else if (o.kind === 'chest' && !o.opened) dot(o.tx + 0.5, o.ty + 0.5, '#ffe066', 2.2);
    }
    for (const npc of game.npcs) dot(npc.x, npc.y, '#69f09c', 2.6);
    for (const en of game.enemies) dot(en.x, en.y, en.boss ? '#ffb338' : '#ff5768', en.boss ? 4 : 2.3);
    if (game.companion) dot(game.companion.x, game.companion.y, '#7be0ff', 2.6);

    // Quest direction dot on minimap edge
    const q = game.quests.getTrackedQuest();
    if (q?.target && world.mode === 'overworld') {
      const a = Math.atan2(q.target.ty - player.y, q.target.tx - player.x);
      const d = Math.min(halfW - 2, Math.hypot(q.target.tx - player.x, q.target.ty - player.y));
      mctx.fillStyle = '#ffe14a';
      mctx.beginPath();
      mctx.arc(MW * 0.5 + Math.cos(a) * d * scale, MH * 0.5 + Math.sin(a) * d * scale, 3.8, 0, Math.PI * 2);
      mctx.fill();
    }

    // Player bright white dot in center
    mctx.fillStyle = '#ffffff';
    mctx.strokeStyle = '#0c0e14';
    mctx.lineWidth = 1.5;
    mctx.beginPath();
    mctx.arc(MW * 0.5, MH * 0.5, 3.5, 0, Math.PI * 2);
    mctx.fill();
    mctx.stroke();
  }

  _hexToRgba(hex, alpha) {
    const c = hex.replace('#', '');
    const n = parseInt(c, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }
}
