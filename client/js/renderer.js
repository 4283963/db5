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
const STAMINA_Y = 246;
const STAMINA_H = 18;
const REST_BTN_Y = 216;
const REST_BTN_H = 36;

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
    restRecovered: 0,
    restFlashT: 0,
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
  function setActionPoints(ap, max, recovered = 0) {
    state.actionPoints = ap;
    if (max != null) state.maxActionPoints = max;
    if (recovered > 0) {
      state.restRecovered = recovered;
      state.restFlashT = 1800;
    }
  }
  const setStatus = (s) => { state.status = s; };
  function isExhausted() {
    const node = state.node;
    if (!node || !node.choices || node.choices.length === 0) return false;
    return node.choices.every(c => state.actionPoints < c.cost);
  }
  function selectChoice(i) {
    if (isExhausted()) return;
    const n = state.node && state.node.choices ? state.node.choices.length : 0;
    if (n === 0) return;
    state.selectedChoice = (i % n + n) % n;
  }
  function getRestBtnRect() {
    return { x: 40, y: REST_BTN_Y, w: W - 80, h: REST_BTN_H };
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
    if (state.restFlashT > 0) {
      state.restFlashT -= dt;
      if (state.restFlashT <= 0) state.restRecovered = 0;
    }
    state.showHint = isTypingDone() && !state.ending && !!state.node && !isExhausted();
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

  function renderDialog(t, exhausted = false) {
    const node = state.node;
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(4, DIALOG_Y, W - 8, DIALOG_H);
    ctx.strokeStyle = exhausted ? PAL.red : PAL.cyan;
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
    const exhausted = isExhausted();
    for (let i = 0; i < choices.length; i++) {
      const r = choiceRects[i];
      const c = choices[i];
      const isSel = !exhausted && i === state.selectedChoice;
      const isHov = !exhausted && i === state.hoverChoice;
      const disabled = exhausted || state.actionPoints < c.cost;
      if (!disabled && (isSel || isHov)) {
        ctx.fillStyle = 'rgba(79,214,232,0.16)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.font = '14px "VT323", monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = disabled ? '#555566' : ((isSel || isHov) ? PAL.cyan : PAL.green);
      const arrow = isSel ? '\u25B6' : ' ';
      const cost = c.cost > 0 ? ` [${c.cost}]` : '';
      ctx.fillText(`${arrow} ${c.label}${cost}`, r.x + 4, r.y + 1);
    }
  }

  function renderStamina(t) {
    const ratio = state.maxActionPoints > 0 ? state.actionPoints / state.maxActionPoints : 0;
    const fillW = Math.max(0, Math.floor((W - 20) * ratio));
    ctx.fillStyle = PAL.dark;
    ctx.fillRect(10, STAMINA_Y, W - 20, STAMINA_H);
    ctx.strokeStyle = PAL.green;
    ctx.lineWidth = 1;
    ctx.strokeRect(10.5, STAMINA_Y + 0.5, W - 21, STAMINA_H - 1);
    if (fillW > 0) {
      ctx.fillStyle = PAL.green;
      ctx.fillRect(11, STAMINA_Y + 1, fillW - 2, STAMINA_H - 2);
    }
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = PAL.accent;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(`STAMINA ${state.actionPoints}/${state.maxActionPoints}`, 14, STAMINA_Y + STAMINA_H / 2);
    if (state.restRecovered > 0 && state.restFlashT > 0) {
      const a = Math.min(1, state.restFlashT / 600);
      ctx.globalAlpha = a;
      ctx.fillStyle = PAL.green;
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`+${state.restRecovered} AP`, W / 2, STAMINA_Y - 8);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  function renderRestBtn(t) {
    const r = getRestBtnRect();
    const hover = state.hoverChoice === -2;
    ctx.fillStyle = hover ? PAL.cyan : PAL.green;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = PAL.dark;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.fillStyle = PAL.dark;
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('🏨  INN REST  +5 AP', W / 2, r.y + r.h / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = PAL.accent;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText('(体力耗尽 请点击休息)', r.x + 10, r.y + 10);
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
    if (state.node) {
      if (isExhausted()) {
        renderDialog(t, true);
        renderRestBtn(t);
      } else {
        renderDialog(t);
        renderChoices(t);
      }
    }
    renderStamina(t);
    renderScanlines();
    if (state.error) renderError(t);
  }

  return {
    state, setNode, setActionPoints, setStatus, selectChoice, hoverChoice,
    setError, setEnding, advanceTypewriter, isTypingDone, isExhausted, tick, render,
    getChoiceRects, getSelectedChoice, getNode, getRestBtnRect
  };
}
