# 家康が振り向いた

家康が振り向いたら、全員、ただの農民。縦画面・指1本の3Dゲーム（段階1の試作：田んぼ1枚）。

遊ぶ：https://techgymjp.github.io/mikawa/

- 秒数・距離・点数の調整：`js/config.js`（数字はここだけ）
- 文言（20言語）：`js/i18n.js`
- 農民の姿勢・家康：`js/models.js`　田んぼと空：`js/world.js`　音：`js/audio.js`　進行：`js/main.js`
- 確かめる：`npm test`
- 手元で動かす：`python3 -m http.server` を実行して `http://localhost:8000/` を開く

ビルドは不要。`main` に入れると GitHub Pages に出る。
`vendor/three.min.js` は three 0.180.0（MIT）から使う部品だけをまとめたもの。題字は Dela Gothic One（SIL OFL 1.1）を使う文字だけに絞ったもの。日本語の題や結果の見出しを変える時は、`assets/title.woff2` も作り直す。
