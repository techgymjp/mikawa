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

  zoneCenter: 0.27, zoneShoulder: 0.54, zoneEdge: 1.05, // 当たり判定の半径
  ptCenter: 1000, ptShoulder: 600, ptEdge: 300,        // 当たった場所の点
  ptPerson: 100,         // 残った人ひとりの点

  helpers: 10,           // アプリ版：広告を見て続ける時に、駆けつける人数（1回の遊びで1度だけ）
  helpSec: 8,            // 続けるかを選ぶ時間（秒）

  bellSec: 3.4, bellSpeed: 1.7,  // 早鐘の長さと、その間の速さの倍率
  guardWatch: 1.1,       // 家来が見ている時間

  url: 'https://techgymjp.github.io/mikawa/',
};

// 8つの場面。実際の一揆の順番に並べる。書いてない数字は CFG と同じ
// env：景色（world.js） / music：曲 / deadly：見つかった人が倒れる / goal：throw 投げる、shoot 撃つ、reach たどり着く、peace 和睦
export const STAGES = [
  { env: 'ripe', suit: 'fern', music: 'sneak', kinds: 'autumn', joke: true, goal: 'throw' },
  { env: 'dusk', music: 'sneak', chant: .5, kinds: 'autumn', joke: true, goal: 'throw', bell: .6, backMin: 2.6, backMax: 5 },
  { env: 'frost', music: 'sneak', kinds: 'winter', joke: true, goal: 'throw', guards: true, backMin: 4, backMax: 7 },
  // 合戦。waves は [この z より奥へ進むと出る, 人数, そのうち弓, わら束の家来]
  { env: 'fort', music: 'battle', battle: true, goal: 'fort', waves: [[40, 8, 0, 0], [24, 11, 3, 0], [8, 12, 4, 2]] },
  { env: 'snow', music: 'battle', chant: .3, battle: true, goal: 'lord', hits: 2, waves: [[40, 9, 0, 0], [30, 12, 3, 2], [20, 13, 4, 0]] },
  { env: 'gate', music: 'battle', battle: true, goal: 'lord', hits: 3, waves: [[40, 10, 2, 0], [28, 12, 4, 0], [16, 14, 4, 3]] },
  // block は、組みついた敵1人ごとに足が遅くなる割合
  { env: 'fog', music: 'battle', chant: .45, battle: true, goal: 'escape', block: .16, waves: [[42, 12, 2, 0], [32, 13, 3, 2], [20, 14, 4, 0], [8, 15, 5, 0], [-4, 15, 5, 0]] },
  { env: 'spring', music: 'peace', chant: .6, kinds: 'spring', goal: 'peace', watch: 2.2 },
];

// 合戦の数字
export const WAR = {
  speed: 3.4, foeSpeed: 2.1,      // 一揆勢と敵の速さ
  hp: 3, foeHp: 4,                // 倒れるまでの回数
  hit: .52, foeHit: .54,          // 当たる割合
  reach: 1.35,                    // やりの届く距離
  volleyCd: 5.5, range: 11.5,     // 一斉に放つ間隔（秒）と届く距離
  slowMin: .3,                    // 囲まれた時の、いちばん遅い足（ふだんを 1 とする）
  waveWait: 6,                    // 敵が少ない時、次の波までの秒
  arrowWarn: 1.35, arrowR: 1.7,   // 矢の印が出てから落ちるまで（秒）と、その広さ
  fearR: 6.2, fear: .5,           // 家康が近いと味方がひるむ距離と、ひるみやすさ
  fence: 170,                     // 柵の丈夫さ
  ptFoe: 30, ptHit: 500,          // 敵ひとり、家康への命中の点
};
