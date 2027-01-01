# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案概要

Debby Huang（黃鈺雯）的個人履歷／作品集網站。純靜態站：沒有 build step、沒有套件、沒有測試、沒有 linter。部署在 Netlify（`netlify.toml`，publish 目錄為 `.`），push 到 `main` 即自動部署；後台用 Decap CMS 3.x（前身 Netlify CMS）＋ Git Gateway，並開啟 `publish_mode: editorial_workflow`：後台儲存會先開 `cms/...` 分支與 PR（有 Netlify 預覽），按「發布」才合併進 `main`。

## 本機預覽

`index.html` 用 `fetch()` 讀取 `content/*.json`，直接用 `file://` 開會失敗，必須起 HTTP server：

```bash
python3 -m http.server 8000
```

然後開 `http://localhost:8000`。`/admin` 在本機無法登入（需要 Netlify Identity），只能在正式站使用。

## 架構

- **`index.html`（單檔，約 1500 行）**：所有 CSS（`<style>`）、HTML 骨架、JS（檔尾 `<script>`）都在這裡。`init()` 平行載入五個 JSON，再把各區塊 render 成 innerHTML／DOM。插入使用者內容時一律經過 `esc()`；外部連結經過 `safeProjectLink()`。
- **`content/*.json`**：網站所有文案與資料（hero、skills、experience、projects、contact）。改內容只改 JSON，不要把文字寫死進 `index.html`。
- **`admin/config.yml`**：CMS 欄位定義，必須與 JSON 結構和 `index.html` 讀取的欄位保持一致。新增／改名任何 JSON 欄位時，三處要一起改，否則後台編輯會遺失或寫壞資料。
- **`images/`**：CMS 的 media folder（JSON 內以 `images/xxx.webp` 引用）。

### 容易踩到的耦合

- **代表專案分頁**：`projects.json` 的 `tabs[]` 是技能分類；JS 會自動在前面加「精選」分頁（收集 `featured` 為 1–6 的專案，依數字排序），在最後加「全部」分頁。`featured` 與 `all` 是保留的 tab key，不可用在 `tabs[].key`。
- **專案 `company`** 在 CMS 是 select（目前有 `ECOCO`、`川鋼`，以及跨兩家公司的 `ECOCO／川鋼`；跨公司的專案要在 `desc` 寫明各自的時期），新增公司要同步改 `admin/config.yml`。
- **技能 icon**：`skills.json` 的 `icon` 欄位（如 `chat`、`workflow`）對應 `index.html` 的 `skillIcons` Map。新增圖示要同時改 Map 與 `admin/config.yml` 的 select 選項。
- **`skills.items[].result_emphasis`** 必須是 `result` 內的子字串才會被放大顯示。
- **專案卡片→彈窗轉場**（View Transitions）：JS 依 class 抓 `.project-card`、`.project-card-img img`、`.project-title`、`.project-meta`，對應彈窗的 `#project-dialog`、第一張輪播圖、`#project-dialog-title`、`#project-dialog-label`。改這些 class／id 要同步改 `cardParts`／`dialogParts`。關閉一律走 `closeProjectDialog()`，不要直接呼叫 `projectDialog.close()`，否則不會縮回卡片。
- **專案影片 `video`**（選填，MP4 路徑）：一定排在輪播第一張，並以第一張圖當封面（封面 `<img>` 同時是卡片轉場的目標，不可拿掉），所以專案沒有圖片時影片不會顯示。按播放才建立 `<video>`，不要改成預先載入或自動播放；關閉彈窗前由 `stopDialogVideos()` 還原成封面（彈窗內同時只播一支）。規格見 `圖片尺寸規範指南.md` 2.4。
- **精選貼文 `posts[]`**（選填，任何專案都能加）：由 `renderPosts()` 顯示在彈窗描述下方，第一則預設展開。設計給 3 則以上；只有 1 則時不顯示卡片牆、直接展開。欄位為 `brand`、`platform`、`date`、`image`、`video`、`copy`、`metrics[{label,value}]`、`metrics_date`、`note`、`url`，空的就不顯示。
  - `metrics` 第一項放大顯示在卡片上，其餘在展開區。「瀏覽人數」（Meta 後台「瀏覽者」）與「觀看次數」（後台「瀏覽次數」）是不同口徑，不可混用。
  - `copy` 第一段的前三行會自動當成卡片標題，不需要另外填。
  - `note` 分兩行寫「鉤子：」與「圖片：」，說明用什麼開頭和素材吸引人（保留換行）；招募或導購文可加第三行「導流：」，引用整體成效時要註明非單篇；影片則寫分工與做法。
  - `video` 必須有 `image` 當封面才會顯示，播放與停止共用 `addVideoPlayer()`／`stopDialogVideos()`。
  - 短影音由 `isReel()` 判斷：有 `video`，或 `platform` 以「 Reels」結尾（`Facebook Reels`、`Instagram Reels`）。沒有影片檔時只放封面，連結改寫「到 Facebook／Instagram 看影片」；圖文與短影音混放時，區塊標題與卡片標籤會自動改字。平台名稱要與 `admin/config.yml` 的選項一致。
  - 左右鍵在 `.post-wall` 內是切換卡片，不可觸發輪播換圖。
- 首頁照片在 `<head>` 有 `preload`（`images/hero-portrait.webp`），更換照片檔名時要一起改。照片必須是**去背**的 4:5 WebP（透明背景、頭頂留約 4%）：版面是橄欖綠拱形墊底、頭部超出拱頂，未去背的照片會整張蓋住拱形。拱頂高度是 `.hero-portrait` 的 `--arch-top`，手機圓形頭像的裁切寫死在 640px 斷點的 rem 數值裡。
- Netlify Identity widget 只在 URL hash 帶 token 時才動態載入（`<head>` 內 script），不要改成全站載入，這是為了首屏效能。

## 設計規範（改 CSS 前先看）

- **`Debby Huang 個人品牌識別規範.md`**：色彩、對比度、字型、圓角、陰影、動態規則。CSS 變數定義在 `index.html` 的 `:root`（`--olive`、`--olive-text`、`--accent`、`--accent-text`、`--ink`、`--muted`…）。重點：
  - 淺底上的小字不可用原色金 `#C8A96E`（2.1:1），改用 `--accent-text` `#8A6A2A`；橄欖綠小字用 `--olive-text` `#5A6B36`。
  - 金色只當點綴（每頁 1–2 處）；不混入 ECOCO／川鋼的品牌色。
  - 只有可點擊元件才有 hover 上浮；動畫需尊重 `prefers-reduced-motion`（JS 會在 `<html>` 加 `motion-ok` class）。
- **`圖片尺寸規範指南.md`**：卡片封面 16:10（`cover`）、dialog 輪播 16:9 或 16:10（`contain`，同專案多張需同比例）、首頁照 4:5；優先用 WebP，圖片檔名用英文。

## 內容撰寫慣例

- 這是求職履歷，所有成效數字必須來自使用者提供的資料，不可自行編造或「美化」。
- repo 是公開的：精選貼文只放已公開的內容，圖片要遮住用戶姓名、可辨識的臉與對話截圖（本人已同意的例外：ECOCO 2026/12/30 短影音的清運大哥）；文案不可放被截斷的版本。
- 專案 `details.strategy` 第一句以「我負責…」開頭（見 `admin/config.yml` 的 hint）。
