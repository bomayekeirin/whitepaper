// ホワイトペーパー comment-post.js 第6版（2026-12-11）  ※第6版：レース後コメントが無い選手は「レース後コメントはありません」（前検日コメントで埋めるのはやめた）  ※第5版（2026-12-10）  ※第5版：競輪の2日目以降でレース後コメントが無い選手は前検日コメントで埋め、取れたら置き換える  ※第4版（2026-12-10）  ※第4版：コメントが取れたらすぐ記事に（90分前を待たない）、今日と明日の分  ※第3版（2026-12-09）  ※第3版：見出しを「1R 前検日選手コメント」（競輪の初日）と「1R 選手コメント」（それ以外）に  ※第2版：競輪の初日の見出しを「1R 前検日コメント」に
// 選手コメントを開催ページにそのまま載せる（2026-12-08 ボンバイエ決定：要約しない。コメントはリトルを動かさない）。AI は使わない。
//   レースごとに1本の記事（kind=comment、見出し「1R 選手コメント」）。発走（ボートは締切予定）の90分前に、その時点で取れているコメントで作る。
//   競輪は全員そろえば90分前を待たずに作る。作った後に届いたコメントは、発走までその記事の下に1行ずつ加筆する（加筆のみ）。
//   競輪：初日のレース＝前検日コメント、2日目以降＝前日のレース後コメント（WinTicket。答えの部分をそのまま。質問は載せない）
//   ボート：場ごとの出どころのコメント（前日・当日・レース後など。区分を前に付ける）
//   停止は設定 comment_post_off（管理画面「取得」）

const now = () => Math.floor(Date.now() / 1000);
const jstDate = (ts = now()) => new Date((ts + 9 * 3600) * 1000).toISOString().slice(0, 10);
const LEAD = 90 * 60;
const BOAT_KIND = { zenjitsu: '前日', toujitsu: '当日', after: 'レース後', comment: '' };

export const COMMENT_POST_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS wp_comment_posts ( page_id TEXT NOT NULL, race_date TEXT NOT NULL, race_no INTEGER NOT NULL, article_id INTEGER NOT NULL, posted TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (page_id, race_date, race_no) )`,
];

const oneLine = (s) => String(s || '').replace(/\s*\n\s*/g, ' ').trim();

// その日のレースと、レースごとのコメント（key：同じものを二度載せないための印）
async function gather(env, page, date) {
  if (page.sport === 'keirin') {
    const races = (await env.DB.prepare('SELECT race_no, day_no, start_at AS ts FROM keirin_races WHERE race_date = ? AND venue_id = ? AND cancel = 0 AND start_at IS NOT NULL ORDER BY race_no').bind(date, page.venue_code).all()).results;
    const ents = (await env.DB.prepare('SELECT race_no, car_no, name, player_id FROM keirin_entries WHERE race_date = ? AND venue_id = ? AND absent = 0').bind(date, page.venue_code).all()).results;
    const cms = (await env.DB.prepare('SELECT race_no, car_no, kind, name, head, threads_json FROM keirin_comments WHERE race_date = ? AND venue_id = ? ORDER BY race_no, car_no').bind(date, page.venue_code).all()).results;
    // 第5版（2026-12-10 ボンバイエ決定）：2日目以降でレース後コメントがまだ無い選手は、同じ開催の前検日コメントを「（前検日）」と付けて出す。
    //   F2 のモーニング・ミッドナイトは、WinTicket のコメントが前検日のまま変わらない日がある（高知 12/10 で確認）。レース後コメントが取れたら、その行を置き換える
    const insp = (await env.DB.prepare("SELECT player_id, threads_json, race_date FROM keirin_comments WHERE venue_id = ? AND kind = 'inspection' AND race_date < ? AND race_date >= ? AND player_id IS NOT NULL ORDER BY race_date DESC").bind(page.venue_code, date, page.start_date).all()).results;
    const textOf = (tj) => { let th = []; try { th = JSON.parse(tj || '[]'); } catch (e) { th = []; } return th.map((x) => oneLine(x.answer)).filter(Boolean).join('　'); };
    return races.map((r) => {
      const es = ents.filter((e) => e.race_no === r.race_no);
      const want = es.length;
      const items = cms.filter((c) => c.race_no === r.race_no).map((c) => {
        const text = textOf(c.threads_json);
        return text ? { key: `${c.car_no}:${c.kind}`, car: c.car_no, text: `${c.car_no} ${c.name || ''}${c.head ? '（' + c.head + '）' : ''}　${text}` } : null;
      }).filter(Boolean);
      const fbOld = new Map();
      const fb = new Map();      // 車番 → 前検日コメントの行（置き換えに使うので、レース後が取れた後も作る）
      if (r.day_no > 1) {
        for (const e of es) {
          // 2026-12-11（ボンバイエ指示）：前検日コメントで埋めるのはやめ、WinTicket と同じく「レース後コメントはありません」。取れたら置き換える
          fb.set(e.car_no, `${e.car_no} ${e.name || ''}　レース後コメントはありません`);
          const c = insp.find((x) => x.player_id === e.player_id), it = c ? textOf(c.threads_json) : '';
          if (it) fbOld.set(e.car_no, `${e.car_no} ${e.name || ''}（前検日）　${it}`);      // 12/10〜12/11 に前検日コメントで埋めた行も置き換えられるように
        }
        for (const [car, text] of fb) if (!items.some((x) => x.car === car)) items.push({ key: `${car}:fb`, car, text });
        items.sort((a, b) => a.car - b.car);
      }
      return { race_no: r.race_no, ts: r.ts, items, want, fb, fbOld, label: r.day_no === 1 ? '前検日' : '前日のレース後' };
    });
  }
  const races = (await env.DB.prepare("SELECT race_no, deadline FROM boat_races WHERE race_date = ? AND jcd = ? AND status != 'cancelled' AND deadline IS NOT NULL ORDER BY race_no").bind(date, page.venue_code).all()).results;
  const ents = (await env.DB.prepare('SELECT race_no, lane, reg_no, name_b FROM boat_entries WHERE race_date = ? AND jcd = ?').bind(date, page.venue_code).all()).results;
  const cms = (await env.DB.prepare('SELECT reg_no, kind, text, src FROM boat_comments WHERE race_date = ? AND jcd = ?').bind(date, page.venue_code).all()).results;
  return races.map((r) => {
    const es = ents.filter((e) => e.race_no === r.race_no).sort((a, b) => a.lane - b.lane);
    const items = [];
    for (const e of es) {
      for (const k of ['zenjitsu', 'comment', 'toujitsu', 'after']) {
        for (const c of cms.filter((x) => x.reg_no === e.reg_no && x.kind === k)) {
          const lab = BOAT_KIND[k];
          items.push({ key: `${e.reg_no}:${k}:${c.src}`, text: `${e.lane} ${e.name_b || ''}　${lab ? lab + '：' : ''}${oneLine(c.text)}` });
        }
      }
    }
    return { race_no: r.race_no, ts: Math.floor(Date.parse(`${date}T${r.deadline}:00+09:00`) / 1000), items, want: 0, label: '' };
  });
}

export async function commentPostTick(env) {
  const off = await env.DB.prepare("SELECT value FROM wp_settings WHERE name = 'comment_post_off'").first();
  if (off && off.value === '1') return;
  const t = now(), today0 = jstDate(t), tomorrow = jstDate(t + 86400);
  // 第4版：今日と明日の分。コメントが取れたらすぐ記事にする（90分前を待たない）。2026-12-10 ボンバイエ「買い目はもう出せる状態。本番と同じ形で運用」
  for (const today of [today0, tomorrow]) {
  const pages = (await env.DB.prepare("SELECT * FROM wp_pages WHERE status != 'closed' AND venue_code IS NOT NULL AND start_date <= ? AND end_date >= ?").bind(today, today).all()).results;
  for (const page of pages) {
    const races = await gather(env, page, today);
    if (!races.length) continue;
    const posted = new Map((await env.DB.prepare('SELECT race_no, article_id, posted FROM wp_comment_posts WHERE page_id = ? AND race_date = ?').bind(page.id, today).all()).results.map((x) => [x.race_no, x]));
    const day = Math.round((Date.parse(today + 'T00:00:00+09:00') - Date.parse(page.start_date + 'T00:00:00+09:00')) / 86400000) + 1;
    const stmts = [];
    for (const r of races) {
      if (t >= r.ts) continue;                       // 発走後は足さない
      const p = posted.get(r.race_no);
      if (!p) {
        if (!r.items.length) continue;
        const title = r.label === '前検日' ? `${r.race_no}R 前検日選手コメント` : `${r.race_no}R 選手コメント`;      // 第3版：見出しは「前検日選手コメント」「選手コメント」（ボンバイエ指示）
        const body = r.items.map((x) => '＞' + x.text).join('\n\n');
        const a = await env.DB.prepare("INSERT INTO wp_articles (page_id, day_no, kind, title, body, created_at, source) VALUES (?, ?, 'comment', ?, ?, ?, 'comment') RETURNING id")
          .bind(page.id, day, title, body, t).first();
        stmts.push(env.DB.prepare('INSERT INTO wp_comment_posts (page_id, race_date, race_no, article_id, posted, created_at) VALUES (?,?,?,?,?,?)')
          .bind(page.id, today, r.race_no, a.id, JSON.stringify(r.items.map((x) => x.key)), t));
        continue;
      }
      // 作った後に届いたコメントを1行ずつ加筆
      let done = [];
      try { done = JSON.parse(p.posted); } catch (e) { done = []; }
      // 第5版：前検日コメントで埋めていた選手のレース後コメントが取れたら、その行を置き換える（本文か加筆の行）
      const swap = r.items.filter((x) => /:after$/.test(x.key) && !done.includes(x.key) && done.includes(`${x.car}:fb`) && r.fb && r.fb.has(x.car));
      for (const x of swap) {
        for (const old of [r.fb.get(x.car), r.fbOld && r.fbOld.get(x.car)].filter(Boolean)) {
          stmts.push(env.DB.prepare("UPDATE wp_articles SET body = REPLACE(body, ?, ?) WHERE id = ?").bind('＞' + old, '＞' + x.text, p.article_id));
          stmts.push(env.DB.prepare('UPDATE wp_article_lines SET text = ? WHERE article_id = ? AND text = ?').bind(x.text, p.article_id, old));
        }
        done = done.filter((k) => k !== `${x.car}:fb`).concat(x.key);
      }
      const fresh = r.items.filter((x) => !done.includes(x.key) && !(/:fb$/.test(x.key) && done.includes(`${x.car}:after`)));
      if (!fresh.length) {
        if (swap.length) stmts.push(env.DB.prepare('UPDATE wp_comment_posts SET posted = ? WHERE page_id = ? AND race_date = ? AND race_no = ?').bind(JSON.stringify(done), page.id, today, r.race_no));
        continue;
      }
      const last = await env.DB.prepare('SELECT MAX(seq) AS s FROM wp_article_lines WHERE article_id = ?').bind(p.article_id).first();
      let seq = (last && last.s) || 0;
      for (const x of fresh) stmts.push(env.DB.prepare('INSERT INTO wp_article_lines (article_id, seq, text, created_at) VALUES (?, ?, ?, ?)').bind(p.article_id, ++seq, x.text, t));
      stmts.push(env.DB.prepare('UPDATE wp_comment_posts SET posted = ? WHERE page_id = ? AND race_date = ? AND race_no = ?').bind(JSON.stringify(done.concat(fresh.map((x) => x.key))), page.id, today, r.race_no));
    }
    if (stmts.length) await env.DB.batch(stmts);
  }
  }
}
