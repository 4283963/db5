import { ERR, isEnding, REST_RECOVER_AMOUNT } from '../shared/protocol.js';
import { getStoryNode } from './story.js';

export function transition(session, choiceIndex) {
  const node = getStoryNode(session.currentNodeId);
  if (
    !node ||
    !Array.isArray(node.choices) ||
    !Number.isInteger(choiceIndex) ||
    choiceIndex < 0 ||
    choiceIndex >= node.choices.length
  ) {
    return { type: 'error', code: ERR.BAD_CHOICE, message: '无效的选项', actionPoints: session.actionPoints };
  }

  const choice = node.choices[choiceIndex];
  if (session.actionPoints < choice.cost) {
    return { type: 'error', code: ERR.NO_AP, message: '行动点不足', actionPoints: session.actionPoints };
  }

  session.actionPoints -= choice.cost;
  session.currentNodeId = choice.next;

  if (isEnding(choice.next)) {
    const endingNode = getStoryNode(choice.next);
    return { type: 'ending', node: endingNode, ending: endingNode.ending, actionPoints: session.actionPoints };
  }

  const nextNode = getStoryNode(choice.next);
  return { type: 'node', node: nextNode, actionPoints: session.actionPoints };
}

export function getInitPayload(session) {
  return {
    type: 'init',
    node: getStoryNode(session.currentNodeId),
    actionPoints: session.actionPoints,
    maxActionPoints: session.maxActionPoints
  };
}

export function rest(session) {
  const recovered = Math.min(REST_RECOVER_AMOUNT, session.maxActionPoints - session.actionPoints);
  session.actionPoints += recovered;
  return {
    type: 'rest_result',
    actionPoints: session.actionPoints,
    maxActionPoints: session.maxActionPoints,
    recovered
  };
}
