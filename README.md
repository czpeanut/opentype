# OpenType — Word 算式編輯器

## 安裝（Windows）

1. 關掉 Word，執行 [OpenType-Setup.exe](https://czpeanut.github.io/opentype/OpenType-Setup.exe)。不需要系統管理員，也不需要網路。
2. 之後每次打開 Word，上方都有「OpenType」索引標籤。

安裝檔沒有數位簽章，Windows 可能顯示「已保護您的電腦」，按「其他資訊 → 仍要執行」。大量安裝可用 `OpenType-Setup.exe /S`。
移除：Windows「設定 → 應用程式」裡的 OpenType；安裝時停用的 MathType 工具列會一併放回。

## 使用方式

- 按功能區或右側工具列的按鈕，文件游標處會出現編輯框，用 即時排版直接輸入。Enter 完成、Tab 下一格、Esc 取消；點文件別處也會自動完成。
- 雙擊算式可再修改，包括舊的 MathType 與方程式編輯器 3.0 算式。
- 整條公式按一下直接寫進文件。
- 預設寫成 Times New Roman 的向量圖（原始碼存在裡面），分數不會被 Word 縮小，別台電腦不裝字型也一樣。要改用 Word 內建方程式，在右側工具列的「插入成」切換。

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
- `vendor/`：MathLive（MIT）、MathJax（Apache-2.0）、JSZip（MIT）、opentype.js（MIT）、Liberation Serif（OFL 1.1，網頁版與沒有 Times New Roman 時的替代字型）
- `fonts/latinmodern-math.otf`：Latin Modern Math，GUST Font License，http://www.gust.org.pl/fonts/licenses/GUST-FONT-LICENSE.txt
