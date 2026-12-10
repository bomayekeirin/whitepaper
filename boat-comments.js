// ホワイトペーパー boat-comments.js 第5版（2026-12-10）  ※第5版：蒲郡（gama、コメント＆モーター一覧の JS、10分ごと）  ※第4版：からつ・芦屋の全選手コメント（rc、10分ごと）、住之江の関西5社コメント（sumi）、児島の前日予想 PDF  ※第3版（2026-12-09）  ※第3版：戸田の記者寸評（公式サイトの出走表のコメント XML）  ※第2版：前日予想 PDF のコメント（GitHub Actions の Python で読み、/api/collector/… で受け取る）
// ボートの選手コメント。公式（boatrace.jp）に無いため、各場の公式サイトなどから場ごとに読む（2026-12-08 ボンバイエ「やれるだけやって」）。
//   発言は手を加えずに保存する（要約はリトル）。対象は開催ページのある節だけ。AI は使わない。
//   読み方（場ごと。2026-12-08 実測）：
//     cms    … 各場サイトの出走表（/sp/ajax/ajax_yosou.php?targetday=&race=&req=syussou&run=0、XHR）。「モーター・ボート・選手コメント」の欄に
//               前日・当日のコメント（racer_comment）。同じ作りのサイト：多摩川・浜名湖・とこなめ・津・三国・尼崎・徳山・下関・若松・芦屋。
//               12/8 時点でコメントが入っていたのは尼崎だけ（ほかの場は欄が無いか空。入れば取れる）
//     mikuni … 三国の専属記者のページ（mikuniks-web.jp/races/R）。その日の各レースの選手コメント（その日の分だけ見られる）
//     omura  … 大村の「全選手コメント・モーター評価一覧」（omurakyotei.jp/yosou/comment.php）。節の全選手。前日のコメントと、赤字のレース後のコメント、モーターの点数（1〜7）
//     pdf    … 各場サイトの前日予想 PDF（/uploads/cdn/pdf/z_yosou/YYYYMMDD.pdf）。コメント欄の書体が PDF に登録されておらず Worker の pdf.js では読めないため、
//               GitHub Actions（tools/boat_pdf.py、pdfplumber）で読み、POST /api/collector/boat-comments に送る。様式が確かめられた場だけ（PDF_VENUES）
//   取り違え防止：その日の番組（B）に載っている選手のコメントだけ保存する
//     gama   … 蒲郡の「コメント＆モーター一覧」が読む JS（/asp/gamagori/kyogi/kyogihtml/js/commentYYYYMMDD07.js）。節の全選手の当日コメント（funcToDayComment）・
//               前日のコメント（funcBeforeComment）・レース後のコメント（funcToDayNewComment、何Rの後か付き）。2026-12-10 調べ。10分ごと
//   kind：zenjitsu（前日）／toujitsu（当日）／comment（区分なし）／after（レース後）

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const addDays = (ymd, n) => jstDate(Math.floor(Date.parse(ymd + 'T12:00:00+09:00') / 1000) + n * 86400);
const ymd8 = (d) => d.replace(/-/g, '');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const GAP = 1800;          // 同じ場・日の見直しは30分ごと
const PER_TICK = 6;        // 1分に取りに行く数

const CMS = {
  '05': 'https://www.boatrace-tamagawa.com', '06': 'https://www.boatrace-hamanako.jp', '08': 'https://www.boatrace-tokoname.jp',
  '09': 'https://www.boatrace-tsu.com', '10': 'https://www.boatrace-mikuni.jp', '13': 'https://www.boatrace-amagasaki.jp',
  '18': 'https://www.boatrace-tokuyama.jp', '19': 'https://www.boatrace-shimonoseki.jp', '20': 'https://www.wmb.jp', '21': 'https://www.boatrace-ashiya.com',
};
// 場ごとの読み方（複数あれば全部試す）
export const BOAT_COMMENT_SOURCES = {
  '05': ['cms'], '06': ['cms'], '08': ['cms'], '09': ['cms'], '10': ['cms', 'mikuni'], '13': ['cms'],
  '18': ['cms'], '19': ['cms'], '20': ['cms'], '21': ['cms', 'rc'], '24': ['omura'], '02': ['toda'], '23': ['rc'], '12': ['sumi'], '07': ['gama'],
};

// 前日予想 PDF の様式を確かめた場（2026-12-08：とこなめで42人分を確認。若松は同じ様式の見本〈検索結果〉から。下関・多摩川・三国・尼崎は別の様式で未対応）
export const PDF_VENUES = { '16': 'https://www.kojimaboat.jp', '08': 'https://www.boatrace-tokoname.jp', '20': 'https://www.wmb.jp', '10': 'https://www.boatrace-mikuni.jp', '19': 'https://www.boatrace-shimonoseki.jp' };      // 10・19 は様式B（tools/boat_pdf.py 第2版）
// 2026-12-10：PDF の置き場が場ごとに違うとき（既定は /uploads/cdn/pdf/z_yosou/YYYYMMDD.pdf）
export const PDF_URL = { '16': (d) => `https://www.kojimaboat.jp/asp/kojima/pdf_kojima/pdf/${d}.pdf` };

export const BOAT_COMMENT_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS boat_comments ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, reg_no INTEGER NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, src TEXT NOT NULL, extra TEXT, fetched_at INTEGER NOT NULL, PRIMARY KEY (race_date, jcd, reg_no, kind, src) )`,
  `CREATE TABLE IF NOT EXISTS boat_comment_state ( race_date TEXT NOT NULL, jcd TEXT NOT NULL, src TEXT NOT NULL, race_no INTEGER NOT NULL DEFAULT 0, checked_at INTEGER NOT NULL, got INTEGER NOT NULL DEFAULT 0, status TEXT, PRIMARY KEY (race_date, jcd, src, race_no) )`,
];

const strip = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

async function getHtml(url, xhr) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA, 'Accept-Language': 'ja', ...(xhr ? { 'X-Requested-With': 'XMLHttpRequest' } : {}) } });
    const text = await res.text();
    return { status: res.status, text: res.ok ? text : '' };
  } catch (e) { return { status: 0, text: '', err: String(e && e.message ? e.message : e).slice(0, 100) }; }
}

// ---- 読み取り（作業環境で実物を確かめた形。export はテスト用）
export function parseCms(html) {
  const out = [];
  const marks = [...html.matchAll(/class='com-toban'>[\s\S]*?<\/span>\s*(\d{4})/g)];
  for (let i = 0; i < marks.length; i++) {
    const seg = html.slice(marks[i].index, i + 1 < marks.length ? marks[i + 1].index : html.length);
    const head = seg.split('comment_history_area')[0];
    const re = /comment_tag_(zenjitsu|toujitsu)'[\s\S]*?<span class='racer_comment'>([\s\S]*?)<\/span>/g;
    let m;
    while ((m = re.exec(head))) {
      const text = strip(m[2]);
      if (text && !out.some((o) => o.reg_no === Number(marks[i][1]) && o.kind === m[1])) out.push({ reg_no: Number(marks[i][1]), kind: m[1], text });
    }
  }
  return out;
}
// 戸田：公式サイトの出走表の「記者寸評」。/xml/kaisai/YYYYMMDD/race_table_comment_RR.xml（record ごとに teiban・toban・comment）。開催日の朝10時ごろ出る（2026-12-09 実測）
export function parseToda(xml) {
  const out = [];
  for (const m of String(xml || '').matchAll(/<record>([\s\S]*?)<\/record>/g)) {
    const reg = (/<toban>\s*(\d{4})\s*<\/toban>/.exec(m[1]) || [])[1];
    const text = ((/<comment>([\s\S]*?)<\/comment>/.exec(m[1]) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
    if (reg && text) out.push({ reg_no: Number(reg), kind: 'comment', text });
  }
  return out;
}

export function parseMikuni(html) {
  const nos = [...html.matchAll(/<td class="racer-no[^"]*"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
  const memos = [...html.matchAll(/<td class="racer-memo[^"]*"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => strip(m[1]));
  const out = [], seen = new Set();
  for (let i = 0; i < Math.min(nos.length, memos.length); i++) {
    const no = Number(nos[i]);
    if (!/^\d{4}$/.test(nos[i]) || seen.has(no) || !memos[i]) continue;
    seen.add(no);
    out.push({ reg_no: no, kind: 'comment', text: memos[i] });
  }
  return out;
}
// 2026-12-10：からつ（23）・芦屋（21）の「全選手コメント」（/modules/raceinfo/?page=index_racers_comment）。節の全選手。
//   p.zComment＝前日のコメント、ほかの p（u-accent など）＝直前のコメント。ページの日付は履歴ボタンの data-day（その日の分だけ出る。日付の指定は効かない）
export function parseRacersComment(html) {
  const out = [];
  const dm = /data-day='(\d{8})'/.exec(html || '');
  for (const row of String(html || '').split(/<tr>/).slice(1)) {
    const tb = /class='toban-kyu'>(\d{4})/.exec(row);
    if (!tb) continue;
    const c3 = /<td class='col3'>([\s\S]*?)<\/td>/.exec(row);
    if (!c3) continue;
    for (const m of c3[1].matchAll(/<p class='([^']*)'>([\s\S]*?)<\/p>/g)) {
      const text = strip(m[2]);
      if (!text) continue;
      out.push({ reg_no: Number(tb[1]), kind: /zComment/.test(m[1]) ? 'zenjitsu' : 'toujitsu', text });
    }
  }
  const d = dm ? dm[1] : null;
  return { day: d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null, items: out };
}
// 2026-12-10：住之江（12）の「関西スポーツ新聞5社 選手コメントサイト」の JSON（boatrace-sp.jp/suminoe_yosou_comment/get_data.php?race_no=&date=YYYYMMDD）。対象の節だけ
export function parseSumi(text, date) {
  let d = null;
  try { d = JSON.parse(text); } catch (e) { return []; }
  if (!d || !Array.isArray(d.program)) return [];
  const m = /(\d{4})年(\d{2})月(\d{2})日/.exec(d.date || '');
  if (m && `${m[1]}-${m[2]}-${m[3]}` !== date) return [];
  const out = [];
  for (const e of (d.program[0] || [])) {
    const text = String(e.comment || '').trim();
    if (e.racer_id && text) out.push({ reg_no: Number(e.racer_id), kind: 'comment', text, extra: { paper: d.paper || null, mark: e.mark || null } });
  }
  return out;
}
const RC_URL = { '23': 'https://www.boatrace-karatsu.jp', '21': 'https://www.boatrace-ashiya.com' };
export function parseOmura(html) {
  const out = [];
  const t = html.indexOf('id="tblcomment"');
  if (t < 0) return { day: null, items: out };
  const body = html.slice(t);
  let day = null;
  for (const row of body.split(/<tr>/).slice(2)) {
    const tb = /profile\?toban=(\d{4})/.exec(row);
    if (!tb) continue;
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (tds.length < 3) continue;
    const dm = /day=(\d{8})/.exec(row);
    if (dm && !day) day = dm[1];
    const cell = tds[1];
    const red = /<font color="red">([\s\S]*?)<\/font>/i.exec(cell);
    const main = strip(red ? cell.replace(red[0], '') : cell);
    const pt = /class="motorpoint">\s*(\d)点/.exec(tds[2]);
    const motor = /(\d+)号機/.exec(tds[2]);
    const extra = { motor_point: pt ? Number(pt[1]) : null, motor_no: motor ? Number(motor[1]) : null };
    if (main) out.push({ reg_no: Number(tb[1]), kind: 'comment', text: main, extra });
    if (red) { const a = strip(red[1]); if (a) out.push({ reg_no: Number(tb[1]), kind: 'after', text: a, extra }); }
  }
  return { day: day ? `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}` : null, items: out };
}

// ---- 定期実行
// 蒲郡（2026-12-10）：JS の if( strTouban === '4075'){ strComment = '…'; } の並びを読む
export function parseGama(js) {
  const out = [];
  const sec = (name) => { const a = js.indexOf('function ' + name); if (a < 0) return ''; const b = js.indexOf('\nfunction ', a + 10); return js.slice(a, b < 0 ? undefined : b); };
  const unq = (t) => t.replace(/\\'/g, "'").replace(/\\\\/g, '\\').trim();
  for (const [fn, kind] of [['funcToDayComment', 'toujitsu'], ['funcBeforeComment', 'zenjitsu']]) {
    for (const m of sec(fn).matchAll(/strTouban === '(\d{4})'\)\{\s*strComment = '((?:[^'\\]|\\.)*)'/g)) {
      const text = unq(m[2]);
      if (text) out.push({ reg_no: Number(m[1]), kind, text });
    }
  }
  // レース後：選手ごと・1〜4本目。タイプ1＝発言、3＝何R
  const nw = sec('funcToDayNewComment');
  const parts = nw.split(/strTouban === '(\d{4})'\)\{/);
  for (let i = 1; i < parts.length; i += 2) {
    const reg = Number(parts[i]);
    for (const o of parts[i + 1].split(/strOrder === '\d'\)\{/).slice(1)) {
      const t1 = /strType === '1' \)\{\s*strComment = '((?:[^'\\]|\\.)*)'/.exec(o);
      const t3 = /strType === '3' \)\{\s*strComment = '((?:[^'\\]|\\.)*)'/.exec(o);
      const text = t1 ? unq(t1[1]) : '';
      if (text && !out.some((x) => x.reg_no === reg && x.kind === 'after' && x.text === text)) out.push({ reg_no: reg, kind: 'after', text, extra: { race_no: t3 ? Number(t3[1]) || null : null } });
    }
  }
  return out;
}

export async function save(env, date, jcd, src, items, raceNo, status) {
  const t = now();
  // その日の番組（B）に載っている選手だけ残す（別の節のページを読んだときの取り違えを防ぐ）。番組がまだ無いときはそのまま
  const regs = new Set((await env.DB.prepare('SELECT DISTINCT reg_no FROM boat_entries WHERE race_date = ? AND jcd = ?').bind(date, jcd).all()).results.map((x) => x.reg_no));
  if (regs.size) {
    const before = items.length;
    items = items.filter((it) => regs.has(it.reg_no));
    if (before && !items.length) status = (status || '') + ' not_entrants';
  }
  const stmts = items.map((it) => env.DB.prepare('INSERT OR REPLACE INTO boat_comments (race_date, jcd, reg_no, kind, text, src, extra, fetched_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(date, jcd, it.reg_no, it.kind, it.text.slice(0, 2000), src, it.extra ? JSON.stringify(it.extra) : null, t));
  stmts.push(env.DB.prepare('INSERT OR REPLACE INTO boat_comment_state (race_date, jcd, src, race_no, checked_at, got, status) VALUES (?,?,?,?,?,?,?)')
    .bind(date, jcd, src, raceNo, t, items.length, status));
  await env.DB.batch(stmts);
}

export async function boatCommentTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'boat_comment_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today = jstDate(t);
  const hour = new Date((t + 9 * 3600) * 1000).getUTCHours();
  const dates = hour >= 15 ? [today, addDays(today, 1)] : [today];
  const pages = (await env.DB.prepare(
    `SELECT DISTINCT venue_code AS jcd, start_date, end_date FROM wp_pages WHERE sport = 'boat' AND status != 'closed' AND venue_code IS NOT NULL AND end_date >= ? AND start_date <= ?`
  ).bind(today, dates[dates.length - 1]).all()).results;
  let budget = PER_TICK;
  for (const p of pages) {
    const srcs = BOAT_COMMENT_SOURCES[p.jcd] || [];
    for (const date of dates) {
      if (date < p.start_date || date > p.end_date) continue;
      // 番組（その日のレース数）。無ければ12
      const rn = await env.DB.prepare('SELECT COUNT(*) AS n FROM boat_races WHERE race_date = ? AND jcd = ?').bind(date, p.jcd).first();
      const races = Math.max(1, Math.min(12, (rn && rn.n) || 12));
      for (const src of srcs) {
        if (budget <= 0) return;
        if (src === 'mikuni' && date !== today) continue;      // 三国の記者ページは当日の分だけ
        if (src === 'rc') {      // からつ・芦屋の全選手コメント（ページに出ている日の分だけ）
          if (date !== today) continue;
          const st = await env.DB.prepare('SELECT checked_at FROM boat_comment_state WHERE race_date = ? AND jcd = ? AND src = ? AND race_no = 0').bind(date, p.jcd, src).first();
          if (st && st.checked_at > t - 10 * 60) continue;
          budget--;
          const r = await getHtml(`${RC_URL[p.jcd]}/modules/raceinfo/?page=index_racers_comment`, false);
          const o = parseRacersComment(r.text);
          await save(env, o.day === date ? date : date, p.jcd, src, o.day === date ? o.items : [], 0, `http_${r.status} day=${o.day || '-'}`);
          continue;
        }
        if (src === 'gama') {      // 蒲郡：日ごとの JS（前日の15時からは翌日分も試す）
          const st = await env.DB.prepare('SELECT checked_at FROM boat_comment_state WHERE race_date = ? AND jcd = ? AND src = ? AND race_no = 0').bind(date, p.jcd, src).first();
          if (st && st.checked_at > t - 10 * 60) continue;
          budget--;
          const r = await getHtml(`https://www.gamagori-kyotei.com/asp/gamagori/kyogi/kyogihtml/js/comment${ymd8(date)}07.js`, false);
          await save(env, date, p.jcd, src, r.status === 200 ? parseGama(r.text) : [], 0, 'http_' + r.status);
          continue;
        }
        if (src === 'omura') {
          if (date !== today && hour < 15) continue;
          const st = await env.DB.prepare('SELECT checked_at FROM boat_comment_state WHERE race_date = ? AND jcd = ? AND src = ? AND race_no = 0').bind(date, p.jcd, src).first();
          if (st && st.checked_at > t - GAP) continue;
          budget--;
          const r = await getHtml('https://omurakyotei.jp/yosou/comment.php', false);
          const o = parseOmura(r.text);
          // ページの日付（過去コメントのリンクの day）が、この日か前日（前日のコメントを翌日分として載せている）のときだけ使う
          const okDay = o.day && (o.day === date || o.day === addDays(date, -1));
          await save(env, date, p.jcd, src, okDay ? o.items : [], 0, `http_${r.status} day=${o.day || '-'}`);
          continue;
        }
        // レースごとのページ（cms・mikuni）：前に見た時刻の古いレースから
        const seen = new Map((await env.DB.prepare('SELECT race_no, checked_at FROM boat_comment_state WHERE race_date = ? AND jcd = ? AND src = ?').bind(date, p.jcd, src).all()).results.map((x) => [x.race_no, x.checked_at]));
        const due = [];
        const gap = src === 'toda' ? 600 : GAP;      // 2026-12-10：戸田の記者寸評は開催日の朝10時ごろに出るので10分ごと
        for (let n = 1; n <= races; n++) if (!seen.has(n) || seen.get(n) < t - gap) due.push(n);
        due.sort((a, b) => (seen.get(a) || 0) - (seen.get(b) || 0));
        for (const n of due) {
          if (budget <= 0) return;
          budget--;
          if (src === 'cms') {
            const r = await getHtml(`${CMS[p.jcd]}/sp/ajax/ajax_yosou.php?targetday=${ymd8(date)}&race=${n}&req=syussou&run=0`, true);
            await save(env, date, p.jcd, src, parseCms(r.text), n, 'http_' + r.status);
          } else if (src === 'mikuni') {
            const r = await getHtml(`http://www.mikuniks-web.jp/races/${n}`, false);
            await save(env, date, p.jcd, src, parseMikuni(r.text), n, 'http_' + r.status);
          } else if (src === 'sumi') {
            const r = await getHtml(`https://boatrace-sp.jp/suminoe_yosou_comment/get_data.php?target=&race_no=${n}&date=${ymd8(date)}`, false);
            await save(env, date, p.jcd, src, r.status === 200 ? parseSumi(r.text, date) : [], n, 'http_' + r.status);
          } else if (src === 'toda') {
            const r = await getHtml(`https://www.boatrace-toda.jp/xml/kaisai/${ymd8(date)}/race_table_comment_${String(n).padStart(2, '0')}.xml`, false);
            await save(env, date, p.jcd, src, r.status === 200 ? parseToda(r.text) : [], n, 'http_' + r.status);
          }
        }
      }
    }
  }
}

export async function boatCommentStatus(env) {
  const today = jstDate();
  return (await env.DB.prepare(
    `SELECT s.race_date, s.jcd, s.src, COUNT(*) AS pages, SUM(s.got) AS got, MAX(s.checked_at) AS last, GROUP_CONCAT(DISTINCT s.status) AS status
       FROM boat_comment_state s WHERE s.race_date >= ? GROUP BY s.race_date, s.jcd, s.src ORDER BY s.race_date, s.jcd`
  ).bind(addDays(today, -2)).all()).results;
}

// ---- GitHub Actions（tools/boat_pdf.py）向け
// 取りに行く PDF：開催ページのある節の当日・翌日分。3時間以内に読めたものは除く
export async function pdfTargets(env) {
  const t = now(), today = jstDate(t), tomorrow = addDays(today, 1);
  const pages = (await env.DB.prepare(
    `SELECT DISTINCT venue_code AS jcd, start_date, end_date FROM wp_pages WHERE sport = 'boat' AND status != 'closed' AND end_date >= ? AND start_date <= ?`
  ).bind(today, tomorrow).all()).results;
  const out = [];
  for (const p of pages) {
    if (!PDF_VENUES[p.jcd]) continue;
    for (const d of [today, tomorrow]) {
      if (d < p.start_date || d > p.end_date) continue;
      const st = await env.DB.prepare("SELECT checked_at, got FROM boat_comment_state WHERE race_date = ? AND jcd = ? AND src = 'pdf' AND race_no = 0").bind(d, p.jcd).first();
      if (st && st.got > 0 && st.checked_at > t - 3 * 3600) continue;
      out.push({ jcd: p.jcd, race_date: d, pdf_url: PDF_URL[p.jcd] ? PDF_URL[p.jcd](ymd8(d)) : `${PDF_VENUES[p.jcd]}/uploads/cdn/pdf/z_yosou/${ymd8(d)}.pdf` });
    }
  }
  return out;
}
// 受け取り：{ jcd, race_date, status, items:[{reg_no, kind, text}] }
export async function saveCollected(env, b) {
  if (!b || !/^\d{2}$/.test(String(b.jcd || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(b.race_date || ''))) return { ok: false, code: 'bad_target' };
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 200)
    .filter((x) => x && /^\d{4}$/.test(String(x.reg_no)) && typeof x.text === 'string' && x.text.trim())
    .map((x) => ({ reg_no: Number(x.reg_no), kind: ['zenjitsu', 'toujitsu', 'comment', 'after'].includes(x.kind) ? x.kind : 'comment', text: x.text.trim() }));
  await save(env, b.race_date, b.jcd, 'pdf', items, 0, String(b.status || 'ok').slice(0, 40));
  return { ok: true, received: items.length };
}
