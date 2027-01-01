// 遊びの数字は、すべてここにまとめる。調整する時はこのファイルだけを直す。
export const CFG = {
  people: 30,            // 農民の人数
  distance: 60,          // 家康までの距離（メートル）
  speed: 2.5,            // 進む速さ（メートル毎秒）
  throwDistance: 5,      // 泥だんごを投げられる距離
  hitsToWin: 3,          // 当てる数

  backMin: 3, backMax: 6, // 背中を向けている時間（秒。合図の時間も含む）
  cue: 0.5,              // 振り向き始める前の合図（秒）
  turn: 0.35,            // 肩が回りきるまで（秒）。見つかるのは回りきってから
  watch: 2,              // 見ている時間（秒）

  stopLagMax: 0.3,       // 指を離してから止まるまでの個人差（0〜この秒数）
  spotSpread: 0.8,       // 見られ始めてから目が合うまでの個人差（0〜この秒数）

  ballFlight: 0.5,       // 泥だんごが飛ぶ時間
  throwMotion: 0.3,      // 投げる動作の時間。この間に見られると目が合う
  afterHit: 0.3,         // 当たってから次の合図までの最短時間
  sway: 0.9,             // 投げる場面で、馬が左右に動く幅
  flickMin: 28,          // はじいたと見なす最小の長さ（px）

  zoneCenter: 0.3, zoneShoulder: 0.62, zoneEdge: 1.05, // 当たり判定の半径
  ptCenter: 1000, ptShoulder: 600, ptEdge: 300,        // 当たった場所の点
  ptPerson: 100,         // 残った人ひとりの点

  url: 'https://techgymjp.github.io/mikawa/',
};
