// ホワイトペーパー little.js 第3版（2026-12-09）  ※第3版：レースごとの weather_ahead（4時間前からの予報）  ※第2版：ボートの live_result（レースごとの結果ページの値）、競輪の結果に WinTicket の生データ  ※第1版（2026-12-08）
// リトル（lhh／Muse）が取りに来る置き場。こちらで取得した情報を、開催ごとに1つの束（JSON）にまとめて返す。
//   方針（2026-12-08 ボンバイエ）：AI を極力動かさない。取得はこちらで行い、同じ場所に置く。リトルはここに来るだけで
//   コメント要約・時事ネタ・買い目の生成に移れる。渡し方は「リトルが取りに来る」（ボンバイエ決定）。
//   窓口（認証は Authorization: Bearer リトル用トークン。素材フックとは別）：
//     GET /api/little/meetings?date=YYYY-MM-DD   … その日に開催中・開催前日のページの一覧と、そろい具合
//     GET /api/little/meeting/ページID?date=…     … 開催の束。date を付けるとその日だけ（付けないと全日程）
//   束はその都度 DB から組み立てる（取得のたびに作り直さない）。発言・数値は手を加えずに入れる。

import { venueInfo, venueStats } from './venue-stats.js';
const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const hm = (ts) => (Number.isFinite(ts) ? new Date((ts + 9 * 3600) * 1000).toISOString().slice(11, 16) : null);
const parse = (s) => { if (!s) return null; try { return JSON.parse(s); } catch (e) { return null; } };
const dayList = (p) => { const out = []; for (let d = p.start_date; d <= p.end_date; d = addDays(d, 1)) out.push(d); return out; };
export const BUNDLE_VERSION = 1;

function meetingOf(p) {
  return {
    page_id: p.id, sport: p.sport, venue_code: p.venue_code, venue_name: p.venue_name, meeting_name: p.meeting_name || null,
    grade: p.grade || null, slot: p.slot, start_date: p.start_date, end_date: p.end_date, days: p.days, first_post: p.first_post || null,
    status: p.status, origin: p.origin || null, free: p.free === 1,      // free：無料の開催（黒塗りも全員に見える。第27版）
  };
}

// 2026-12-16（浩市・ボンバイエの決定）：有料 note の値段（開催通し）とコード。浩市が有料 note を書くため
//   グレード開催（競輪 GP・G1・G2・G3、ボート SG・PG1・G1・G2・G3）＝450円、モーニング・ミッドナイトの競輪＝250円、それ以外＝340円
export function notePrice(p) {
  const g = String(p.grade || '').toUpperCase();
  if (['GP', 'G1', 'G2', 'G3', 'SG', 'PG1'].includes(g)) return 450;
  if (p.sport === 'keirin' && (p.slot === 'morning' || p.slot === 'midnight')) return 250;
  return 340;
}
async function paidNote(env, p) {
  const t = now();
  const c = await env.DB.prepare('SELECT code, valid_until FROM wp_codes WHERE page_id = ? AND valid_from <= ? AND valid_until > ? ORDER BY id DESC LIMIT 1').bind(p.id, t, t).first();
  const fa = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'free_all'").first();
  const free = p.free === 1 || !!(fa && fa.value === '1');
  return { price: notePrice(p), code: c ? c.code : null, code_valid_until: c ? c.valid_until : null, url: 'https://wpboatkeirin.tokyo/p/' + p.id,
    free, note: free ? '無料の開催（または一括無料公開中）。有料 note は出さない' : null };
}

// ---------------------------------------------------------------------
// 一覧
// ---------------------------------------------------------------------
export async function littleMeetings(env, date) {
  const pages = (await env.DB.prepare("SELECT * FROM wp_pages WHERE status != 'closed' AND end_date >= ? AND start_date <= ? ORDER BY sport, first_post, venue_name")
    .bind(date, addDays(date, 1)).all()).results;
  const out = [];
  for (const p of pages) {
    const ready = await readiness(env, p, date);
    out.push({ ...meetingOf(p), paid_note: await paidNote(env, p), day_no: date < p.start_date ? 0 : Math.round((Date.parse(date) - Date.parse(p.start_date)) / 86400000) + 1, ready });
  }
  return { ok: true, version: BUNDLE_VERSION, date, generated_at: now(), meetings: out };
}

// その日のそろい具合（レース数・出走表・コメント・天気・結果）
async function readiness(env, p, date) {
  if (p.sport === 'keirin') {
    const r = await env.DB.prepare(
      `SELECT COUNT(*) AS races, SUM(CASE WHEN r.card_at IS NOT NULL THEN 1 ELSE 0 END) AS cards,
         SUM(CASE WHEN x.race_date IS NOT NULL THEN 1 ELSE 0 END) AS results,
         SUM(CASE WHEN s.complete = 1 THEN 1 ELSE 0 END) AS comments_complete,
         SUM(CASE WHEN s.got > 0 THEN 1 ELSE 0 END) AS comments_any,
         SUM(CASE WHEN w.race_no IS NOT NULL THEN 1 ELSE 0 END) AS weather
       FROM keirin_races r
       LEFT JOIN keirin_results x ON x.race_date = r.race_date AND x.venue_id = r.venue_id AND x.race_no = r.race_no
       LEFT JOIN keirin_comment_state s ON s.race_date = r.race_date AND s.venue_id = r.venue_id AND s.race_no = r.race_no
       LEFT JOIN wp_weather_races w ON w.sport = 'keirin' AND w.venue_code = r.venue_id AND w.race_date = r.race_date AND w.race_no = r.race_no
       WHERE r.race_date = ? AND r.venue_id = ?`
    ).bind(date, p.venue_code).first();
    return { races: r.races || 0, cards: r.cards || 0, comments_complete: r.comments_complete || 0, comments_any: r.comments_any || 0, weather: r.weather || 0, results: r.results || 0 };
  }
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS races, SUM(CASE WHEN EXISTS (SELECT 1 FROM boat_entries e WHERE e.race_date = r.race_date AND e.jcd = r.jcd AND e.race_no = r.race_no) THEN 1 ELSE 0 END) AS cards,
       SUM(CASE WHEN r.status IN ('done','cancelled') THEN 1 ELSE 0 END) AS results,
       SUM(CASE WHEN w.race_no IS NOT NULL THEN 1 ELSE 0 END) AS weather,
       SUM(CASE WHEN EXISTS (SELECT 1 FROM boat_entries e JOIN boat_comments c ON c.race_date = e.race_date AND c.jcd = e.jcd AND c.reg_no = e.reg_no WHERE e.race_date = r.race_date AND e.jcd = r.jcd AND e.race_no = r.race_no) THEN 1 ELSE 0 END) AS comments_any
     FROM boat_races r LEFT JOIN wp_weather_races w ON w.sport = 'boat' AND w.venue_code = r.jcd AND w.race_date = r.race_date AND w.race_no = r.race_no
     WHERE r.race_date = ? AND r.jcd = ?`
  ).bind(date, p.venue_code).first();
  return { races: r.races || 0, cards: r.cards || 0, comments_complete: null, comments_any: r.comments_any || 0, weather: r.weather || 0, results: r.results || 0 };
}

// ---------------------------------------------------------------------
// 開催の束
// ---------------------------------------------------------------------
export async function littleMeeting(env, page, date) {
  const dates = date ? [date] : dayList(page);
  const days = [];
  for (const d of dates) {
    const dayNo = Math.round((Date.parse(d) - Date.parse(page.start_date)) / 86400000) + 1;
    const races = page.sport === 'keirin' ? await keirinRaces(env, page, d) : await boatRaces(env, page, d);
    days.push({ date: d, day_no: dayNo, ready: await readiness(env, page, d), races });
  }
  const extra = page.sport === 'keirin'
    ? { cup: await env.DB.prepare('SELECT cup_code, name, start_date, end_date FROM keirin_cups WHERE venue_id = ? AND start_date = ?').bind(page.venue_code, page.start_date).first() }
    : {
      boat_titles: (await env.DB.prepare('SELECT race_date, title, day_no FROM boat_meetings WHERE jcd = ? AND race_date >= ? AND race_date <= ? ORDER BY race_date').bind(page.venue_code, page.start_date, page.end_date).all()).results,
      zenken: (await env.DB.prepare('SELECT reg_no, motor_no, motor_2ren, boat_no, boat_2ren, zenken_time, fetched_at FROM boat_zenken WHERE first_date = ? AND jcd = ? ORDER BY zenken_time').bind(page.start_date, page.venue_code).all()).results,
    };
  // 場の基本情報（venues.js）と自前の集計（wp_venue_stats）
  extra.venue = { info: venueInfo(page.sport, page.venue_code), stats: await venueStats(env, page.sport, page.venue_code) };
  // この開催で記録した買い目と照合の結果（振り返り用）
  const bq = date ? env.DB.prepare('SELECT race_date, race_no, bet_type, combo, stake, pattern, attrs, status, payout_yen, return_yen, popularity, late, source, created_at FROM wp_bets WHERE page_id = ? AND race_date = ? ORDER BY race_date, race_no, id').bind(page.id, date)
    : env.DB.prepare('SELECT race_date, race_no, bet_type, combo, stake, pattern, attrs, status, payout_yen, return_yen, popularity, late, source, created_at FROM wp_bets WHERE page_id = ? ORDER BY race_date, race_no, id').bind(page.id);
  const bets = (await bq.all()).results.map((b) => ({ ...b, attrs: parse(b.attrs) }));
  return { ok: true, version: BUNDLE_VERSION, generated_at: now(), meeting: meetingOf(page), paid_note: await paidNote(env, page), ...extra, days, bets, notes: { ...NOTES[page.sport], venue: 'venue.info＝場の基本情報（競輪：周長・見なし直線・カント・幅員・最高上がり・決まり手〈競輪ネット＠なび、集計期間の掲載なし〉・改修の記録。ボート：水質・干満差・レコード・公式の直近3か月のコース別入着率と決まり手）。venue.stats＝自前の DB の集計（競輪：3連単の平均配当・万車券率。ボート：進入コース別の1着率・決まり手・3連単の平均配当・万舟率）', bets: 'この開催で記録した買い目（/api/hook/bets・管理画面）。status：pending＝結果待ち、hit＝的中、miss＝不的中、void＝返還、skip＝見送り、unsupported＝照合できない式。return_yen は stake あたりの払戻' } };
}

// 束の読み方（リトル向けの短い説明。束に毎回入れる）
const NOTES = {
  keirin: {
    times: 'start_at・close_at は unix 秒、start_hm・close_hm は日本時間',
    entries: 'winticket に取得元（WinTicket）の選手・出走の生データ（取れたときだけ）',
    line: '並び予想（WinTicket）。lines は車番の並び',
    comments: 'inspection＝前検日コメント（初日のレース）、after＝レース後コメント（2日目以降のレースに、その選手の前走の発言）。threads は質問と答え。手を加えていない。inspection_fallback＝2日目以降でレース後コメントがまだ無い選手の、同じ開催の前検日コメント（from_date＝その日。F2 のモーニング・ミッドナイトは WinTicket のコメントが前検日のまま変わらない日がある）',
    weather_ahead: 'その日の最初のレースの4時間前（ナイター・ミッドナイトの開催は6時間前）に1回だけ取る Open-Meteo の予報。1R・中ほど・最終レース（12Rなら1・6・12R、7Rなら1・4・7R、9Rなら1・5・9R）だけ値が入り、ほかは null。race_at＝そのレースの発走時刻、at＝取った時刻。項目と rel は weather と同じ',
    weather: 'Open-Meteo の予報（レースの30分前の時点）。rel：head＝ホーム向かい風、tail＝バック向かい風、cross＝横風、indoor＝屋内、null＝向きの登録なし・0.5m未満',
    result: 'order は着順と車番。payouts は3連単・3連複・2車単・2車複・ワイド（円・人気）。winticket_results は WinTicket の結果の生データ（factor＝決まり手の1文字、standing＝S、back＝B、margin＝着差、finalHalfRecord＝上がり）',
    odds: '締切前のオッズ（WinTicket）。snapshots[]：mins＝締切の何分前（60・30・10・3。10 は締切12〜8分前に取る）、taken_at、odds（trifecta・trio・exacta・quinella は 組→倍率、wide は 組→[下限,上限]）。最新は最後',
  },
  boat: {
    times: 'deadline は締切予定（日本時間）',
    odds: '公式のオッズ。snapshots[]：mins＝締切予定の何分前（60・30・10・3、0＝締切後の締切時オッズ）、label＝公式の表示（締切時オッズ等）、odds（trifecta・trio・exacta・quinella・win は 組→倍率、wide・place は [下限,上限]）',
    entries: '番組表（公式 B ファイル）の値。勝率・2連率・モーター・ボート',
    before: '公式の直前情報（締切前に取得）。lanes：体重・調整重量・展示タイム・チルト・プロペラ（新＝交換）・部品交換・スタート展示の進入（st_course）と ST。race：気温・天候・風速・風向の画像番号（公式の番号のまま）・水温・波高・安定板（1＝使用）・観測時刻',
    zenken: '公式の前検タイムとモーター・ボート（節の初日分）。登番ごと',
    comments: '各場の公式サイトなどから取った選手コメント（場ごとに出どころが違う。src：cms＝場サイトの出走表、mikuni＝三国の専属記者、omura＝大村の全選手コメント）。kind：zenjitsu＝前日、toujitsu＝当日、comment＝区分なし、after＝レース後。取れない場は空',
    weather_ahead: 'その日の最初のレースの4時間前（ナイター・ミッドナイトの開催は6時間前）に1回だけ取る Open-Meteo の予報。1R・中ほど・最終レース（12Rなら1・6・12R）だけ値が入り、ほかは null。race_at＝そのレースの締切予定、at＝取った時刻。rel は weather.forecast と同じ',
    weather: 'forecast＝Open-Meteo の予報（rel：head＝向かい風、tail＝追い風、cross＝横風。基準はホームを1マークへ向かう向き）。official＝公式の競走成績に載った値（レース後）',
    result: 'results は艇ごとの着・進入・ST・展示タイム、payouts は公式の払戻（競走成績ファイル。場の1日が終わってから）。live_result はレースごとの結果ページの値（締切の数分後から。order＝着順・艇・登番・タイム、start＝進入コース順のST、kimarite＝決まり手）',
  },
};

async function aheadMap(env, sport, code, date) {
  const rows = (await env.DB.prepare('SELECT race_no, race_at, sky, pop, mm, ws, wd, dir, rel, rel_text, first_at, at FROM wp_weather_ahead WHERE sport = ? AND venue_code = ? AND race_date = ?')
    .bind(sport, code, date).all().catch(() => ({ results: [] }))).results;
  return new Map(rows.map((w) => [w.race_no, { race_at: w.race_at, sky: w.sky, pop: w.pop, mm: w.mm, wind_ms: w.ws, wind_deg: w.wd, wind_dir: w.dir, rel: w.rel, rel_text: w.rel_text, first_at: w.first_at, at: w.at }]));
}
async function weatherMap(env, sport, code, date) {
  const rows = (await env.DB.prepare('SELECT race_no, sky, pop, mm, ws, wd, dir, rel, rel_text, at FROM wp_weather_races WHERE sport = ? AND venue_code = ? AND race_date = ?')
    .bind(sport, code, date).all()).results;
  return new Map(rows.map((w) => [w.race_no, { sky: w.sky, pop: w.pop, mm: w.mm, wind_ms: w.ws, wind_deg: w.wd, wind_dir: w.dir, rel: w.rel, rel_text: w.rel_text, at: w.at }]));
}

async function keirinRaces(env, page, date) {
  const v = page.venue_code;
  const q = (sql) => env.DB.prepare(sql).bind(date, v).all().then((x) => x.results);
  const [races, entries, lines, results, comments, cstate, odds] = await Promise.all([
    q('SELECT * FROM keirin_races WHERE race_date = ? AND venue_id = ? ORDER BY race_no'),
    q('SELECT * FROM keirin_entries WHERE race_date = ? AND venue_id = ? ORDER BY race_no, car_no'),
    q('SELECT * FROM keirin_lines WHERE race_date = ? AND venue_id = ?'),
    q('SELECT * FROM keirin_results WHERE race_date = ? AND venue_id = ?'),
    q('SELECT * FROM keirin_comments WHERE race_date = ? AND venue_id = ? ORDER BY race_no, car_no'),
    q('SELECT * FROM keirin_comment_state WHERE race_date = ? AND venue_id = ?'),
    q('SELECT race_no, mins, taken_at, odds_json FROM keirin_odds WHERE race_date = ? AND venue_id = ? ORDER BY race_no, mins DESC'),
  ]);
  // 2026-12-10：2日目以降でレース後コメントが無い選手のため、同じ開催の前検日コメントも付ける（comments.inspection_fallback）
  const insp = (await env.DB.prepare("SELECT player_id, name, threads_json, race_date FROM keirin_comments WHERE venue_id = ? AND kind = 'inspection' AND race_date < ? AND race_date >= ? AND player_id IS NOT NULL ORDER BY race_date DESC").bind(v, date, page.start_date).all()).results;
  const wx = await weatherMap(env, 'keirin', v, date);
  const wa = await aheadMap(env, 'keirin', v, date);
  return races.map((r) => {
    const rj = parse(r.race_json) || {};
    const ln = lines.find((x) => x.race_no === r.race_no);
    const rs = results.find((x) => x.race_no === r.race_no);
    const cs = cstate.find((x) => x.race_no === r.race_no);
    return {
      race_no: r.race_no, day_no: r.day_no, start_at: r.start_at, start_hm: hm(r.start_at), close_at: r.close_at, close_hm: hm(r.close_at),
      cancel: !!r.cancel, race_name: rj.name || rj.raceType3 || null, distance_m: Number.isFinite(rj.distance) ? rj.distance : null, winticket_race: rj,
      card_at: r.card_at,
      entries: entries.filter((e) => e.race_no === r.race_no).map((e) => {
        const raw = parse(e.raw);
        return { car: e.car_no, player_id: e.player_id, name: e.name, prefecture: e.prefecture, term: e.term, class: e.class, group: e.grp, absent: !!e.absent, winticket: raw };
      }),
      line: ln ? { type: ln.line_type, lines: parse(ln.lines_json), fetched_at: ln.fetched_at } : null,
      comments: {
        kind: r.day_no === 1 ? 'inspection' : 'after',
        complete: cs ? !!cs.complete : false, checked_at: cs ? cs.checked_at : null,
        items: comments.filter((c) => c.race_no === r.race_no).map((c) => ({ car: c.car_no, kind: c.kind, player_id: c.player_id, name: c.name, head: c.head, threads: parse(c.threads_json) || [], fetched_at: c.fetched_at })),
        inspection_fallback: r.day_no > 1 ? entries.filter((e) => e.race_no === r.race_no && !e.absent && !comments.some((c) => c.race_no === r.race_no && c.car_no === e.car_no && c.kind === 'after')).map((e) => {
          const c = insp.find((x) => x.player_id === e.player_id);
          return c ? { car: e.car_no, player_id: e.player_id, name: e.name, from_date: c.race_date, threads: parse(c.threads_json) || [] } : null;
        }).filter(Boolean) : [],
      },
      weather: wx.get(r.race_no) || null,
      weather_ahead: wa.get(r.race_no) || null,
      odds: { snapshots: odds.filter((o) => o.race_no === r.race_no).map((o) => ({ mins: o.mins, taken_at: o.taken_at, odds: parse(o.odds_json) })) },
      result: rs ? { status: rs.status, order: parse(rs.order_json), payouts: parse(rs.payouts_json), scratched: parse(rs.scratched_json), winticket_results: parse(rs.raw_results), fetched_at: rs.fetched_at } : null,
    };
  });
}

async function boatRaces(env, page, date) {
  const j = page.venue_code;
  const q = (sql) => env.DB.prepare(sql).bind(date, j).all().then((x) => x.results);
  const [races, entries, results, payouts, comments, before, beforeRace, odds] = await Promise.all([
    q('SELECT * FROM boat_races WHERE race_date = ? AND jcd = ? ORDER BY race_no'),
    q('SELECT * FROM boat_entries WHERE race_date = ? AND jcd = ? ORDER BY race_no, lane'),
    q('SELECT * FROM boat_results WHERE race_date = ? AND jcd = ? ORDER BY race_no, lane'),
    q('SELECT * FROM boat_payouts WHERE race_date = ? AND jcd = ? ORDER BY race_no, bet_type, popularity'),
    q('SELECT * FROM boat_comments WHERE race_date = ? AND jcd = ? ORDER BY reg_no, kind'),
    q('SELECT * FROM boat_before WHERE race_date = ? AND jcd = ? ORDER BY race_no, lane'),
    q('SELECT * FROM boat_before_race WHERE race_date = ? AND jcd = ?'),
    q('SELECT race_no, mins, taken_at, label, odds_json FROM boat_odds WHERE race_date = ? AND jcd = ? ORDER BY race_no, mins DESC'),
  ]);
  // 2026-12-09：レースごとの結果ページの値（boat-result.js）。競走成績（K）より先に出る
  const live = await env.DB.prepare('SELECT * FROM boat_live WHERE race_date = ? AND jcd = ?').bind(date, j).all().then((x) => x.results).catch(() => []);
  const wx = await weatherMap(env, 'boat', j, date);
  const wa = await aheadMap(env, 'boat', j, date);
  return races.map((r) => ({
    race_no: r.race_no, race_type: r.race_type, fixed_entry: !!r.fixed_entry, distance_m: r.distance_m, deadline: r.deadline, status: r.status, note: r.note,
    entries: entries.filter((e) => e.race_no === r.race_no).map((e) => ({
      lane: e.lane, reg_no: e.reg_no, name: e.name_b, age: e.age, branch: e.branch, weight_kg: e.weight_kg, class: e.class,
      nat_win_rate: e.nat_win_rate, nat_2ren_rate: e.nat_2ren_rate, loc_win_rate: e.loc_win_rate, loc_2ren_rate: e.loc_2ren_rate,
      motor_no: e.motor_no, motor_2ren_rate: e.motor_2ren_rate, boat_no: e.boat_no, boat_2ren_rate: e.boat_2ren_rate,
      meeting_results_raw: e.meeting_results_raw, hayami_race_no: e.hayami_race_no,
    })),
    comments: entries.filter((e) => e.race_no === r.race_no).flatMap((e) => comments.filter((c) => c.reg_no === e.reg_no)
      .map((c) => ({ lane: e.lane, reg_no: c.reg_no, name: e.name_b, kind: c.kind, text: c.text, src: c.src, extra: c.extra ? JSON.parse(c.extra) : null, fetched_at: c.fetched_at }))),
    before: (() => {
      const br = beforeRace.find((x) => x.race_no === r.race_no);
      const ls = before.filter((x) => x.race_no === r.race_no).map((x) => ({ lane: x.lane, reg_no: x.reg_no, weight_kg: x.weight_kg, adjust_kg: x.adjust_kg, exh_time: x.exh_time, tilt: x.tilt, propeller: x.propeller, parts: parse(x.parts), st_course: x.st_course, st: x.st }));
      return br || ls.length ? { complete: br ? !!br.complete : false, fetched_at: br ? br.checked_at : null, race: br ? { temp_c: br.temp_c, weather: br.weather, wind_ms: br.wind_ms, wind_code: br.wind_code, water_temp_c: br.water_temp_c, wave_cm: br.wave_cm, stabilizer: !!br.stabilizer, observed: br.observed } : null, lanes: ls } : null;
    })(),
    odds: { snapshots: odds.filter((o) => o.race_no === r.race_no).map((o) => ({ mins: o.mins, taken_at: o.taken_at, label: o.label, odds: parse(o.odds_json) })) },
    weather_ahead: wa.get(r.race_no) || null,
    weather: {
      forecast: wx.get(r.race_no) || null,
      official: r.status === 'done' ? { weather: r.weather, wind_dir: r.wind_dir, wind_ms: r.wind_speed_m, wave_cm: r.wave_cm } : null,
    },
    live_result: (() => { const x = live.find((y) => y.race_no === r.race_no && y.status !== 'pending'); return x ? { status: x.status, kimarite: x.kimarite, order: parse(x.order_json), start: parse(x.start_json), payouts: parse(x.payouts_json), fetched_at: x.fetched_at } : null; })(),
    result: r.status === 'scheduled' ? null : {
      status: r.status, kimarite: r.kimarite,
      results: results.filter((x) => x.race_no === r.race_no).map((x) => ({ lane: x.lane, reg_no: x.reg_no, name: x.name, finish: x.finish_code_raw, pos: x.finish_pos, status: x.status, course: x.course, st: x.st, st_raw: x.st_raw, exhibition_time: x.exhibition_time, race_time: x.race_time })),
      payouts: payouts.filter((x) => x.race_no === r.race_no).map((x) => ({ bet_type: x.bet_type, combination: x.combination, payout_yen: x.payout_yen, popularity: x.popularity })),
    },
  }));
}
