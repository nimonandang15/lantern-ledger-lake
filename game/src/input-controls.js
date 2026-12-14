// input-controls.js — mouse and keyboard, translated into game verbs.
// The main loop receives plain actions (press, release, key, move) and
// decides what they mean in the current phase; this file only knows
// about devices, canvas scaling, and where the shop rows are clickable.

export function attachInputControls(canvas, actions) {
  const held = { pointer: false, space: false };

  function canvasPointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPointFromEvent(event);
    actions.onAimMove(point.x, point.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    held.pointer = true;
    const point = canvasPointFromEvent(event);
    actions.onPress(point.x, point.y);
  });

  canvas.addEventListener('pointerup', (event) => {
    held.pointer = false;
    const point = canvasPointFromEvent(event);
    actions.onRelease(point.x, point.y);
  });

  canvas.addEventListener('pointercancel', () => {
    held.pointer = false;
    actions.onRelease(0, 0);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown') event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') {
      held.space = true;
      actions.onPress(-1, -1);
      return;
    }
    actions.onKey(key);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') {
      held.space = false;
      actions.onRelease(-1, -1);
    }
  });

  return {
    isHolding() {
      return held.pointer || held.space;
    },
  };
}

// Shop panel geometry, shared with hud-panels.js drawing so clicks land
// on the row the player sees. Returns the shelf index or -1.
export function shopRowIndexAtPoint(x, y) {
  const panelX = 198;
  const panelY = 84;
  const columns = [
    { colX: panelX + 36, firstIndex: 0, count: 5 },
    { colX: panelX + 36 + 428, firstIndex: 5, count: 5 },
  ];
  for (const column of columns) {
    if (x < column.colX || x > column.colX + 404) continue;
    for (let row = 0; row < column.count; row++) {
      const rowY = panelY + 104 + row * 84;
      if (y >= rowY && y <= rowY + 76) return column.firstIndex + row;
    }
  }
  return -1;
}

export function spotTabIndexAtPoint(x, y) {
  const tabWidth = 196;
  const tabY = 84;
  if (y < tabY || y > tabY + 40) return -1;
  for (let index = 0; index < 4; index++) {
    const tabX = 14 + index * (tabWidth + 8);
    if (x >= tabX && x <= tabX + tabWidth) return index;
  }
  return -1;
}

export function isPanelClosePoint(x, y) {
  // Clicking the dimmed lake outside a parchment panel closes it.
  return x < 190 || x > 1090 || y < 76 || y > 652;
}
