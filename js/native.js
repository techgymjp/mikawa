// Android アプリ（Capacitor）のときだけ動くもの：広告、シェア、戻るボタン。Web 版では何もしない
import * as snd from './audio.js';
const cap = window.Capacitor, build = window.APP_BUILD || {};                // APP_BUILD はアプリ用のビルドで入る
export const native = !!cap?.isNativePlatform?.();
export const version = build.version || 'dev';
const Plug = native ? cap.Plugins || {} : {}, AdMob = Plug.AdMob;

// ---- 広告（AdMob） ----
const TEST = { inter: 'ca-app-pub-3940256099942544/1033173712', reward: 'ca-app-pub-3940256099942544/5224354917', banner: 'ca-app-pub-3940256099942544/9214589741' }; // Google 公式のテスト用
const REAL = { inter: 'ca-app-pub-6411535997477460/3828454278', reward: 'ca-app-pub-6411535997477460/6184465354', banner: 'ca-app-pub-6411535997477460/5820881154' }; // 本番の広告ユニット ID。空の種類は本番では出さない
const testing = build.ads !== 'production', ids = testing ? TEST : REAL, RETRY = 20000;
let ready = false, showing = false, privacy = false, waiter = null;
const slots = { inter: { load: o => AdMob.prepareInterstitial(o) }, reward: { load: o => AdMob.prepareRewardVideoAd(o) } };
function prepare(k) {
  const s = slots[k]; if (!ready || !ids[k] || s.loaded || s.busy) return; s.busy = true;
  s.load({ adId: ids[k], isTesting: testing }).then(() => { s.loaded = true; }, () => { setTimeout(() => prepare(k), RETRY); }).finally(() => { s.busy = false; });
}
function done(k, ok) { if (!showing) return; showing = false; if (!document.hidden) snd.sleep(false); const w = waiter; waiter = null; prepare(k); w?.(ok); } // バナーは、次の画面が決まってから main.js が出し直す
function show(k, f) {
  if (!ready || showing || !slots[k].loaded) return Promise.resolve(false);
  showing = true; slots[k].loaded = false; banner(); snd.sleep(true);
  return new Promise(r => { waiter = r; f().catch(() => done(k, false)); });
}
// 全画面広告。読み込めていなければ、待たずに先へ進む
export const interstitial = () => show('inter', () => AdMob.showInterstitial());
// リワード広告。最後まで見た時だけ true
let earned = false;
export const reward = () => { earned = false; return show('reward', () => AdMob.showRewardVideoAd()); };
export const rewardReady = () => ready && !showing && !!slots.reward.loaded;
export const adShowing = () => showing;

// バナー。出してよい画面かどうかは main.js が伝える。高さの分だけ画面の下を空ける（CSS の --banner）
let want = false, made = false, on = false, high = 0;
const space = () => document.documentElement.style.setProperty('--banner', (on ? high : 0) + 'px');
export function banner(v = want) {
  want = v; if (!ready || !ids.banner) return; const go = want && !showing; if (go === on) return; on = go; space();
  if (go && !made) { made = true; AdMob.showBanner({ adId: ids.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: testing }).catch(() => { made = on = false; space(); }); }
  else if (go) AdMob.resumeBanner().catch(() => {}); else if (made) AdMob.hideBanner().catch(() => {});
}
export const privacyNeeded = () => privacy;
export const privacyForm = () => AdMob?.showPrivacyOptionsForm().catch(() => {});

async function init() {
  try { await AdMob.initialize({ initializeForTesting: testing }); } catch { return; }
  // EU などで必要な同意の確認。確認そのものが失敗した時は、広告を出せるものとして続ける
  let ok = true;
  try {
    let c = await AdMob.requestConsentInfo(); if (c.status === 'REQUIRED' && c.isConsentFormAvailable) c = await AdMob.showConsentForm();
    ok = c.canRequestAds !== false; privacy = c.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch { /* 続ける */ }
  const L = (n, f) => AdMob.addListener(n, f);
  L('bannerAdSizeChanged', i => { high = i?.height || 0; space(); }); L('bannerAdFailedToLoad', () => { high = 0; space(); });
  L('interstitialAdDismissed', () => done('inter', true)); L('interstitialAdFailedToShow', () => done('inter', false));
  L('onRewardedVideoAdReward', () => { earned = true; }); L('onRewardedVideoAdDismissed', () => done('reward', earned)); L('onRewardedVideoAdFailedToShow', () => done('reward', false));
  ready = ok; prepare('inter'); prepare('reward'); banner();
}
if (AdMob) init();

// ---- 共有メニュー、戻るボタン、アプリを閉じる ----
export async function share(text, url) { try { await Plug.Share.share({ text, url, dialogTitle: document.title }); } catch { /* 閉じただけ */ } }
export const onBack = f => Plug.App?.addListener('backButton', f);
export const exit = () => Plug.App?.exitApp();
