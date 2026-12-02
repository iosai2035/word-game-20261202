// Boot and the one loop: input is read as actions, the ladder clock ticks
// in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between four screens: title, play, ladder-done and game-over.
//
// ?seed=N fixes nothing random in this game (the ladders are fixed), but
// ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createGame, advanceLadder, currentLadder, submitWord, useHint } from './ladder.js';
import { LADDERS } from './words.js';
import {
  ACTION_BACKSPACE, ACTION_HINT, ACTION_MUTE, ACTION_NEXT, ACTION_RESTART,
  ACTION_START, ACTION_SUBMIT, ACTION_TYPE, createClickHandler, createInput,
} from './input.js';
import { createRenderer, SCREEN_GAME_OVER, SCREEN_LADDER_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted, playBad, playClick, playGameWin, playGood, playHint, playLadderWin, playType, toggleMute,
} from './sound.js';
import { WORD_LENGTH } from './words.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Tell the screen reader, in words, what the game just did. */
function announce() {
  const ladder = currentLadder(game);
  const top = game.chain[game.chain.length - 1];
  status.textContent = game.gameDone
    ? `Journey complete. Total score ${game.totalScore}.`
    : game.ladderDone
      ? `Ladder ${ladder.name} complete. Score ${game.ladderScores[game.ladderScores.length - 1]}.`
      : `Ladder ${game.ladderIndex + 1}, ${ladder.name}. You stand on ${top}. ${game.message}`;
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(handleAction);
  createClickHandler(canvas, renderer.hitTest, handleAction);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function handleAction(action) {
    if (!action) return;
    if (action.type === ACTION_MUTE) {
      toggleMute();
      renderer.draw(game, screen, best);
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (action.type === ACTION_START || action.type === ACTION_SUBMIT) {
        game.started = true;
        game.message = `Ladder 1: ${currentLadder(game).theme}`;
        game.messageKind = 'good';
        screen = SCREEN_PLAY;
        playClick();
      } else if (action.type === ACTION_RESTART) {
        // Nothing to restart yet; stay on the title screen.
      }
      renderer.draw(game, screen, best);
      announce();
      return;
    }
    if (screen === SCREEN_LADDER_DONE) {
      if (action.type === ACTION_NEXT || action.type === ACTION_SUBMIT) {
        if (game.ladderIndex + 1 >= LADDERS.length) {
          game.gameDone = true;
          screen = SCREEN_GAME_OVER;
          saveBest(Math.max(best, game.totalScore));
          playGameWin();
        } else {
          advanceLadder(game);
          screen = SCREEN_PLAY;
          playClick();
        }
      } else if (action.type === ACTION_RESTART) {
        restart();
      }
      renderer.draw(game, screen, best);
      announce();
      return;
    }
    if (screen === SCREEN_GAME_OVER) {
      if (action.type === ACTION_RESTART || action.type === ACTION_SUBMIT) restart();
      renderer.draw(game, screen, best);
      announce();
      return;
    }
    // Play screen.
    if (action.type === ACTION_TYPE) {
      if (game.typed.length < WORD_LENGTH && !game.ladderDone) {
        game.typed += action.letter;
        playType();
      }
    } else if (action.type === ACTION_BACKSPACE) {
      game.typed = game.typed.slice(0, -1);
    } else if (action.type === ACTION_SUBMIT) {
      if (game.ladderDone) {
        screen = SCREEN_LADDER_DONE;
      } else if (game.typed.length === WORD_LENGTH) {
        const result = submitWord(game, game.typed);
        if (result.ok) {
          if (game.ladderDone) {
            screen = SCREEN_LADDER_DONE;
            playLadderWin();
          } else {
            playGood();
          }
        } else {
          // A rejected guess is cleared, so the player can type a fresh
          // word at once instead of deleting the old one letter by letter.
          game.typed = '';
          playBad();
        }
      } else {
        game.message = `Type all ${WORD_LENGTH} letters first.`;
        game.messageKind = 'too-short';
        playBad();
      }
    } else if (action.type === ACTION_HINT) {
      const hint = useHint(game);
      if (hint.ok) playHint();
      else playBad();
    } else if (action.type === ACTION_RESTART) {
      restart();
    }
    renderer.draw(game, screen, best);
    announce();
  }

  function restart() {
    const fresh = createGame();
    Object.assign(game, fresh);
    screen = SCREEN_TITLE;
    best = readBest();
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY && game.started && !game.ladderDone) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        game.ladderSeconds += STEP;
        accumulator -= STEP;
      }
      renderer.draw(game, screen, best);
    }
    requestAnimationFrame(frame);
  }

  renderer.draw(game, screen, best);
  announce();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
