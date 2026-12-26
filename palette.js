// 符號盤內容。要增減按鈕只改這個檔案。
// 結構與符號：[插入的 LaTeX, 名稱, 顯示用 LaTeX（可省略）]
//   #? 是空格，#@ 會包住選取的內容；含空格的顯示成附名稱的大按鈕，單一符號顯示成小按鈕
// 公式：[名稱, LaTeX]
(function (root) {
'use strict';
const mat = (r, c, env) => `\\begin{${env}}` + Array(r).fill(Array(c).fill('#?').join('&')).join('\\\\') + `\\end{${env}}`;
const vec = x => `\\overrightharpoon{${x}}`;
const R = String.raw;

// 永遠固定在最上面的一排
const PIN = [
  [R`\dfrac{#@}{#?}`, '分數'], [R`\sqrt{#@}`, '根號'], [R`#@^{#?}`, '次方'], [R`#@_{#?}`, '下標'], [R`\left(#@\right)`, '括號'], [R`\left|#@\right|`, '絕對值'],
  [R`\times`, '乘'], [R`\div`, '除'], [R`\pm`, '正負'], [R`\le`, '小於等於'], [R`\ge`, '大於等於'], [R`\ne`, '不等於'], [R`\pi`, '圓周率'], [R`^{\circ}`, '度'],
];

const JH = {
  '數與式': {
    t: [[R`\dfrac{#@}{#?}`, '分數'], [R`#?\dfrac{#?}{#?}`, '帶分數'], [R`\sqrt{#@}`, '根號'], [R`#?\sqrt{#?}`, '係數根號'], [R`#@^{2}`, '平方'], [R`#@^{#?}`, '次方'], [R`\left|#@\right|`, '絕對值'], [R`\left(#@\right)`, '小括號'], [R`\left[#@\right]`, '中括號'],
      [R`#?\times10^{#?}`, '科學記號'], [R`0.\overline{#?}`, '循環小數'], [R`\begin{array}{r}#?\\#?\\ \hline #?\end{array}`, '直式'], [R`#?\enclose{longdiv}{#?}`, '長除法'],
      [R`+`, '加'], [R`-`, '減'], [R`\times`, '乘'], [R`\div`, '除'], [R`\pm`, '正負'], [R`=`, '等於'], [R`\ne`, '不等於'], [R`\approx`, '約等於'], [R`:`, '比']],
    f: [['同底數相乘', R`a^m\times a^n=a^{m+n}`], ['次方的次方', R`\left(a^m\right)^n=a^{mn}`], ['積的次方', R`\left(ab\right)^n=a^nb^n`], ['根式相乘', R`\sqrt{a}\times\sqrt{b}=\sqrt{ab}`], ['有理化', R`\dfrac{1}{\sqrt{a}}=\dfrac{\sqrt{a}}{a}`]],
  },
  '方程式': {
    t: [[R`\begin{cases}#?\\#?\end{cases}`, '聯立二式'], [R`\begin{cases}#?\\#?\\#?\end{cases}`, '聯立三式'], [R`\left(x+#?\right)\left(x+#?\right)`, '因式'], [R`\left(#?\right)^2`, '完全平方'], [R`#?:#?=#?:#?`, '比例式'], [R`\dfrac{#?}{#?}=\dfrac{#?}{#?}`, '分數比例'], [R`#?<#?<#?`, '範圍'],
      ['x', 'x'], ['y', 'y'], ['x^2', 'x 平方'], ['=', '等於'], ['<', '小於'], ['>', '大於'], [R`\le`, '小於等於'], [R`\ge`, '大於等於'], [R`\ne`, '不等於'], [R`\Rightarrow`, '推得']],
    f: [['和的平方', R`\left(a+b\right)^2=a^2+2ab+b^2`], ['差的平方', R`\left(a-b\right)^2=a^2-2ab+b^2`], ['平方差', R`a^2-b^2=\left(a+b\right)\left(a-b\right)`], ['十字交乘', R`x^2+\left(a+b\right)x+ab=\left(x+a\right)\left(x+b\right)`],
      ['公式解', R`x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}`], ['判別式', R`D=b^2-4ac`], ['一元二次', R`ax^2+bx+c=0`]],
  },
  '函數數列': {
    t: [[R`\left(#?,#?\right)`, '坐標'], [R`f\left(#?\right)`, '函數值'], [R`y=#?x+#?`, '一次函數'], [R`y=a\left(x-#?\right)^2+#?`, '頂點式'], [R`#@_{#?}`, '下標'], ['a_n', '第 n 項'], ['a_1', '首項'], ['S_n', '前 n 項和'], ['d', '公差'], ['r', '公比'], [R`\cdots`, '刪節號']],
    f: [['一次函數', 'y=ax+b'], ['二次函數', 'y=ax^2+bx+c'], ['頂點式', R`y=a\left(x-h\right)^2+k`], ['等差第 n 項', R`a_n=a_1+\left(n-1\right)d`], ['等差級數', R`S_n=\dfrac{n\left(a_1+a_n\right)}{2}`], ['等差級數（公差）', R`S_n=\dfrac{n\left[2a_1+\left(n-1\right)d\right]}{2}`], ['等比第 n 項', R`a_n=a_1r^{n-1}`]],
  },
  '幾何': {
    t: [[R`\overline{#@}`, '線段'], [R`\overleftrightarrow{#@}`, '直線'], [R`\ray{#@}`, '射線', R`\overrightarrow{\square}`], [R`\overparen{#@}`, '弧'], [R`\angle #?`, '角'], [R`\triangle #?`, '三角形'],
      [R`\angle`, '角'], [R`\triangle`, '三角形'], [R`^{\circ}`, '度'], [R`\perp`, '垂直'], [R`\parallel`, '平行', R`\mathrel{/\!/}`], [R`\cong`, '全等'], [R`\sim`, '相似'], [R`\because`, '因為'], [R`\therefore`, '所以'], [R`\odot`, '圓'], [R`\pi`, '圓周率']],
    f: [['畢氏定理', 'a^2+b^2=c^2'], ['兩點距離', R`\overline{AB}=\sqrt{\left(x_1-x_2\right)^2+\left(y_1-y_2\right)^2}`], ['三角形內角和', R`\angle A+\angle B+\angle C=180^{\circ}`], ['n 邊形內角和', R`\left(n-2\right)\times180^{\circ}`], ['正三角形面積', R`\dfrac{\sqrt{3}}{4}a^2`], ['正三角形高', R`\dfrac{\sqrt{3}}{2}a`],
      ['圓面積', R`A=\pi r^2`], ['圓周長', R`C=2\pi r`], ['扇形面積', R`\pi r^2\times\dfrac{x}{360}`], ['弧長', R`2\pi r\times\dfrac{x}{360}`], ['圓周角', R`\angle APB=\dfrac{1}{2}\overparen{AB}`], ['平行', R`\overline{AB}\parallel\overline{CD}`], ['全等', R`\triangle ABC\cong\triangle DEF`], ['相似', R`\triangle ABC\sim\triangle DEF`], ['重心', R`\overline{AG}:\overline{GD}=2:1`], ['柱體體積', R`V=\pi r^2h`]],
  },
  '統計機率': {
    t: [[R`P\left(#?\right)`, '機率'], [R`\dfrac{#?}{#?}`, '分數'], [R`\bar{x}`, '平均數'], ['Q_1', '第 1 四分位'], ['Q_2', '中位數'], ['Q_3', '第 3 四分位'], [R`\%`, '百分號']],
    f: [['機率', R`P\left(A\right)=\dfrac{n\left(A\right)}{n\left(S\right)}`], ['平均數', R`\bar{x}=\dfrac{x_1+x_2+\cdots+x_n}{n}`], ['四分位距', R`\text{IQR}=Q_3-Q_1`]],
  },
};

const SH = {
  '數與式': {
    t: [[R`\left|#@\right|`, '絕對值'], [R`\sqrt[#?]{#?}`, 'n 次方根'], [R`#@^{\frac{#?}{#?}}`, '分數指數'], [R`\left[#?,#?\right]`, '閉區間'], [R`\left(#?,#?\right)`, '開區間'], [R`f\left(#?\right)`, '函數值'], [R`\begin{array}{rrr|r}#?&#?&#?&#?\\ &#?&#?&\\ \hline #?&#?&#?&\end{array}`, '綜合除法'],
      [R`\le`, '小於等於'], [R`\ge`, '大於等於'], [R`\Leftrightarrow`, '等價'], [R`\Rightarrow`, '推得'], [R`\infty`, '無限大'], [R`\alpha`, 'alpha'], [R`\beta`, 'beta']],
    f: [['立方和', R`a^3+b^3=\left(a+b\right)\left(a^2-ab+b^2\right)`], ['立方差', R`a^3-b^3=\left(a-b\right)\left(a^2+ab+b^2\right)`], ['和的立方', R`\left(a+b\right)^3=a^3+3a^2b+3ab^2+b^3`], ['算幾不等式', R`\dfrac{a+b}{2}\ge\sqrt{ab}`], ['絕對值不等式', R`\left|x-a\right|<b\Leftrightarrow a-b<x<a+b`], ['雙重根號', R`\sqrt{a+b+2\sqrt{ab}}=\sqrt{a}+\sqrt{b}`], ['除法原理', R`f\left(x\right)=g\left(x\right)q\left(x\right)+r\left(x\right)`], ['根與係數', R`\alpha+\beta=-\dfrac{b}{a},\ \alpha\beta=\dfrac{c}{a}`]],
  },
  '指數對數': {
    t: [[R`#@^{#?}`, '次方'], [R`\log_{#?}{#?}`, '對數'], [R`\log{#?}`, '常用對數'], [R`10^{#?}`, '10 的次方'], [R`#@^{-#?}`, '負指數'], [R`#@^{\frac{#?}{#?}}`, '分數指數'], ['a^x', '指數函數'], [R`\log_a x`, '對數函數'], [R`\ln`, '自然對數'], ['e', 'e']],
    f: [['分數指數', R`a^{\frac{m}{n}}=\sqrt[n]{a^m}`], ['負指數', R`a^{-n}=\dfrac{1}{a^n}`], ['對數相加', R`\log_aM+\log_aN=\log_aMN`], ['對數相減', R`\log_aM-\log_aN=\log_a\dfrac{M}{N}`], ['對數的次方', R`\log_aM^r=r\log_aM`], ['換底公式', R`\log_ab=\dfrac{\log_cb}{\log_ca}`], ['指對互換', R`a^x=b\Leftrightarrow x=\log_ab`], ['還原', R`a^{\log_ab}=b`]],
  },
  '數列級數': {
    t: [[R`\sum_{k=1}^{n}{#?}`, '總和'], [R`\sum_{#?}^{#?}{#?}`, '總和（自訂）'], [R`\left\langle #?\right\rangle`, '數列'], [R`\begin{cases}a_1=#?\\a_n=#?\end{cases}`, '遞迴式'], ['a_n', '第 n 項'], ['a_{n+1}', '第 n+1 項'], ['a_{n-1}', '第 n-1 項'], ['S_n', '前 n 項和'], [R`\cdots`, '刪節號']],
    f: [['等比級數', R`S_n=\dfrac{a_1\left(1-r^n\right)}{1-r}`], ['無窮等比級數', R`S=\dfrac{a_1}{1-r},\ \left|r\right|<1`], ['連續和', R`\sum_{k=1}^{n}k=\dfrac{n\left(n+1\right)}{2}`], ['平方和', R`\sum_{k=1}^{n}k^2=\dfrac{n\left(n+1\right)\left(2n+1\right)}{6}`], ['立方和', R`\sum_{k=1}^{n}k^3=\left[\dfrac{n\left(n+1\right)}{2}\right]^2`]],
  },
  '直線與圓': {
    t: [[R`\left(#?,#?\right)`, '坐標'], [R`\left(x-#?\right)^2+\left(y-#?\right)^2=#?`, '圓'], [R`\begin{cases}#?\ge0\\#?\le0\end{cases}`, '聯立不等式'], [R`\overline{#@}`, '線段'], ['m', '斜率'], ['L_1', '直線 1'], ['L_2', '直線 2'], [R`\parallel`, '平行', R`\mathrel{/\!/}`], [R`\perp`, '垂直']],
    f: [['斜率', R`m=\dfrac{y_2-y_1}{x_2-x_1}`], ['點斜式', R`y-y_1=m\left(x-x_1\right)`], ['一般式', 'ax+by+c=0'], ['分點公式', R`P\left(\dfrac{nx_1+mx_2}{m+n},\dfrac{ny_1+my_2}{m+n}\right)`], ['點到直線距離', R`d=\dfrac{\left|ax_0+by_0+c\right|}{\sqrt{a^2+b^2}}`], ['平行線距離', R`d=\dfrac{\left|c_1-c_2\right|}{\sqrt{a^2+b^2}}`], ['圓標準式', R`\left(x-h\right)^2+\left(y-k\right)^2=r^2`], ['圓一般式', 'x^2+y^2+dx+ey+f=0']],
  },
  '三角': {
    t: [[R`\sin{#?}`, '正弦'], [R`\cos{#?}`, '餘弦'], [R`\tan{#?}`, '正切'], [R`\sin^2{#?}`, '正弦平方'], [R`\cos^2{#?}`, '餘弦平方'], [R`\dfrac{\pi}{#?}`, '弧度'], [R`#?^{\circ}`, '角度'], [R`\theta`, 'theta'], [R`\alpha`, 'alpha'], [R`\beta`, 'beta'], [R`\phi`, 'phi'], [R`\pi`, 'pi'], [R`^{\circ}`, '度'], [R`\triangle`, '三角形'], [R`\angle`, '角']],
    f: [['平方關係', R`\sin^2\theta+\cos^2\theta=1`], ['商數關係', R`\tan\theta=\dfrac{\sin\theta}{\cos\theta}`], ['正弦定理', R`\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}=2R`], ['餘弦定理', R`c^2=a^2+b^2-2ab\cos C`], ['餘弦定理（求角）', R`\cos C=\dfrac{a^2+b^2-c^2}{2ab}`], ['面積', R`\dfrac{1}{2}ab\sin C`], ['海龍公式', R`\sqrt{s\left(s-a\right)\left(s-b\right)\left(s-c\right)}`],
      ['正弦和角', R`\sin\left(\alpha+\beta\right)=\sin\alpha\cos\beta+\cos\alpha\sin\beta`], ['餘弦和角', R`\cos\left(\alpha+\beta\right)=\cos\alpha\cos\beta-\sin\alpha\sin\beta`], ['正切和角', R`\tan\left(\alpha+\beta\right)=\dfrac{\tan\alpha+\tan\beta}{1-\tan\alpha\tan\beta}`], ['正弦倍角', R`\sin2\theta=2\sin\theta\cos\theta`], ['餘弦倍角', R`\cos2\theta=\cos^2\theta-\sin^2\theta`], ['半角', R`\sin\dfrac{\theta}{2}=\pm\sqrt{\dfrac{1-\cos\theta}{2}}`], ['疊合', R`a\sin\theta+b\cos\theta=\sqrt{a^2+b^2}\sin\left(\theta+\phi\right)`], ['弧長', R`s=r\theta`], ['扇形面積', R`A=\dfrac{1}{2}r^2\theta`]],
  },
  '向量空間': {
    t: [[vec('#@'), '向量'], [`\\left|${vec('#?')}\\right|`, '向量長度'], [`${vec('#?')}\\cdot${vec('#?')}`, '內積'], [`${vec('#?')}\\times${vec('#?')}`, '外積'], [`${vec('#?')}=\\left(#?,#?\\right)`, '平面向量'], [`${vec('#?')}=\\left(#?,#?,#?\\right)`, '空間向量'], [R`\left(#?,#?,#?\right)`, '空間坐標'], [mat(3, 3, 'vmatrix'), '三階行列式'], [mat(2, 2, 'vmatrix'), '二階行列式'],
      [vec('a'), '向量 a'], [vec('b'), '向量 b'], [vec('AB'), '向量 AB'], [vec('n'), '法向量'], [vec('0'), '零向量'], [R`\cdot`, '點'], [R`\perp`, '垂直'], [R`\parallel`, '平行', R`\mathrel{/\!/}`]],
    f: [['內積', `${vec('a')}\\cdot${vec('b')}=\\left|${vec('a')}\\right|\\left|${vec('b')}\\right|\\cos\\theta`], ['內積坐標', `${vec('a')}\\cdot${vec('b')}=a_1b_1+a_2b_2`], ['夾角', `\\cos\\theta=\\dfrac{${vec('a')}\\cdot${vec('b')}}{\\left|${vec('a')}\\right|\\left|${vec('b')}\\right|}`], ['正射影', `\\left(\\dfrac{${vec('a')}\\cdot${vec('b')}}{\\left|${vec('b')}\\right|^2}\\right)${vec('b')}`], ['分點', `${vec('OP')}=\\dfrac{n}{m+n}${vec('OA')}+\\dfrac{m}{m+n}${vec('OB')}`],
      ['三角形面積', `\\dfrac{1}{2}\\sqrt{\\left|${vec('a')}\\right|^2\\left|${vec('b')}\\right|^2-\\left(${vec('a')}\\cdot${vec('b')}\\right)^2}`], ['柯西不等式', R`\left(a_1^2+a_2^2\right)\left(b_1^2+b_2^2\right)\ge\left(a_1b_1+a_2b_2\right)^2`], ['外積', `${vec('a')}\\times${vec('b')}=\\left(` + [['a_2', 'a_3', 'b_2', 'b_3'], ['a_3', 'a_1', 'b_3', 'b_1'], ['a_1', 'a_2', 'b_1', 'b_2']].map(m => `\\begin{vmatrix}${m[0]}&${m[1]}\\\\${m[2]}&${m[3]}\\end{vmatrix}`).join(',') + '\\right)'],
      ['平面方程式', 'ax+by+cz+d=0'], ['點到平面距離', R`\dfrac{\left|ax_0+by_0+cz_0+d\right|}{\sqrt{a^2+b^2+c^2}}`], ['直線參數式', R`\begin{cases}x=x_0+at\\y=y_0+bt\\z=z_0+ct\end{cases},\ t\in\mathbb{R}`], ['直線比例式', R`\dfrac{x-x_0}{a}=\dfrac{y-y_0}{b}=\dfrac{z-z_0}{c}`]],
  },
  '矩陣': {
    t: [[mat(2, 2, 'bmatrix'), '2×2'], [mat(2, 1, 'bmatrix'), '2×1'], [mat(3, 3, 'bmatrix'), '3×3'], [mat(3, 1, 'bmatrix'), '3×1'], [mat(2, 3, 'bmatrix'), '2×3'], [mat(2, 2, 'vmatrix'), '二階行列式'], [mat(3, 3, 'vmatrix'), '三階行列式'], [R`\left[\begin{array}{cc|c}#?&#?&#?\\#?&#?&#?\end{array}\right]`, '增廣（二元）'], [R`\left[\begin{array}{ccc|c}#?&#?&#?&#?\\#?&#?&#?&#?\\#?&#?&#?&#?\end{array}\right]`, '增廣（三元）'], [R`\xrightarrow{#?}`, '列運算'],
      ['A^{-1}', '反矩陣'], ['A^n', 'n 次方'], ['I', '單位矩陣'], [R`\Delta`, '行列式值'], [R`\Delta_x`, '克拉瑪 x'], [R`\Delta_y`, '克拉瑪 y'], [R`\vdots`, '直點']],
    f: [['二階行列式', R`\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc`], ['二階反矩陣', R`A^{-1}=\dfrac{1}{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}`], ['克拉瑪公式', R`x=\dfrac{\Delta_x}{\Delta},\ y=\dfrac{\Delta_y}{\Delta}`], ['旋轉矩陣', R`\begin{bmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{bmatrix}`], ['鏡射矩陣', R`\begin{bmatrix}\cos2\theta&\sin2\theta\\\sin2\theta&-\cos2\theta\end{bmatrix}`], ['轉移矩陣', R`X_{n+1}=AX_n`]],
  },
  '排組機率': {
    t: [[R`C^{#?}_{#?}`, '組合'], [R`P^{#?}_{#?}`, '排列'], [R`H^{#?}_{#?}`, '重複組合'], [R`#?!`, '階乘'], [R`P\left(#?\right)`, '機率'], [R`P\left(#?\mid#?\right)`, '條件機率'], [R`E\left(#?\right)`, '期望值'], [R`\dfrac{#?!}{#?!#?!}`, '相同物排列'],
      [R`\cap`, '交集'], [R`\cup`, '聯集'], ["A'", '餘事件'], [R`\mu`, '平均'], [R`\sigma`, '標準差'], [R`\bar{x}`, '樣本平均'], [R`\hat{p}`, '樣本比例']],
    f: [['組合數', R`C^{n}_{k}=\dfrac{n!}{k!\left(n-k\right)!}`], ['排列數', R`P^{n}_{k}=\dfrac{n!}{\left(n-k\right)!}`], ['重複組合', R`H^{n}_{k}=C^{n+k-1}_{k}`], ['二項式定理', R`\left(a+b\right)^n=\sum_{k=0}^{n}C^{n}_{k}a^{n-k}b^k`], ['取捨原理', R`P\left(A\cup B\right)=P\left(A\right)+P\left(B\right)-P\left(A\cap B\right)`], ['條件機率', R`P\left(B\mid A\right)=\dfrac{P\left(A\cap B\right)}{P\left(A\right)}`], ['獨立事件', R`P\left(A\cap B\right)=P\left(A\right)P\left(B\right)`], ['貝氏定理', R`P\left(A\mid B\right)=\dfrac{P\left(A\right)P\left(B\mid A\right)}{P\left(A\right)P\left(B\mid A\right)+P\left(A'\right)P\left(B\mid A'\right)}`],
      ['期望值', R`E\left(X\right)=\sum_{i=1}^{n}x_ip_i`], ['標準差', R`\sigma=\sqrt{\dfrac{1}{n}\sum_{i=1}^{n}\left(x_i-\mu\right)^2}`], ['二項分布', R`P\left(X=k\right)=C^{n}_{k}p^k\left(1-p\right)^{n-k}`], ['相關係數', R`r=\dfrac{\sum_{i=1}^{n}\left(x_i-\mu_x\right)\left(y_i-\mu_y\right)}{n\sigma_x\sigma_y}`]],
  },
  '集合邏輯': {
    t: [[R`\left\{#?\right\}`, '集合'], [R`\left\{#?\mid#?\right\}`, '集合條件'], [R`\in`, '屬於'], [R`\notin`, '不屬於'], [R`\subset`, '包含於'], [R`\cap`, '交集'], [R`\cup`, '聯集'], [R`\varnothing`, '空集合'], [R`\mathbb{R}`, '實數'], [R`\mathbb{Q}`, '有理數'], [R`\mathbb{Z}`, '整數'], [R`\mathbb{N}`, '自然數'], [R`\Rightarrow`, '若則'], [R`\Leftrightarrow`, '若且唯若']],
    f: [],
  },
  '微積分': {
    t: [[R`\lim_{x\to#?}{#?}`, '極限'], [R`\lim_{n\to\infty}{#?}`, '數列極限'], [R`\int_{#?}^{#?}{#?}\,dx`, '定積分'], [R`\int{#?}\,dx`, '不定積分'], [R`\left[#?\right]_{#?}^{#?}`, '代入上下限'], [R`f'\left(#?\right)`, '導數'], [R`\begin{array}{c|ccccc}x&&#?&&#?&\\ \hline f'\left(x\right)&&0&&0&\\ \hline f\left(x\right)&&#?&&#?&\end{array}`, '增減表'], [R`\dfrac{dy}{dx}`, 'dy/dx'], [R`\dfrac{d}{dx}`, 'd/dx'], ["f''\\left(x\\right)", '二階導數'], [R`\infty`, '無限大'], [R`\nearrow`, '遞增'], [R`\searrow`, '遞減']],
    f: [['導數定義', R`f'\left(a\right)=\lim_{h\to0}\dfrac{f\left(a+h\right)-f\left(a\right)}{h}`], ['乘法公式', R`\left(fg\right)'=f'g+fg'`], ['除法公式', R`\left(\dfrac{f}{g}\right)'=\dfrac{f'g-fg'}{g^2}`], ['連鎖律', R`\left[f\left(g\left(x\right)\right)\right]'=f'\left(g\left(x\right)\right)g'\left(x\right)`], ['冪函數', R`\int x^n\,dx=\dfrac{1}{n+1}x^{n+1}+C`], ['微積分基本定理', R`\int_a^b f\left(x\right)\,dx=F\left(b\right)-F\left(a\right)`], ['黎曼和', R`\lim_{n\to\infty}\sum_{k=1}^{n}\dfrac{b-a}{n}f\left(a+\dfrac{b-a}{n}k\right)`], ['旋轉體體積', R`V=\pi\int_a^b\left[f\left(x\right)\right]^2\,dx`]],
  },
  '複數曲線': {
    t: [[R`#?+#?i`, '複數'], [R`\left|#@\right|`, '絕對值'], [R`\overline{#@}`, '共軛'], [R`#?\left(\cos#?+i\sin#?\right)`, '極式'], [R`\dfrac{x^2}{#?}+\dfrac{y^2}{#?}=1`, '橢圓'], [R`\dfrac{x^2}{#?}-\dfrac{y^2}{#?}=1`, '雙曲線'], ['i', '虛數單位'], ['z', 'z'], [R`\omega`, 'omega'], [R`\mathbb{C}`, '複數集']],
    f: [['棣美弗定理', R`\left(\cos\theta+i\sin\theta\right)^n=\cos n\theta+i\sin n\theta`], ['極式', R`z=r\left(\cos\theta+i\sin\theta\right)`], ['拋物線', 'y^2=4cx'], ['橢圓', R`\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1`], ['雙曲線', R`\dfrac{x^2}{a^2}-\dfrac{y^2}{b^2}=1`]],
  },
};

const sym = s => s.trim().split(/\s+/).map(x => [x, x.replace(/^\\/, '')]);
const MORE = {
  '希臘字母': { t: sym(R`\alpha \beta \gamma \delta \varepsilon \epsilon \zeta \eta \theta \iota \kappa \lambda \mu \nu \xi \pi \rho \sigma \tau \varphi \phi \chi \psi \omega \Gamma \Delta \Theta \Lambda \Xi \Pi \Sigma \Phi \Psi \Omega`), f: [] },
  '箭頭關係': { t: sym(R`\to \leftarrow \leftrightarrow \Rightarrow \Leftarrow \Leftrightarrow \mapsto \uparrow \downarrow \nearrow \searrow \rightleftharpoons \leqq \geqq \approx \equiv \propto \ll \gg \mid \nmid \subseteq \supseteq \forall \exists \neg \land \lor`), f: [] },
  '標記框線': { t: [[R`\enclose{circle}{#?}`, '圈號', R`\enclose{circle}{1}`], [R`\boxed{#@}`, '加框'], [R`\overbrace{#@}^{#?}`, '上大括號'], [R`\underbrace{#@}_{#?}`, '下大括號'], [R`\cancel{#@}`, '劃掉'], [R`\underline{#@}`, '底線'], [R`\overset{#?}{#@}`, '上方加字'], [R`\underset{#?}{#@}`, '下方加字'], [R`\hat{#@}`, '帽號'], [R`\mathbf{#@}`, '粗體'], [R`\begin{aligned}#?&=#?\\&=#?\end{aligned}`, '等號對齊'], [R`\text{#?}`, '文字', R`\text{文字}`], [R`\,`, '窄空格', R`\text{窄}`], [R`\quad`, '寬空格', R`\text{寬}`]], f: [] },
  '大學常用': { t: [[R`\prod_{#?}^{#?}{#?}`, '連乘'], [R`\iint{#?}`, '二重積分'], [R`\oint{#?}`, '環積分'], [R`\dfrac{\partial#?}{\partial#?}`, '偏微分'], [R`\lfloor#@\rfloor`, '下取整'], [R`\lceil#@\rceil`, '上取整'], [R`\binom{#?}{#?}`, '二項係數'], [R`\nabla`, 'nabla'], [R`\partial`, '偏微分'], [R`\oplus`, 'oplus'], [R`\otimes`, 'otimes'], [R`\cot`, 'cot'], [R`\sec`, 'sec'], [R`\csc`, 'csc'], [R`\arcsin`, 'arcsin'], [R`\arccos`, 'arccos'], [R`\arctan`, 'arctan']], f: [] },
};

// Word 功能區：直接在文件插入，空格會出現虛線框讓老師填。每個選單最多放最常用的幾項
const RIBBON = [
  { group: '國中', menus: [
    { id: 'JNum', label: '數與式', tip: '分數、根號、次方', icon: R`\dfrac{a}{b}`, items: [['分數', R`\dfrac{#?}{#?}`], ['根號', R`\sqrt{#?}`], ['次方', R`{#?}^{#?}`], ['下標', R`{#?}_{#?}`], ['絕對值', R`\left|#?\right|`], ['公式解', R`x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}`]] },
    { id: 'JEq', label: '方程式', tip: '聯立與乘法公式', icon: R`\begin{cases}x\\y\end{cases}`, items: [['聯立二式', R`\begin{cases}#?\\#?\end{cases}`], ['聯立三式', R`\begin{cases}#?\\#?\\#?\end{cases}`], ['和的平方', R`\left(a+b\right)^2=a^2+2ab+b^2`], ['差的平方', R`\left(a-b\right)^2=a^2-2ab+b^2`], ['平方差', R`a^2-b^2=\left(a+b\right)\left(a-b\right)`]] },
    { id: 'JGeo', label: '幾何', tip: '線段、弧、角、平行、全等', icon: R`\overline{AB}`, items: [['線段', R`\overline{#?}`], ['弧', R`\overparen{#?}`], ['平行', R`\overline{AB}\parallel\overline{CD}`], ['垂直', R`\overline{AB}\perp\overline{CD}`], ['全等', R`\triangle ABC\cong\triangle DEF`], ['相似', R`\triangle ABC\sim\triangle DEF`], ['畢氏定理', 'a^2+b^2=c^2']] },
  ] },
  { group: '高中', menus: [
    { id: 'SAlg', label: '指對數列', tip: '對數、指數、級數', icon: R`\log_a`, items: [['對數', R`\log_{#?}{#?}`], ['分數指數', R`{#?}^{\frac{#?}{#?}}`], ['換底公式', R`\log_ab=\dfrac{\log_cb}{\log_ca}`], ['總和', R`\sum_{k=1}^{n}{#?}`], ['等比級數', R`S_n=\dfrac{a_1\left(1-r^n\right)}{1-r}`]] },
    { id: 'STri', label: '三角', tip: '正弦、餘弦、和角', icon: R`\sin`, items: [['平方關係', R`\sin^2\theta+\cos^2\theta=1`], ['正弦定理', R`\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}=2R`], ['餘弦定理', R`c^2=a^2+b^2-2ab\cos C`], ['正弦和角', R`\sin\left(\alpha+\beta\right)=\sin\alpha\cos\beta+\cos\alpha\sin\beta`], ['餘弦和角', R`\cos\left(\alpha+\beta\right)=\cos\alpha\cos\beta-\sin\alpha\sin\beta`]] },
    { id: 'SVec', label: '向量', tip: '向量、內積、距離', icon: vec('AB'), items: [['向量', vec('#?')], ['向量長度', `\\left|${vec('#?')}\\right|`], ['內積', `${vec('a')}\\cdot${vec('b')}=\\left|${vec('a')}\\right|\\left|${vec('b')}\\right|\\cos\\theta`], ['正射影', `\\left(\\dfrac{${vec('a')}\\cdot${vec('b')}}{\\left|${vec('b')}\\right|^2}\\right)${vec('b')}`], ['點到直線距離', R`d=\dfrac{\left|ax_0+by_0+c\right|}{\sqrt{a^2+b^2}}`]] },
    { id: 'SMat', label: '矩陣', tip: '矩陣、行列式、增廣矩陣', icon: R`\begin{bmatrix}a&b\\c&d\end{bmatrix}`, items: [['2×2 矩陣', mat(2, 2, 'bmatrix')], ['3×3 矩陣', mat(3, 3, 'bmatrix')], ['二階行列式', mat(2, 2, 'vmatrix')], ['三階行列式', mat(3, 3, 'vmatrix')], ['增廣（二元）', R`\left[\begin{array}{cc|c}#?&#?&#?\\#?&#?&#?\end{array}\right]`], ['增廣（三元）', R`\left[\begin{array}{ccc|c}#?&#?&#?&#?\\#?&#?&#?&#?\\#?&#?&#?&#?\end{array}\right]`]] },
    { id: 'SPro', label: '機率', tip: '排列組合、條件機率', icon: R`C^n_k`, items: [['組合', R`C^{#?}_{#?}`], ['排列', R`P^{#?}_{#?}`], ['重複組合', R`H^{#?}_{#?}`], ['條件機率', R`P\left(B\mid A\right)=\dfrac{P\left(A\cap B\right)}{P\left(A\right)}`], ['二項式定理', R`\left(a+b\right)^n=\sum_{k=0}^{n}C^{n}_{k}a^{n-k}b^k`]] },
    { id: 'SCal', label: '微積分', tip: '極限、導數、積分', icon: R`\int`, items: [['極限', R`\lim_{x\to#?}{#?}`], ['數列極限', R`\lim_{n\to\infty}{#?}`], ['定積分', R`\int_{#?}^{#?}{#?}\,dx`], ['不定積分', R`\int{#?}\,dx`], ['導數定義', R`f'\left(a\right)=\lim_{h\to0}\dfrac{f\left(a+h\right)-f\left(a\right)}{h}`]] },
  ] },
];

root.Palette = { PIN, LEVELS: { '國中': JH, '高中': SH, '更多': MORE }, RIBBON };
})(typeof self === 'undefined' ? globalThis : self);
