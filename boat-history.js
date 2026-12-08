// ホワイトペーパー boat-history.js 第1版（2026-12-09）
// ボートの過去結果をリトルが取りに来る出口（買い目のパターン分析用）。AI は使わない。値は公式ダウンロード（番組表B・競走成績K）のまま。
//   GET /api/little/boat-history?from=&to=&jcd=&reg_no=&status=&after=&limit=
//     1行＝1レース。番組表の出走（艇ごとの級・勝率・モーター等）と、結果（着・進入・ST・展示）、払戻、節名・日次・水面気象・決まり手をまとめる
//   GET /api/little/boat-history/summary … 月ごと・場ごとの件数と期間
const parse = (s) => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } };
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export const JCD_NAMES = { '01': '桐生', '02': '戸田', '03': '江戸川', '04': '平和島', '05': '多摩川', '06': '浜名湖', '07': '蒲郡', '08': '常滑', '09': '津', '10': '三国', '11': 'びわこ', '12': '住之江',
  '13': '尼崎', '14': '鳴門', '15': '丸亀', '16': '児島', '17': '宮島', '18': '徳山', '19': '下関', '20': '若松', '21': '芦屋', '22': '福岡', '23': 'からつ', '24': '大村' };

export async function littleBoatHistory(env, sp) {
  const where = [], bind = [];
  const from = sp.get('from'), to = sp.get('to');
  if (from) { if (!YMD.test(from)) return { ok: false, code: 'bad_from' }; where.push('r.race_date >= ?'); bind.push(from); }
  if (to) { if (!YMD.test(to)) return { ok: false, code: 'bad_to' }; where.push('r.race_date <= ?'); bind.push(to); }
  const jcd = sp.get('jcd');
  if (jcd) { if (!/^(0[1-9]|1\d|2[0-4])$/.test(jcd)) return { ok: false, code: 'bad_jcd' }; where.push('r.jcd = ?'); bind.push(jcd); }
  const reg = sp.get('reg_no');
  if (reg) { if (!/^\d{4}$/.test(reg)) return { ok: false, code: 'bad_reg_no' }; where.push('EXISTS (SELECT 1 FROM boat_entries x WHERE x.race_date = r.race_date AND x.jcd = r.jcd AND x.race_no = r.race_no AND x.reg_no = ?)'); bind.push(Number(reg)); }
  const st = sp.get('status');
  if (st) { if (!['done', 'cancelled', 'scheduled'].includes(st)) return { ok: false, code: 'bad_status' }; where.push('r.status = ?'); bind.push(st); }
  const after = sp.get('after');
  if (after) {
    const m = /^(\d{4}-\d{2}-\d{2})\|(\d{2})\|(\d{1,2})$/.exec(after);
    if (!m) return { ok: false, code: 'bad_after' };
    where.push('(r.race_date, r.jcd, r.race_no) > (?, ?, ?)'); bind.push(m[1], m[2], Number(m[3]));
  }
  const limit = Math.min(Math.max(Number(sp.get('limit')) || 300, 1), 1000);
  const races = (await env.DB.prepare(
    `SELECT r.*, m.title, m.day_no FROM boat_races r LEFT JOIN boat_meetings m ON m.race_date = r.race_date AND m.jcd = r.jcd
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.race_date, r.jcd, r.race_no LIMIT ?`
  ).bind(...bind, limit).all()).results;
  if (!races.length) return { ok: true, count: 0, next_after: null, notes: NOTES, rows: [] };
  // 出走・結果・払戻などを、取ったレースのキーだけで読む（主キーで結ぶ。選手で絞ったときに範囲全体を読まないように）
  const keys = JSON.stringify(races.map((r) => [r.race_date, r.jcd, r.race_no]));
  const by = (table, cols = 't.*', extra = '') => env.DB.prepare(
    `SELECT ${cols} FROM json_each(?) j JOIN ${table} t ON t.race_date = json_extract(j.value, '$[0]') AND t.jcd = json_extract(j.value, '$[1]') AND t.race_no = json_extract(j.value, '$[2]') ${extra}`
  ).bind(keys).all();
  const [entries, results, payouts, before, odds] = await Promise.all([
    by('boat_entries'), by('boat_results'), by('boat_payouts', 't.*', 'ORDER BY t.bet_type, t.popularity'), by('boat_before'),
    by('boat_odds', 't.race_date, t.jcd, t.race_no, t.mins, t.label, t.odds_json', 'WHERE t.mins IN (0, 3)'),
  ]);
  const key = (x) => `${x.race_date}|${x.jcd}|${x.race_no}`;
  const group = (rows) => { const m = new Map(); for (const x of rows) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
  const E = group(entries.results.sort((a, b) => a.lane - b.lane)), R = group(results.results), P = group(payouts.results), B = group(before.results), O = group(odds.results);
  const rows = races.map((r) => {
    const k = key(r);
    const res = new Map((R.get(k) || []).map((x) => [x.lane, x]));
    const bef = new Map((B.get(k) || []).map((x) => [x.lane, x]));
    const pay = {};
    for (const p of P.get(k) || []) {
      if (!p.combination) continue;
      (pay[p.bet_type] = pay[p.bet_type] || []).push({ combination: p.combination, payout_yen: p.payout_yen, popularity: p.popularity });
    }
    const od = (O.get(k) || []).sort((a, b) => a.mins - b.mins)[0];
    return {
      race_date: r.race_date, jcd: r.jcd, venue: JCD_NAMES[r.jcd] || null, race_no: r.race_no, title: r.title || null, day_no: r.day_no ?? null,
      race_type: r.race_type, fixed_entry: !!r.fixed_entry, distance_m: r.distance_m, deadline: r.deadline, status: r.status, note: r.note,
      weather: r.weather, wind_dir: r.wind_dir, wind_ms: r.wind_speed_m, wave_cm: r.wave_cm, kimarite: r.kimarite,
      // 艇ごと：番組表の値＋結果（着・進入コース・ST・展示・タイム）。直前情報（展示・チルト・部品交換）は取得した節だけ
      boats: (E.get(k) || []).map((e) => {
        const x = res.get(e.lane), b = bef.get(e.lane);
        return {
          lane: e.lane, reg_no: e.reg_no, name: e.name_b, age: e.age, branch: e.branch, weight_kg: e.weight_kg, class: e.class,
          nat_win_rate: e.nat_win_rate, nat_2ren_rate: e.nat_2ren_rate, loc_win_rate: e.loc_win_rate, loc_2ren_rate: e.loc_2ren_rate,
          motor_no: e.motor_no, motor_2ren_rate: e.motor_2ren_rate, boat_no: e.boat_no, boat_2ren_rate: e.boat_2ren_rate, meeting_results_raw: e.meeting_results_raw,
          finish_pos: x ? x.finish_pos : null, finish_code: x ? x.finish_code_raw : null, result_status: x ? x.status : null,
          course: x ? x.course : null, st: x ? x.st : null, st_raw: x ? x.st_raw : null, exhibition_time: x ? x.exhibition_time : null, race_time: x ? x.race_time : null,
          before: b ? { exh_time: b.exh_time, tilt: b.tilt, propeller: b.propeller, parts: parse(b.parts), adjust_kg: b.adjust_kg, st_course: b.st_course, st: b.st } : null,
        };
      }),
      order: [...res.values()].filter((x) => Number.isInteger(x.finish_pos)).sort((a, b) => a.finish_pos - b.finish_pos).map((x) => x.lane).join('-') || null,
      payouts: pay,
      final_odds: od ? { mins: od.mins, label: od.label, odds: parse(od.odds_json) } : null,
    };
  });
  const lr = races[races.length - 1];
  return { ok: true, count: rows.length, next_after: races.length === limit ? `${lr.race_date}|${lr.jcd}|${lr.race_no}` : null, notes: NOTES, rows };
}

export async function littleBoatHistorySummary(env) {
  const [months, venues, total] = await Promise.all([
    env.DB.prepare("SELECT substr(race_date, 1, 7) AS ym, COUNT(*) AS races, SUM(status = 'done') AS done, SUM(status = 'cancelled') AS cancelled FROM boat_races GROUP BY ym ORDER BY ym").all(),
    env.DB.prepare("SELECT jcd, COUNT(*) AS races, MIN(race_date) AS min_d, MAX(race_date) AS max_d FROM boat_races WHERE status = 'done' GROUP BY jcd ORDER BY jcd").all(),
    env.DB.prepare("SELECT COUNT(*) AS races, MIN(race_date) AS min_d, MAX(race_date) AS max_d FROM boat_races WHERE status = 'done'").first(),
  ]);
  return { ok: true, total, months: months.results, venues: venues.results.map((v) => ({ ...v, venue: JCD_NAMES[v.jcd] || null })), notes: NOTES };
}

const NOTES = {
  source: '公式ダウンロード（番組表B・競走成績K）。2024-12-08 から毎日自動で足される。値は加工していない',
  keys: 'jcd は場コード（01 桐生〜24 大村）。race_date・jcd・race_no で1レース',
  boats: '艇ごと。lane＝枠。class・勝率・2連率・モーター/ボートの2連率は番組表の値（その節の時点）。meeting_results_raw は番組表の今節成績（文字のまま）。finish_pos＝着（F・L・欠場・失格等は null で finish_code・result_status に元の表記）、course＝進入コース、st＝スタートタイミング（F/L は st_raw）',
  order: '着順の枠を - でつなぐ（1着から）',
  payouts: 'win・place・exacta・quinella・wide・trifecta・trio ごとに [{combination, payout_yen, popularity}]。組は枠番',
  before_odds: 'before（直前情報）と final_odds（締切時オッズ）は、ホワイトペーパーで開催ページを作った節だけ（2026-12-08 以降）',
  status: 'done＝成立、cancelled＝中止、scheduled＝未実施',
  paging: 'next_after を after に渡すと続き。limit は1000まで（既定300）',
};
