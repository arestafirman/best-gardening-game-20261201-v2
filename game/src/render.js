// Drawing only: the world's state in, pixels out. The 1280x800 playfield is scaled to fit
// the window and centred. Every sprite is procedural canvas shapes — no emoji, no images, no
// network. The cover frame must read at a glance when shrunk: beds hero, lanterns, stall with
// its queue, seed + harvest + dish inventories and the season calendar all in one frame.

import { FIELD, FONT, LAYOUT, PALETTE } from './config.js';
import { CROPS, CROP_BY_ID, DISHES, DISH_BY_ID } from './crops.js';
import { SEASONS, WEATHERS, dayInSeason, seasonIndexForDay } from './seasons.js';
import { clockLabel, dayProgress, isNight, marketOpen, nightBloomOpen, phaseOfHour } from './daynight.js';
import { customerPayout, repLabel, repStars } from './economy.js';
import { STAGE_NAMES } from './world.js';

export const SCREEN_PLAY = 'play';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function starPath(ctx, cx, cy, rOuter, rInner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function leafShape(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    if (!fonts.has(size + (bold ? 'b' : ''))) {
      fonts.set(size + (bold ? 'b' : ''), (bold ? 'bold ' : '') + size + 'px ' + FONT);
    }
    context.font = fonts.get(size + (bold ? 'b' : ''));
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(String(value), x, y);
  }

  function panel(x, y, w, h, fill, edge) {
    context.fillStyle = fill;
    rr(context, x, y, w, h, 10);
    context.fill();
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  // ---- plants: one recognisable silhouette per crop, per growth stage ----
  function drawCropFruit(ctx, crop, cx, cy, s) {
    ctx.fillStyle = crop.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    if (crop.shape === 'pod') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 0.32, s * 0.62, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + s * 0.4, cy + s * 0.1, s * 0.28, s * 0.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.shape === 'cob') {
      ctx.fillStyle = '#ffd43b';
      rr(ctx, cx - s * 0.28, cy - s * 0.6, s * 0.56, s * 1.2, s * 0.25);
      ctx.fill();
      ctx.strokeStyle = '#e67700';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.2, cy + i * s * 0.35);
        ctx.lineTo(cx + s * 0.2, cy + i * s * 0.35);
        ctx.stroke();
      }
    } else if (crop.shape === 'berry') {
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.55);
      ctx.bezierCurveTo(cx - s * 0.6, cy, cx - s * 0.45, cy - s * 0.55, cx, cy - s * 0.4);
      ctx.bezierCurveTo(cx + s * 0.45, cy - s * 0.55, cx + s * 0.6, cy, cx, cy + s * 0.55);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      for (const [dx, dy] of [[-0.25, -0.1], [0.25, -0.1], [0, 0.2], [-0.2, 0.25]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, cy + dy * s, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.shape === 'root') {
      ctx.fillStyle = '#f08c00';
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.5);
      ctx.lineTo(cx + s * 0.35, cy + s * 0.3);
      ctx.lineTo(cx, cy + s * 0.6);
      ctx.lineTo(cx - s * 0.35, cy + s * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (crop.shape === 'moonbloom') {
      ctx.fillStyle = '#ffffff';
      for (let p = 0; p < 6; p += 1) {
        const a = (Math.PI * p) / 3;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * s * 0.32, cy + Math.sin(a) * s * 0.32, s * 0.3, s * 0.16, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.shape === 'star') {
      ctx.fillStyle = '#ffd43b';
      starPath(ctx, cx, cy, s * 0.6, s * 0.26, 5);
      ctx.fill();
    } else if (crop.shape === 'leaf') {
      ctx.fillStyle = '#37b24d';
      leafShape(ctx, cx - s * 0.2, cy, s * 0.7, -0.6, '#37b24d');
      leafShape(ctx, cx + s * 0.2, cy, s * 0.7, 0.6, '#2b8a3e');
      leafShape(ctx, cx, cy - s * 0.2, s * 0.7, 0, '#51cf66');
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlant(ctx, crop, stage, cx, cy, s, night, bloomOpen) {
    const soilY = cy + s * 0.7;
    if (stage === 0) {
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-0.35, 0], [0, -0.12], [0.35, 0.05]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, soilY - s * 0.1 + dy * s, s * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const stemH = stage === 1 ? s * 0.35 : stage === 2 ? s * 0.7 : s * 0.95;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.beginPath();
    ctx.moveTo(cx, soilY);
    ctx.lineTo(cx, soilY - stemH);
    ctx.stroke();
    leafShape(ctx, cx, soilY - stemH * 0.45, s * 0.55, -0.7, crop.leaf);
    leafShape(ctx, cx, soilY - stemH * 0.6, s * 0.55, 0.7, crop.leaf);
    if (stage === 1) return;
    if (stage === 2) {
      leafShape(ctx, cx, soilY - stemH * 0.9, s * 0.5, -0.3, crop.leaf);
      leafShape(ctx, cx, soilY - stemH * 0.9, s * 0.5, 0.3, crop.leaf);
      return;
    }
    const tipY = soilY - stemH;
    if (stage === 3) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx, tipY - s * 0.12, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Stage 4: mature fruit, with a glow for night bloomers after dark.
    if (crop.nightOnly && night && bloomOpen) {
      const glow = ctx.createRadialGradient(cx, tipY, 2, cx, tipY, s * 1.3);
      glow.addColorStop(0, 'rgba(255, 240, 180, 0.85)');
      glow.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, tipY, s * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCropFruit(ctx, crop, cx, tipY - s * 0.1, s * 0.85);
    if (crop.shape === 'pod' || crop.shape === 'round') {
      drawCropFruit(ctx, crop, cx + s * 0.45, tipY + s * 0.25, s * 0.6);
    }
    if (crop.nightOnly && night && !bloomOpen) {
      text('kuncup — mekar 21:00', cx, soilY + s * 0.45, 11, '#c9bfa8', 'center');
    }
  }

  function drawCropIcon(ctx, crop, x, y, s) {
    drawCropFruit(ctx, crop, x, y, s);
  }

  // ---- sky, lanterns, gardener ----
  function drawSky(state) {
    const hour = state.hour;
    const phase = phaseOfHour(hour);
    let top = PALETTE.skyDay;
    let bottom = '#ffe9c4';
    if (phase === 'senja') {
      top = PALETTE.skyDusk;
      bottom = '#f7c873';
    } else if (phase === 'malam') {
      top = PALETTE.skyNightDeep;
      bottom = PALETTE.skyNight;
    }
    const g = context.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    if (phase === 'malam') {
      context.fillStyle = '#fff8e7';
      for (let i = 0; i < 60; i += 1) {
        const sx = ((i * 197) % 1280);
        const sy = ((i * 89) % 240);
        context.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
        context.fillRect(sx, sy, 2, 2);
      }
      context.globalAlpha = 1;
      context.fillStyle = '#ffeec2';
      context.beginPath();
      context.arc(1150, 110, 34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff8e7';
      context.beginPath();
      context.arc(1150, 110, 26, 0, Math.PI * 2);
      context.fill();
    }
    // Ground strip behind the beds and stall.
    context.fillStyle = phase === 'malam' ? '#2c3a2a' : PALETTE.grass;
    context.fillRect(0, 60, FIELD.width, 462);
  }

  function drawLanterns(state) {
    if (!isNight(state.hour)) return;
    const strings = [
      { x1: 30, y1: 64, x2: 700, y2: 72 },
      { x1: 716, y1: 64, x2: 1250, y2: 72 },
    ];
    for (const str of strings) {
      context.strokeStyle = 'rgba(20,16,8,0.8)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(str.x1, str.y1);
      context.quadraticCurveTo((str.x1 + str.x2) / 2, Math.max(str.y1, str.y2) + 26, str.x2, str.y2);
      context.stroke();
      for (let i = 1; i <= 6; i += 1) {
        const t = i / 7;
        const lx = str.x1 + (str.x2 - str.x1) * t;
        const ly = (1 - t) * (1 - t) * str.y1 + 2 * (1 - t) * t * (Math.max(str.y1, str.y2) + 26) + t * t * str.y2;
        const glow = context.createRadialGradient(lx, ly + 10, 2, lx, ly + 10, 26);
        glow.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
        glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(lx, ly + 10, 26, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.lantern;
        context.beginPath();
        context.ellipse(lx, ly + 10, 9, 12, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#fff3d6';
        context.fillRect(lx - 2, ly + 2, 4, 16);
      }
    }
  }

  function drawGardener(state) {
    // Pak Tani stands on the walkway at a fixed spot (the yellow border marks the active
    // bed), watering can in hand, droplets when the water tool is active.
    const gx = 620;
    const gy = LAYOUT.walkway.y + 8;
    // Shadow + body: straw hat, terracotta shirt, watering can in hand.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(gx + 16, gy + 40, 20, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#c05621';
    rr(context, gx + 4, gy + 14, 24, 24, 6);
    context.fill();
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(gx + 16, gy + 8, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e9b949';
    context.beginPath();
    context.ellipse(gx + 16, gy + 2, 16, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e9b949';
    context.beginPath();
    context.arc(gx + 16, gy - 2, 8, Math.PI, 0);
    context.fill();
    // Watering can, tilted toward the active bed.
    context.fillStyle = '#4dabf7';
    rr(context, gx + 26, gy + 18, 16, 12, 3);
    context.fill();
    context.strokeStyle = '#4dabf7';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(gx + 42, gy + 22);
    context.lineTo(gx + 52, gy + 12);
    context.stroke();
    if (state.tool === 'siram') {
      context.fillStyle = '#7dd3fc';
      for (let i = 0; i < 4; i += 1) {
        context.beginPath();
        context.arc(gx + 54 + i * 2, gy + 18 + i * 5, 2.2, 0, Math.PI * 2);
        context.fill();
      }
    }
    text('Pak Tani', gx - 62, gy + 32, 12, PALETTE.text, 'left', true);
  }

  // ---- top bar ----
  function drawTopBar(state) {
    const bar = LAYOUT.topBar;
    context.fillStyle = 'rgba(18, 14, 32, 0.92)';
    context.fillRect(bar.x, bar.y, bar.w, bar.h);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 60, FIELD.width, 3);
    text('KEBUN PASAR MALAM', 20, 26, 22, '#ffd23f', 'left', true);
    text('siang menanam · malam berjualan', 20, 46, 13, PALETTE.muted, 'left');
    // Season calendar: 4 chips, current one lit, day inside season.
    const seasonIdx = seasonIndexForDay(state.day);
    let sx = 330;
    text('MUSIM', sx, 20, 11, PALETTE.muted, 'left', true);
    for (let i = 0; i < 4; i += 1) {
      const s = SEASONS[i];
      const x = sx + i * 92;
      context.fillStyle = i === seasonIdx ? s.color : 'rgba(255,255,255,0.12)';
      rr(context, x, 26, 86, 26, 6);
      context.fill();
      text(s.short, x + 43, 44, 12, i === seasonIdx ? '#1a1a1a' : PALETTE.text, 'center', true);
    }
    text('Hari ' + state.day + ' · hari ke-' + dayInSeason(state.day) + ' musim ' + SEASONS[seasonIdx].name, 330, 58, 12, PALETTE.muted, 'left');
    // Clock + phase + weather.
    const cx = 730;
    const phase = phaseOfHour(state.hour);
    text(clockLabel(state.hour), cx, 28, 24, '#fff8e7', 'left', true);
    text(phase === 'malam' ? 'MALAM · pasar buka' : phase === 'senja' ? 'SENJA · kios siap-siap' : 'SIANG · waktunya berkebun', cx, 48, 12, phase === 'malam' ? '#ffb347' : PALETTE.muted, 'left');
    context.fillStyle = 'rgba(255,255,255,0.15)';
    rr(context, cx, 52, 150, 6, 3);
    context.fill();
    context.fillStyle = '#ffd23f';
    rr(context, cx, 52, 150 * dayProgress(state.hour), 6, 3);
    context.fill();
    const w = WEATHERS[state.weather];
    panel(900, 12, 130, 38, 'rgba(255,255,255,0.10)');
    text(w.name.toUpperCase(), 965, 28, 14, '#fff8e7', 'center', true);
    text(w.note, 965, 44, 10, PALETTE.muted, 'center');
    // Coins + reputation.
    text('KOIN', 1050, 20, 11, PALETTE.muted, 'left', true);
    text(String(state.coins), 1050, 46, 26, PALETTE.coin, 'left', true);
    const stars = repStars(state.rep);
    let starX = 1160;
    for (let i = 0; i < 5; i += 1) {
      context.fillStyle = i < stars.full ? '#ffd23f' : i === stars.full && stars.half ? '#e9b949' : 'rgba(255,255,255,0.25)';
      starPath(context, starX, 24, 9, 4, 5);
      context.fill();
      starX += 20;
    }
    text(state.rep.toFixed(1) + ' · ' + repLabel(state.rep), 1140, 48, 12, PALETTE.text, 'left');
  }

  // ---- beds ----
  function drawBeds(state) {
    const b = LAYOUT.beds;
    const night = isNight(state.hour);
    const bloom = nightBloomOpen(state.hour);
    for (let i = 0; i < 16; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const x = b.x + col * (b.w + b.gapX);
      const y = b.y + row * (b.h + b.gapY);
      const bed = state.beds[i];
      const dry = bed.crop && bed.moisture <= 30;
      context.fillStyle = bed.moisture > 60 ? '#4e3423' : bed.moisture > 30 ? '#6b4a2f' : '#8a6a45';
      rr(context, x, y, b.w, b.h, 8);
      context.fill();
      context.strokeStyle = i === state.gardenerBed ? '#ffd23f' : '#3d2b1a';
      context.lineWidth = i === state.gardenerBed ? 3 : 2;
      rr(context, x, y, b.w, b.h, 8);
      context.stroke();
      // Soil rows.
      context.strokeStyle = 'rgba(0,0,0,0.25)';
      context.lineWidth = 1;
      for (let r = 1; r <= 2; r += 1) {
        context.beginPath();
        context.moveTo(x + 8, y + (b.h * r) / 3);
        context.lineTo(x + b.w - 8, y + (b.h * r) / 3);
        context.stroke();
      }
      if (!bed.crop) {
        text('bed ' + (i + 1) + ' · kosong', x + b.w / 2, y + 34, 12, 'rgba(255,248,231,0.55)', 'center');
        text('klik: tanam ' + CROP_BY_ID[state.selectedSeed].name, x + b.w / 2, y + 54, 11, 'rgba(255,248,231,0.4)', 'center');
      } else {
        const crop = CROP_BY_ID[bed.crop];
        drawPlant(context, crop, bed.stage, x + b.w / 2, y + 32, 26, night, bloom);
        if (crop.nightOnly) {
          context.fillStyle = '#ffd43b';
          context.beginPath();
          context.arc(x + 12, y + 12, 5, 0, Math.PI * 2);
          context.fill();
        }
        // No badge: the name line already reads "Crop · PANEN" at stage 4, and a badge
        // here would fight the lanterns hanging over the top bed row. Mature beds get a
        // gold name line instead, so ripeness still pops.
        text(crop.name + ' · ' + STAGE_NAMES[bed.stage], x + 8, y + b.h - 32, 11, bed.stage >= 4 ? '#ffd23f' : '#fff8e7', 'left', true);
        if (dry) text('KERING — siram!', x + 8, y + b.h - 20, 11, '#ff9a8a', 'left', true);
        else text('lembap ' + Math.round(bed.moisture) + '%', x + 8, y + b.h - 20, 10, 'rgba(255,248,231,0.75)', 'left');
      }
      // Moisture bar.
      context.fillStyle = 'rgba(0,0,0,0.35)';
      rr(context, x + 8, y + b.h - 12, b.w - 16, 6, 3);
      context.fill();
      context.fillStyle = dry ? '#ff6b5e' : '#4fc3f7';
      rr(context, x + 8, y + b.h - 12, (b.w - 16) * Math.max(0, bed.moisture) / 100, 6, 3);
      context.fill();
    }
    // Walkway label.
    text('Klik bed: tanam · siram · panen.  Klik pelanggan: layani pesanan.  Spasi: akhiri hari.', LAYOUT.walkway.x, LAYOUT.walkway.y + 34, 12, PALETTE.muted, 'left');
  }

  // ---- night-market stall ----
  function drawStall(state) {
    const s = LAYOUT.stall;
    const open = marketOpen(state.hour);
    panel(s.x, s.y, s.w, s.h, 'rgba(36, 29, 51, 0.96)', PALETTE.panelEdge);
    // Striped awning.
    for (let i = 0; i < 12; i += 1) {
      context.fillStyle = i % 2 === 0 ? PALETTE.awningA : PALETTE.awningB;
      const ax = s.x + 8 + i * ((s.w - 16) / 12);
      context.beginPath();
      context.moveTo(ax, s.y + 8);
      context.lineTo(ax + (s.w - 16) / 12, s.y + 8);
      context.lineTo(ax + (s.w - 16) / 12, s.y + 34);
      context.lineTo(ax + (s.w - 16) / 24, s.y + 44);
      context.lineTo(ax, s.y + 34);
      context.closePath();
      context.fill();
    }
    text('KIOS PASAR MALAM', s.x + 16, s.y + 72, 20, '#ffd23f', 'left', true);
    text(open ? 'BUKA 20:00–02:00 · pelanggan mengantre' : 'TUTUP · buka 20:00 — masak dulu, jual nanti', s.x + 16, s.y + 92, 13, open ? PALETTE.good : PALETTE.muted, 'left');
    text('Antrean 3 pelanggan · pergi kalau terlalu lama', s.x + s.w - 16, s.y + 72, 12, PALETTE.muted, 'right');
    // Customer cards.
    const c = LAYOUT.stallCards;
    for (let slot = 0; slot < 3; slot += 1) {
      const y = c.y + slot * (c.h + c.gap);
      const customer = state.customers[slot];
      panel(c.x, y, c.w, c.h, 'rgba(255,243,214,0.08)', 'rgba(255,255,255,0.18)');
      if (!customer) continue;
      const dish = DISH_BY_ID[customer.fav];
      const have = (state.dishes[customer.fav] || 0) > 0;
      // Face: coloured circle, eyes, smile — procedural, no emoji.
      context.fillStyle = customer.color;
      context.beginPath();
      context.arc(c.x + 34, y + 34, 22, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1a1a1a';
      context.beginPath();
      context.arc(c.x + 27, y + 30, 2.5, 0, Math.PI * 2);
      context.arc(c.x + 41, y + 30, 2.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#1a1a1a';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(c.x + 34, y + 38, 7, 0.2, Math.PI - 0.2);
      context.stroke();
      text(customer.type, c.x + 66, y + 26, 16, '#fff8e7', 'left', true);
      text('mau: ' + dish.name + '  ·  bayar ' + dish.price + ' + tip ' + customer.tip + ' = ' + customerPayout(customer.fav, customer.tip) + ' koin', c.x + 66, y + 48, 13, PALETTE.text, 'left');
      // Patience bar.
      const left = Math.max(0, customer.patience - customer.waiting);
      context.fillStyle = 'rgba(0,0,0,0.4)';
      rr(context, c.x + 66, y + 58, 220, 8, 4);
      context.fill();
      context.fillStyle = left > 2 ? '#7ee081' : '#ff6b5e';
      rr(context, c.x + 66, y + 58, 220 * (left / customer.maxPatience), 8, 4);
      context.fill();
      text('sabar ' + left.toFixed(1) + ' jam', c.x + 294, y + 66, 11, PALETTE.muted, 'left');
      context.fillStyle = have ? '#7ee081' : 'rgba(255,255,255,0.2)';
      rr(context, c.x + c.w - 150, y + 18, 134, 52, 8);
      context.fill();
      text(have ? 'SIAP — KLIK LAYANI' : 'MASAKAN HABIS', c.x + c.w - 83, y + 40, 13, have ? '#1a2b1a' : PALETTE.muted, 'center', true);
      text(have ? 'stok ' + state.dishes[customer.fav] : 'masak ' + dish.name + ' dulu', c.x + c.w - 83, y + 58, 11, have ? '#1a2b1a' : PALETTE.muted, 'center');
    }
    // Dish rack under the cards.
    text('RAK MASAKAN — 6 resep, klik masakan untuk memasak dari panen:', s.x + 16, LAYOUT.stallRack.y - 6, 12, PALETTE.muted, 'left');
    const rx = LAYOUT.stallRack.x;
    for (let i = 0; i < 6; i += 1) {
      const dish = DISHES[i];
      const x = rx + i * 86;
      context.fillStyle = dish.color;
      rr(context, x, LAYOUT.stallRack.y, 78, 30, 6);
      context.fill();
      text(dish.name, x + 39, LAYOUT.stallRack.y + 13, 10, dish.id === 'tehmoon' ? '#1a1a1a' : '#fff8e7', 'center', true);
      text('x' + (state.dishes[dish.id] || 0) + ' · ' + dish.price + ' koin', x + 39, LAYOUT.stallRack.y + 26, 9, dish.id === 'tehmoon' ? '#1a1a1a' : '#fff8e7', 'center');
    }
  }

  // ---- bottom panels ----
  function drawSlot(x, y, w, h, selected, onClick) {
    void onClick;
    panel(x, y, w, h, selected ? 'rgba(255,210,63,0.25)' : 'rgba(255,255,255,0.07)', selected ? '#ffd23f' : 'rgba(255,255,255,0.15)');
  }

  function drawBottom(state) {
    // Seeds panel.
    const sp = LAYOUT.seedsPanel;
    panel(sp.x, sp.y, sp.w, sp.h, 'rgba(36, 29, 51, 0.96)', PALETTE.panelEdge);
    text('BENIH — 10 jenis · klik pilih, lalu klik bed kosong', sp.x + 14, sp.y + 24, 14, '#ffd23f', 'left', true);
    text('2 mekar malam · harga benih di bawah · klik BELI BENIH untuk +1 benih terpilih', sp.x + 14, sp.y + 42, 11, PALETTE.muted, 'left');
    const ss = LAYOUT.seedSlots;
    for (let i = 0; i < 10; i += 1) {
      const crop = CROPS[i];
      const col = i % ss.perRow;
      const row = Math.floor(i / ss.perRow);
      const x = ss.x + col * (ss.w + ss.gapX);
      const y = ss.y + row * (ss.h + ss.gapY);
      drawSlot(x, y, ss.w, ss.h, state.selectedSeed === crop.id);
      drawCropIcon(context, crop, x + ss.w / 2, y + 20, 13);
      text(crop.name, x + ss.w / 2, y + 40, 12, '#fff8e7', 'center', true);
      text('x' + (state.seeds[crop.id] || 0) + ' · ' + crop.seedPrice + ' koin', x + ss.w / 2, y + 56, 11, PALETTE.muted, 'center');
      if (crop.nightOnly) text('MALAM', x + ss.w - 6, y + 14, 9, '#ffd43b', 'right', true);
      text(String(i + 1), x + 6, y + 14, 10, PALETTE.muted, 'left');
    }
    text('Panen: Cabai 2h · Mint 2h · Tomat 3h · Moonflower 3h · Bintang 4h', sp.x + 14, sp.y + 228, 11, PALETTE.muted, 'left');
    text('Jagung 4h · Terong 4h · Labu 5h · Stroberi 5h · Kunyit 6h', sp.x + 14, sp.y + 244, 11, PALETTE.muted, 'left');
    // Harvest + dishes panel.
    const hp = LAYOUT.harvestPanel;
    panel(hp.x, hp.y, hp.w, hp.h, 'rgba(36, 29, 51, 0.96)', PALETTE.panelEdge);
    text('PANEN — klik masakan di bawah untuk memasak', hp.x + 14, hp.y + 24, 14, '#ffd23f', 'left', true);
    const hs = LAYOUT.harvestSlots;
    for (let i = 0; i < 10; i += 1) {
      const crop = CROPS[i];
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = hs.x + col * (hs.w + hs.gapX);
      const y = hs.y + row * (hs.h + 8);
      drawSlot(x, y, hs.w, hs.h);
      drawCropIcon(context, crop, x + hs.w / 2, y + 14, 11);
      text(crop.short, x + hs.w / 2, y + 32, 11, '#fff8e7', 'center', true);
      text('x' + (state.harvest[crop.id] || 0), x + hs.w / 2, y + 46, 12, PALETTE.coin, 'center', true);
    }
    text('MASAKAN — 2 panen = 1 masakan · klik untuk memasak', hp.x + 14, hp.y + 168, 14, '#ffd23f', 'left', true);
    const ds = LAYOUT.dishSlots;
    for (let i = 0; i < 6; i += 1) {
      const dish = DISHES[i];
      const x = ds.x + i * (ds.w + ds.gapX);
      const y = ds.y;
      drawSlot(x, y, ds.w, ds.h, state.selectedDish === dish.id);
      context.fillStyle = dish.color;
      context.beginPath();
      context.arc(x + ds.w / 2, y + 16, 8, 0, Math.PI * 2);
      context.fill();
      text(dish.short, x + ds.w / 2, y + 36, 10, '#fff8e7', 'center', true);
      text('x' + (state.dishes[dish.id] || 0) + ' · ' + dish.price, x + ds.w / 2, y + 50, 9, PALETTE.coin, 'center', true);
    }
    text('Resep: 2 panen = 1 masakan · Teh Moonflower langka (x3 harga)', hp.x + 14, hp.y + 248, 11, PALETTE.muted, 'left');
    // Actions panel.
    const ap = LAYOUT.actionsPanel;
    panel(ap.x, ap.y, ap.w, ap.h, 'rgba(36, 29, 51, 0.96)', PALETTE.panelEdge);
    text('AKSI', ap.x + 14, ap.y + 24, 14, '#ffd23f', 'left', true);
    const b = LAYOUT.buttons;
    const btns = [
      [b.waterAll, 'SIRAM SEMUA'],
      [b.cook, 'MASAK: ' + DISH_BY_ID[state.selectedDish].short.toUpperCase()],
      [b.buySeed, 'BELI BENIH: ' + CROP_BY_ID[state.selectedSeed].short.toUpperCase()],
      [b.endDay, 'AKHIRI HARI'],
    ];
    for (const [rect, label] of btns) {
      context.fillStyle = rect === b.endDay ? '#ffd23f' : 'rgba(255,255,255,0.12)';
      rr(context, rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      text(label, rect.x + rect.w / 2, rect.y + 28, 13, rect === b.endDay ? '#1a1a1a' : '#fff8e7', 'center', true);
    }
    text('Target Festival Panen: ' + state.coins + ' / 5000 koin · Hari ' + state.day + ' / 28', ap.x + 14, ap.y + 140, 12, PALETTE.text, 'left');
    context.fillStyle = 'rgba(255,255,255,0.15)';
    rr(context, ap.x + 14, ap.y + 150, ap.w - 28, 8, 4);
    context.fill();
    context.fillStyle = '#ffd23f';
    rr(context, ap.x + 14, ap.y + 150, (ap.w - 28) * Math.min(1, state.coins / 5000), 8, 4);
    context.fill();
    text('Alat: ' + (state.tool === 'siram' ? 'SIRAM (S)' : 'TANAM (T)') + ' · tombol 1-0 pilih benih · Spasi akhiri hari', ap.x + 14, ap.y + 176, 11, PALETTE.muted, 'left');
    for (let i = 0; i < state.log.length; i += 1) {
      text('> ' + state.log[i], ap.x + 14, ap.y + 200 + i * 18, 12, i === 0 ? '#fff8e7' : PALETTE.muted, 'left');
    }
  }

  function drawBanner(state) {
    if (!state.banner) return;
    context.fillStyle = 'rgba(255, 210, 63, 0.95)';
    rr(context, 410, 66, 460, 30, 6);
    context.fill();
    text(state.banner, 640, 86, 15, '#1a1a1a', 'center', true);
  }

  function drawSummary(state) {
    const s = state.summary;
    if (!s) return;
    context.fillStyle = 'rgba(10, 8, 20, 0.65)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 560;
    const h = 300;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    panel(x, y, w, h, '#241d33', '#ffd23f');
    text('HARI ' + s.day + ' BERAKHIR', 640, y + 52, 28, '#ffd23f', 'center', true);
    const rows = [
      'Tanaman tumbuh: +' + s.grown,
      'Panen terkumpul: ' + s.harvested + ' (total ' + state.harvestedTotal + ')',
      'Masakan terjual: ' + s.sold + ' (total ' + state.soldTotal + ')',
      'Koin masuk hari ini: +' + s.earned + '  ·  total koin: ' + s.coins,
      s.goal ? 'TARGET TERCAPAI — Festival Panen menantimu!' : 'Target Festival Panen: 5000 koin',
    ];
    for (let i = 0; i < rows.length; i += 1) {
      text(rows[i], 640, y + 100 + i * 34, 17, '#fff8e7', 'center');
    }
    text('Klik di mana saja untuk lanjut ke hari berikutnya', 640, y + h - 24, 13, PALETTE.muted, 'center');
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#141a2e';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawTopBar(state);
    drawBeds(state);
    drawGardener(state);
    drawStall(state);
    drawBottom(state);
    drawLanterns(state);
    drawBanner(state);
    drawSummary(state);
    void screen;
    void best;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, drawCropIcon };
}
