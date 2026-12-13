# 黏土風自我介紹動畫

- `output/debby-clay-intro.mp4`：1008×848、10 秒循環、24fps（12fps 逐格動畫感），用於 104 履歷影片欄位
- `output/debby-clay-cover.png`：1008×848 靜態版（所有道具都在場的那一格），用於圖片欄位或影片封面
- `clay-avatar.html`：動畫原始檔，用瀏覽器開啟就能預覽
- `render.js`：重新輸出影片

修改後重新輸出：

    cd clay-avatar && node render.js

分鏡：0–2s 翻書、燈泡亮起 → 2–5s 書頁飛出變成貼文卡、15萬+ 徽章 → 5–8s 敲筆電、組出儀表板、彈出 HTML/XLSX/PPTX → 8–10s 拿放大鏡眨眼，接回開頭。
