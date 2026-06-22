import { createRenderer } from './renderer.js';
import { createNetwork } from './network.js';
import { createInput } from './input.js';

const PHASE = {
  WAITING: 'waiting',
  TYPING: 'typing',
  CHOOSING: 'choosing',
  RESTING: 'resting',
  ENDING: 'ending'
};

const canvas = document.getElementById('game');
if (!canvas) throw new Error('canvas#game not found');

const renderer = createRenderer(canvas);
let phase = PHASE.WAITING;

function getChoiceAt(x, y) {
  if (renderer.isExhausted()) return -1;
  const rects = renderer.getChoiceRects();
  for (const r of rects) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r.index;
  }
  return -1;
}

function pointInRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function getHit(x, y) {
  if (renderer.isExhausted()) {
    if (pointInRect(x, y, renderer.getRestBtnRect())) return { kind: 'rest' };
    return { kind: 'none' };
  }
  const ci = getChoiceAt(x, y);
  if (ci >= 0) return { kind: 'choice', index: ci };
  return { kind: 'none' };
}

function handleClickRest() {
  if (phase === PHASE.CHOOSING || phase === PHASE.WAITING) {
    phase = PHASE.RESTING;
    network.rest();
  }
}

function handleHover(x, y) {
  const hit = getHit(x, y);
  if (phase === PHASE.CHOOSING) {
    if (hit.kind === 'choice') renderer.hoverChoice(hit.index);
    else renderer.hoverChoice(-1);
  }
  if (phase === PHASE.CHOOSING && renderer.isExhausted()) {
    if (hit.kind === 'rest') renderer.hoverChoice(-2);
    else renderer.hoverChoice(-1);
  }
}

function handleClickAt(x, y) {
  const hit = getHit(x, y);
  if (phase === PHASE.TYPING) { renderer.advanceTypewriter(); return; }
  if (phase === PHASE.CHOOSING && hit.kind === 'choice') {
    renderer.selectChoice(hit.index);
    doChoose();
    return;
  }
  if ((phase === PHASE.CHOOSING || phase === PHASE.WAITING) && hit.kind === 'rest') {
    handleClickRest();
  }
}

function navUp() {
  if (phase === PHASE.CHOOSING) renderer.selectChoice(renderer.getSelectedChoice() - 1);
}
function navDown() {
  if (phase === PHASE.CHOOSING) renderer.selectChoice(renderer.getSelectedChoice() + 1);
}
function advance() {
  if (phase === PHASE.TYPING) renderer.advanceTypewriter();
}
function handleSelect() {
  if (phase === PHASE.TYPING) {
    renderer.advanceTypewriter();
    return;
  }
  if (phase === PHASE.CHOOSING) doChoose();
}
function doChoose() {
  const node = renderer.getNode();
  if (!node || !node.choices || node.choices.length === 0) return;
  const idx = renderer.getSelectedChoice();
  phase = PHASE.WAITING;
  network.choose(idx);
}
const input = createInput(canvas, {
  onUp: navUp,
  onDown: navDown,
  onSelect: handleSelect,
  onAdvance: advance,
  onHover: (x, y) => handleHover(x, y),
  onClick: (x, y) => handleClickAt(x, y),
  getChoiceAt
});

const network = createNetwork({
  onStatus: (s) => renderer.setStatus(s),
  onInit: (data) => {
    renderer.setNode(data.node);
    renderer.setActionPoints(data.actionPoints, data.maxActionPoints);
    phase = PHASE.TYPING;
  },
  onNode: (data) => {
    renderer.setNode(data.node);
    if (data.actionPoints != null) renderer.setActionPoints(data.actionPoints);
    phase = PHASE.TYPING;
  },
  onEnding: (data) => {
    renderer.setEnding(data.node, data.ending || data.endingTitle || 'FIN');
    phase = PHASE.ENDING;
  },
  onError: (data) => {
    renderer.setError(data.code, data.message);
    if (phase === PHASE.WAITING) phase = PHASE.CHOOSING;
  },
  onRestResult: (data) => {
    renderer.setActionPoints(data.actionPoints, data.maxActionPoints, data.recovered);
    if (phase === PHASE.RESTING) phase = PHASE.CHOOSING;
  }
});

function loop(t) {
  renderer.tick(t);
  if (phase === PHASE.TYPING && renderer.isTypingDone()) {
    phase = renderer.isExhausted() ? PHASE.CHOOSING : PHASE.CHOOSING;
  }
  renderer.render(t);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

window.addEventListener('beforeunload', () => {
  input.destroy();
  network.stop();
});
