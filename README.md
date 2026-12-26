# OpenType — Word 算式編輯器

## 安裝

1. 下載整個資料夾並解壓縮，關掉 Word。
2. Windows 雙擊 `install-windows.bat`：安裝 KaTeX 字型、登記插件，並打開 `Start-OpenType.docx` 載入 OpenType。
3. 之後使用上方「OpenType」索引標籤。沒看到時按「常用 → 增益集」選 OpenType，或雙擊 `Start-OpenType.docx`。

網站：https://czpeanut.github.io/opentype/ 。只有功能區按鈕改變時才需要重裝，其他更新重開 Word 就會生效。
移除：`uninstall-windows.bat`。放回 MathType 工具列：`restore-mathtype.bat`。

## 使用方式

- **直接寫進文件**（預設）：游標點在文件裡，按功能區或側邊欄的按鈕，算式直接出現在文件中，點虛線框填內容，不必開另一個視窗。
- **先在這裡組好**：在側邊欄的輸入框組好再插入，適合長算式。
- 介面由上到下：符號盤、範本盤、最常用、國中／高中分類大按鈕與公式。

## 更新網站

GitHub Pages 使用 `gh-pages` 分支。改完 `main` 後執行 `git push origin main main:gh-pages`。

## 快速鍵（Word 2408 版以後）

| 按鍵 | 動作 |
|---|---|
| Ctrl+Alt+J | $LaTeX$ 與方程式互換 |
| Ctrl+Alt+Q | 打開編輯器 |
| Ctrl+Alt+U | 修改選取的算式 |

## 檔案

- `word.html`：Word 側邊欄；`index.html`：一般網頁版（兩者只差一行 office.js）
- `convert.js`：LaTeX、MathML、Word 方程式、圖片互轉與 docx 處理
- `mtef.js`：MathType 舊方程式解析
- `app.js`：介面與 Word 操作
- `palette.js`：所有按鈕、公式與 Word 功能區選單的內容，增減按鈕只改這裡
- `tools/build.py`：改完後重新產生 `word.html`、`manifest.xml` 與圖示
- `vendor/`：MathLive（MIT）、MathJax（Apache-2.0）、JSZip（MIT）
- `fonts/latinmodern-math.otf`：Latin Modern Math，GUST Font License，http://www.gust.org.pl/fonts/licenses/GUST-FONT-LICENSE.txt
