# 微縮永續城 3D

在互動式 3D 城市中探索 7 個永續主題區。使用政策滑桿觀察城市指標變化，挑戰氣候與能源危機，或和角色對話完成情境問答。網站支援手機、平板及桌面，可透過瀏覽器安裝並在完成首次快取後離線使用。

## 開始使用

- 用滑鼠拖曳或單指滑動旋轉鏡頭。用滾輪或雙指縮放，按「回到全景」重設視角。
- 用底部導覽切換主題區。點選場景中的人物或設施，可以開啟對話、問答或即時資訊。
- 從「戰情 & 政策」調整能源、交通、綠化、回收與海洋保護。開啟「危機挑戰」後，可在倒數期間調整政策達成目標。
- 在手機上按「環境」切換時段、天氣、音效、音量與畫質。觸控裝置預設使用精簡效能，可手動切換高畫質。
- 使用鍵盤時，`R` 回到全景，`1`–`7` 切換分區，空白鍵暫停或繼續場景動畫。

## 檔案結構

```text
.
├── index.html
├── README.md
├── manifest.webmanifest
├── sw.js
├── .nojekyll
└── assets/
    ├── css/
    │   ├── city.css
    │   └── tailwind.css
    ├── icons/
    │   ├── apple-touch-icon.png
    │   ├── icon-192.png
    │   ├── icon-512.png
    │   └── icon-maskable-512.png
    ├── js/
    │   ├── city.js
    │   └── pwa.js
    └── vendor/
        ├── gsap.min.js
        ├── OrbitControls.js
        ├── Tailwind-LICENSE.txt
        ├── Three-LICENSE.txt
        ├── three.min.js
        ├── Tone-LICENSE.md
        ├── Tone.js
        └── Tone.js.LICENSE.txt
```

`index.html` 是首頁。`city.css` 負責版面與響應式樣式，`city.js` 負責場景、政策模擬與互動。`manifest.webmanifest` 定義安裝資訊與圖示，`pwa.js` 註冊 Service Worker，`sw.js` 預先快取首頁及執行資源。

## 本機預覽

在專案根目錄執行下方指令，再開啟 [http://localhost:8000/](http://localhost:8000/)。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

專案已包含編譯後的 CSS 與瀏覽器執行檔，預覽或部署時可直接使用。測試 PWA 請透過 localhost 或 HTTPS 開啟。3D 場景需要瀏覽器支援 WebGL。

## 部署到 GitHub Pages

1. 在 GitHub 建立儲存庫，將上方檔案依原目錄結構上傳或推送至 `main`。讓 `index.html` 與 `.nojekyll` 位於儲存庫根目錄。
2. 開啟儲存庫的 **Settings → Pages**，在 **Build and deployment** 選擇 **Deploy from a branch**。
3. 選擇 `main` 與 `/ (root)`，按 **Save**。等 GitHub 顯示部署完成後，使用 Pages 頁面提供的 HTTPS 網址開啟網站。
4. 專案型網站網址通常是 `https://<帳號>.github.io/<儲存庫名稱>/`。首頁、資源與 PWA 都使用相對路徑，可直接從這個子目錄載入。

[GitHub Pages 發布來源設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 安裝與驗證離線

1. 第一次請在線上完整開啟網站。在開發者工具的 **Application → Service Workers** 可確認 Service Worker 已啟用並接管頁面。
2. 在 Chrome 或 Edge 使用網址列或瀏覽器選單的安裝功能。iPhone／iPad 可在 Safari 分享選單中選擇「加入主畫面」。[MDN 瀏覽器安裝說明](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
3. 切斷網路或在開發者工具切換為 **Offline**，再重新載入。城市場景、時段、政策滑桿、問答與合成音效仍可操作。中文朗讀是否可離線使用取決於裝置提供的語音。

## 維護

新增 Tailwind 類別後，在專案根目錄重新產生樣式。

```sh
npx --yes tailwindcss@3.4.17 --content "./index.html,./assets/js/city.js" --output "./assets/css/tailwind.css" --minify
```

修改任何離線資源時，請同步調整 `sw.js` 的快取版本，例如從 `v1` 改成 `v2`。新增或移除資源時也要更新快取清單。更新下載完成後，舊版網站的分頁全部關閉便會啟用新版。

專案內含 Three.js 與 OrbitControls 0.128.0、GSAP 3.12.5、Tone.js 14.8.49，以及 Tailwind CSS 3.4.17 產生的樣式。第三方授權文件位於 `assets/vendor/`，GSAP 的授權連結列在檔頭。 [GSAP Standard License](https://gsap.com/standard-license/)
