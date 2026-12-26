# OpenType — Word 算式編輯器

## 安裝（Windows）

1. 關掉 Word，執行 [OpenType-Setup.exe](https://czpeanut.github.io/opentype/OpenType-Setup.exe)。不需要系統管理員，也不需要網路。
2. 之後每次打開 Word，上方都有「OpenType」索引標籤。

安裝檔沒有數位簽章，Windows 可能顯示「已保護您的電腦」，按「其他資訊 → 仍要執行」。大量安裝可用 `OpenType-Setup.exe /S`。
移除：Windows「設定 → 應用程式」裡的 OpenType；安裝時停用的 MathType 工具列會一併放回。

## 使用方式

- **直接寫進文件**（預設）：游標點在文件裡，按功能區或側邊欄的按鈕，算式直接出現在文件中，點虛線框填內容，不必開另一個視窗。
- **先在這裡組好**：在側邊欄的輸入框組好再插入，適合長算式。
- 介面由上到下：符號盤、範本盤、最常用、國中／高中分類大按鈕與公式。

## 更新網站

GitHub Pages 使用 `gh-pages` 分支。改完 `main` 後執行 `git push origin main main:gh-pages`。

## 鍵盤操作

按 Alt，再依序按 O、T，接著按：F 分數、R 根號、H 次方、L 下標、V 向量、J 切換 TeX、U 修改算式、E 工具列。
常用按鈕也可以按右鍵「新增至快速存取工具列」，就能用 Alt+數字插入。

## 檔案

- `word.html`：Word 側邊欄；`index.html`：一般網頁版（兩者只差一行 office.js）
- `convert.js`：LaTeX、MathML、Word 方程式、圖片互轉與 docx 處理
- `mtef.js`：MathType 舊方程式解析
- `app.js`：介面與 Word 操作
- `palette.js`：所有按鈕、公式與 Word 功能區選單的內容，增減按鈕只改這裡
- `native/`：Windows 本機增益集（`OpenType.cs`）、安裝檔腳本（`setup.nsi`）、側邊欄接線（`host.js`）
- `tools/build_native.py`：重新產生 Windows 版安裝檔
- `tools/build.py`：重新產生網頁增益集的 `word.html`、`manifest.xml` 與圖示（Mac 用）
- `native/lib/`：Microsoft WebView2 SDK 元件（微軟授權可隨程式散布）
- `vendor/`：MathLive（MIT）、MathJax（Apache-2.0）、JSZip（MIT）
- `fonts/latinmodern-math.otf`：Latin Modern Math，GUST Font License，http://www.gust.org.pl/fonts/licenses/GUST-FONT-LICENSE.txt
