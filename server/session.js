import crypto from 'node:crypto';
import { INITIAL_ACTION_POINTS, START_NODE_ID } from '../shared/protocol.js';

export class SessionManager {
  constructor() {
    this.sessions = new Map();
  }

  create() {
    const id = crypto.randomUUID();
    const session = {
      id,
      actionPoints: INITIAL_ACTION_POINTS,
      maxActionPoints: INITIAL_ACTION_POINTS,
      currentNodeId: START_NODE_ID
    };
    this.sessions.set(id, session);
    return session;
  }

  get(id) {
    return this.sessions.get(id) ?? null;
  }

  remove(id) {
    this.sessions.delete(id);
  }

  hasEnoughAp(session, cost) {
    return session.actionPoints >= cost;
  }

  deductAp(session, cost) {
    session.actionPoints -= cost;
    return session.actionPoints;
  }

  setCurrent(session, nodeId) {
    session.currentNodeId = nodeId;
  }
}
