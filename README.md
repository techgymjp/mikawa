# 家康が振り向いた

家康が振り向いたら、全員、ただの農民。1563〜64年の三河一向一揆を8つの場面でたどる、縦画面・指1本の3Dゲーム。場面は1から順に開き、合戦は4場面目から。

遊ぶ：https://techgymjp.github.io/mikawa/

- 秒数・距離・点数の調整：`js/config.js`（数字はここだけ）
- 場面ごとの難しさ・景色・曲：`js/config.js` の `STAGES`　合戦の数字：同じ所の `WAR`
- 文言（20言語）：`js/i18n.js`（共通）と `js/i18n-stage.js`（場面の話）と `js/i18n-battle.js`（合戦）
- 形と質感の道具：`js/shape.js`　顔・手・着物・よろい：`js/people.js`　農民と家康と足軽の動き：`js/models.js`　合戦（4〜7場面目）：`js/battle.js`　景色と水面：`js/world.js`　音と曲：`js/audio.js`　進行：`js/main.js`
- 共有用ページ（日本語以外、`en/` など）：`node scripts/build-share.js` が作る。題や簡単な説明を変えたら作り直す。画像は各フォルダーの `ogp.jpg`
- 確かめる：`npm test`
- 手元で動かす：`python3 -m http.server` を実行して `http://localhost:8000/` を開く

Web 版はビルド不要。`main` に入れると GitHub Pages に出る。
`vendor/three.min.js` は three 0.180.0（MIT）から使う部品だけをまとめたもの。題字は Dela Gothic One（SIL OFL 1.1）を使う文字だけに絞ったもの。日本語の題や結果の見出しを変える時は、`assets/title.woff2` も作り直す。

## Android アプリ

同じゲームを Capacitor で包んだ Android 版（`jp.techgym.mikawa`）。`main` に入れると GitHub Actions が動作確認用の APK を作り、Release に置く。

- Release ページ：https://github.com/techgymjp/mikawa/releases/tag/android-latest
- APK を直接ダウンロード：https://github.com/techgymjp/mikawa/releases/latest/download/mikawa.apk

![Release ページの QR コード](docs/apk-qr.png)

- アプリだけの動き（広告・シェア・戻るボタン）：`js/native.js`　アプリだけの文言（20言語）：`js/i18n-app.js`　駆けつける人数と選ぶ時間：`js/config.js` の `helpers` と `helpSec`
- アプリ用のファイルを作る：`npm ci` のあと `npm run android:sync`（`www/` に作り、`android/` へ写す。`// @web-only` の行は除かれる）
- 動作確認用の APK には、いつも Google のテスト広告が出る。本番の広告 ID は `js/native.js` の `REAL`、AdMob のアプリ ID は `android/app/src/main/res/values/strings.xml` の `admob_app_id` に入れる
- Google Play 用の AAB は、AdMob の本番アプリ ID と、次の Secrets がそろった時だけ作る：`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`
- アップロード鍵（upload.jks）とパスワードは、チャット・AI へのアップロード・リポジトリへのコミットで絶対に共有しない
- ストアの文と画像：`docs/store/`

## ライセンス

[LICENSE](LICENSE) を参照。three.js（MIT）、Dela Gothic One（SIL OFL 1.1）、Capacitor と @capacitor-community/admob（MIT）を使用。
