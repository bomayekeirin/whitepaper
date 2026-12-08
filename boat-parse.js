// ホワイトペーパー boat-parse.js 第1版（2026-12-08）
// ボートレース公式ダウンロードの番組表（B）・競走成績（K）・期別成績（fan）の読み取り。
//   入力は Shift_JIS をデコードした文字列（sjis.js）。カラムの位置は、2026-12-01〜06 の実ファイルで確かめた文字の位置。
//   読めなかった行は捨てずに errors に積む（件数を管理画面に出し、黙って欠けないようにする）。

const VENUES = {
  '01': '桐生', '02': '戸田', '03': '江戸川', '04': '平和島', '05': '多摩川', '06': '浜名湖', '07': '蒲郡', '08': '常滑',
  '09': '津', '10': '三国', '11': 'びわこ', '12': '住之江', '13': '尼崎', '14': '鳴門', '15': '丸亀', '16': '児島',
  '17': '宮島', '18': '徳山', '19': '下関', '20': '若松', '21': '芦屋', '22': '福岡', '23': '唐津', '24': '大村',
};
export { VENUES };

// 全角の数字・英字・記号を半角に（数値とコードの項目だけに使う。名前には使わない）
const half = (s) => s.normalize('NFKC');
const trimAll = (s) => s.replace(/^[\s　]+|[\s　]+$/g, '');
const noSpace = (s) => s.replace(/[\s　]/g, '');
const num = (s) => { const t = trimAll(s); if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null; return Number(t); };
const int = (s) => { const t = trimAll(s); return /^\d+$/.test(t) ? Number(t) : null; };

function blocks(text, kind) {
  const lines = text.split(/\r?\n/);
  const out = [];
  const errors = [];
  if (lines[0] !== 'START' + kind) errors.push({ line: 1, text: lines[0], why: 'no_start' });
  let last = lines.length - 1;
  while (last > 0 && lines[last] === '') last--;
  if (lines[last] !== 'FINAL' + kind) errors.push({ line: last + 1, text: lines[last], why: 'no_final' });
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const m = new RegExp('^(\\d\\d)' + kind + '(BGN|END)$').exec(l);
    if (m && m[2] === 'BGN') { cur = { jcd: m[1], start: i, lines: [] }; continue; }
    if (m && m[2] === 'END') {
      if (cur && cur.jcd === m[1]) out.push(cur);
      else errors.push({ line: i + 1, text: l, why: 'block_mismatch' });
      cur = null;
      continue;
    }
    if (cur) cur.lines.push([i + 1, l]);
  }
  return { blocks: out, errors };
}

// 見出しの3行（開催名の全文・何日目・日付）
function blockHead(bl) {
  const ls = bl.lines.map((x) => x[1]);
  const title = trimAll(ls[4] || '');
  const dayLine = half(ls[6] || '');
  const d = /第\s*(\d+)日/.exec(dayLine);
  const date = /(\d{4})[\/年]\s*(\d{1,2})[\/月]\s*(\d{1,2})/.exec(dayLine);
  return {
    title,
    day_no: d ? Number(d[1]) : null,
    date: date ? `${date[1]}-${date[2].padStart(2, '0')}-${date[3].padStart(2, '0')}` : null,
  };
}

// ---------------------------------------------------------------------
// 番組表（B）
// ---------------------------------------------------------------------
const B_ENTRY = /^[1-6] \d{4}/;
export function parseB(text) {
  const { blocks: bls, errors } = blocks(text, 'B');
  const meetings = [];
  for (const bl of bls) {
    const head = blockHead(bl);
    const mt = { jcd: bl.jcd, venue: VENUES[bl.jcd] || null, ...head, races: [] };
    let race = null;
    for (let k = 7; k < bl.lines.length; k++) {
      const [no, l] = bl.lines[k];
      if (l === '' || /^-+$/.test(l) || /^艇 選手|^番 登番/.test(l) || /主催者発行/.test(l)) continue;
      const h = half(l);
      const rm = /^\s*(\d+)R\s+(.+?)\s+(進入固定\s+)?H(\d+)m\s+電話投票締切予定(\d+):(\d+)/.exec(h);
      if (rm) {
        race = { race_no: Number(rm[1]), race_type: trimAll(rm[2]), fixed_entry: rm[3] ? 1 : 0, distance_m: Number(rm[4]),
          deadline: rm[5].padStart(2, '0') + ':' + rm[6], entries: [] };
        mt.races.push(race);
        continue;
      }
      if (B_ENTRY.test(l) && race && l.length >= 58) {
        const e = {
          lane: Number(l[0]), reg_no: Number(l.slice(2, 6)), name_b: noSpace(l.slice(6, 10)),
          age: int(l.slice(10, 12)), branch: trimAll(l.slice(12, 14)), weight_kg: int(l.slice(14, 16)), class: l.slice(16, 18),
          nat_win_rate: num(l.slice(18, 23)), nat_2ren_rate: num(l.slice(23, 29)),
          loc_win_rate: num(l.slice(29, 34)), loc_2ren_rate: num(l.slice(34, 40)),
          motor_no: int(l.slice(40, 43)), motor_2ren_rate: num(l.slice(43, 49)),
          boat_no: int(l.slice(49, 52)), boat_2ren_rate: num(l.slice(52, 58)),
          meeting_results_raw: l.slice(58, 70), hayami_race_no: int(l.slice(70, 73)),
        };
        const ok = /^(A1|A2|B1|B2)$/.test(e.class) && e.age !== null && e.weight_kg !== null && e.nat_win_rate !== null
          && e.motor_no !== null && e.boat_no !== null;
        if (ok) race.entries.push(e);
        else errors.push({ line: no, text: l, why: 'entry' });
        continue;
      }
      errors.push({ line: no, text: l, why: 'unknown' });
    }
    meetings.push(mt);
  }
  return { meetings, errors };
}

// ---------------------------------------------------------------------
// 競走成績（K）
// ---------------------------------------------------------------------
const BET_NAMES = { '単勝': 'win', '複勝': 'place', '2連単': 'exacta', '2連複': 'quinella', '拡連複': 'wide', '3連単': 'trifecta', '3連複': 'trio' };
const FINISH = (code) => {
  if (/^0[1-6]$/.test(code)) return { status: 'finished', pos: Number(code) };
  const c = code[0];
  if (c === 'F') return { status: 'flying', pos: null };
  if (c === 'L') return { status: 'late', pos: null };
  if (c === 'S') return { status: 'disqualified', pos: null };
  if (c === 'K') return { status: 'absent', pos: null };
  return { status: 'unknown', pos: null };
};
const K_RESULT = /^  ([0-9A-Z][0-9A-Z ])  ([1-6]) (\d{4}) /;

export function parseK(text) {
  const { blocks: bls, errors } = blocks(text, 'K');
  const meetings = [];
  for (const bl of bls) {
    const head = blockHead(bl);
    const mt = { jcd: bl.jcd, venue: VENUES[bl.jcd] || null, ...head, summary: [], races: [] };
    let race = null, lastBet = null, mode = 'head';
    for (let k = 7; k < bl.lines.length; k++) {
      const [no, l] = bl.lines[k];
      if (l === '' || /^-+$/.test(l) || /主催者発行/.test(l)) continue;
      const h = half(l);
      if (/\[払戻金\]/.test(l)) { mode = 'summary'; continue; }
      // 冒頭の払戻金の一覧（3連単・3連複・2連単・2連複）
      if (mode === 'summary') {
        const sm = /^\s+(\d+)R\s+(\d-\d-\d)\s+(\d+)\s+(\d-\d-\d)\s+(\d+)\s+(\d-\d)\s+(\d+)\s+(\d-\d)\s+(\d+)\s*$/.exec(l);
        if (sm) {
          mt.summary.push({ race_no: Number(sm[1]), trifecta: [sm[2], Number(sm[3])], trio: [sm[4], Number(sm[5])], exacta: [sm[6], Number(sm[7])], quinella: [sm[8], Number(sm[9])] });
          continue;
        }
        const sc = /^\s+(\d+)R\s+(.+?)\s*$/.exec(l);
        if (sc && !/H\d+m/.test(h)) { mt.summary.push({ race_no: Number(sc[1]), note: noSpace(sc[2]) }); continue; }
      }
      const rm = /^\s*(\d+)R\s+(.+?)\s+(進入固定\s+)?H(\d+)m\s+(\S+)\s+風\s+(\S+)\s+(\d+)m\s+波\s+(\d+)cm/.exec(h);
      if (rm) {
        mode = 'race';
        race = { race_no: Number(rm[1]), race_type: trimAll(rm[2]), fixed_entry: rm[3] ? 1 : 0, distance_m: Number(rm[4]),
          weather: trimAll(rm[5]), wind_dir: trimAll(rm[6]), wind_speed_m: Number(rm[7]), wave_cm: Number(rm[8]),
          kimarite: null, results: [], payouts: [] };
        mt.races.push(race);
        lastBet = null;
        continue;
      }
      if (/^  着 艇/.test(l) && race) {
        const km = /ﾚｰｽﾀｲﾑ(.*)$/.exec(l);
        race.kimarite = km ? trimAll(km[1]) || null : null;
        continue;
      }
      const r = K_RESULT.exec(l);
      if (r && race) {
        const code = r[1];
        const f = FINISH(code);
        const st = trimAll(l.slice(39, 49));
        const res = {
          lane: Number(r[2]), reg_no: Number(r[3]), name: noSpace(l.slice(13, 21)), name_raw: l.slice(13, 21),
          finish_code_raw: code, finish_pos: f.pos, status: f.status,
          motor_no: int(l.slice(21, 24)), boat_no: int(l.slice(24, 29)),
          exhibition_time: num(l.slice(29, 35)), course: int(l.slice(35, 39)),
          st_raw: st, st: num(st.replace(/^[FL]/, '')),
          race_time: /^\d\.\d\d\.\d$/.test(trimAll(l.slice(49, 58))) ? trimAll(l.slice(49, 58)) : null,
        };
        if (res.motor_no === null || res.boat_no === null) errors.push({ line: no, text: l, why: 'result' });
        race.results.push(res);
        continue;
      }
      // 払戻金の詳細
      const pm = /^\s+(単勝|複勝|2連単|2連複|拡連複|3連単|3連複)\s+(.*)$/.exec(h);
      const cont = /^\s{10,}(\d(?:-\d){1,2})\s+(\d+)\s+人気\s+(\d+)\s*$/.exec(h);
      if (pm && race) {
        const bet = BET_NAMES[pm[1]];
        lastBet = bet;
        const rest = pm[2];
        if (bet === 'win' || bet === 'place') {
          const pairs = [...rest.matchAll(/(\d)\s+(\d+)/g)];
          if (!pairs.length) { race.payouts.push({ bet_type: bet, combination: null, payout_yen: null, popularity: null, note: noSpace(rest) }); continue; }
          for (const p of pairs) race.payouts.push({ bet_type: bet, combination: p[1], payout_yen: Number(p[2]), popularity: null });
        } else {
          const mm = /^(\d(?:-\d){1,2})\s+(\d+)\s+人気\s+(\d+)\s*$/.exec(rest);
          if (mm) race.payouts.push({ bet_type: bet, combination: mm[1], payout_yen: Number(mm[2]), popularity: Number(mm[3]) });
          else race.payouts.push({ bet_type: bet, combination: null, payout_yen: null, popularity: null, note: noSpace(rest) });
        }
        continue;
      }
      if (cont && race && lastBet) {
        race.payouts.push({ bet_type: lastBet, combination: cont[1], payout_yen: Number(cont[2]), popularity: Number(cont[3]) });
        continue;
      }
      errors.push({ line: no, text: l, why: 'unknown' });
    }
    meetings.push(mt);
  }
  return { meetings, errors };
}

// ---------------------------------------------------------------------
// 期別成績（fan）：1選手1行・403文字。カラム境界は未確定の部分があるため、
//   位置を確かめた先頭部分（登番 0-4・氏名 4-12・フリガナ 12-27・支部 27-29・級別 29-31）と、行の生文字列だけを返す。
//   生年月日（31-38 の元号1文字＋YYMMDD とみられる部分）は、公式のプロフィールと照合するまで読まない。
// ---------------------------------------------------------------------
export function parseFan(text) {
  const out = [], errors = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((l, i) => {
    if (l === '') return;
    if (l.length !== 403 || !/^\d{4}/.test(l)) { errors.push({ line: i + 1, text: l.slice(0, 60), why: 'fan_line' }); return; }
    const cls = l.slice(29, 31);
    if (!/^(A1|A2|B1|B2)$/.test(cls)) { errors.push({ line: i + 1, text: l.slice(0, 60), why: 'fan_class' }); return; }
    out.push({ reg_no: Number(l.slice(0, 4)), name: noSpace(l.slice(4, 12)), name_kana: trimAll(l.slice(12, 27)), branch: trimAll(l.slice(27, 29)), class: cls, raw: l });
  });
  return { racers: out, errors };
}
