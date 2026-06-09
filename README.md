# 🎲 萬用大富翁

台灣主題大富翁遊戲，支援 AI 地圖生成、Google Sheets 題庫串連、Cloudflare Pages 部署。

---

## 📁 專案結構

```
萬用大富翁遊戲/
├── index.html          # 主畫面（設定 + 遊戲 SPA）
├── css/style.css       # 所有樣式
├── js/
│   ├── config.js       # 棋盤資料、預設卡牌
│   ├── game.js         # 遊戲引擎、棋盤渲染
│   ├── setup.js        # 設定頁面邏輯
│   └── api.js          # Gemini / Google Sheets / XLSX
└── README.md
```

---

## 🚀 部署到 GitHub + Cloudflare Pages

### 步驟一：建立 GitHub Repo

1. 前往 [github.com/new](https://github.com/new)
2. 建立新 repo，名稱例如 `monopoly-taiwan`
3. 在終端機執行：

```bash
cd "/Users/nelly/Documents/Antigravity/萬用大富翁遊戲"
git init
git add .
git commit -m "初始版本：台灣大富翁"
git branch -M main
git remote add origin https://github.com/你的帳號/monopoly-taiwan.git
git push -u origin main
```

### 步驟二：串聯 Cloudflare Pages

1. 前往 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages**
2. 點擊 **Create application** → **Pages** → **Connect to Git**
3. 選擇你的 GitHub repo
4. 設定：
   - **Build command**：（留空，純靜態網站）
   - **Build output directory**：`/`（根目錄）
5. 點擊 **Save and Deploy**

部署完成後會得到 `https://xxx.pages.dev` 網址。

### 往後更新

每次 `git push` 到 main 分支，Cloudflare Pages 會自動重新部署。

---

## 📊 Google Sheets 題庫設定

### 格式

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| 題目 | 選項A | 選項B | 選項C | 選項D | 正確答案 | 答對效果 | 答錯效果 |
| 台灣最高建築？ | 101大樓 | 中正紀念堂 | 圓山 | 故宮 | 0 | +1000 | -500 |

- **F欄（正確答案）**：0=A, 1=B, 2=C, 3=D（也可填 A/B/C/D）
- **G欄（答對效果）**：`+1000`、`前進3格`
- **H欄（答錯效果）**：`-500`、`去監獄`、`後退2格`

### 設為公開

1. Google Sheets → 共用 → 變更為「知道連結的任何人」→ 檢視者
2. 複製網址，貼到遊戲設定的 Google Sheets 欄位

---

## 🤖 Gemini API Key 取得

1. 前往 [Google AI Studio](https://aistudio.google.com/app/apikey)
2. 建立 API Key
3. 貼到遊戲的「AI 設計遊戲區」→ API Key 欄位

**免費額度**：Gemini 1.5 Flash 每分鐘 15 次請求，每天 1500 次（2024年）

---

## 🎮 功能說明

| 功能 | 說明 |
|------|------|
| 2-4 人遊戲 | 支援自訂名稱與 emoji 頭像 |
| 台灣棋盤 | 40 格台灣地標，含購地/租金/稅/監獄 |
| 題庫問答 | 機會/命運格抽題，答對答錯有獎懲 |
| XLSX 題庫 | 上傳 .xlsx 檔案（可下載範本） |
| Google Sheets | 直接從公開試算表讀取題庫 |
| AI 地圖設計 | Gemini AI 依主題生成自訂棋盤 |
| AI 題庫生成 | Gemini AI 依主題生成題目 |
| 計時模式 | 設定 30/45/60/90 分鐘遊戲 |
| 進度匯出入 | 儲存/載入遊戲進度 JSON |

---

## 🔒 隱私說明

- Gemini API Key 僅存在用戶端 `localStorage`，不會傳送到任何伺服器
- 所有遊戲邏輯在瀏覽器本地執行
- Google Sheets 僅讀取公開試算表，不需要登入
