// =============================================
// 台灣大富翁 - 核心遊戲引擎 + 棋盤渲染
// =============================================

let G = null; // 全域遊戲狀態

// ── 初始化遊戲 ──────────────────────────────

function initGame(gameData) {
  G = gameData;
  G.chanceCards = shuffleArray([...DEFAULT_CHANCE_CARDS]);
  G.communityCards = shuffleArray([...DEFAULT_COMMUNITY_CARDS]);
  G.chanceIdx = 0;
  G.communityIdx = 0;

  renderBoard();
  renderAllPlayers();
  updateAllPlayerCards();
  setupGameListeners();
  updateTurnUI();

  if (G.config.timed && G.config.timeLimit > 0) {
    startTimer();
  }

  log(`遊戲開始！${currentPlayer().name} 先手。`);
}

// ── 棋盤渲染 ─────────────────────────────────

function renderBoard() {
  const board = document.getElementById('board');
  board.innerHTML = '';

  // 棋盤標題中心
  const center = document.createElement('div');
  center.id = 'board-center';
  center.style.gridRow = '2 / 11';
  center.style.gridColumn = '2 / 11';
  center.innerHTML = `
    <h2>${G.boardTitle || '台灣大富翁'}</h2>
    <div id="dice-area">
      <div id="turn-label">輪到 玩家</div>
      <div class="dice-pair">
        <div class="die" id="die1">?</div>
        <div class="die" id="die2">?</div>
      </div>
      <button class="btn btn-primary" id="roll-btn">🎲 擲骰子</button>
      <button class="btn btn-success hidden" id="end-turn-btn">結束回合 ▶</button>
      <div id="action-log"></div>
    </div>
  `;
  board.appendChild(center);

  // 格子定位映射
  // 格子 0(起點)=右下角, 10(監獄)=左下角, 20(免費停車)=左上角, 30(前往監獄)=右上角
  G.board.forEach(space => {
    const cell = document.createElement('div');
    const { row, col, orientation } = getSpacePosition(space.id);
    cell.className = `cell ${space.type}`;
    cell.dataset.id = space.id;
    cell.style.gridRow = row;
    cell.style.gridColumn = col;
    if (orientation) cell.classList.add(orientation);

    // 顏色條
    let bannerHtml = '';
    if (space.group && GROUP_COLORS[space.group]) {
      bannerHtml = `<div class="cell-banner" style="background:${GROUP_COLORS[space.group]}"></div>`;
    }

    // 格子內容
    const icon = space.icon || (space.type === 'railroad' ? '🚄' : '');
    const price = space.price ? `$${space.price}` : (space.amount ? `-$${space.amount}` : '');

    cell.innerHTML = `
      ${bannerHtml}
      <div class="cell-name">${space.name}</div>
      ${price ? `<div class="cell-price">${price}</div>` : ''}
      ${icon && !space.group ? `<div style="font-size:1.2em">${icon}</div>` : ''}
      <div class="cell-tokens" id="tokens-${space.id}"></div>
    `;

    cell.title = `${space.name}${price ? ' ' + price : ''}`;
    board.appendChild(cell);
  });

  // 掛載骰子按鈕事件（renderBoard 後重新綁定）
  setTimeout(setupGameListeners, 50);
}

// 格子 → Grid 位置 + 旋轉
function getSpacePosition(id) {
  // 底行：0(右下)→10(左下)  行11, 列11→1
  if (id <= 10) return { row: 11, col: 11 - id, orientation: '' };
  // 左列：11(左下上方)→19(左上下方)  列1, 行10→2
  if (id <= 19) return { row: 10 - (id - 11), col: 1, orientation: 'rotate-90' };
  // 頂行：20(左上)→30(右上)  行1, 列1→11
  if (id <= 30) return { row: 1, col: id - 19, orientation: 'rotate-180' };
  // 右列：31(右上下方)→39(右下上方)  列11, 行2→10
  return { row: id - 29, col: 11, orientation: 'rotate-270' };
}

// ── 玩家 Token 渲染 ──────────────────────────

function renderAllPlayers() {
  // 清除所有格子的 token
  document.querySelectorAll('.cell-tokens').forEach(el => el.innerHTML = '');

  G.players.forEach((player, pIdx) => {
    if (player.bankrupt) return;
    const tokenContainer = document.getElementById(`tokens-${player.position}`);
    if (!tokenContainer) return;
    const span = document.createElement('span');
    span.className = 'token' + (pIdx === G.currentPlayerIndex ? ' active-player' : '');
    span.textContent = player.emoji;
    span.id = `token-${pIdx}`;
    tokenContainer.appendChild(span);
  });
}

// ── 玩家卡片 ─────────────────────────────────

function updateAllPlayerCards() {
  const panel = document.getElementById('players-panel');
  panel.innerHTML = '';
  G.players.forEach((player, idx) => {
    const card = document.createElement('div');
    card.className = `player-card${idx === G.currentPlayerIndex ? ' active' : ''}${player.bankrupt ? ' bankrupt' : ''}`;
    card.id = `player-card-${idx}`;

    // 資產列表
    const ownedSpaces = G.board.filter(s => G.ownerships[s.id] === idx);
    const propDotsHtml = ownedSpaces.map(s => {
      const color = (s.group && GROUP_COLORS[s.group]) ? GROUP_COLORS[s.group] : '#999';
      return `<span class="prop-dot" style="background:${color}" title="${s.name}"></span>`;
    }).join('');

    card.innerHTML = `
      <div class="player-card-header">
        <span class="player-card-emoji">${player.emoji}</span>
        <span class="player-card-name">${player.name}${player.inJail ? ' 🔒' : ''}</span>
        <span class="player-card-money">$${player.money.toLocaleString()}</span>
      </div>
      <div class="player-card-props">
        資產: ${propDotsHtml || '無'}
        ${player.jailFreeCards > 0 ? `<br>🃏 免監獄卡 ×${player.jailFreeCards}` : ''}
        ${player.bankrupt ? '<br><b style="color:red">已破產</b>' : ''}
      </div>
    `;
    panel.appendChild(card);
  });
}

// ── 遊戲事件綁定 ─────────────────────────────

function setupGameListeners() {
  const rollBtn = document.getElementById('roll-btn');
  const endBtn  = document.getElementById('end-turn-btn');
  if (rollBtn) rollBtn.onclick = handleRoll;
  if (endBtn)  endBtn.onclick  = endTurn;

  document.getElementById('export-btn')?.addEventListener('click', () => {
    exportProgress({ players: G.players, config: G.config, board: G.board,
      boardTitle: G.boardTitle, ownerships: G.ownerships, currentPlayerIndex: G.currentPlayerIndex,
      turnNumber: G.turnNumber, questions: G.questions });
  });
  document.getElementById('import-btn-top')?.addEventListener('click', () => {
    document.getElementById('import-file-input').click();
  });
  document.getElementById('import-file-input')?.addEventListener('change', async (e) => {
    try {
      const data = await importProgress(e.target.files[0]);
      initGame(data);
    } catch (err) { alert(err.message); }
  });
  document.getElementById('end-game-btn')?.addEventListener('click', () => {
    if (confirm('確定要結束遊戲嗎？')) endGame();
  });
  document.getElementById('reset-game-btn')?.addEventListener('click', () => {
    if (confirm('確定要重置遊戲嗎？所有進度將清除。')) {
      document.getElementById('game-screen').classList.remove('active');
      document.getElementById('setup-screen').classList.add('active');
    }
  });
}

// ── 擲骰 ─────────────────────────────────────

async function handleRoll() {
  if (G.hasRolled) return;
  const player = currentPlayer();
  if (player.bankrupt) { endTurn(); return; }

  G.hasRolled = true;
  document.getElementById('roll-btn').disabled = true;

  // 動畫
  const d1 = document.getElementById('die1');
  const d2 = document.getElementById('die2');
  d1.classList.add('rolling');
  d2.classList.add('rolling');

  await sleep(500);
  d1.classList.remove('rolling');
  d2.classList.remove('rolling');

  const roll1 = randInt(1, 6);
  const roll2 = randInt(1, 6);
  const total = roll1 + roll2;
  const isDoubles = roll1 === roll2;

  d1.textContent = roll1;
  d2.textContent = roll2;

  G.diceValues = [roll1, roll2];

  // 監獄處理
  if (player.inJail) {
    await handleJailTurn(player, isDoubles, total);
    return;
  }

  // 連續雙骰3次進監獄
  if (isDoubles) {
    player.doublesCount = (player.doublesCount || 0) + 1;
    if (player.doublesCount >= 3) {
      log(`${player.emoji} ${player.name} 連續擲出三次雙骰，進監獄！`);
      sendToJail(player);
      showEndTurn();
      return;
    }
  } else {
    player.doublesCount = 0;
  }

  log(`${player.emoji} ${player.name} 擲出 ${roll1}+${roll2}=${total}`);
  await movePlayer(player, total);

  if (isDoubles && !player.inJail) {
    log('雙骰！可再擲一次');
    G.hasRolled = false;
    document.getElementById('roll-btn').disabled = false;
  } else {
    showEndTurn();
  }
}

// ── 移動玩家 ─────────────────────────────────

async function movePlayer(player, steps) {
  const oldPos = player.position;
  const newPos = (oldPos + steps) % 40;

  // 經過起點
  if (newPos < oldPos || (oldPos + steps >= 40)) {
    player.money += G.config.goBonus;
    log(`${player.emoji} 經過起點，收取 $${G.config.goBonus}`);
    updateAllPlayerCards();
  }

  // 動畫：逐格移動
  let pos = oldPos;
  for (let i = 0; i < steps; i++) {
    pos = (pos + 1) % 40;
    player.position = pos;
    renderAllPlayers();
    await sleep(120);
  }

  await sleep(200);
  await landOnSpace(player, G.board[newPos]);
}

// ── 落地處理 ─────────────────────────────────

async function landOnSpace(player, space) {
  log(`${player.emoji} 落在「${space.name}」`);

  switch (space.type) {
    case 'go': break; // 已在移動時處理

    case 'property':
    case 'railroad':
      await handlePropertyLanding(player, space);
      break;

    case 'tax':
      await handleTax(player, space);
      break;

    case 'chance':
      await handleCard(player, 'chance');
      break;

    case 'community':
      await handleCard(player, 'community');
      break;

    case 'go-to-jail':
      log(`${player.emoji} ${player.name} 前往監獄！`);
      sendToJail(player);
      break;

    case 'jail':
      log(`${player.emoji} 只是路過監獄`);
      break;

    case 'free-parking':
      if (G.freeParkingPool > 0) {
        player.money += G.freeParkingPool;
        log(`${player.emoji} 收到停車場累積金 $${G.freeParkingPool}！`);
        G.freeParkingPool = 0;
      } else {
        log(`${player.emoji} 免費停車，休息一下`);
      }
      break;
  }

  updateAllPlayerCards();
  checkBankruptcy();
}

// ── 地產處理 ─────────────────────────────────

async function handlePropertyLanding(player, space) {
  const owner = G.ownerships[space.id];

  if (owner === undefined) {
    // 無人擁有 → 詢問購買
    await showBuyDialog(player, space);
  } else if (owner === player.id) {
    log(`${player.emoji} 這是自己的地，不用付租金`);
  } else {
    // 付租金
    const ownerPlayer = G.players[owner];
    const rent = calcRent(space, owner);
    const paid = Math.min(rent, player.money);
    player.money -= paid;
    ownerPlayer.money += paid;
    log(`${player.emoji} 付給 ${ownerPlayer.emoji} ${ownerPlayer.name} 租金 $${paid}`);
    updateAllPlayerCards();
    await showInfoDialog(`付租金`, `${player.name} 付給 ${ownerPlayer.name} 租金 $${paid}`, 1500);
  }
}

function calcRent(space, ownerId) {
  if (space.type === 'railroad') {
    const railroadsOwned = G.board.filter(s => s.type === 'railroad' && G.ownerships[s.id] === ownerId).length;
    return RAILROAD_RENTS[railroadsOwned] || 250;
  }
  // 地產：若擁有同色所有地產，租金 ×2
  const sameGroup = G.board.filter(s => s.group === space.group && s.type === 'property');
  const ownsAll = sameGroup.every(s => G.ownerships[s.id] === ownerId);
  return ownsAll ? (space.rent || 100) * 2 : (space.rent || 100);
}

// 購買對話框
function showBuyDialog(player, space) {
  return new Promise(resolve => {
    if (player.money < space.price) {
      log(`${player.emoji} 資金不足，無法購買「${space.name}」`);
      resolve();
      return;
    }
    const modal = document.getElementById('buy-modal');
    document.getElementById('buy-modal-title').textContent = space.name;
    document.getElementById('buy-modal-price').textContent = `價格：$${space.price}`;
    document.getElementById('buy-modal-desc').textContent =
      `租金：$${space.rent || RAILROAD_RENTS[1]}　餘額：$${player.money}`;

    document.getElementById('buy-modal-overlay-wrap').classList.remove('hidden');

    document.getElementById('buy-confirm-btn').onclick = () => {
      player.money -= space.price;
      G.ownerships[space.id] = player.id;
      log(`${player.emoji} 購買「${space.name}」 -$${space.price}`);
      updateAllPlayerCards();
      // 更新格子顯示
      const cell = document.querySelector(`.cell[data-id="${space.id}"]`);
      if (cell) {
        const dot = document.createElement('div');
        dot.className = 'owner-dot';
        dot.style.background = `hsl(${player.id * 90}, 70%, 50%)`;
        cell.appendChild(dot);
      }
      document.getElementById('buy-modal-overlay-wrap').classList.add('hidden');
      resolve();
    };

    document.getElementById('buy-cancel-btn').onclick = () => {
      log(`${player.emoji} 放棄購買「${space.name}」`);
      document.getElementById('buy-modal-overlay-wrap').classList.add('hidden');
      resolve();
    };
  });
}

// ── 稅金 ─────────────────────────────────────

async function handleTax(player, space) {
  const amount = Math.min(space.amount, player.money);
  player.money -= amount;
  G.freeParkingPool += amount; // 稅金進停車場池
  log(`${player.emoji} 繳稅 $${amount}`);
  await showInfoDialog('繳稅', `${player.name} 繳納 $${amount}`, 1200);
}

// ── 機會/命運卡 ──────────────────────────────

async function handleCard(player, cardType) {
  let card;
  // 優先使用題庫
  if (G.questions && G.questions.length > 0) {
    card = null; // 走題庫流程
    await showQuestionDialog(player, cardType);
    return;
  }

  // 使用預設卡牌
  if (cardType === 'chance') {
    card = G.chanceCards[G.chanceIdx % G.chanceCards.length];
    G.chanceIdx++;
  } else {
    card = G.communityCards[G.communityIdx % G.communityCards.length];
    G.communityIdx++;
  }

  await applyCardEffect(player, card);
}

async function applyCardEffect(player, card) {
  await showInfoDialog(
    card.text,
    applyEffectAndDescribe(player, card.effect),
    2000
  );
}

function applyEffectAndDescribe(player, effect) {
  switch (effect.type) {
    case 'money':
      player.money += effect.amount;
      return effect.amount >= 0 ? `收取 $${effect.amount}` : `支付 $${Math.abs(effect.amount)}`;

    case 'moveTo':
      if (effect.collect && effect.target <= player.position) {
        player.money += G.config.goBonus;
      }
      player.position = effect.target;
      renderAllPlayers();
      setTimeout(() => landOnSpace(player, G.board[effect.target]), 300);
      return `移動到 ${G.board[effect.target].name}`;

    case 'move':
      const steps = effect.steps;
      const newPos = ((player.position + steps) % 40 + 40) % 40;
      player.position = newPos;
      renderAllPlayers();
      setTimeout(() => landOnSpace(player, G.board[newPos]), 300);
      return `${steps > 0 ? '前進' : '後退'} ${Math.abs(steps)} 格`;

    case 'goToJail':
      sendToJail(player);
      return '前往監獄！';

    case 'jailFree':
      player.jailFreeCards = (player.jailFreeCards || 0) + 1;
      return '獲得免出監獄卡';

    case 'collectFromAll':
      let total = 0;
      G.players.forEach(p => {
        if (p.id !== player.id && !p.bankrupt) {
          const pay = Math.min(effect.amount, p.money);
          p.money -= pay;
          total += pay;
        }
      });
      player.money += total;
      return `向每位玩家收取 $${effect.amount}，共 $${total}`;

    default:
      return '';
  }
}

// ── 題庫問答 ─────────────────────────────────

function showQuestionDialog(player, cardType) {
  return new Promise(resolve => {
    const questions = G.questions;
    const q = questions[Math.floor(Math.random() * questions.length)];

    const overlay = document.getElementById('question-modal-overlay');
    document.getElementById('q-modal-title').textContent = cardType === 'chance' ? '🎯 機會題目' : '📦 命運題目';
    document.getElementById('q-text').textContent = q.question;

    const optContainer = document.getElementById('q-options');
    optContainer.innerHTML = '';
    const labels = ['A', 'B', 'C', 'D'];

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'answer-btn';
      btn.textContent = `${labels[idx]}. ${opt}`;
      btn.addEventListener('click', () => {
        // 禁用所有選項
        optContainer.querySelectorAll('.answer-btn').forEach(b => b.disabled = true);
        const isCorrect = idx === q.answer;

        btn.classList.add(isCorrect ? 'correct' : 'wrong');
        // 顯示正確答案
        if (!isCorrect) {
          optContainer.querySelectorAll('.answer-btn')[q.answer].classList.add('correct');
        }

        // 顯示結果
        const resultBanner = document.getElementById('q-result');
        const effectStr = isCorrect ? q.correct_effect : q.wrong_effect;
        resultBanner.className = `result-banner ${isCorrect ? 'correct' : 'wrong'}`;
        resultBanner.textContent = isCorrect ? `✓ 正確！${effectStr}` : `✗ 答錯！${effectStr}`;
        resultBanner.classList.remove('hidden');

        // 套用效果
        applyTextEffect(player, effectStr);
        updateAllPlayerCards();

        // 關閉按鈕
        document.getElementById('q-close-btn').classList.remove('hidden');
      });
      optContainer.appendChild(btn);
    });

    document.getElementById('q-result').classList.add('hidden');
    document.getElementById('q-close-btn').classList.add('hidden');
    document.getElementById('q-close-btn').onclick = () => {
      overlay.classList.add('hidden');
      resolve();
    };

    overlay.classList.remove('hidden');
  });
}

// 解析文字效果（"+1000", "-500", "前進3格", "去監獄"）
function applyTextEffect(player, effectStr) {
  if (!effectStr) return;
  const str = String(effectStr).trim();
  if (str.startsWith('+')) {
    const amount = parseInt(str.slice(1)) || 0;
    player.money += amount;
    log(`${player.emoji} 答對！獲得 $${amount}`);
  } else if (str.startsWith('-')) {
    const amount = parseInt(str.slice(1)) || 0;
    player.money -= Math.min(amount, player.money);
    log(`${player.emoji} 答錯！支付 $${amount}`);
  } else if (str.includes('監獄') || str.includes('jail')) {
    sendToJail(player);
    log(`${player.emoji} 前往監獄！`);
  } else if (str.includes('前進')) {
    const n = parseInt(str.match(/\d+/)?.[0]) || 1;
    player.position = (player.position + n) % 40;
    renderAllPlayers();
    log(`${player.emoji} 前進 ${n} 格`);
  } else if (str.includes('後退')) {
    const n = parseInt(str.match(/\d+/)?.[0]) || 1;
    player.position = ((player.position - n) % 40 + 40) % 40;
    renderAllPlayers();
    log(`${player.emoji} 後退 ${n} 格`);
  }
}

// ── 監獄 ─────────────────────────────────────

function sendToJail(player) {
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  player.doublesCount = 0;
  renderAllPlayers();
}

async function handleJailTurn(player, isDoubles, total) {
  if (player.jailFreeCards > 0) {
    player.jailFreeCards--;
    player.inJail = false;
    player.jailTurns = 0;
    log(`${player.emoji} 使用免出監獄卡，獲釋！`);
    await movePlayer(player, total);
    showEndTurn();
    return;
  }

  if (isDoubles) {
    player.inJail = false;
    player.jailTurns = 0;
    log(`${player.emoji} 雙骰獲釋！前進 ${total} 格`);
    await movePlayer(player, total);
  } else {
    player.jailTurns++;
    if (player.jailTurns >= 3) {
      // 服刑3回合，付罰金出獄
      const fine = 500;
      player.money -= Math.min(fine, player.money);
      player.inJail = false;
      player.jailTurns = 0;
      log(`${player.emoji} 服滿3回合，支付 $${fine} 出獄，前進 ${total} 格`);
      await movePlayer(player, total);
    } else {
      log(`${player.emoji} 在監獄中（第${player.jailTurns}回合），可付 $500 或擲雙骰出獄`);
    }
  }

  updateAllPlayerCards();
  checkBankruptcy();
  showEndTurn();
}

// ── 回合流程 ─────────────────────────────────

function showEndTurn() {
  document.getElementById('roll-btn').classList.add('hidden');
  const endBtn = document.getElementById('end-turn-btn');
  endBtn.classList.remove('hidden');
}

function endTurn() {
  // 找下一個沒破產的玩家
  let next = (G.currentPlayerIndex + 1) % G.players.length;
  let tries = 0;
  while (G.players[next].bankrupt && tries < G.players.length) {
    next = (next + 1) % G.players.length;
    tries++;
  }

  // 全破產？
  const alive = G.players.filter(p => !p.bankrupt);
  if (alive.length <= 1) { endGame(); return; }

  G.currentPlayerIndex = next;
  G.hasRolled = false;
  G.turnNumber++;

  document.getElementById('roll-btn').classList.remove('hidden');
  document.getElementById('roll-btn').disabled = false;
  document.getElementById('end-turn-btn').classList.add('hidden');

  updateTurnUI();
  updateAllPlayerCards();
}

function updateTurnUI() {
  const player = currentPlayer();
  const label = document.getElementById('turn-label');
  if (label) label.textContent = `輪到 ${player.emoji} ${player.name}`;
  document.getElementById('game-title').textContent = G.boardTitle || '台灣大富翁';
}

// ── 破產檢測 ─────────────────────────────────

function checkBankruptcy() {
  G.players.forEach(player => {
    if (!player.bankrupt && player.money <= 0) {
      player.bankrupt = true;
      player.money = 0;
      // 釋放其地產
      Object.keys(G.ownerships).forEach(id => {
        if (G.ownerships[id] === player.id) delete G.ownerships[id];
      });
      log(`💥 ${player.emoji} ${player.name} 已破產，退出遊戲`);

      // 更新格子顯示
      document.querySelectorAll('.owner-dot').forEach(dot => {
        // 移除破產玩家的所有地標點
      });
    }
  });
}

// ── 計時器 ───────────────────────────────────

let timerInterval = null;
let timerSecondsLeft = 0;

function startTimer() {
  timerSecondsLeft = G.config.timeLimit * 60;
  const wrap = document.getElementById('timer-bar-wrap');
  if (wrap) wrap.classList.remove('hidden');
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    timerSecondsLeft--;
    updateTimerDisplay();
    if (timerSecondsLeft <= 0) {
      clearInterval(timerInterval);
      endGame();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const m = Math.floor(timerSecondsLeft / 60).toString().padStart(2, '0');
  const s = (timerSecondsLeft % 60).toString().padStart(2, '0');
  const el = document.getElementById('timer-display');
  if (el) el.textContent = `⏱ ${m}:${s}`;

  const total = G.config.timeLimit * 60;
  const bar = document.getElementById('timer-bar');
  if (bar && total > 0) bar.style.width = `${(timerSecondsLeft / total * 100)}%`;
}

// ── 結束遊戲 ─────────────────────────────────

function endGame() {
  if (timerInterval) clearInterval(timerInterval);
  G.gameOver = true;

  // 計算總資產（現金 + 地產價值）
  const ranked = G.players.map(p => {
    const propValue = G.board
      .filter(s => G.ownerships[s.id] === p.id)
      .reduce((sum, s) => sum + (s.price || 0) * 0.5, 0);
    return { ...p, totalAssets: p.money + propValue };
  }).sort((a, b) => b.totalAssets - a.totalAssets);

  const winner = ranked[0];

  document.getElementById('winner-emoji').textContent = winner.emoji;
  document.getElementById('winner-name').textContent = winner.name;
  document.getElementById('winner-money').textContent = `總資產 $${winner.totalAssets.toLocaleString()}`;

  const list = document.getElementById('gameover-rankings');
  list.innerHTML = ranked.map((p, i) =>
    `<li><span>${i+1}. ${p.emoji} ${p.name}</span><span>$${p.totalAssets.toLocaleString()}</span></li>`
  ).join('');

  document.getElementById('gameover-overlay').classList.remove('hidden');
}

// ── 輔助工具 ─────────────────────────────────

function currentPlayer() {
  return G.players[G.currentPlayerIndex];
}

function log(msg) {
  const el = document.getElementById('action-log');
  if (el) el.textContent = msg;
  console.log('[Game]', msg);
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function showInfoDialog(title, desc, autoCloseMs) {
  return new Promise(resolve => {
    document.getElementById('info-modal-title').textContent = title;
    document.getElementById('info-modal-desc').textContent = desc;
    document.getElementById('info-modal-overlay').classList.remove('hidden');
    const close = () => {
      document.getElementById('info-modal-overlay').classList.add('hidden');
      resolve();
    };
    document.getElementById('info-modal-close').onclick = close;
    if (autoCloseMs) setTimeout(close, autoCloseMs);
  });
}
