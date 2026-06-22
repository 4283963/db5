/**
 * shared/protocol.js
 * 前后端共享的消息协议常量与类型定义（单一真相源）。
 * 因 package.json 设置 "type":"module"，前端浏览器 ESM 与后端 Node ESM 可用相同 import 语法引用本文件。
 */

export const MSG = {
  HELLO: 'hello',
  INIT: 'init',
  NODE: 'node',
  CHOOSE: 'choose',
  REST: 'rest',
  REST_RESULT: 'rest_result',
  ERROR: 'error',
  ENDING: 'ending',
  HEARTBEAT: 'heartbeat'
};

export const REST_RECOVER_AMOUNT = 5;

export const ERR = {
  NO_AP: 'NO_ACTION_POINTS',
  BAD_CHOICE: 'BAD_CHOICE',
  NO_NODE: 'NO_NODE',
  PARSE: 'PARSE_ERROR'
};

export const ENDING_PREFIX = 'ENDING_';

export const START_NODE_ID = 'start';
export const INITIAL_ACTION_POINTS = 10;

/**
 * 判断节点 id 是否为结局节点
 * @param {string} nodeId
 * @returns {boolean}
 */
export function isEnding(nodeId) {
  return typeof nodeId === 'string' && nodeId.startsWith(ENDING_PREFIX);
}

/**
 * 构造一条服务端->客户端的消息
 * @param {string} type MSG.* 之一
 * @param {Record<string, any>} extra
 * @returns {object}
 */
export function msg(type, extra = {}) {
  return { type, ...extra };
}

/**
 * 安全解析 JSON，失败返回 null
 * @param {string} raw
 * @returns {object|null}
 */
export function safeParse(raw) {
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}
