// The rules of Rung & Riddle: ladder state, guess checking, hints and
// scoring. This file knows nothing about drawing or keys: it takes a word,
// judges it, and tells the caller what happened.
import { LADDERS, WORD_LENGTH, isRealWord, letterDiff } from './words.js';
import {
  HINTS_PER_LADDER, HINT_COST, LADDER_BASE_SCORE, MIN_LADDER_SCORE,
  OVER_PAR_PENALTY_PER_STEP, PAR_BONUS_PER_STEP, TIME_BONUS_PER_SECOND,
  TIME_BONUS_SECONDS,
} from './config.js';

export const REJECT_TOO_SHORT = 'too-short';
export const REJECT_NOT_WORD = 'not-word';
export const REJECT_TWO_LETTERS = 'two-letters';
export const REJECT_SAME_WORD = 'same-word';

/** A fresh game: ladder 0, its start word on the first rung, no score yet. */
export function createGame() {
  return {
    ladderIndex: 0,
    // Words already standing on the ladder, start word first.
    chain: [LADDERS[0].start],
    typed: '',
    steps: 0,
    hintsUsed: 0,
    hintLetterShown: false,
    ladderSeconds: 0,
    totalScore: 0,
    ladderScores: [],
    finishedLadders: [],
    message: '',
    messageKind: '',
    lastGuess: '',
    lastGuessOk: false,
    // The letter position that changed in the last good step, for the highlight.
    changedAt: -1,
    ladderDone: false,
    gameDone: false,
    started: false,
  };
}

/** The ladder the player is climbing right now. */
export function currentLadder(game) {
  return LADDERS[game.ladderIndex];
}

/** The word the player stands on: the top of the chain so far. */
export function currentWord(game) {
  return game.chain[game.chain.length - 1];
}

/** The riddle for the next step: the clue for the chain word after the current one. */
export function nextRiddle(game) {
  const ladder = currentLadder(game);
  const step = game.chain.length - 1;
  return ladder.riddles[step] ?? '';
}

/** The intended next word on the ladder's own chain (the par route). */
export function nextIntendedWord(game) {
  const ladder = currentLadder(game);
  return ladder.chain[game.chain.length] ?? ladder.target;
}

/**
 * Judge one typed guess against the word the player stands on.
 * Returns { ok, reason } and, when ok, climbs the ladder: the guess joins
 * the chain, the score bookkeeping advances, and the ladder may complete.
 * A guess must be a real word, four letters, and exactly one letter
 * different from the current word. A different valid word is allowed —
 * the player may wander off the par route — but only the target ends a ladder.
 */
export function submitWord(game, raw) {
  const word = String(raw ?? '').toUpperCase().trim();
  game.lastGuess = word;
  game.lastGuessOk = false;
  if (word.length !== WORD_LENGTH) {
    game.message = `Type all ${WORD_LENGTH} letters first.`;
    game.messageKind = REJECT_TOO_SHORT;
    return { ok: false, reason: REJECT_TOO_SHORT };
  }
  const from = currentWord(game);
  if (word === from) {
    game.message = 'That is the word you stand on — change one letter.';
    game.messageKind = REJECT_SAME_WORD;
    return { ok: false, reason: REJECT_SAME_WORD };
  }
  if (!isRealWord(word)) {
    game.message = `${word} is not a word I know — try another.`;
    game.messageKind = REJECT_NOT_WORD;
    return { ok: false, reason: REJECT_NOT_WORD };
  }
  const diff = letterDiff(from, word);
  if (diff !== 1) {
    game.message = `${word} changes ${diff} letters — change exactly one.`;
    game.messageKind = REJECT_TWO_LETTERS;
    return { ok: false, reason: REJECT_TWO_LETTERS };
  }
  let changedAt = -1;
  for (let i = 0; i < WORD_LENGTH; i += 1) if (from[i] !== word[i]) changedAt = i;
  game.changedAt = changedAt;
  game.chain.push(word);
  game.steps += 1;
  game.typed = '';
  game.lastGuessOk = true;
  const ladder = currentLadder(game);
  if (word === ladder.target) {
    const score = scoreLadder(game);
    game.ladderScores.push(score);
    game.totalScore += score;
    game.finishedLadders.push({
      name: ladder.name,
      chain: [...game.chain],
      steps: game.steps,
      par: ladder.par,
      score,
    });
    game.ladderDone = true;
    game.message = `You reached ${ladder.target}! Ladder score ${score}.`;
    game.messageKind = 'done';
  } else {
    game.message = `${word} — one rung up! ${nextRiddle(game)}`;
    game.messageKind = 'good';
  }
  return { ok: true, reason: null };
}

/** Score for the ladder just finished: base, par bonus or over-par charge, time bonus, hints charged. */
export function scoreLadder(game) {
  const ladder = currentLadder(game);
  let score = LADDER_BASE_SCORE;
  if (game.steps <= ladder.par) score += (ladder.par - game.steps) * PAR_BONUS_PER_STEP;
  else score -= (game.steps - ladder.par) * OVER_PAR_PENALTY_PER_STEP;
  score += Math.max(0, TIME_BONUS_SECONDS - Math.floor(game.ladderSeconds)) * TIME_BONUS_PER_SECOND;
  score -= game.hintsUsed * HINT_COST;
  return Math.max(MIN_LADDER_SCORE, score);
}

/**
 * Spend a hint: reveal the first letter of the intended next word.
 * Three hints per ladder, each costing points; a fourth hint is refused.
 */
export function useHint(game) {
  if (game.ladderDone || game.gameDone) return { ok: false, reason: 'no-hint-now' };
  if (game.hintsUsed >= HINTS_PER_LADDER) {
    game.message = 'No hints left on this ladder.';
    game.messageKind = 'hint';
    return { ok: false, reason: 'no-hints-left' };
  }
  game.hintsUsed += 1;
  game.hintLetterShown = true;
  const next = nextIntendedWord(game);
  const left = HINTS_PER_LADDER - game.hintsUsed;
  game.message = `Hint: the next rung starts with ${next[0]}. (−${HINT_COST} points, ${left} ${left === 1 ? 'hint' : 'hints'} left)`;
  game.messageKind = 'hint';
  return { ok: true, letter: next[0] };
}

/** Move on to the next ladder, or finish the game after the last one. */
export function advanceLadder(game) {
  if (game.ladderIndex + 1 >= LADDERS.length) {
    game.gameDone = true;
    return false;
  }
  game.ladderIndex += 1;
  const ladder = LADDERS[game.ladderIndex];
  game.chain = [ladder.start];
  game.typed = '';
  game.steps = 0;
  game.hintsUsed = 0;
  game.hintLetterShown = false;
  game.ladderSeconds = 0;
  game.message = `Ladder ${game.ladderIndex + 1}: ${ladder.theme}`;
  game.messageKind = 'good';
  game.lastGuess = '';
  game.changedAt = -1;
  game.ladderDone = false;
  return true;
}
