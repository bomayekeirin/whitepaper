// 2026-12-17：JLC は題名に場の名前とレースの中継らしい語があるものだけ（配信予定も）。配信予定は12時間以内・予想番組らしい題名を除く。配信予定は近い順に5つ覚える
// ホワイトペーパー live.js 第1版（2026-12-11）
// 開催ページの「ライブ中継 を見る」（ボンバイエ指示・共通）。その場の YouTube の中継の、いま放送中の動画を割り出して返す
//   GET /api/live/<ページID> → { state: live|upcoming|none|unknown, video_id, channel_id, title, start_at }
//   作りは BattleBank（worker.js の resolveLive・apiLiveNow）にならう：
//     ・チャンネルを指定する埋め込み（embed/live_stream?channel=）は、開催中の場で「この動画は再生できません」になる（BattleBank が 2026-10-07 に確認）
//     ・そこで YouTube の公式の API（Data API v3）で、チャンネルの「アップロード済み」の新しい50件から、いま放送中の動画を探す（playlistItems.list 1単位＋videos.list 1単位）
//     ・キーは Worker の秘密の値 YT_API_KEY（ボンバイエが新しく作る。コード・データベース・チャットには置かない）。アドレスに付けずヘッダーで送る
//     ・結果はチャンネルごとに覚える（放送中5分・開始が近い1分・配信なし2分・開始が先5分）。1日に使う単位に上限（YT_DAILY_LIMIT、既定 3000）
//     ・キーが無いとき・上限を超えたときは state: unknown（ページはチャンネルを指定する埋め込みで出す）
//   チャンネル：競輪は BattleBank の LIVE_DEFAULTS（各場の公式）と同じ。ボートは 2026-12-11 に YouTube を調べて決めた（下の BOAT_LIVE）。
//     1つの場に、レースの中継のチャンネルと番組のチャンネルがある所は、レースの中継を先に。放送中が2本以上なら、題名が中継らしいもの（「レースライブ」「1〜12R」など）を選ぶ
const now = () => Math.floor(Date.now() / 1000);
const VIDEO_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_RE = /^UC[A-Za-z0-9_-]{22}$/;
const TTL = { live: 300, upcoming_far: 300, upcoming: 60, none: 120, unknown: 60 };
const SOON = 1200;
const DAILY = 3000;

// 競輪（BattleBank worker.js の LIVE_DEFAULTS と同じ。2026-12-11 に写した）
export const KEIRIN_LIVE = {
  hakodate: 'UC7Ehq9agmTeznt6XjZ5faLw', aomori: 'UCosOaqq60s3QAenTONNxUuQ', iwakidaira: 'UCTrT1fwMS9cOePzW_Z0TQfw', yahiko: 'UCYOGwSM8IwydT0VLUKv5qKg',
  maebashi: 'UCtn0XkksabeXWF2Omyg6JEQ', toride: 'UCDeV-cyqnTnoCCjz2Dm7VNA', utsunomiya: 'UCXKIA4ppNI_5lYFS3Eke39A', omiya: 'UCjdy4VH5HnofysPTcqiwTdg',
  seibuen: 'UCPqtPpQwwWArIS_zTl7A9XQ', keiokaku: 'UCHdHXMKeFSZ3PxSUtpp90ng', tachikawa: 'UCvG1ViOoCDUqLrjbJsPhwzg', matsudo: 'UCEYoRewzhZWzP9OHaAFE8gA',
  chiba: 'UCxehdZntrAfpHnaNGlg_WJQ', kawasaki: 'UCtU7gR5VCpvQjtVPykL4EUA', hiratsuka: 'UCvfTQBD1nQ8kAqwdrnTN-_g', odawara: 'UCNgccovrnvwUqSBaqoqrtfA',
  ito: 'UC3CT-xL9H2UW4PMA2Hg1FjA', shizuoka: 'UCoPaxOy8ch2ydfgL1cpwhvQ', nagoya: 'UCgf3cKAiLdTAset5YVGN4Rw', gifu: 'UCs2ed7DZGQ-YKsCOX6NGyZQ',
  ogaki: 'UCcDTb_mchV4oxxQ2CfGSHFA', toyohashi: 'UC8mS4Ao44gjBbi8nFrP4fNg', toyama: 'UCvVIZOHj843xo_QSnjY62Lg', matsusaka: 'UCOZRGa_L_saD0ObvDtzG22Q',
  yokkaichi: 'UCPibXjT_mINGifM1gi7ja0g', fukui: 'UCypKxtT2sGParvK54JMeWfw', nara: 'UCAHgvI8-zib9yOA2suyjGcg', mukomachi: 'UCdBuL72WRnKDIvAekxS2NxQ',
  wakayama: 'UCu_WLHra6mfVBHj5qVz5Rbw', kishiwada: 'UChHOZZ-KJgahUia5vxQnvNw', tamano: 'UCiKs6agRQVxz1RRPHSX-Oaw', hiroshima: 'UCC-MHu8wH3xWu8M93nzszBQ',
  hofu: 'UC42l0MgmrF_tIfaMAPVvUKA', takamatsu: 'UCWFvocB4sfX4wVXWaB4-SBg', komatsushima: 'UCnfVl6Q_xov3Wf45NdWE1Eg', kochi: 'UCcnE1XfjoFEDL5GeWRk2DgQ',
  matsuyama: 'UCX3xb9FwC7jL_ZnVmoyzgDg', kokura: 'UCgOTgI9mi1XXYWs-J50FvHw', kurume: 'UCh7mcNayAkEXneLmnFZwzbQ', takeo: 'UClqmxHvzzOOWnpNdznfM28A',
  sasebo: 'UCHsrH9sBqz9uDKggEKGsOFw', beppu: 'UCxUAWJYLRXK2GFl9Nz7lJXA', kumamoto: 'UCuhDz3wM73NDTg4IPMNlKhQ',
};
// ボート（2026-12-11 に YouTube の検索で調べた。✓＝この日にレースの中継の放送中を見た）
const JLC = 'UC35TRecEk9N5FAj2a--PAkg';      // ボートレース公式映像配信 JLCレジャーチャンネル（場の名前が題名に【戸田】のように入る。どの場にも最後に足す）
export const BOAT_LIVE = {
  '01': ['UCT2pRt_me0tOA8B2sakEv7Q'],                                   // ボートレース桐生（公式）
  '02': ['UCoLCf3aVRMSukwetHfn1p1A'],                                   // ボートレース戸田 ✓「戸田レースライブ」
  '03': ['UCpNAwETM_vPV2Skumzc_KMA'],                                   // ボートレース江戸川公式チャンネル
  '04': ['UCGExstl4XKMun5eY9V0zlSg', 'UCE4G58QV9IpGHTRLDE__8iA'],     // Tokyo Bay TV【ボートレース平和島公式】、ボートレース平和島
  '05': ['UC4lvZQUptR8m5VDSu49xCGQ'],                                   // ボートレース多摩川【公式】 ✓
  '06': ['UC216-Ja4Zf0bZliGZKlK1EA', 'UCGZig6i5JrZ33jjW2GG6Bzw'],     // レースライブ【公式】ボートレース浜名湖、ボートレース浜名湖【公式】
  '07': ['UCb0W4K_Uc-GEmVqgYR3BvFA', 'UCZhuyNQgLORLjgl8hlA7uHw'],     // BOATRACE蒲郡 ✓「最終日ライブ」、蒲郡公式（番組）
  '08': ['UCu9lPbAk1MosTGm2yQ4BapQ'],                                   // ボートレースとこなめ公式チャンネル
  '09': ['UCP1tQTBYLTYoO93Gzv3ZHZQ', 'UCEUXzh5FRxDneaLvv0YdEfQ'],     // 【レースLIVE】津ぅライブチャンネル ✓、津ぅ公式
  '10': ['UCu-yP6WJQ0zcx5nmWhxvJEg'],                                   // 「公式」ボートレース三国
  '11': ['UC30RhFtmxLH1Hivcwr0qQoA', 'UCLbcsJqsT5Qa1axpYcOBpmg'],     // びわこ【公式サブ】 ✓「場内映像配信」、【公式メイン】
  '12': ['UCDQ-XvDr4qhJPlD5sWQf_Og', 'UCW3AReETO-oDmEoE-m3i7dQ'],     // Boat Race Live SUMINOE、住之江公式
  '13': ['UC-vpH4QQKPwsqsbESOfNgZQ'],                                   // ボートレース尼崎【公式】 ✓
  '14': ['UCd8rJfg7p8qsASOEIIwAinQ'],                                   // ボートレースなると公式ちゃんねる
  '15': ['UC2CWDMG18mpBGXkI9KHdACQ'],                                   // BOATRACEまるがめ
  '16': ['UC6IrOXVuw6xXLl1qJqYUrsg'],                                   // boatracekojima
  '17': ['UCxvYC6PPCsy2_p0tGuvIv5w'],                                   // ボートレース宮島チャンネル【公式】
  '18': ['UCqyq1Dav7D5ztEl_ierxsjw'],                                   // ボートレース徳山
  '19': ['UC4i1Cz4pFYe8LI1pAFbC5kQ', 'UCl-7IwVjJHzWUhqxz7hwY1w'],     // 下関公式（レースLIVE） ✓、下関公式 ✓
  '20': ['UCll--OtE3eJpzb4uwX8MX9A'],                                   // ボートレース若松公式チャンネル ✓
  '21': ['UCeyQwUd3H1p-e4R50yJ6K7Q'],                                   // 【公式】ボートレース芦屋
  '22': ['UCgyb8el3rLkg8i0bEMboQhA'],                                   // ボートレース福岡
  '23': ['UCO6ycDxAk-5OHAiKc71gNSQ'],                                   // BOATRACEからつ
  '24': ['UC1ZE5z-vuh0wLdAPSpvnZ9g', 'UCPLb9R1EIqxNBy8Qzcrz8Wg'],     // 【公式】ボートレース大村（レースライブch）、大村 Official
};

const raceScore = (title, venue) => {
  const t = String(title || '');
  let s = 0;
  if (/レースライブ|レースLIVE|レース\s*LIVE|場内映像|1[〜~～-]12R|1R[〜~～-]12R|ボートレースライブ|中継|LIVE配信|ライブ/i.test(t)) s += 2;
  if (/\d{1,2}R/.test(t)) s += 1;
  if (venue && t.includes(venue)) s += 1;
  if (/予想|番組|バラエティ|トーク|ドキュメント|TV【|どちゃんこ/.test(t)) s -= 1;
  return s;
};

async function getSetting(env, name) { const r = await env.DB.prepare('SELECT value FROM wp_settings WHERE name = ?').bind(name).first(); return r ? r.value : null; }
async function setSetting(env, name, value) { await env.DB.prepare('INSERT OR REPLACE INTO wp_settings (name, value) VALUES (?, ?)').bind(name, value).run(); }
const ytDay = (t) => new Date((t - 8 * 3600) * 1000).toISOString().slice(0, 10);

async function spend(env, n) {
  const day = ytDay(now());
  let q = null;
  try { q = JSON.parse((await getSetting(env, 'yt_quota')) || 'null'); } catch (e) { q = null; }
  if (!q || q.day !== day) q = { day, units: 0 };
  const lim = env.YT_DAILY_LIMIT ? Number(env.YT_DAILY_LIMIT) : DAILY;
  if (q.units + n > lim) return false;
  q.units += n;
  await setSetting(env, 'yt_quota', JSON.stringify(q));
  return true;
}
async function ytApi(env, path, params) {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  try {
    const res = await fetch(u.href, { signal: AbortSignal.timeout(6000), headers: { 'X-Goog-Api-Key': env.YT_API_KEY, Accept: 'application/json' } });
    if (!res.ok) return { ok: false, error: 'http_' + res.status };
    return { ok: true, data: await res.json() };
  } catch (e) { return { ok: false, error: 'fetch_failed' }; }
}

// 1つのチャンネルの、いま放送中・開始前の動画（覚えた結果があればそれを返す）
async function channelNow(env, cid) {
  const t = now();
  const key = 'live_now:' + cid;
  let c = null;
  try { c = JSON.parse((await getSetting(env, key)) || 'null'); } catch (e) { c = null; }
  if (c && c.until > t) return c;
  if (!(await spend(env, 2))) return { state: 'unknown', reason: 'quota' };
  const pl = await ytApi(env, 'playlistItems', { part: 'contentDetails', playlistId: 'UU' + cid.slice(2), maxResults: '50' });
  if (!pl.ok) return { state: 'unknown', reason: pl.error };
  const ids = (pl.data.items || []).map((x) => x.contentDetails && x.contentDetails.videoId).filter((v) => VIDEO_RE.test(v || ''));
  let out = { state: 'none' };
  if (ids.length) {
    const vs = await ytApi(env, 'videos', { part: 'snippet,liveStreamingDetails,status', id: ids.join(',') });
    if (!vs.ok) return { state: 'unknown', reason: vs.error };
    const live = [], up = [];
    for (const v of vs.data.items || []) {
      const lb = v.snippet && v.snippet.liveBroadcastContent;
      const emb = !v.status || v.status.embeddable !== false;
      const title = (v.snippet && v.snippet.title) || '';
      if (lb === 'live' && emb) live.push({ id: v.id, title });
      if (lb === 'upcoming') { const st = Date.parse((v.liveStreamingDetails || {}).scheduledStartTime || '') / 1000; if (st) up.push({ id: v.id, title, st }); }
    }
    up.sort((a, b) => a.st - b.st);
    // 放送中は全部覚える（JLC のように1つのチャンネルで何場も流す所があるため。選ぶのは liveNow）
    if (live.length) out = { state: 'live', lives: live.map((x) => ({ id: x.id, title: x.title })) };
    // 2026-12-17：配信予定も近い順に5つまで覚える（いちばん近いのが番組で、レースの中継がその後ということがあるため。選ぶのは liveNow）
    else if (up.length) out = { state: up[0].st - t < SOON ? 'upcoming' : 'upcoming_far', video_id: up[0].id, title: up[0].title, start_at: up[0].st, ups: up.slice(0, 5) };
  }
  out.until = t + (TTL[out.state] || 120);
  await setSetting(env, key, JSON.stringify(out));
  return out;
}

// 2026-12-17（ボンバイエ決定）：ボートは YouTube に中継が無いとき、BOATRACE振興会の公式配信 BOATCAST を出す（全24場）
//   再生画面 https://front.player.boatrace-cdn.jp/player/live?service=boatcast&stadium=14naruto&sourceType=mix&dvr=1
//   配信の時間は /setting/live/<場>/setting.json の mix_live（start_at・end_at）。5分しまっておく
export const BOATCAST = { '01': 'kiryu', '02': 'toda', '03': 'edogawa', '04': 'heiwajima', '05': 'tamagawa', '06': 'hamanako', '07': 'gamagori', '08': 'tokoname',
  '09': 'tsu', '10': 'mikuni', '11': 'biwako', '12': 'suminoe', '13': 'amagasaki', '14': 'naruto', '15': 'marugame', '16': 'kojima', '17': 'miyajima', '18': 'tokuyama',
  '19': 'shimonoseki', '20': 'wakamatsu', '21': 'ashiya', '22': 'fukuoka', '23': 'karatsu', '24': 'omura' };
const BC_HOST = 'https://front.player.boatrace-cdn.jp';
async function boatcastNow(env, code) {
  if (!BOATCAST[code]) return { state: 'none' };
  const slug = code + BOATCAST[code];
  const t = now();
  const key = 'bc_now:' + slug;
  let c = null;
  try { c = JSON.parse((await getSetting(env, key)) || 'null'); } catch (e) { c = null; }
  if (!c || !(c.until > t)) {
    let st = null, en = null;
    try {
      const r = await fetch(`${BC_HOST}/setting/live/${slug}/setting.json?t=${t}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (r.ok) { const j = await r.json(); const m = j && j.mix_live; if (m) { st = Math.floor(Date.parse(m.start_at) / 1000) || null; en = Math.floor(Date.parse(m.end_at) / 1000) || null; } }
    } catch (e) { /* 取れなければ「無し」 */ }
    c = { st, en, until: t + 300 };
    await setSetting(env, key, JSON.stringify(c));
  }
  const url = `${BC_HOST}/player/live?service=boatcast&stadium=${slug}&sourceType=mix&dvr=1`;
  if (c.st && c.en && t >= c.st && t < c.en) return { state: 'live', embed_url: url };
  if (c.st && c.st > t && c.st - t < 12 * 3600) return { state: 'upcoming', start_at: c.st, embed_url: url };
  return { state: 'none' };
}

export async function liveNow(env, page) {
  // 2026-12-17（ボンバイエ決定）：ボートは全24場とも BOATCAST だけ（YouTube は見ない。番組や別の場の配信を拾わない・YouTube の上限を使わない）
  if (page.sport === 'boat') {
    const bc = await boatcastNow(env, page.venue_code);
    if (bc.state === 'live') return { state: 'live', source: 'boatcast', embed_url: bc.embed_url };
    if (bc.state === 'upcoming') return { state: 'upcoming', source: 'boatcast', start_at: bc.start_at, embed_url: bc.embed_url };
    return { state: 'none', source: 'boatcast' };
  }
  const chans = page.sport === 'boat' ? [...(BOAT_LIVE[page.venue_code] || []), JLC] : [KEIRIN_LIVE[page.venue_code]].filter(Boolean);
  const vname = String(page.venue_name || '').replace(/競輪(場)?$/, '');
  const base = { channel_id: chans[0] || null };
  if (!chans.length) return { state: 'none', reason: 'no_channel', ...base };
  if (!env.YT_API_KEY && page.sport !== 'boat') return { state: 'unknown', reason: 'no_key', ...base };
  let best = null, upcoming = null, unknown = null;
  if (!env.YT_API_KEY) unknown = 'no_key';
  for (const cid of unknown ? [] : chans) {
    if (!CHANNEL_RE.test(cid)) continue;
    const r = await channelNow(env, cid);
    if (r.state === 'unknown') { unknown = r.reason || 'unknown'; break; }
    // 2026-12-17（ボンバイエ指摘：鳴門のページが JLC の大村グランプリの番組の配信予定につながった）
    //   JLC は、題名に場の名前があり、かつレースの中継らしい題名（raceScore 2 以上）のものだけ。配信予定も同じ
    //   配信予定は12時間以内に始まるものだけ（先の開催の配信予定を出さない）。場のチャンネルの配信予定は、予想番組らしい題名（raceScore が負）を除く
    const okJ = (x) => cid !== JLC || (x.title.includes(vname) && raceScore(x.title, vname) >= 2);
    for (const x of r.lives || []) {
      if (!okJ(x)) continue;
      const sc = raceScore(x.title, vname);
      if (!best || sc > best.score) best = { video_id: x.id, title: x.title, score: sc, channel_id: cid };
    }
    if ((r.state === 'upcoming' || r.state === 'upcoming_far') && !upcoming) {
      const list = r.ups || [{ id: r.video_id, title: r.title, st: r.start_at }];
      const u = list.find((x) => okJ(x) && raceScore(x.title, vname) >= 0 && x.st - now() < 12 * 3600);
      if (u) upcoming = { video_id: u.id, title: u.title, start_at: u.st, channel_id: cid };
    }
    if (best && best.score >= 2) break;      // 中継らしい放送中が見つかったら、それ以上は調べない
  }
  if (best) return { state: 'live', video_id: best.video_id, title: best.title, channel_id: best.channel_id };
  // ボート：YouTube に放送中が無ければ BOATCAST
  const bc = page.sport === 'boat' ? await boatcastNow(env, page.venue_code) : { state: 'none' };
  if (bc.state === 'live') return { state: 'live', source: 'boatcast', embed_url: bc.embed_url, ...base };
  if (unknown) return { ...base, state: 'unknown', reason: unknown };
  if (upcoming) return { state: 'upcoming', video_id: upcoming.video_id, title: upcoming.title, start_at: upcoming.start_at, channel_id: upcoming.channel_id };
  if (bc.state === 'upcoming') return { state: 'upcoming', source: 'boatcast', start_at: bc.start_at, embed_url: bc.embed_url, ...base };
  return { state: 'none', ...base };
}
