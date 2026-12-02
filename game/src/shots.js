// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh game, steered by an autopilot that types
// the intended chain words through the same submitWord the player uses,
// so the frame is what a real game really looks like and the same seed
// always gives the same frame.
import { LADDERS } from './words.js';
import { advanceLadder, createGame, submitWord, useHint } from './ladder.js';
import { SCREEN_GAME_OVER, SCREEN_LADDER_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Type one word through the real rules and return whether it climbed. */
function playWord(game, word) {
  game.typed = word;
  const result = submitWord(game, word);
  return result.ok;
}

/** Play one whole ladder along its intended chain, word by word. */
function playLadder(game) {
  const ladder = LADDERS[game.ladderIndex];
  for (let i = 1; i < ladder.chain.length; i += 1) {
    playWord(game, ladder.chain[i]);
  }
}

/**
 * Set `game` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 * The play scene is mid-way through ladder two with a hint spent, so the
 * riddle, the hint letter and the climbed rungs all show. The end scene
 * plays all three ladders to the finish, so the game-over board shows.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  game.started = true;
  if (name === 'play') {
    // Finish ladder one, then climb two rungs of ladder two and spend a hint.
    playLadder(game);
    advanceLadder(game);
    const ladder = LADDERS[game.ladderIndex];
    playWord(game, ladder.chain[1]);
    playWord(game, ladder.chain[2]);
    useHint(game);
    game.typed = 'DARE';
    game.ladderSeconds = 87;
    return { screen: SCREEN_PLAY, best: game.totalScore };
  }
  // End: climb every ladder, then sit on the game-over screen.
  for (let i = 0; i < LADDERS.length; i += 1) {
    playLadder(game);
    if (i + 1 < LADDERS.length) advanceLadder(game);
  }
  game.gameDone = true;
  return { screen: SCREEN_GAME_OVER, best: game.totalScore };
}
