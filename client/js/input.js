const W = 480;
const H = 270;

export function createInput(canvas, {
  onUp, onDown, onSelect, onAdvance,
  onHoverChoice, onClickChoice, getChoiceAt,
  onHover, onClick
}) {
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = W / rect.width;
    const sy = H / rect.height;
    return {
      x: ((clientX - rect.left) * sx) | 0,
      y: ((clientY - rect.top) * sy) | 0
    };
  }

  function pick(clientX, clientY) {
    const p = toLogical(clientX, clientY);
    return getChoiceAt ? getChoiceAt(p.x, p.y) : -1;
  }

  function onKeyDown(e) {
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (onUp) onUp();
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (onDown) onDown();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (onSelect) onSelect();
        break;
      case 'Shift':
      case 'Control':
      case 'Alt':
      case 'Meta':
      case 'Tab':
        break;
      default:
        if (onAdvance) onAdvance();
        break;
    }
  }

  function onMove(e) {
    const p = toLogical(e.clientX, e.clientY);
    const idx = pick(e.clientX, e.clientY);
    if (onHoverChoice) onHoverChoice(idx);
    if (onHover) onHover(p.x, p.y);
  }

  function onLeave() {
    if (onHoverChoice) onHoverChoice(-1);
    if (onHover) onHover(-1, -1);
  }

  function onClick(e) {
    const p = toLogical(e.clientX, e.clientY);
    const idx = pick(e.clientX, e.clientY);
    if (onClickChoice) onClickChoice(idx);
    if (onClick) onClick(p.x, p.y);
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('click', onClick);

  return {
    toLogical,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('click', onClick);
    }
  };
}
