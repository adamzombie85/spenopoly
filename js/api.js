// =============================================
// 台灣大富翁 - 外部 API 整合
// Gemini API / Google Sheets / 進度匯出入
// =============================================

// ── Gemini API ──────────────────────────────

async function callGemini(apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.9, maxOutputTokens: 2048 }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Gemini API 錯誤 ${res.status}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// 生成棋盤地圖（AI Map Design）
async function generateBoardFromAI(apiKey, theme) {
  const prompt = `
你是一個台灣大富翁遊戲設計師。請根據主題「${theme}」設計一個大富翁棋盤。

請輸出 JSON 格式，包含 36 個地點格子（不含4個角落格）的資料。
格子類型：property（地產）、railroad（交通）、chance（機會）、community（命運）、tax（稅金）

輸出格式（只輸出 JSON，不要其他文字）：
{
  "title": "棋盤名稱",
  "spaces": [
    {"id": 1, "name": "地名", "type": "property", "price": 600, "group": "brown", "rent": 60},
    ...
  ]
}

顏色組別(group)請從以下選擇：brown, light-blue, pink, orange, red, yellow, green, dark-blue
每組顏色應有 2-3 個地產
交通(railroad)格子請有 4 個
機會(chance)格子請有 3 個
命運(community)格子請有 3 個
稅金(tax)格子請有 2 個（amount 欄位設定稅額，如 200）
共 36 格（id 1-9, 11-19, 21-29, 31-39，跳過 0,10,20,30 這四個角落）
`;

  const text = await callGemini(apiKey, prompt);
  // 嘗試解析 JSON
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI 回應格式有誤，請重試');
  return JSON.parse(match[0]);
}

// 生成題庫（AI Question Generation）
async function generateQuestionsFromAI(apiKey, topic, count, tags) {
  const prompt = `
請為大富翁遊戲生成 ${count} 道關於「${topic}」的選擇題。
${tags ? `標籤/重點：${tags}` : ''}

每題格式如下（只輸出 JSON 陣列，不要其他文字）：
[
  {
    "question": "題目文字",
    "options": ["選項A", "選項B", "選項C", "選項D"],
    "answer": 0,
    "correct_effect": "+1000",
    "wrong_effect": "-500"
  }
]

answer 為正確答案的 index（0=A, 1=B, 2=C, 3=D）
correct_effect 格式："+金額" 或 "前進N格"
wrong_effect 格式："-金額" 或 "去監獄"
請確保題目適合國中生或高中生，難易度適中。
`;

  const text = await callGemini(apiKey, prompt);
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('AI 回應格式有誤，請重試');
  return JSON.parse(match[0]);
}

// ── Google Sheets CSV ────────────────────────

// 從公開 Google Sheet 讀取題庫
// Sheet 格式：題目 | 選項A | 選項B | 選項C | 選項D | 正確答案(0-3或A-D) | 答對效果 | 答錯效果
async function loadQuestionsFromSheets(sheetId) {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=0`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('無法讀取 Google Sheets，請確認試算表為公開狀態');
  const csv = await res.text();
  return parseQuestionsCSV(csv);
}

function parseQuestionsCSV(csv) {
  const lines = csv.trim().split('\n').slice(1); // 跳過標題行
  return lines.map(line => {
    const cols = parseCSVLine(line);
    if (!cols[0]) return null;
    // 正確答案欄位支援 0-3 或 A-D
    let answer = parseInt(cols[5]) || 0;
    if (isNaN(answer)) {
      answer = ['A','B','C','D'].indexOf((cols[5]||'').toUpperCase().trim());
      if (answer < 0) answer = 0;
    }
    return {
      question: cols[0]?.trim() || '',
      options: [cols[1], cols[2], cols[3], cols[4]].map(o => (o||'').trim()).filter(o => o),
      answer,
      correct_effect: cols[6]?.trim() || '+1000',
      wrong_effect:   cols[7]?.trim() || '-500',
    };
  }).filter(q => q && q.question && q.options.length >= 2);
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

// ── XLSX 解析（使用 SheetJS）────────────────

function parseQuestionsXLSX(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        // 跳過第一行（標題）
        const questions = rows.slice(1).map(row => {
          if (!row[0]) return null;
          let answer = parseInt(row[5]) || 0;
          if (isNaN(answer)) {
            answer = ['A','B','C','D'].indexOf((String(row[5]||'')).toUpperCase().trim());
            if (answer < 0) answer = 0;
          }
          return {
            question: String(row[0]).trim(),
            options: [row[1],row[2],row[3],row[4]].map(o => String(o||'').trim()).filter(o => o),
            answer,
            correct_effect: String(row[6]||'+1000').trim(),
            wrong_effect:   String(row[7]||'-500').trim(),
          };
        }).filter(q => q && q.question && q.options.length >= 2);
        resolve(questions);
      } catch (err) {
        reject(new Error('XLSX 解析失敗：' + err.message));
      }
    };
    reader.onerror = () => reject(new Error('檔案讀取失敗'));
    reader.readAsArrayBuffer(file);
  });
}

// 下載題庫範本 XLSX
function downloadXLSXTemplate() {
  const ws_data = [
    ['題目', '選項A', '選項B', '選項C', '選項D', '正確答案(0=A)', '答對效果', '答錯效果'],
    ['台灣最高的建築是什麼？', '101大樓', '中正紀念堂', '圓山大飯店', '故宮博物院', '0', '+1000', '-500'],
    ['台灣的首都是哪個城市？', '台中', '高雄', '台北', '台南', '2', '+800', '-300'],
    ['以下哪個是台灣的特有種動物？', '台灣黑熊', '大熊貓', '長頸鹿', '北極熊', '0', '+1200', '-600'],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(ws_data);
  ws['!cols'] = [20,15,15,15,15,14,14,14].map(w => ({wch: w}));
  XLSX.utils.book_append_sheet(wb, ws, '題庫');
  XLSX.writeFile(wb, '大富翁題庫範本.xlsx');
}

// ── 遊戲進度 匯出/匯入 ────────────────────

function exportProgress(gameState) {
  const data = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    ...gameState
  };
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `大富翁存檔_${new Date().toLocaleDateString('zh-TW').replace(/\//g,'-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importProgress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!data.players || !data.board) throw new Error('存檔格式錯誤');
        resolve(data);
      } catch (err) {
        reject(new Error('存檔讀取失敗：' + err.message));
      }
    };
    reader.onerror = () => reject(new Error('檔案讀取失敗'));
    reader.readAsText(file);
  });
}
