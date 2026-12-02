// All drawing for Rung & Riddle on one canvas: title, play, ladder-done
// and game-over screens, big high-contrast letters, and the click map the
// input layer uses. Nothing here knows the rules; it only paints a game
// state the ladder module owns.
import { COLORS, HINTS_PER_LADDER, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { LADDERS, WORD_LENGTH } from './words.js';
import { currentLadder, currentWord, nextRiddle } from './ladder.js';
import { isMuted } from './sound.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LADDER_DONE = 'ladder-done';
export const SCREEN_GAME_OVER = 'game-over';

const KEYBOARD_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
// Clickable controls, rebuilt on every draw: { x, y, w, h, action }.
let hits = [];

/** The control under point (x, y), if any, as the action it stands for. */
export function hitTest(x, y) {
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const hit = hits[i];
    if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) return hit.action;
  }
  return null;
}

function addHit(x, y, w, h, action) {
  hits.push({ x, y, w, h, action });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight) {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && line !== '') {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line !== '') ctx.fillText(line, x, cy);
  return cy;
}

function button(ctx, x, y, w, h, label, action, enabled, accent) {
  const bg = enabled === false ? '#5a6d6a' : accent ? COLORS.gold : COLORS.teal;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.nightDeep;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 22, COLORS.nightDeep, 800, 'center');
  addHit(x, y, w, h, action);
}

function header(ctx, game, screen) {
  ctx.fillStyle = COLORS.nightDeep;
  ctx.fillRect(0, 0, VIEW_WIDTH, 66);
  text(ctx, 'RUNG & RIDDLE', 36, 34, 30, COLORS.goldSoft, 800);
  const ladder = currentLadder(game);
  text(ctx, `Ladder ${game.ladderIndex + 1} of ${LADDERS.length} — ${ladder.name}`, 640, 28, 21, COLORS.paper, 700, 'center');
  text(ctx, ladder.theme, 640, 52, 15, COLORS.goldSoft, 400, 'center');
  text(ctx, `SCORE ${game.totalScore}`, 1244, 26, 22, COLORS.paper, 800, 'right');
  const minutes = Math.floor(game.ladderSeconds / 60);
  const seconds = Math.floor(game.ladderSeconds % 60);
  const clock = `${minutes}:${String(seconds).padStart(2, '0')}`;
  text(ctx, `${clock}   Hints ${HINTS_PER_LADDER - game.hintsUsed}/${HINTS_PER_LADDER}   ${isMuted() ? 'Sound off' : 'Sound on'}`, 1244, 50, 14, COLORS.paperDim, 400, 'right');
  if (screen === SCREEN_PLAY) {
    button(ctx, 1130, 74, 114, 34, '↺ Restart', { type: 'restart' }, true, false);
    button(ctx, 1004, 74, 114, 34, isMuted() ? '🔇 Sound' : '🔊 Sound', { type: 'mute' }, true, false);
  }
}

/** One letter tile: a cream square with a big dark letter. */
function tile(ctx, x, y, size, letter, fill, border, letterColor) {
  roundRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  ctx.stroke();
  if (letter) text(ctx, letter, x + size / 2, y + size / 2 + 2, Math.round(size * 0.52), letterColor || COLORS.ink, 800, 'center');
}

/** The ladder chain down the left: climbed words, the word you stand on, and the rungs ahead. */
function drawChain(ctx, game) {
  const ladder = currentLadder(game);
  const x = 36;
  let y = 128;
  text(ctx, 'YOUR LADDER', x, y - 18, 17, COLORS.goldSoft, 800);
  for (let i = 0; i < ladder.chain.length; i += 1) {
    const word = ladder.chain[i];
    const filled = i < game.chain.length;
    const isCurrent = i === game.chain.length - 1;
    const isTarget = i === ladder.chain.length - 1;
    const rowY = y + i * 62;
    roundRect(ctx, x, rowY, 300, 52, 10);
    ctx.fillStyle = filled ? COLORS.greenSoft : COLORS.paperDim;
    if (isCurrent) ctx.fillStyle = COLORS.goldSoft;
    ctx.fill();
    ctx.lineWidth = isCurrent ? 4 : 2;
    ctx.strokeStyle = isCurrent ? COLORS.gold : COLORS.inkSoft;
    ctx.stroke();
    const label = filled ? word : (isTarget ? '? ? ? ?' : '· · · ·');
    text(ctx, label, x + 16, rowY + 27, 26, filled ? COLORS.ink : COLORS.inkSoft, 800);
    if (isTarget && !filled) text(ctx, 'TARGET', x + 218, rowY + 27, 15, COLORS.amber, 800);
    if (isCurrent) text(ctx, 'YOU', x + 248, rowY + 27, 15, COLORS.amber, 800);
  }
  const doneY = y + ladder.chain.length * 62 + 12;
  text(ctx, `Steps ${game.steps}  ·  Par ${ladder.par}  ·  ${ladder.start} → ${ladder.target}`, x, doneY, 16, COLORS.paperDim, 400);
}

/** The on-screen keyboard along the bottom, with Enter and Backspace. */
function drawKeyboard(ctx, game) {
  const keyW = 62;
  const keyH = 52;
  const gap = 8;
  let y = 556;
  const rows = KEYBOARD_ROWS;
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    const rowWidth = row.length * keyW + (row.length - 1) * gap;
    let x = (VIEW_WIDTH - rowWidth) / 2;
    if (r === 2) x += 40;
    for (const letter of row) {
      roundRect(ctx, x, y, keyW, keyH, 9);
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.inkSoft;
      ctx.stroke();
      text(ctx, letter, x + keyW / 2, y + keyH / 2 + 1, 24, COLORS.ink, 800, 'center');
      addHit(x, y, keyW, keyH, { type: 'type', letter });
      x += keyW + gap;
    }
    y += keyH + gap;
  }
  // Enter and Backspace sit at the ends of the bottom row.
  const enterX = 36;
  const enterY = 556 + 2 * (keyH + gap);
  button(ctx, enterX, enterY, 150, keyH, 'ENTER ⏎', { type: 'submit' }, true, true);
  button(ctx, VIEW_WIDTH - 36 - 150, enterY, 150, keyH, '⌫ DELETE', { type: 'backspace' }, true, false);
  button(ctx, VIEW_WIDTH - 36 - 150, 556, 150, keyH, '💡 HINT', { type: 'hint' }, game.hintsUsed < HINTS_PER_LADDER, true);
}

function drawPlay(ctx, game) {
  header(ctx, game, SCREEN_PLAY);
  drawChain(ctx, game);
  // Centre: the word you stand on, big.
  const ladder = currentLadder(game);
  const word = currentWord(game);
  const tileSize = 92;
  const tilesWidth = WORD_LENGTH * tileSize + (WORD_LENGTH - 1) * 12;
  let tx = 640 - tilesWidth / 2;
  const ty = 120;
  text(ctx, 'YOU STAND ON', 640, 102, 16, COLORS.goldSoft, 800, 'center');
  for (let i = 0; i < WORD_LENGTH; i += 1) {
    const changed = game.changedAt === i && game.lastGuessOk;
    tile(ctx, tx, ty, tileSize, word[i], changed ? COLORS.goldSoft : COLORS.paper, changed ? COLORS.gold : COLORS.inkSoft);
    tx += tileSize + 12;
  }
  // The typed guess, waiting to be submitted.
  const guessY = 252;
  text(ctx, 'YOUR NEXT WORD', 640, guessY - 22, 16, COLORS.goldSoft, 800, 'center');
  let gx = 640 - tilesWidth / 2;
  for (let i = 0; i < WORD_LENGTH; i += 1) {
    const letter = game.typed[i] || '';
    roundRect(ctx, gx, guessY, tileSize, tileSize, 12);
    ctx.fillStyle = letter ? COLORS.tealSoft : COLORS.nightDeep;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = letter ? COLORS.teal : COLORS.inkSoft;
    ctx.stroke();
    if (letter) text(ctx, letter, gx + tileSize / 2, guessY + tileSize / 2 + 2, 48, COLORS.ink, 800, 'center');
    else text(ctx, '·', gx + tileSize / 2, guessY + tileSize / 2 + 2, 40, COLORS.inkSoft, 400, 'center');
    gx += tileSize + 12;
  }
  // The riddle for the next rung: the twist the player reads before guessing.
  const riddleY = 392;
  roundRect(ctx, 400, riddleY, 480, 108, 14);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.gold;
  ctx.stroke();
  text(ctx, '🔍 RIDDLE FOR THE NEXT RUNG', 424, riddleY + 26, 16, COLORS.amber, 800);
  const riddle = game.ladderDone ? 'Ladder complete!' : nextRiddle(game);
  wrapText(ctx, riddle, 424, riddleY + 56, 432, 24, COLORS.ink, 32);
  if (game.hintLetterShown && !game.ladderDone) {
    const next = ladder.chain[game.chain.length] || ladder.target;
    text(ctx, `Hint: it starts with ${next[0]}`, 424, riddleY + 88, 17, COLORS.teal, 700);
  }
  // Feedback line: what the last guess did, good or bad.
  const msgColor = game.messageKind === 'good' || game.messageKind === 'done'
    ? COLORS.greenSoft
    : game.messageKind === 'hint' ? COLORS.goldSoft : COLORS.redSoft;
  text(ctx, game.message || 'Change exactly ONE letter to climb a rung.', 640, 528, 20, msgColor, 700, 'center');
  drawKeyboard(ctx, game);
}

function drawTitle(ctx, game, best) {
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, 'RUNG & RIDDLE', 640, 92, 72, COLORS.gold, 800, 'center');
  text(ctx, 'A word-ladder journey in three little stories', 640, 146, 24, COLORS.paper, 400, 'center');
  // How-to panel: rules, controls and the twist, all on one screen.
  roundRect(ctx, 190, 178, 900, 330, 18);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.gold;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 210, 26, COLORS.ink, 800, 'center');
  const lines = [
    'THE TWIST: every rung is a riddle. Each step up the ladder must be a real',
    'word that changes exactly ONE letter — and the riddle tells you which word',
    'the ladder wants next. Follow the riddles to hit par; wander off them if',
    'you dare, but only the target word finishes the ladder.',
    '',
    '• 3 ladders, 5 rungs each: COLD → WARM · DARK → DAWN · SEED → TREE',
    '• Type a word with the keyboard or click the letters below, then ENTER.',
    '• A wrong word is rejected out loud: not a word, or too many letters changed.',
    '• SPACE spends a hint: −25 points, and reveals the first letter of the next rung (3 per ladder).',
    '• Score: 500 a ladder + 100 per step under par + a time bonus − hints.',
  ];
  let ly = 244;
  for (const line of lines) {
    text(ctx, line, 640, ly, 19, COLORS.ink, line.startsWith('•') ? 400 : 700, 'center');
    ly += 24;
  }
  text(ctx, 'CONTROLS:  A–Z type  ·  ENTER climb  ·  BACKSPACE erase  ·  SPACE hint  ·  ESC restart', 640, ly + 6, 17, COLORS.inkSoft, 700, 'center');
  button(ctx, 490, 530, 300, 62, '▶  START CLIMBING', { type: 'start' }, true, true);
  if (best > 0) text(ctx, `Best score so far: ${best}`, 640, 622, 20, COLORS.goldSoft, 700, 'center');
  text(ctx, 'Three ladders. Fifteen rungs. One changed letter at a time.', 640, 668, 18, COLORS.paperDim, 400, 'center');
}

function drawLadderDone(ctx, game) {
  drawPlay(ctx, game);
  ctx.fillStyle = 'rgba(8, 29, 31, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const finished = game.finishedLadders[game.finishedLadders.length - 1];
  roundRect(ctx, 340, 110, 600, 470, 18);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.gold;
  ctx.stroke();
  text(ctx, '🎉 LADDER COMPLETE!', 640, 158, 34, COLORS.green, 800, 'center');
  text(ctx, `${finished.name} — ${finished.steps} steps (par ${finished.par})`, 640, 202, 21, COLORS.ink, 700, 'center');
  // The finished chain, rung by rung.
  let y = 236;
  for (const word of finished.chain) {
    text(ctx, word, 640, y, 28, COLORS.ink, 800, 'center');
    y += 34;
    if (word !== finished.chain[finished.chain.length - 1]) text(ctx, '↓', 640, y - 4, 16, COLORS.amber, 800, 'center');
  }
  text(ctx, `Ladder score: ${finished.score}   ·   Total score: ${game.totalScore}`, 640, y + 12, 22, COLORS.ink, 800, 'center');
  const more = game.ladderIndex + 1 < LADDERS.length;
  button(ctx, 490, 508, 300, 56, more ? 'NEXT LADDER ▶' : 'SEE RESULTS ▶', { type: 'next' }, true, true);
}

function drawGameOver(ctx, game, best) {
  ctx.fillStyle = COLORS.night;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  text(ctx, '🏆 JOURNEY COMPLETE!', 640, 76, 52, COLORS.gold, 800, 'center');
  text(ctx, `Total score: ${game.totalScore}   ·   Best: ${Math.max(best, game.totalScore)}`, 640, 128, 26, COLORS.paper, 800, 'center');
  // All three finished chains side by side.
  const colW = 360;
  for (let c = 0; c < game.finishedLadders.length; c += 1) {
    const fin = game.finishedLadders[c];
    const cx = 640 + (c - 1) * (colW + 20);
    roundRect(ctx, cx - colW / 2, 168, colW, 330, 16);
    ctx.fillStyle = COLORS.paper;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.gold;
    ctx.stroke();
    text(ctx, fin.name, cx, 198, 22, COLORS.ink, 800, 'center');
    let y = 238;
    for (const word of fin.chain) {
      text(ctx, word, cx, y, 26, COLORS.ink, 800, 'center');
      y += 34;
    }
    text(ctx, `${fin.steps} steps · par ${fin.par} · ${fin.score} pts`, cx, 468, 18, COLORS.teal, 700, 'center');
  }
  text(ctx, 'Every ladder climbed one letter at a time — thanks for playing!', 640, 548, 20, COLORS.paperDim, 400, 'center');
  button(ctx, 490, 580, 300, 60, '↺ PLAY AGAIN (ESC)', { type: 'restart' }, true, true);
}

/**
 * Paint the whole game for `screen`, and rebuild the click map.
 * `game` is the ladder state; `best` is the saved best score.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(game, screen, best) {
    hits = [];
    ctx.fillStyle = COLORS.night;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (screen === SCREEN_TITLE) drawTitle(ctx, game, best);
    else if (screen === SCREEN_LADDER_DONE) drawLadderDone(ctx, game);
    else if (screen === SCREEN_GAME_OVER) drawGameOver(ctx, game, best);
    else drawPlay(ctx, game);
  }
  return { draw, hitTest };
}
