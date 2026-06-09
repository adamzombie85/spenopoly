// =============================================
// 台灣大富翁 - 棋盤資料與預設設定
// =============================================

const EMOJIS = ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐸','🐙','🦋','🐢','🦄','🐲','🎃','👾','🤖'];

const GROUP_COLORS = {
  'brown':     '#8B4513',
  'light-blue':'#87CEEB',
  'pink':      '#FF69B4',
  'orange':    '#FFA500',
  'red':       '#FF4444',
  'yellow':    '#FFD700',
  'green':     '#228B22',
  'dark-blue': '#00008B',
  'railroad':  '#333333',
};

// 40個格子，順序：0=起點(右下)→10=監獄(左下)→20=免費停車(左上)→30=前往監獄(右上)→39=台北101(右下上方)
const DEFAULT_BOARD = [
  { id:  0, name: '起點',      type: 'go',          icon: '▶',  description: '經過起點收取 $2000' },
  { id:  1, name: '屏東大街',  type: 'property',    price: 600,  group: 'brown',      rent: 60  },
  { id:  2, name: '機會',      type: 'chance',       icon: '?',  description: '抽一張機會卡' },
  { id:  3, name: '旗山公園',  type: 'property',    price: 600,  group: 'brown',      rent: 60  },
  { id:  4, name: '所得稅',    type: 'tax',          amount: 200, icon: '💸', description: '繳納所得稅 $200' },
  { id:  5, name: '高雄左營站', type: 'railroad',   price: 1000, group: 'railroad'                },
  { id:  6, name: '安平古堡',  type: 'property',    price: 800,  group: 'light-blue', rent: 80  },
  { id:  7, name: '命運',      type: 'community',    icon: '📦', description: '抽一張命運卡' },
  { id:  8, name: '赤崁樓',    type: 'property',    price: 800,  group: 'light-blue', rent: 80  },
  { id:  9, name: '七股濕地',  type: 'property',    price: 1000, group: 'light-blue', rent: 100 },
  { id: 10, name: '監獄',      type: 'jail',         icon: '🔒', description: '路過監獄/在此服刑' },
  { id: 11, name: '日月潭',    type: 'property',    price: 1400, group: 'pink',       rent: 140 },
  { id: 12, name: '台鐵',      type: 'railroad',    price: 1000, group: 'railroad'               },
  { id: 13, name: '溪頭農場',  type: 'property',    price: 1200, group: 'pink',       rent: 120 },
  { id: 14, name: '埔里夜市',  type: 'property',    price: 1400, group: 'pink',       rent: 140 },
  { id: 15, name: '高鐵台中站', type: 'railroad',   price: 1000, group: 'railroad'               },
  { id: 16, name: '大溪老街',  type: 'property',    price: 1400, group: 'orange',     rent: 140 },
  { id: 17, name: '命運',      type: 'community',    icon: '📦', description: '抽一張命運卡' },
  { id: 18, name: '石門水庫',  type: 'property',    price: 1800, group: 'orange',     rent: 180 },
  { id: 19, name: '小人國',    type: 'property',    price: 2000, group: 'orange',     rent: 200 },
  { id: 20, name: '免費停車',  type: 'free-parking', icon: '🅿️', description: '休息一下，免費停車' },
  { id: 21, name: '故宮博物院', type: 'property',   price: 2200, group: 'red',        rent: 220 },
  { id: 22, name: '機會',      type: 'chance',       icon: '?',  description: '抽一張機會卡' },
  { id: 23, name: '中正紀念堂', type: 'property',   price: 2400, group: 'red',        rent: 240 },
  { id: 24, name: '士林夜市',  type: 'property',    price: 2000, group: 'red',        rent: 200 },
  { id: 25, name: '高鐵台北站', type: 'railroad',   price: 1000, group: 'railroad'               },
  { id: 26, name: '淡水老街',  type: 'property',    price: 2600, group: 'yellow',     rent: 260 },
  { id: 27, name: '九份',      type: 'property',    price: 1500, group: 'yellow',     rent: 150 },
  { id: 28, name: '長濱海岸',  type: 'property',    price: 2800, group: 'yellow',     rent: 280 },
  { id: 29, name: '野柳女王頭', type: 'property',   price: 2800, group: 'yellow',     rent: 280 },
  { id: 30, name: '前往監獄',  type: 'go-to-jail',   icon: '👮', description: '直接前往監獄服刑' },
  { id: 31, name: '太魯閣',    type: 'property',    price: 3000, group: 'green',      rent: 300 },
  { id: 32, name: '清水斷崖',  type: 'property',    price: 3000, group: 'green',      rent: 300 },
  { id: 33, name: '命運',      type: 'community',    icon: '📦', description: '抽一張命運卡' },
  { id: 34, name: '七星潭',    type: 'property',    price: 3200, group: 'green',      rent: 320 },
  { id: 35, name: '花蓮車站',  type: 'railroad',    price: 1000, group: 'railroad'               },
  { id: 36, name: '機會',      type: 'chance',       icon: '?',  description: '抽一張機會卡' },
  { id: 37, name: '澎湖',      type: 'property',    price: 3500, group: 'dark-blue',  rent: 350 },
  { id: 38, name: '稅金',      type: 'tax',          amount: 100, icon: '💸', description: '繳稅 $100' },
  { id: 39, name: '台北101',   type: 'property',    price: 4000, group: 'dark-blue',  rent: 400 },
];

// 預設機會卡（無題庫時使用）
const DEFAULT_CHANCE_CARDS = [
  { text: '前進到起點，收取 $2000', effect: { type: 'moveTo', target: 0, collect: true } },
  { text: '前往監獄！', effect: { type: 'goToJail' } },
  { text: '銀行付你股利 $500', effect: { type: 'money', amount: 500 } },
  { text: '繳納稅款 $300', effect: { type: 'money', amount: -300 } },
  { text: '前進3格', effect: { type: 'move', steps: 3 } },
  { text: '後退2格', effect: { type: 'move', steps: -2 } },
  { text: '免出監獄卡（保留備用）', effect: { type: 'jailFree' } },
  { text: '你被選為最佳玩家，收取 $1000', effect: { type: 'money', amount: 1000 } },
  { text: '修繕費：每棟房子繳 $400', effect: { type: 'money', amount: -400 } },
  { text: '旅遊退稅，收取 $800', effect: { type: 'money', amount: 800 } },
];

// 預設命運卡
const DEFAULT_COMMUNITY_CARDS = [
  { text: '銀行錯誤！對你有利，收取 $2000', effect: { type: 'money', amount: 2000 } },
  { text: '繳納醫療費 $500', effect: { type: 'money', amount: -500 } },
  { text: '所得稅退還，收取 $1000', effect: { type: 'money', amount: 1000 } },
  { text: '生日快樂！每位玩家付你 $200', effect: { type: 'collectFromAll', amount: 200 } },
  { text: '繳納學費 $600', effect: { type: 'money', amount: -600 } },
  { text: '你中獎了！收取 $1500', effect: { type: 'money', amount: 1500 } },
  { text: '前往起點', effect: { type: 'moveTo', target: 0, collect: true } },
  { text: '免出監獄卡（保留備用）', effect: { type: 'jailFree' } },
  { text: '社區服務捐款 $400', effect: { type: 'money', amount: -400 } },
  { text: '繼承遺產 $2000', effect: { type: 'money', amount: 2000 } },
];

// 鐵路租金（依擁有數）
const RAILROAD_RENTS = [0, 250, 500, 750, 1000];

// 初始遊戲設定
const DEFAULT_SETTINGS = {
  playerCount: 2,
  startingMoney: 15000,
  goBonus: 2000,
  timed: false,
  timeLimit: 0, // minutes, 0 = no limit
  enableQuestions: true,
  correctReward: 1000,
  wrongPenalty: 500,
};
