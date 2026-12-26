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
      [R`#?\times10^{#?}`, '科學記號'], [R`0.\overline{#?}`, '循環小數'], [R`\begin{array}{r}#?\\#?\\ \hline #?\end{array}`, '直式加減'], [R`#?\enclose{longdiv}{#?}`, '除號'], [R`\begin{aligned}\,&\enspace #?\\#?&\enclose{longdiv}{#?}\\\,&\enspace \underline{#?}\\\,&\enspace #?\end{aligned}`, '直式除法'],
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

// 上排：符號盤；下排：範本盤。分組順序沿用老師熟悉的配置，罕用的放在各盤最後
// [盤名, 盤面顯示, [[LaTeX, 名稱, 顯示用]...]]
const S = s => s.trim().split('|').map(x => { const [t, n, v] = x.trim().split('~'); return v ? [t, n, v] : [t, n]; });
const SYMBOLS = [
  ['關係', R`\le\,\ne`, S(R`=~等於|\ne~不等於|<~小於|>~大於|\le~小於等於|\ge~大於等於|\leqq~小於等於（雙線）|\geqq~大於等於（雙線）|\approx~約等於|\equiv~同餘、恆等|\cong~全等|\sim~相似|\parallel~平行~\mathrel{/\!/}|\perp~垂直|\propto~正比|\ll~遠小於|\gg~遠大於`)],
  ['空格刪節', R`\cdots`, S(R`\cdots~刪節號（中）|\ldots~刪節號（下）|\vdots~直點|\ddots~斜點|\,~窄空格~\text{窄}|\;~中空格~\text{中}|\quad~寬空格~\text{寬}`)],
  ['標記', R`\bar{x}\;x'`, S(R`'~撇|''~兩撇|\bar{#@}~橫槓|\hat{#@}~帽號|\tilde{#@}~波浪|\dot{#@}~點|\ddot{#@}~兩點|\cancel{#@}~劃掉|\enclose{circle}{#?}~圈號~\enclose{circle}{1}|\boxed{#@}~加框|\mathbf{#@}~粗體|\text{#?}~文字~\text{文字}`)],
  ['運算', R`\pm\times`, S(R`+~加|-~減|\times~乘|\div~除|\pm~正負|\mp~負正|\cdot~點乘|:~比|\ast~星號|\circ~合成|\oplus~圈加|\otimes~圈乘`)],
  ['箭頭', R`\to\Rightarrow`, S(R`\to~右箭頭|\Rightarrow~推得|\Leftrightarrow~等價|\leftarrow~左箭頭|\Leftarrow~左推|\leftrightarrow~雙向|\uparrow~上|\downarrow~下|\nearrow~遞增|\searrow~遞減|\mapsto~對應|\rightleftharpoons~可逆`)],
  ['邏輯', R`\therefore\because`, S(R`\therefore~所以|\because~因為|\forall~對所有|\exists~存在|\neg~非|\land~且|\lor~或`)],
  ['集合', R`\in\cup`, S(R`\in~屬於|\notin~不屬於|\cup~聯集|\cap~交集|\subset~包含於|\subseteq~包含於或等於|\supset~包含|\varnothing~空集合|\mathbb{R}~實數|\mathbb{Q}~有理數|\mathbb{Z}~整數|\mathbb{N}~自然數|\mathbb{C}~複數`)],
  ['幾何其他', R`\angle\triangle`, S(R`^{\circ}~度|\angle~角|\triangle~三角形|\square~正方形|\odot~圓|\infty~無限大|\%~百分號|!~階乘|\mid~使得、條件|\nmid~不整除|\partial~偏微分|\nabla~梯度`)],
  ['希臘小寫', R`\alpha\beta`, S(R`\alpha~alpha|\beta~beta|\gamma~gamma|\theta~theta|\phi~phi|\pi~pi|\sigma~sigma|\mu~mu|\lambda~lambda|\omega~omega|\delta~delta|\varepsilon~epsilon|\rho~rho|\tau~tau|\varphi~phi（手寫）|\eta~eta|\kappa~kappa|\nu~nu|\xi~xi|\zeta~zeta|\iota~iota|\upsilon~upsilon|\chi~chi|\psi~psi`)],
  ['希臘大寫', R`\Delta\Omega`, S(R`\Delta~Delta|\Omega~Omega|\Sigma~Sigma|\Pi~Pi|\Gamma~Gamma|\Theta~Theta|\Lambda~Lambda|\Phi~Phi|\Psi~Psi|\Xi~Xi`)],
];
const TEMPLATES = [
  ['括號', R`\left(\square\right)`, S(R`\left(#@\right)~小括號|\left[#@\right]~中括號|\left\{#@\right\}~大括號|\left|#@\right|~絕對值|\left\langle#@\right\rangle~角括號|\left[#?,#?\right]~閉區間|\left(#?,#?\right]~左開右閉|\left[#?,#?\right)~左閉右開|\begin{cases}#?\\#?\end{cases}~聯立二式|\begin{cases}#?\\#?\\#?\end{cases}~聯立三式|\left.#@\right|~右直線|\lfloor#@\rfloor~下取整|\lceil#@\rceil~上取整`.replaceAll('|#@\\right|', '\u0001').replaceAll('.#@\\right|', '\u0002')).map(x => x.map(y => y.replace('\u0001', '|#@\\right|').replace('\u0002', '.#@\\right|')))],
  ['分數根號', R`\dfrac{\square}{\square}`, S(R`\dfrac{#@}{#?}~分數|\frac{#@}{#?}~小分數~{}^{\frac{\square}{\square}}|#?\dfrac{#?}{#?}~帶分數|\sqrt{#@}~根號|\sqrt[#?]{#@}~n 次方根|#?\sqrt{#?}~係數根號|#?/#?~斜線分數|\enclose{longdiv}{#@}~除號|\begin{array}{r}#?\\#?\\ \hline #?\end{array}~直式加減|\begin{aligned}\,&\enspace #?\\#?&\enclose{longdiv}{#?}\\\,&\enspace \underline{#?}\\\,&\enspace #?\end{aligned}~直式除法`)],
  ['上下標', R`x^{\square}`, S(R`#@^{#?}~上標|#@_{#?}~下標|#@_{#?}^{#?}~上下標|#@^{2}~平方|#@^{3}~立方|#@^{-1}~反、倒數|#@^{\frac{#?}{#?}}~分數指數|{}^{#?}_{#?}#?~左上下標|\log_{#?}{#?}~對數|\overset{#?}{#@}~正上方|\underset{#?}{#@}~正下方`)],
  ['總和極限', R`\sum`, S(R`\sum_{k=1}^{n}{#?}~總和 k=1 到 n|\sum_{#?}^{#?}{#?}~總和|\sum{#?}~總和（無上下限）|\lim_{x\to#?}{#?}~極限|\lim_{n\to\infty}{#?}~數列極限|\prod_{#?}^{#?}{#?}~連乘|\bigcup_{#?}^{#?}{#?}~大聯集|\bigcap_{#?}^{#?}{#?}~大交集`)],
  ['積分', R`\int`, S(R`\int{#?}\,dx~不定積分|\int_{#?}^{#?}{#?}\,dx~定積分|\left[#?\right]_{#?}^{#?}~代入上下限|\dfrac{d#?}{d#?}~導數|\iint{#?}~二重積分|\oint{#?}~環積分|\dfrac{\partial#?}{\partial#?}~偏導數`)],
  ['線與向量', R`\overrightharpoon{\square}`, S(R`\overrightharpoon{#@}~向量|\overline{#@}~線段|\overleftrightarrow{#@}~直線|\ray{#@}~射線~\overrightarrow{\square}|\overparen{#@}~弧|\underline{#@}~底線|\overbrace{#@}^{#?}~上大括號|\underbrace{#@}_{#?}~下大括號`)],
  ['標示箭頭', R`\xrightarrow{\square}`, S(R`\xrightarrow{#?}~上方有字|\xrightarrow[#?]{#?}~上下有字|\xleftarrow{#?}~左箭頭|\xleftrightarrow{#?}~雙向箭頭`)],
  ['矩陣', R`\begin{bmatrix}\cdot&\cdot\\\cdot&\cdot\end{bmatrix}`, [
    [mat(2, 2, 'bmatrix'), '2×2 矩陣'], [mat(2, 1, 'bmatrix'), '2×1 矩陣'], [mat(2, 3, 'bmatrix'), '2×3 矩陣'], [mat(3, 3, 'bmatrix'), '3×3 矩陣'], [mat(3, 1, 'bmatrix'), '3×1 矩陣'], [mat(2, 2, 'vmatrix'), '二階行列式'], [mat(3, 3, 'vmatrix'), '三階行列式'],
    [R`\left[\begin{array}{cc|c}#?&#?&#?\\#?&#?&#?\end{array}\right]`, '增廣（二元）'], [R`\left[\begin{array}{ccc|c}#?&#?&#?&#?\\#?&#?&#?&#?\\#?&#?&#?&#?\end{array}\right]`, '增廣（三元）'], [R`\begin{aligned}#?&=#?\\&=#?\end{aligned}`, '等號對齊'], [R`\begin{array}{c|ccccc}x&&#?&&#?&\\ \hline f'\left(x\right)&&0&&0&\\ \hline f\left(x\right)&&#?&&#?&\end{array}`, '增減表']]],
];

// 分類大按鈕列：國中一組、高中一組
const TABS = {
  '國中': JH,
  '高中': SH,
};

// Word 功能區。左到右：插入、符號、範本、常用公式、編輯與轉換
const pick = (list, name, n) => list.find(x => x[0] === name)[2].slice(0, n).map(x => [x[1], x[0]]);
const f = (o, u, ...names) => names.map(n => o[u].f.find(x => x[0] === n));
const RIBBON = [
  { group: '符號', menus: [
    { id: 'YRel', label: '關係', tip: '等於、不等於、全等、相似、平行、垂直', icon: R`\le`, items: pick(SYMBOLS, '關係', 14) },
    { id: 'YOpr', label: '運算', tip: '乘、除、正負、點乘', icon: R`\pm`, items: pick(SYMBOLS, '運算', 9) },
    { id: 'YArr', label: '箭頭邏輯', tip: '推得、等價、所以、因為', icon: R`\Rightarrow`, items: [...pick(SYMBOLS, '邏輯', 2), ...pick(SYMBOLS, '箭頭', 10)] },
    { id: 'YSet', label: '集合', tip: '屬於、交集、聯集、數系', icon: R`\in`, items: pick(SYMBOLS, '集合', 13) },
    { id: 'YGeo', label: '幾何其他', tip: '度、角、三角形、無限大', icon: R`\angle`, items: pick(SYMBOLS, '幾何其他', 10) },
    { id: 'YGrk', label: '希臘字母', tip: 'α β θ π σ Δ', icon: R`\theta`, items: [...pick(SYMBOLS, '希臘小寫', 13), ...pick(SYMBOLS, '希臘大寫', 3)] },
  ] },
  { group: '範本', menus: [
    { id: 'TFra', label: '分數根號', tip: '分數、帶分數、根號', icon: R`\dfrac{a}{b}`, items: pick(TEMPLATES, '分數根號', 10) },
    { id: 'TScr', label: '上下標', tip: '次方、下標、對數', icon: R`x^n`, items: pick(TEMPLATES, '上下標', 11).filter(x => x[0] !== '左上下標') },
    { id: 'TFen', label: '括號聯立', tip: '括號、絕對值、聯立', icon: R`\begin{cases}x\\y\end{cases}`, items: pick(TEMPLATES, '括號', 11) },
    { id: 'TBar', label: '線與向量', tip: '向量、線段、直線、射線、弧', icon: vec('AB'), items: pick(TEMPLATES, '線與向量', 8) },
    { id: 'TSum', label: '總和積分', tip: '總和、極限、積分', icon: R`\sum`, items: [...pick(TEMPLATES, '總和極限', 5), ...pick(TEMPLATES, '積分', 4)] },
    { id: 'TMat', label: '矩陣', tip: '矩陣、行列式、增廣矩陣、增減表', icon: R`\begin{bmatrix}a&b\\c&d\end{bmatrix}`, items: pick(TEMPLATES, '矩陣', 11) },
  ] },
  { group: '常用公式', menus: [
    { id: 'FJun', label: '國中', tip: '國中常用公式', icon: R`a^2`, items: [...f(JH, '方程式', '公式解', '和的平方', '差的平方', '平方差'), ...f(JH, '函數數列', '頂點式', '等差第 n 項', '等差級數', '等比第 n 項'), ...f(JH, '幾何', '畢氏定理', '兩點距離', '扇形面積', '全等', '相似')] },
    { id: 'FAlg', label: '高中代數', tip: '指對數、數列級數、排列組合', icon: R`\log_a`, items: [...f(SH, '指數對數', '分數指數', '對數相加', '對數相減', '換底公式'), ...f(SH, '數列級數', '等比級數', '連續和', '平方和'), ...f(SH, '排組機率', '組合數', '重複組合', '二項式定理', '條件機率', '貝氏定理')] },
    { id: 'FGeo', label: '高中幾何', tip: '三角、向量、距離公式', icon: R`\sin`, items: [...f(SH, '三角', '正弦定理', '餘弦定理', '面積', '正弦和角', '餘弦和角', '正弦倍角', '疊合'), ...f(SH, '向量空間', '內積', '正射影', '柯西不等式', '點到平面距離'), ...f(SH, '直線與圓', '點到直線距離', '圓標準式')] },
  ] },
];

// 編輯時的快速鍵，和 MathType 相同
const KEYS = [['ctrl+f', '\\dfrac{#@}{#?}', '分數'], ['ctrl+r', '\\sqrt{#@}', '根號'], ['ctrl+h', '#@^{#?}', '上標'], ['ctrl+l', '#@_{#?}', '下標'], ['ctrl+j', '#@_{#?}^{#?}', '上下標'], ['ctrl+9', '\\left(#@\\right)', '小括號'], ['ctrl+[', '\\left[#@\\right]', '中括號'], ['ctrl+i', '\\int_{#?}^{#?}{#?}\\,dx', '定積分'], ['ctrl+m', '\\begin{bmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{bmatrix}', '3×3 矩陣']];

root.Palette = { KEYS, PIN, SYMBOLS, TEMPLATES, TABS, RIBBON };
})(typeof self === 'undefined' ? globalThis : self);
