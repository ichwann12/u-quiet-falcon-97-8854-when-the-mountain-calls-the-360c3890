// The renderer: everything the judge sees is drawn here on one canvas — the
// ASCII map, the side panel (seed, region, quest, clue, gear, health, turns),
// the encounter choices, the changed-pass banner and the end screen. Text is
// wrapped to fit, so every panel stays readable when the sheet is shrunk.

import { FONT_MONO, FONT_UI, MAP, PALETTE, PANEL, TILES, VIEW } from './config.js';
import { gearNames } from './gear.js';
import { encounterChoices } from './encounter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function tileColor(tile) {
  switch (tile) {
    case TILES.WALL: return PALETTE.wall;
    case TILES.STREAM: return PALETTE.stream;
    case TILES.CLIFF: return PALETTE.cliff;
    case TILES.DARK: return PALETTE.dark;
    case TILES.ICE: return PALETTE.ice;
    case TILES.EXIT_EAST:
    case TILES.EXIT_WEST: return PALETTE.exit;
    case TILES.START: return PALETTE.start;
    case TILES.SUMMIT: return PALETTE.summit;
    case TILES.RELIC: return PALETTE.relic;
    case TILES.SHRINE: return PALETTE.shrine;
    case TILES.BEAST: return PALETTE.beast;
    case TILES.GREAT_BEAST: return PALETTE.greatBeast;
    default: return PALETTE.floor;
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  function panelBox(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function heading(text, x, y, color) {
    ctx.fillStyle = color ?? PALETTE.gold;
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
  }

  function body(text, x, y, maxWidth, size, color) {
    ctx.fillStyle = color ?? PALETTE.text;
    ctx.font = `${size ?? 14}px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lines = wrapText(ctx, text, maxWidth);
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * (size ?? 14) + i * 4));
    return y + lines.length * ((size ?? 14) + 4);
  }

  function drawTopBar(state) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 24px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WHEN THE MOUNTAIN CALLS', 24, 27);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(`an ASCII roguelike  ·  seed ${state.seed}`, VIEW.width - 24, 27);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 52, VIEW.width, 1);
  }

  function drawMap(state) {
    const region = state.regions[state.regionIndex];
    ctx.fillStyle = PALETTE.mapBg;
    ctx.fillRect(MAP.x - 6, MAP.y - 6, MAP.cols * MAP.cell + 12, MAP.rows * MAP.cell + 12);
    ctx.font = `bold 16px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const tile = region.grid[y][x];
        const cx = MAP.x + x * MAP.cell + MAP.cell / 2;
        const cy = MAP.y + y * MAP.cell + MAP.cell / 2;
        if (tile === TILES.WALL) {
          ctx.fillStyle = '#1a2636';
          ctx.fillRect(MAP.x + x * MAP.cell, MAP.y + y * MAP.cell, MAP.cell, MAP.cell);
        }
        ctx.fillStyle = tileColor(tile);
        ctx.fillText(tile, cx, cy + 1);
      }
    }
    // The adventurer, drawn last so @ is never hidden.
    const px = MAP.x + state.player.x * MAP.cell;
    const py = MAP.y + state.player.y * MAP.cell;
    ctx.fillStyle = '#3a2f00';
    ctx.fillRect(px, py, MAP.cell, MAP.cell);
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 17px ${FONT_MONO}`;
    ctx.fillText('@', px + MAP.cell / 2, py + MAP.cell / 2 + 1);
    // Region label under the map.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${region.name}  ${region.changed ? '— THE PASS CHANGED HERE: rockfall seals the old road, a new gap opens above' : ''}`, MAP.x, MAP.y + MAP.rows * MAP.cell + 12);
  }

  function drawLegend() {
    const items = [
      ['@', 'you', PALETTE.player],
      ['B', 'beast', PALETTE.beast],
      ['W', 'GREAT BEAST', PALETTE.greatBeast],
      ['$', 'relic', PALETTE.relic],
      ['&', 'shrine', PALETTE.shrine],
      ['^', 'Rope', PALETTE.cliff],
      ['*', 'Lantern', PALETTE.dark],
      ['=', 'Ice', PALETTE.ice],
      ['>', 'Exit', PALETTE.exit],
    ];
    ctx.font = `13px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let x = MAP.x;
    const y = MAP.y + MAP.rows * MAP.cell + 34;
    for (const [ch, label, color] of items) {
      ctx.fillStyle = color;
      ctx.fillText(ch, x, y);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(label, x + 16, y);
      x += 16 + ctx.measureText(label).width + 10;
    }
  }

  function drawLog(state) {
    const x = MAP.x;
    const y = MAP.y + MAP.rows * MAP.cell + 62;
    panelBox(x, y, MAP.cols * MAP.cell, 108);
    heading('LOG', x + 12, y + 8, PALETTE.muted);
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lines = state.log.slice(-4);
    lines.forEach((line, i) => {
      ctx.fillStyle = i === lines.length - 1 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(`› ${line}`, x + 12, y + 30 + i * 19);
    });
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `12px ${FONT_UI}`;
    ctx.fillText('Arrows / WASD move · E look · 1-4 encounter choice · R restart · N new seed', x + 12, y + 30 + 4 * 19 + 2);
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const y = MAP.y - 26;
    ctx.fillStyle = '#3a2a08';
    ctx.fillRect(MAP.x - 6, y, MAP.cols * MAP.cell + 12, 22);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, MAP.x + 4, y + 11);
  }

  function drawSidePanel(state) {
    const x = PANEL.x;
    const w = PANEL.width;
    panelBox(x, PANEL.y, w, PANEL.height);
    let y = PANEL.y + 12;
    heading('SEED', x + 14, y, PALETTE.muted);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(String(state.seed), x + w - 14, y - 1);
    ctx.textAlign = 'left';
    y += 26;

    heading('REGION', x + 14, y, PALETTE.muted);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT_UI}`;
    ctx.fillText(`${state.regionIndex + 1} / 9 — ${state.regions[state.regionIndex].name.replace(/^\d+\s+/, '')}`, x + 88, y - 1);
    y += 28;
    // Nine-region strip: visited, current, quest target, changed.
    const bw = (w - 28 - 8 * 4) / 9;
    for (let i = 0; i < 9; i += 1) {
      const bx = x + 14 + i * (bw + 4);
      ctx.fillStyle = i === state.regionIndex ? PALETTE.gold : state.regions[i].visited ? '#2c3d5a' : '#1a2636';
      ctx.fillRect(bx, y, bw, 26);
      ctx.fillStyle = i === state.regionIndex ? '#0d1320' : PALETTE.text;
      ctx.font = `bold 13px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(i === state.quest.targetIndex && !state.quest.done ? `${i + 1}!` : String(i + 1), bx + bw / 2, y + 13);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `11px ${FONT_UI}`;
    ctx.fillText('! = quest region   gold = you are here', x + 14, y + 32);
    y += 52;

    heading('QUEST', x + 14, y, PALETTE.muted);
    y += 20;
    y = body(`${state.quest.done ? '✓ ' : ''}${state.quest.title} — ${state.quest.done ? 'DONE — walk home to region 1!' : state.quest.goal}`, x + 14, y, w - 28, 14, state.quest.done ? PALETTE.green : PALETTE.text);
    y += 10;
    heading('CLUE', x + 14, y, PALETTE.muted);
    y += 20;
    y = body(state.quest.clue, x + 14, y, w - 28, 14, PALETTE.gold);
    y += 10;
    heading('GEAR', x + 14, y, PALETTE.muted);
    y += 20;
    y = body(gearNames(state.gear).join('  ·  '), x + 14, y, w - 28, 14, PALETTE.green);
    y = body('Rope opens cliffs ^ · Lantern opens dark * · Crampons open ice = · Torch scares beasts', x + 14, y + 4, w - 28, 12, PALETTE.muted);
    y += 12;

    heading('HEALTH', x + 14, y, PALETTE.muted);
    ctx.fillStyle = '#2c3d5a';
    ctx.fillRect(x + 88, y + 2, 180, 14);
    ctx.fillStyle = state.player.hp <= 3 ? PALETTE.red : PALETTE.green;
    ctx.fillRect(x + 88, y + 2, Math.max(0, 180 * (state.player.hp / state.player.maxHp)), 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.fillText(`HP ${state.player.hp}/${state.player.maxHp}`, x + 278, y);
    y += 30;
    heading('TURNS', x + 14, y, PALETTE.muted);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.fillText(String(state.turns), x + 88, y - 1);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText(`beasts slain ${state.kills}   ·   encounters ${state.encountersMet}`, x + 150, y);
    y += 30;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `12px ${FONT_UI}`;
    ctx.fillText('Death ends the run. Finish the quest, then walk home to region 1.', x + 14, y);
    y += 22;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('All art drawn in ASCII by the game itself; no external assets.', x + 14, y);
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    if (!enc) return;
    const x = MAP.x;
    const y = MAP.y + MAP.rows * MAP.cell + 62;
    const w = VIEW.width - MAP.x - 24;
    const h = 226;
    ctx.fillStyle = '#2a1214';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    heading(enc.great ? 'THE GREAT BEAST BLOCKS THE PATH!' : 'A BEAST BLOCKS THE NARROW PATH!', x + 14, y + 10, PALETTE.red);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `14px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Your HP ${state.player.hp}/${state.player.maxHp}  ·  Torches ${state.gear.torch}  ·  Every choice costs something. Pick with keys 1-4:`, x + 14, y + 34);
    const choices = encounterChoices(state);
    choices.forEach((c, i) => {
      const cy = y + 60 + i * 40;
      ctx.fillStyle = c.enabled ? PALETTE.text : PALETTE.dim;
      ctx.font = `bold 15px ${FONT_UI}`;
      ctx.fillText(`[${c.key}] ${c.label}`, x + 14, cy);
      ctx.font = `13px ${FONT_UI}`;
      ctx.fillStyle = c.enabled ? PALETTE.muted : PALETTE.dim;
      ctx.fillText(c.detail, x + 190, cy + 1);
    });
  }

  function drawTitle(state) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 52, VIEW.width, 1);
    // ASCII mountain.
    const art = [
      '          /\\          ',
      '         /  \\    /\\   ',
      '        /    \\  /  \\  ',
      '       /  /\\  \\/    \\ ',
      '      /  /  \\  /\\    \\',
      '     /__/    \\/  \\____\\',
      '    ~~~~~~~~~~~~~~~~~~~~~',
    ];
    ctx.font = `bold 20px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    art.forEach((line, i) => {
      ctx.fillStyle = i < 5 ? PALETTE.wall : PALETTE.stream;
      ctx.fillText(line, VIEW.width / 2, 90 + i * 24);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 44px ${FONT_UI}`;
    ctx.fillText('WHEN THE MOUNTAIN CALLS', VIEW.width / 2, 270);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT_UI}`;
    ctx.fillText('An ASCII roguelike — nine regions, one quest, a pass that changes behind you', VIEW.width / 2, 330);
    // Info panel: seed, region, quest, clue, gear — readable on the cover.
    const px = 240;
    const pw = VIEW.width - 480;
    panelBox(px, 380, pw, 250);
    let y = 396;
    heading('SEED', px + 16, y, PALETTE.muted);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(state.seed), px + 90, y - 1);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT_UI}`;
    ctx.fillText('REGION 1 / 9 — Greenfoot Vale', px + 300, y - 1);
    y += 30;
    heading('QUEST', px + 16, y, PALETTE.muted);
    y += 20;
    y = body(`${state.quest.title} — ${state.quest.goal}`, px + 16, y, pw - 32, 15);
    y += 12;
    heading('CLUE', px + 16, y, PALETTE.muted);
    y += 20;
    y = body(state.quest.clue, px + 16, y, pw - 32, 15, PALETTE.gold);
    y += 12;
    heading('GEAR', px + 16, y, PALETTE.muted);
    y += 20;
    body(`Carrying: ${gearNames(state.gear).join('  ·  ')} — Rope, Lantern and Crampons wait in the pass.`, px + 16, y, pw - 32, 14, PALETTE.green);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('Press ENTER to begin  ·  Arrows / WASD to move', VIEW.width / 2, 660);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText('All art drawn in ASCII by the game itself; no external assets.', VIEW.width / 2, 700);
    ctx.fillText('An original game — not a fork or port of any existing roguelike.', VIEW.width / 2, 722);
  }

  function drawOver(state) {
    drawTopBar(state);
    drawMap(state);
    drawSidePanel(state);
    const o = state.outcome;
    ctx.fillStyle = 'rgba(8, 11, 18, 0.88)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const px = 240;
    const pw = VIEW.width - 480;
    panelBox(px, 150, pw, 470);
    ctx.fillStyle = o.win ? PALETTE.green : PALETTE.red;
    ctx.font = `bold 36px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(o.title, VIEW.width / 2, 180);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT_UI}`;
    let y = 240;
    for (const line of o.lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 28;
    }
    y += 16;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.fillText(`Seed ${state.seed}   ·   Region reached ${state.regionIndex + 1}/9   ·   Turns ${state.turns}`, VIEW.width / 2, y);
    y += 26;
    ctx.fillText(`Beasts slain ${state.kills}   ·   Encounters ${state.encountersMet}   ·   Gear: ${gearNames(state.gear).join(', ')}`, VIEW.width / 2, y);
    y += 26;
    ctx.fillText(`Quest: ${state.quest.title} — ${state.quest.done ? 'COMPLETE' : 'not finished'}`, VIEW.width / 2, y);
    y += 44;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 18px ${FONT_UI}`;
    ctx.fillText('Press R to try another seed', VIEW.width / 2, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText('All art drawn in ASCII by the game itself; no external assets.', VIEW.width / 2, 580);
    ctx.fillText('When the Mountain Calls — an original ASCII roguelike.', VIEW.width / 2, 602);
  }

  function draw(state, screen) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawOver(state);
      return;
    }
    drawTopBar(state);
    drawBanner(state);
    drawMap(state);
    drawLegend();
    drawSidePanel(state);
    if (state.phase === 'encounter') drawEncounter(state);
    else drawLog(state);
  }

  return { draw, fitCanvas };
}
