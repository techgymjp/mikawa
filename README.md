# 家康が振り向いた

家康が振り向いたら、全員、ただの農民。1563〜64年の三河一向一揆を8つの場面でたどる、縦画面・指1本の3Dゲーム。場面は1から順に開き、合戦は4場面目から。

遊ぶ：https://techgymjp.github.io/mikawa/

- 秒数・距離・点数の調整：`js/config.js`（数字はここだけ）
- 場面ごとの難しさ・景色・曲：`js/config.js` の `STAGES`　合戦の数字：同じ所の `WAR`
- 文言（20言語）：`js/i18n.js`（共通）と `js/i18n-stage.js`（場面の話）と `js/i18n-battle.js`（合戦）
- 形と質感の道具：`js/shape.js`　顔・手・着物・よろい：`js/people.js`　農民と家康と足軽の動き：`js/models.js`　合戦（4〜7場面目）：`js/battle.js`　景色と水面：`js/world.js`　音と曲：`js/audio.js`　進行：`js/main.js`
- 確かめる：`npm test`
- 手元で動かす：`python3 -m http.server` を実行して `http://localhost:8000/` を開く

ビルドは不要。`main` に入れると GitHub Pages に出る。
`vendor/three.min.js` は three 0.180.0（MIT）から使う部品だけをまとめたもの。題字は Dela Gothic One（SIL OFL 1.1）を使う文字だけに絞ったもの。日本語の題や結果の見出しを変える時は、`assets/title.woff2` も作り直す。
