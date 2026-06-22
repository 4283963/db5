import { drawScene, drawAvatar, drawHeart, drawSignalBars } from './assets.js';
import { INITIAL_ACTION_POINTS } from '../../shared/protocol.js';

const PAL = {
  bg: '#1a1033', accent: '#ffb454', green: '#7cffb2',
  red: '#b23b5e', cyan: '#4fd6e8', dark: '#0d0820'
};
const W = 480, H = 270;
const SCENE_H = 150;
const DIALOG_Y = 152;
const DIALOG_H = 58;
const CHOICE_Y = 212;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const state = {
    node: null,
    actionPoints: 0,
    maxActionPoints: INITIAL_ACTION_POINTS,
    status: 'connecting',
    charsShown: 0,
    selectedChoice: 0,
    hoverChoice: -1,
    error: null,
    ending: null,
    showHint: false,
    _lastT: 0,
    _acc: 0
  };
  let choiceRects = [];

  function computeChoiceRects() {
    choiceRects = [];
    const choices = state.node && state.node.choices ? state.node.choices : [];
    const n = choices.length || 1;
    const lineH = Math.min(13, Math.floor((H - CHOICE_Y - 4) / n));
    for (let i = 0; i < choices.length; i++) {
      choiceRects.push({ x: 10, y: CHOICE_Y + i * lineH, w: W - 20, h: lineH, index: i });
    }
  }

  function setNode(node) {
    state.node = node;
    state.charsShown = 0;
    state.selectedChoice = 0;
    state.hoverChoice = -1;
    state.ending = null;
    state._acc = 0;
    computeChoiceRects();
  }
  function setActionPoints(ap, max) {
    state.actionPoints = ap;
    if (max != null) state.maxActionPoints = max;
  }
  const setStatus = (s) => { state.status = s; };
  function selectChoice(i) {
    const n = state.node && state.node.choices ? state.node.choices.length : 0;
    if (n === 0) return;
    state.selectedChoice = (i % n + n) % n;
  }
  const hoverChoice = (i) => { state.hoverChoice = i; };
  function setError(code, message) {
    state.error = { code, message, timer: 2600 };
  }
  function setEnding(node, endingTitle) {
    state.ending = { node, title: endingTitle || 'THE END' };
  }
  function advanceTypewriter() {
    if (!state.node) return;
    const len = state.node.text.length;
    state.charsShown = Math.min(len, state.charsShown + 8);
  }
  function isTypingDone() {
    return !state.node || state.charsShown >= state.node.text.length;
  }
  const getChoiceRects = () => choiceRects;
  const getSelectedChoice = () => state.selectedChoice;
  const getNode = () => state.node;

  function tick(t) {
    if (!state._lastT) state._lastT = t;
    const dt = t - state._lastT;
    state._lastT = t;
    if (state.node && state.charsShown < state.node.text.length) {
      state._acc += dt;
      while (state._acc >= 30 && state.charsShown < state.node.text.length) {
        state.charsShown++;
        state._acc -= 30;
      }
    }
    if (state.error) {
      state.error.timer -= dt;
      if (state.error.timer <= 0) state.error = null;
    }
    state.showHint = isTypingDone() && !state.ending && !!state.node;
  }

  function wrapText(text, x, y, maxW, lineH) {
    let line = '';
    let yy = y;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\n') { ctx.fillText(line, x, yy); line = ''; yy += lineH; continue; }
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy);
        line = ch;
        yy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, yy);
  }

  function renderHUD(t) {
    const max = state.maxActionPoints;
    for (let i = 0; i < max; i++) drawHeart(ctx, 6 + i * 8, 3, 6, i < state.actionPoints);
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = PAL.accent;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(`AP ${state.actionPoints}/${max}`, 6 + max * 8 + 6, 4);
    let lvl = 0;
    if (state.status === 'connected') lvl = 3;
    else if (state.status === 'connecting') lvl = (Math.floor(t / 300) % 2) + 1;
    drawSignalBars(ctx, W - 22, 4, lvl);
  }

  function renderDialog(t) {
    const node = state.node;
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(4, DIALOG_Y, W - 8, DIALOG_H);
    ctx.strokeStyle = PAL.cyan;
    ctx.lineWidth = 1;
    ctx.strokeRect(4.5, DIALOG_Y + 0.5, W - 9, DIALOG_H - 1);

    drawAvatar(ctx, node.avatar, 12, DIALOG_Y + 8, 40, t);

    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = PAL.accent;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(node.speaker, 60, DIALOG_Y + 6);

    ctx.font = '16px "VT323", monospace';
    ctx.fillStyle = PAL.green;
    wrapText(node.text.slice(0, state.charsShown), 60, DIALOG_Y + 22, W - 70, 14);

    renderChoices(t);

    if (state.showHint) {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = (Math.floor(t / 400) % 2) ? PAL.cyan : PAL.accent;
      ctx.textAlign = 'right';
      ctx.fillText('PRESS ANY KEY', W - 10, CHOICE_Y - 9);
      ctx.textAlign = 'left';
    }
  }

  function renderChoices(t) {
    const choices = state.node && state.node.choices ? state.node.choices : [];
    for (let i = 0; i < choices.length; i++) {
      const r = choiceRects[i];
      const c = choices[i];
      const isSel = i === state.selectedChoice;
      const isHov = i === state.hoverChoice;
      if (isSel || isHov) {
        ctx.fillStyle = 'rgba(79,214,232,0.16)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.font = '14px "VT323", monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = (isSel || isHov) ? PAL.cyan : PAL.green;
      const arrow = isSel ? '\u25B6' : ' ';
      const cost = c.cost > 0 ? ` [${c.cost}]` : '';
      ctx.fillText(`${arrow} ${c.label}${cost}`, r.x + 4, r.y + 1);
    }
  }

  function renderScanlines() {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);
  }

  function renderError(t) {
    const e = state.error;
    const fade = Math.min(1, e.timer / 600);
    const blink = 0.55 + 0.45 * Math.sin(t / 80);
    ctx.globalAlpha = Math.max(0.25, fade * blink);
    ctx.fillStyle = PAL.red;
    ctx.fillRect(0, 60, W, 22);
    ctx.globalAlpha = 1;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.fillText(e.message || e.code || 'ERROR', W / 2, 68);
    ctx.textAlign = 'left';
  }

  function renderEnding(t) {
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 44; i++) {
      const x = (i * 53) % W;
      const y = (i * 31) % H;
      if ((Math.sin(t / 600 + i) + 1) / 2 > 0.3) { ctx.fillStyle = PAL.cyan; ctx.fillRect(x, y, 1, 1); }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillStyle = PAL.accent;
    ctx.fillText('THE END', W / 2, H / 2 - 26);
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = PAL.cyan;
    const title = state.ending.title || '';
    let yy = H / 2;
    ctx.fillText(title.slice(0, 24), W / 2, yy);
    if (title.length > 24) { yy += 18; ctx.fillText(title.slice(24, 48), W / 2, yy); }
    ctx.textAlign = 'left';
  }

  function render(t) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, W, H);

    if (state.ending) { renderEnding(t); renderScanlines(); return; }

    drawScene(ctx, state.node ? state.node.scene : 'void', W, SCENE_H, t);
    renderHUD(t);
    if (state.node) renderDialog(t);
    renderScanlines();
    if (state.error) renderError(t);
  }

  return {
    state, setNode, setActionPoints, setStatus, selectChoice, hoverChoice,
    setError, setEnding, advanceTypewriter, isTypingDone, tick, render,
    getChoiceRects, getSelectedChoice, getNode
  };
}
