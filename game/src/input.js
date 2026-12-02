// Keyboard and mouse input for Rung & Riddle. Letters type, Enter climbs,
// Backspace erases, H spends a hint, R restarts, M mutes. Clicks go through
// the renderer's hit test, so a button on screen does what its label says.
import { WORD_LENGTH } from './words.js';

export const ACTION_TYPE = 'type';
export const ACTION_SUBMIT = 'submit';
export const ACTION_BACKSPACE = 'backspace';
export const ACTION_HINT = 'hint';
export const ACTION_START = 'start';
export const ACTION_NEXT = 'next';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

/**
 * Wire the keyboard. `onAction` receives one action object per key press;
 * the game loop decides what each action does on the current screen.
 */
export function createInput(onAction) {
  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // Holding a key down must not flood the typed word: only Backspace repeats.
    if (event.repeat && event.key !== 'Backspace') return;
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      onAction({ type: ACTION_SUBMIT });
    } else if (key === 'Backspace') {
      event.preventDefault();
      onAction({ type: ACTION_BACKSPACE });
    } else if (key === 'Escape') {
      // Escape restarts: single-letter keys cannot be shortcuts, because
      // every letter A-Z is a typing key and words need H, R and M too.
      onAction({ type: ACTION_RESTART });
    } else if (key === ' ') {
      // Space spends a hint: it is never a letter, so it never collides.
      event.preventDefault();
      onAction({ type: ACTION_HINT });
    } else if (/^[a-zA-Z]$/.test(key)) {
      onAction({ type: ACTION_TYPE, letter: key.toUpperCase() });
    }
  }
  window.addEventListener('keydown', onKeyDown);
  return {
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}

/**
 * Wire mouse clicks on the canvas. `hitTest(x, y)` comes from the renderer
 * and names the control under the point, if any; the click then becomes
 * the action that control stands for.
 */
export function createClickHandler(canvas, hitTest, onAction) {
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    const hit = hitTest(x, y);
    if (hit) onAction(hit);
  }
  canvas.addEventListener('click', onClick);
  return {
    destroy() {
      canvas.removeEventListener('click', onClick);
    },
  };
}

/** Letters a typed word may still take: at most four, A-Z only. */
export function canTypeMore(typed) {
  return typed.length < WORD_LENGTH;
}
