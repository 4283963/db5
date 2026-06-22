import { START_NODE_ID } from '../shared/protocol.js';

export const story = {
  [START_NODE_ID]: {
    id: START_NODE_ID,
    scene: 'forest_dawn',
    speaker: '迷途旅人',
    avatar: 'hero',
    text: '浓雾如潮水漫过苔藓，你从湿冷的地面坐起。晨光被雾气稀释成灰白，四周只剩下你自己的呼吸。你不记得自己是谁，舌尖却反复滚动着一个名字——只是想不起来它属于谁。',
    choices: [
      { label: '俯身查看脚边那张褪色地图', cost: 0, next: 'map_clue' },
      { label: '循着远处微弱的火光走去', cost: 1, next: 'campfire' },
      { label: '攀上古松顶端俯瞰整片林子', cost: 2, next: 'treetop_view' }
    ]
  },

  map_clue: {
    id: 'map_clue',
    scene: 'forest_dawn',
    speaker: '旁白',
    avatar: 'narrator',
    text: '地图边缘用褪色的墨水潦草地写着：「勿入雾深处，勿听女巫言。」而地图中心标着三个地点——半掩在雾中的村落、山脚的洞穴、与林深处残破的神社。',
    choices: [
      { label: '动身前往村落', cost: 1, next: 'village_gate' },
      { label: '动身前往山脚洞穴', cost: 1, next: 'cave_mouth' }
    ]
  },

  campfire: {
    id: 'campfire',
    scene: 'forest_dawn',
    speaker: '守火人',
    avatar: 'villager',
    text: '篝火旁裹着斗篷的人抬起眼，火光在他脸上跳动。「又一个迷路的人，」他低声道，「这里的雾会一点一点吃掉你的记忆。趁还来得及，往有光的地方走。」',
    choices: [
      { label: '问他这里究竟发生过什么', cost: 0, next: 'village_gate' },
      { label: '抢过他怀里的火把冲入雾中', cost: 2, next: 'forest_wander' }
    ]
  },

  treetop_view: {
    id: 'treetop_view',
    scene: 'forest_dawn',
    speaker: '???',
    avatar: 'mystery',
    text: '你站在古松顶端，雾海在脚下翻涌如浪。远处可见一座朱漆剥落的神社鸟居，与一片坍塌的石造废墟，两条路都隐没在翻滚的白雾里。',
    choices: [
      { label: '跃向神社鸟居的方向', cost: 1, next: 'shrine_gate' },
      { label: '跃向废墟的方向', cost: 1, next: 'ruins_gate' }
    ]
  },

  village_gate: {
    id: 'village_gate',
    scene: 'village',
    speaker: '村民',
    avatar: 'villager',
    text: '村落空无一人，门扇在风中轻叩作响。唯有尽头一间小屋透出幽绿的光，空气中飘着苦涩的草药味，像是有人早已在那里等你。',
    choices: [
      { label: '推开那间亮着绿光的小屋门', cost: 1, next: 'witch_hut' },
      { label: '越过村落直奔林深处的神社', cost: 1, next: 'shrine_gate' }
    ]
  },

  cave_mouth: {
    id: 'cave_mouth',
    scene: 'cave',
    speaker: '幽声',
    avatar: 'spirit',
    text: '洞穴入口渗出刺骨冷气，深处有微光一明一灭，像有人在招手。一个苍老的声音在洞壁间回荡：「进来吧，孩子……这里有你遗忘的东西。」',
    choices: [
      { label: '深吸一口气，步入幽暗洞道', cost: 1, next: 'cave_deep' },
      { label: '退回雾林另寻出路', cost: 0, next: 'forest_wander' }
    ]
  },

  forest_wander: {
    id: 'forest_wander',
    scene: 'forest_dawn',
    speaker: '旁白',
    avatar: 'narrator',
    text: '你在雾中打转，方向感一点点消散。脚下的苔藓似乎长出了同样的花纹，无论走多久都像回到原地。风里传来极轻的笑声，分不清是嘲讽还是召唤。',
    choices: [
      { label: '咬牙朝笑声的方向继续走', cost: 2, next: 'ENDING_VOID' },
      { label: '停下脚步，闭眼倾听风声', cost: 0, next: 'ENDING_DAWN' }
    ]
  },

  witch_hut: {
    id: 'witch_hut',
    scene: 'village',
    speaker: '女巫',
    avatar: 'witch',
    text: '女巫背对你搅动着冒着绿泡的陶罐。「想找回记忆？」她头也不回，「喝下这碗汤，你会看见真相——代价是再也无法回头。不愿喝，就回村口去吧，反正你迟早还会再来。」',
    choices: [
      { label: '接过陶碗一饮而尽', cost: 1, next: 'ENDING_TRUTH' },
      { label: '拒绝并退回村口', cost: 1, next: 'village_gate' }
    ]
  },

  shrine_gate: {
    id: 'shrine_gate',
    scene: 'shrine',
    speaker: '镜中影',
    avatar: 'spirit',
    text: '鸟居下站着一个半透明的身影，眉眼与你一模一样。它缓缓抬头：「你终于来了。只是……你剩下的力气，还够走到尽头吗？」',
    choices: [
      { label: '伸出手与身影相认', cost: 1, next: 'ENDING_TRUTH' },
      { label: '质问它究竟是何物', cost: 2, next: 'ENDING_VOID' }
    ]
  },

  ruins_gate: {
    id: 'ruins_gate',
    scene: 'ruins',
    speaker: '???',
    avatar: 'mystery',
    text: '废墟中央立着一面石镜，镜中映出的不是你的脸，而是一片永夜的虚空。镜面如水般荡漾，无声地邀请你跨进去。',
    choices: [
      { label: '迈步踏入石镜', cost: 0, next: 'ENDING_VOID' },
      { label: '拾起碎石砸碎石镜', cost: 2, next: 'ENDING_DAWN' }
    ]
  },

  cave_deep: {
    id: 'cave_deep',
    scene: 'cave',
    speaker: '旁白',
    avatar: 'narrator',
    text: '洞穴深处是一座倒悬的祭坛，石钟乳滴下黑色的水。你的火把熄灭了，只剩滴答声与你凌乱的脚步声在洞壁间反复回响。',
    choices: [
      { label: '在黑暗中继续摸索前行', cost: 2, next: 'ENDING_LOST' },
      { label: '循着回声寻找回去的路', cost: 1, next: 'ENDING_DAWN' }
    ]
  },

  ENDING_VOID: {
    id: 'ENDING_VOID',
    scene: 'void',
    speaker: '???',
    avatar: 'mystery',
    text: '雾从四面八方涌入你的口鼻。你成了雾的一部分，永远在这片森林里游荡，等待着下一个醒来的人——就像曾经有人等你一样。',
    ending: '永堕虚空'
  },

  ENDING_DAWN: {
    id: 'ENDING_DAWN',
    scene: 'forest_dawn',
    speaker: '旁白',
    avatar: 'narrator',
    text: '你睁开眼，雾散了，晨光洒在脸上。这只是一场梦——但你摊开手心，那张褪色的地图还在，边缘的墨迹未干。',
    ending: '晨光苏醒'
  },

  ENDING_TRUTH: {
    id: 'ENDING_TRUTH',
    scene: 'shrine',
    speaker: '守护灵',
    avatar: 'spirit',
    text: '你记起了一切：你就是这座神社的守护灵，雾是你千百年的一声叹息，而那个在森林里醒来的旅人……本就是你自己。',
    ending: '真相之镜'
  },

  ENDING_LOST: {
    id: 'ENDING_LOST',
    scene: 'cave',
    speaker: '旁白',
    avatar: 'narrator',
    text: '你的脚步声渐渐消失在石壁深处。没有人记得你来过，连雾也不记得。洞穴重归寂静，只剩黑色水珠，一滴一滴落进永恒。',
    ending: '迷失地底'
  }
};

export function getStoryNode(id) {
  return story[id] ?? null;
}
