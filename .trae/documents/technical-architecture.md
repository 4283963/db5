# 怀旧像素文字冒险游戏框架 — 技术架构文档

## 1. 架构设计

项目为前后端分离的多文件结构。前端为原生 HTML/CSS/JS + Canvas API（像素游戏采用命令式 Canvas 绘制，无需 React 等声明式框架），后端为 Node.js + ws 库的 WebSocket 服务器。前后端通过自定义 JSON 协议通信。

```mermaid
flowchart TD
    subgraph FE["前端 (client/)"]
        FE1["index.html + style.css"]
        FE2["main.js 游戏入口/循环"]
        FE3["renderer.js Canvas 渲染"]
        FE4["network.js WebSocket 客户端"]
        FE5["input.js 输入处理"]
        FE6["assets.js 像素素材绘制"]
    end
    subgraph BE["后端 (server/)"]
        BE1["server.js ws 服务器入口"]
        BE2["stateMachine.js 剧情状态机"]
        BE3["story.js 剧情数据定义"]
        BE4["session.js 会话/行动点管理"]
    end
    subgraph SH["共享 (shared/)"]
        SH1["protocol.js 消息协议常量"]
    end
    FE4 <-->|"WebSocket JSON"| BE1
    BE1 --> BE4
    BE1 --> BE2
    BE2 --> BE3
    FE2 --> FE3
    FE2 --> FE5
    FE2 --> FE4
    FE3 --> FE6
    SH1 -.-> FE4
    SH1 -.-> BE1
```

## 2. 技术说明

- **前端**：原生 HTML5 + CSS3 + Vanilla JS（ES Modules）+ Canvas 2D API
  - 选择原因：像素 AVG 的核心是命令式 Canvas 逐帧绘制，React 等声明式框架会与 Canvas 绘制模型冲突并增加无谓开销
  - 逻辑分辨率 480×270，整数缩放至视口，`image-rendering: pixelated`
- **初始化工具**：无构建步骤，原生 ES Modules 直接由现代浏览器加载（`<script type="module">`）
- **后端**：Node.js + `ws@8` WebSocket 库
- **数据库**：无持久化数据库；会话状态保存在内存（Map），适合框架演示。剧情数据以 JS 模块形式定义
- **共享协议**：`shared/protocol.js` 同时被前后端引用（前端用 ESM import，后端用 CommonJS require，通过兼容写法支持双端）

## 3. 路由定义

前端为单页应用，无多路由。后端为 WebSocket，按消息类型（非 HTTP 路由）分发：

| 消息类型 (type) | 方向 | 用途 |
|----------------|------|------|
| `hello` | 客户端→服务端 | 建立连接后报到，触发会话初始化 |
| `init` | 服务端→客户端 | 下发初始剧情节点 + 行动点 |
| `node` | 服务端→客户端 | 下发剧情分支节点 |
| `choose` | 客户端→服务端 | 上报玩家选项 index |
| `error` | 服务端→客户端 | 行动点不足等错误提示 |
| `ending` | 服务端→客户端 | 下发结局 |
| `heartbeat` | 双向 | 心跳保活 |

## 4. API 定义（消息协议）

```typescript
// shared/protocol.js 定义的消息常量与结构

const MSG = {
  HELLO: 'hello',       // { type, clientId? }
  INIT: 'init',         // { type, node, actionPoints, maxActionPoints }
  NODE: 'node',         // { type, node, actionPoints }
  CHOOSE: 'choose',     // { type, choiceIndex }
  ERROR: 'error',       // { type, code, message }
  ENDING: 'ending',     // { type, node, ending }
  HEARTBEAT: 'heartbeat'// { type }
}

// 剧情节点结构
interface StoryNode {
  id: string
  scene: string           // 场景标识，用于选择背景色块/装饰
  speaker: string         // 说话人名
  avatar: string          // 头像标识（程序化绘制）
  text: string            // 对话文本
  choices: Choice[]       // 选项列表
}

interface Choice {
  label: string            // 选项显示文本
  cost: number             // 行动点消耗
  next: string             // 下一节点 id（或 'ENDING_*'）
}

// 错误码
const ERR = {
  NO_AP: 'NO_ACTION_POINTS',   // 行动点不足
  BAD_CHOICE: 'BAD_CHOICE',    // 非法选项
  NO_NODE: 'NO_NODE'           // 节点不存在
}
```

## 5. 服务端架构图

```mermaid
flowchart TD
    A["server.js<br/>ws WebSocketServer"] --> B["connection 事件"]
    B --> C["session.js<br/>createSession"]
    C --> D["绑定 message 处理"]
    D --> E{"解析消息 type"}
    E -- "hello" --> F["session.init -> 下发 INIT"]
    E -- "choose" --> G["stateMachine.transition"]
    E -- "heartbeat" --> H["回包 heartbeat"]
    G --> I{"校验行动点"}
    I -- "不足" --> J["下发 ERROR NO_AP"]
    I -- "足够" --> K["扣除 AP<br/>查找 next 节点"]
    K --> L{"next 是否结局?"}
    L -- "否" --> M["下发 NODE"]
    L -- "是" --> N["下发 ENDING"]
```

## 6. 数据模型

本项目无数据库，剧情数据以 JS 对象定义在 `server/story.js`。会话状态为内存 Map。

### 6.1 数据模型定义

```mermaid
erDiagram
    SESSION ||--|| STORY_NODE : "current_node"
    SESSION {
        string id PK
        number actionPoints
        number maxActionPoints
        string currentNodeId
    }
    STORY_NODE ||--o{ CHOICE : "has"
    STORY_NODE {
        string id PK
        string scene
        string speaker
        string avatar
        string text
    }
    CHOICE {
        string label
        number cost
        string next FK
    }
```

### 6.2 数据定义语言（初始剧情数据）

剧情以 JS 模块定义（非 SQL），示例结构见 `server/story.js`：

```javascript
// server/story.js 初始剧情片段
{
  start: {
    id: 'start',
    scene: 'forest_dawn',
    speaker: '???',
    avatar: 'mystery',
    text: '雾气缭绕的森林深处，你缓缓睁开双眼……',
    choices: [
      { label: '检查随身物品', cost: 1, next: 'check_items' },
      { label: '呼喊求救', cost: 2, next: 'shout_help' },
      { label: '保持安静观察四周', cost: 0, next: 'observe' }
    ]
  },
  // ... 更多节点
}
```

## 7. 目录结构

```
db5/
├── client/                  # 前端
│   ├── index.html
│   ├── style.css
│   └── js/
│       ├── main.js          # 游戏入口、主循环、状态协调
│       ├── renderer.js      # Canvas 渲染（场景/对话框/头像/HUD）
│       ├── network.js       # WebSocket 客户端
│       ├── input.js         # 键盘/鼠标输入
│       └── assets.js        # 程序化像素素材绘制
├── server/                  # 后端
│   ├── server.js            # ws 服务器入口
│   ├── stateMachine.js      # 剧情状态机
│   ├── story.js             # 剧情数据定义
│   └── session.js           # 会话与行动点管理
├── shared/
│   └── protocol.js          # 消息协议常量（前后端共享）
└── package.json
```
