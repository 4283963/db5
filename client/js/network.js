import { MSG } from '../../shared/protocol.js';

const RECONNECT_MS = 2000;
const HEARTBEAT_MS = 15000;

export function createNetwork({ onInit, onNode, onEnding, onError, onStatus, onRestResult }) {
  let ws = null;
  let heartbeat = null;
  let reconnectTimer = null;
  let stopped = false;

  function send(obj) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj));
    }
  }

  function scheduleReconnect() {
    if (stopped) return;
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, RECONNECT_MS);
  }

  function connect() {
    if (stopped) return;
    if (onStatus) onStatus('connecting');
    try {
      ws = new WebSocket(`ws://${location.host}`);
    } catch (e) {
      scheduleReconnect();
      return;
    }
    ws.onopen = () => {
      if (onStatus) onStatus('connected');
      send({ type: MSG.HELLO });
      clearInterval(heartbeat);
      heartbeat = setInterval(() => send({ type: MSG.HEARTBEAT }), HEARTBEAT_MS);
    };
    ws.onmessage = (ev) => {
      let data;
      try {
        data = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (!data || !data.type) return;
      switch (data.type) {
        case MSG.INIT:    if (onInit) onInit(data); break;
        case MSG.NODE:    if (onNode) onNode(data); break;
        case MSG.ENDING:  if (onEnding) onEnding(data); break;
        case MSG.ERROR:   if (onError) onError(data); break;
        case MSG.REST_RESULT: if (onRestResult) onRestResult(data); break;
        case MSG.HEARTBEAT: break;
        default: break;
      }
    };
    ws.onclose = () => {
      if (onStatus) onStatus('offline');
      clearInterval(heartbeat);
      scheduleReconnect();
    };
    ws.onerror = () => {
      if (onStatus) onStatus('offline');
    };
  }

  function choose(index) {
    send({ type: MSG.CHOOSE, choiceIndex: index });
  }

  function rest() {
    send({ type: MSG.REST });
  }

  function stop() {
    stopped = true;
    clearTimeout(reconnectTimer);
    clearInterval(heartbeat);
    if (ws) {
      ws.onclose = null;
      ws.onerror = null;
      try { ws.close(); } catch {}
    }
  }

  connect();
  return { choose, rest, stop, send, connect };
}
