// Tuning for Rung & Riddle: board size, colours, scoring and timing.
// Every number the game balances on lives here, so a tweak never means
// hunting through the drawing or the rules.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;
export const BEST_KEY = 'rung-and-riddle-best';

// Scoring: each ladder starts at a base, pays a bonus for beating par,
// charges for every step over par, and rewards finishing quickly.
// Worked example: a ladder finished in 4 steps (par 5) in 30 seconds with
// no hints scores 500 + 100 + (120 - 30) * 2 = 780 points.
export const LADDER_BASE_SCORE = 500;
export const PAR_BONUS_PER_STEP = 100;
export const OVER_PAR_PENALTY_PER_STEP = 50;
export const MIN_LADDER_SCORE = 100;
export const TIME_BONUS_SECONDS = 120;
export const TIME_BONUS_PER_SECOND = 2;
export const HINT_COST = 25;
export const HINTS_PER_LADDER = 3;

// The board's palette: deep teal night, cream paper, gold rungs, green
// for a good step and red for a rejected one. Letters stay dark on cream
// so they read at a glance, even shrunk to a contact sheet.
export const COLORS = {
  night: '#0d2b2e',
  nightDeep: '#081d1f',
  paper: '#fdf6e3',
  paperDim: '#f2e7c9',
  ink: '#1c2b2a',
  inkSoft: '#4a5d5a',
  gold: '#e8a317',
  goldSoft: '#f5c86b',
  green: '#2e7d4f',
  greenSoft: '#bfe6c8',
  red: '#b3402e',
  redSoft: '#f3c4ba',
  teal: '#2a7f7a',
  tealSoft: '#bfe3de',
  amber: '#c97b12',
};
