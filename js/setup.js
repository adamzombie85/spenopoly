// =============================================
// 台灣大富翁 - 設定頁面邏輯
// =============================================

let setupState = {
  playerCount: 2,
  players: [],
  questions: [],
  questionsSource: '',
  boardOverride: null,
  geminiApiKey: localStorage.getItem('gemini_api_key') || '',
};

// ── 初始化 ──────────────────────────────────

function initSetup() {
  setupState.playerCount = 2;
  renderPlayerRows(2);
  document.getElementById('player-count').addEventListener('change', (e) => {
    setupState.playerCount = parseInt(e.target.value);
    renderPlayerRows(setupState.playerCount);
  });

  // 題庫相關
  document.getElementById('upload-xlsx-btn').addEventListener('click', () => {
    document.getElementById('xlsx-file-input').click();
  });
  document.getElementById('xlsx-file-input').addEventListener('change', handleXLSXUpload);
  document.getElementById('download-template-btn').addEventListener('click', downloadXLSXTemplate);

  // 遊戲按鈕
  document.getElementById('start-game-btn').addEventListener('click', startGame);
  document.getElementById('rules-btn').addEventListener('click', showRules);

  // AI 設計區
  document.getElementById('ai-zone-btn').addEventListener('click', () => {
    const keyInput = document.getElementById('ai-api-key');
    if (keyInput) keyInput.value = setupState.geminiApiKey;
    document.getElementById('ai-modal-overlay').classList.remove('hidden');
  });
  document.getElementById('ai-cancel-btn').addEventListener('click', () => {
    document.getElementById('ai-modal-overlay').classList.add('hidden');
  });

  // AI tabs
  document.querySelectorAll('.ai-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ai-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.ai-tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.panel).classList.add('active');
    });
  });

  // AI actions
  document.getElementById('ai-gen-board-btn').addEventListener('click', handleAIGenBoard);
  document.getElementById('ai-gen-questions-btn').addEventListener('click', handleAIGenQuestions);

  // API key save
  document.getElementById('ai-api-key')?.addEventListener('change', (e) => {
    setupState.geminiApiKey = e.target.value.trim();
    localStorage.setItem('gemini_api_key', setupState.geminiApiKey);
  });

  // Google Sheets
  document.getElementById('load-sheets-btn')?.addEventListener('click', handleLoadSheets);

  // Rules modal close
  document.getElementById('rules-close-btn').addEventListener('click', () => {
    document.getElementById('rules-modal-overlay').classList.add('hidden');
  });
}

// ── 玩家行 ──────────────────────────────────

function renderPlayerRows(count) {
  const container = document.getElementById('players-config');
  const existing = setupState.players;

  setupState.players = [];
  container.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const prev = existing[i] || {};
    const name  = prev.name  || `玩家 ${i + 1}`;
    const emoji = prev.emoji || EMOJIS[i] || '🐶';

    setupState.players.push({ name, emoji });

    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `
      <input type="text" class="player-name" data-idx="${i}" value="${name}" maxlength="10" placeholder="玩家 ${i+1}">
      <button class="emoji-btn" data-idx="${i}" title="選擇頭像">${emoji}</button>
    `;
    container.appendChild(row);
  }

  // Name change
  container.querySelectorAll('.player-name').forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      setupState.players[idx].name = e.target.value || `玩家 ${idx+1}`;
    });
  });

  // Emoji picker
  container.querySelectorAll('.emoji-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.idx);
      openEmojiPicker(btn, idx);
    });
  });
}

// Emoji picker
let currentEmojiPicker = null;
function openEmojiPicker(triggerBtn, playerIdx) {
  closeEmojiPicker();
  const picker = document.createElement('div');
  picker.className = 'emoji-picker';
  EMOJIS.forEach(em => {
    const span = document.createElement('span');
    span.textContent = em;
    span.addEventListener('click', () => {
      setupState.players[playerIdx].emoji = em;
      triggerBtn.textContent = em;
      closeEmojiPicker();
    });
    picker.appendChild(span);
  });
  triggerBtn.style.position = 'relative';
  triggerBtn.appendChild(picker);
  currentEmojiPicker = picker;
  setTimeout(() => document.addEventListener('click', closeEmojiPicker, { once: true }), 0);
}

function closeEmojiPicker() {
  if (currentEmojiPicker) {
    currentEmojiPicker.remove();
    currentEmojiPicker = null;
  }
}

// ── 題庫 ────────────────────────────────────

async function handleXLSXUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const label = document.getElementById('xlsx-label');
  label.textContent = '讀取中...';
  try {
    const questions = await parseQuestionsXLSX(file);
    if (questions.length === 0) throw new Error('找不到有效題目，請確認格式');
    setupState.questions = questions;
    setupState.questionsSource = 'xlsx:' + file.name;
    label.textContent = `✓ 已載入 ${questions.length} 題（${file.name}）`;
    label.closest('.file-area').classList.add('has-file');
  } catch (err) {
    label.textContent = '⚠ ' + err.message;
    label.closest('.file-area').classList.remove('has-file');
  }
}

async function handleLoadSheets() {
  const url = document.getElementById('sheets-url').value.trim();
  if (!url) return;
  // 支援完整 URL 或 Sheet ID
  const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
  const sheetId = match ? match[1] : url;
  const btn = document.getElementById('load-sheets-btn');
  btn.classList.add('loading');
  btn.disabled = true;
  try {
    const questions = await loadQuestionsFromSheets(sheetId);
    if (questions.length === 0) throw new Error('找不到有效題目');
    setupState.questions = questions;
    setupState.questionsSource = 'sheets:' + sheetId;
    document.getElementById('sheets-status').textContent = `✓ 已載入 ${questions.length} 題`;
    document.getElementById('sheets-status').style.color = 'var(--success)';
  } catch (err) {
    document.getElementById('sheets-status').textContent = '⚠ ' + err.message;
    document.getElementById('sheets-status').style.color = 'var(--danger)';
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ── AI 功能 ──────────────────────────────────

async function handleAIGenBoard() {
  const apiKey = document.getElementById('ai-api-key').value.trim();
  const theme  = document.getElementById('ai-board-theme').value.trim();
  if (!apiKey) { alert('請輸入 Gemini API Key'); return; }
  if (!theme)  { alert('請輸入遊戲地圖主題'); return; }

  localStorage.setItem('gemini_api_key', apiKey);
  setupState.geminiApiKey = apiKey;

  const btn = document.getElementById('ai-gen-board-btn');
  btn.classList.add('loading');
  btn.disabled = true;
  document.getElementById('ai-board-result').textContent = '生成中，請稍候...';

  try {
    const result = await generateBoardFromAI(apiKey, theme);
    // 合併角落格子（保留）+ AI 生成的非角落格子
    const corners = DEFAULT_BOARD.filter(s => [0,10,20,30].includes(s.id));
    const aiSpaces = result.spaces || [];

    // 建立完整 40 格棋盤
    const newBoard = [...DEFAULT_BOARD];
    aiSpaces.forEach(space => {
      if (!space.id || [0,10,20,30].includes(space.id)) return;
      const idx = newBoard.findIndex(s => s.id === space.id);
      if (idx >= 0) newBoard[idx] = { ...newBoard[idx], ...space };
    });

    setupState.boardOverride = newBoard;
    setupState.boardTitle = result.title || theme + '大富翁';

    document.getElementById('ai-board-result').textContent = `✓ 已生成「${result.title || theme}」棋盤！共 ${aiSpaces.length} 個格子更新。`;
    document.getElementById('ai-board-result').style.color = 'var(--success)';
  } catch (err) {
    document.getElementById('ai-board-result').textContent = '⚠ ' + err.message;
    document.getElementById('ai-board-result').style.color = 'var(--danger)';
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

async function handleAIGenQuestions() {
  const apiKey = document.getElementById('ai-api-key').value.trim();
  const topic  = document.getElementById('ai-q-topic').value.trim();
  const count  = parseInt(document.getElementById('ai-q-count').value) || 10;
  const tags   = document.getElementById('ai-q-tags').value.trim();
  if (!apiKey) { alert('請輸入 Gemini API Key'); return; }
  if (!topic)  { alert('請輸入題庫主題'); return; }

  localStorage.setItem('gemini_api_key', apiKey);
  setupState.geminiApiKey = apiKey;

  const btn = document.getElementById('ai-gen-questions-btn');
  btn.classList.add('loading');
  btn.disabled = true;
  document.getElementById('ai-q-result').textContent = '生成中，請稍候...';

  try {
    const questions = await generateQuestionsFromAI(apiKey, topic, count, tags);
    setupState.questions = questions;
    setupState.questionsSource = 'ai:' + topic;
    document.getElementById('ai-q-result').textContent = `✓ 已生成 ${questions.length} 題！`;
    document.getElementById('ai-q-result').style.color = 'var(--success)';
  } catch (err) {
    document.getElementById('ai-q-result').textContent = '⚠ ' + err.message;
    document.getElementById('ai-q-result').style.color = 'var(--danger)';
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ── 開始遊戲 ─────────────────────────────────

function startGame() {
  // 驗證玩家名稱
  setupState.players.forEach((p, i) => {
    if (!p.name.trim()) p.name = `玩家 ${i+1}`;
  });

  const config = {
    startingMoney: parseInt(document.getElementById('starting-money').value) || 15000,
    timed: document.getElementById('game-timed').value !== '0',
    timeLimit: parseInt(document.getElementById('game-timed').value) || 0,
    goBonus: 2000,
  };

  // 儲存到 localStorage
  const gameData = {
    players: setupState.players.map((p, i) => ({
      id: i,
      name: p.name,
      emoji: p.emoji,
      money: config.startingMoney,
      position: 0,
      inJail: false,
      jailTurns: 0,
      properties: [],
      bankrupt: false,
      doublesCount: 0,
      jailFreeCards: 0,
    })),
    config,
    board: setupState.boardOverride || DEFAULT_BOARD,
    boardTitle: setupState.boardTitle || '台灣大富翁',
    questions: setupState.questions,
    questionsSource: setupState.questionsSource,
    currentPlayerIndex: 0,
    phase: 'roll',
    hasRolled: false,
    ownerships: {},
    freeParkingPool: 0,
    turnNumber: 1,
    gameOver: false,
    geminiApiKey: setupState.geminiApiKey,
  };

  localStorage.setItem('monopoly_game', JSON.stringify(gameData));

  // 切換畫面
  document.getElementById('setup-screen').classList.remove('active');
  document.getElementById('game-screen').classList.add('active');

  // 初始化遊戲
  initGame(gameData);
}

// ── 玩法說明 ─────────────────────────────────

function showRules() {
  document.getElementById('rules-modal-overlay').classList.remove('hidden');
}
