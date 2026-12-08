// ホワイトペーパー thumb.js 第1版（2026-12-08）
// X 配信用サムネイル（thumbnail-spec.md の数値どおり）。1280×720 PNG、白地・黒文字・3行。
//   作り方：SVG を組み、resvg（WebAssembly）で PNG にする。AI は使わない。
//   書体（確定見本 thumb-whitepaper-v11.png との突き合わせで決定。2026-12-08）：
//     1・2行目 … Noto Sans Mono CJK JP Regular（日本語・数字とも。半角は 0.5em）。見本と横位置が1px単位で一致
//     3行目     … Noto Sans Mono Light（「White Paper」）。見本と一致
//     ※「Noto Sans Mono JP」という名前の書体は配布されていない（Mono の CJK 版は Regular と Bold だけ）
//   縦位置：仕様の「上端y」＋書体の ascent（CJK 1.16em・Mono 1.069em）を基線とし、見本との差が最小になる値に合わせた（基線 82・194・291）。
//     見本との違い：1,280×720 のうち明暗が大きく違う画素 436（文字の縁のにじみの差）
//   書体ファイル：fonts/ の Mono CJK は Shift_JIS（cp932）の範囲の文字だけに減らしたもの（1.6MB）。範囲外の文字は表示されない

import { initWasm, Resvg } from '@resvg/resvg-wasm';
import RESVG_WASM from '@resvg/resvg-wasm/index_bg.wasm';
import CJK from './fonts/NotoSansMonoCJKjp-Regular-sub.otf';
import MONO_LIGHT from './fonts/NotoSansMono-Light-wp.ttf';

let ready = null;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// { date: 'YYYY-MM-DD', venueFull, dayNo, opsCode16, startDate, endDate, meetingName }
export function thumbSvg(v) {
  const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  const fax = `${v.date.replace(/-/g, '')} STU ${v.venueFull} ${v.dayNo}日目`;
  const code = String(v.opsCode16).match(/.{1,4}/g).join('-');
  const meet = [`${md(v.startDate)}〜${md(v.endDate)}`, v.venueFull, v.meetingName].filter(Boolean).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">`
    + `<rect width="1280" height="720" fill="#FFFFFF"/><g fill="#000000">`
    + `<text x="64" y="82" font-family="Noto Sans Mono CJK JP" font-size="24" font-weight="400">${esc(fax)}</text>`
    + `<text x="1216" y="82" font-family="Noto Sans Mono CJK JP" font-size="24" font-weight="400" text-anchor="end">${esc(code)}</text>`
    + `<text x="64" y="194" font-family="Noto Sans Mono CJK JP" font-size="44" font-weight="400">${esc(meet)}</text>`
    + `<text x="64" y="291" font-family="Noto Sans Mono Light" font-size="32" font-weight="300">White Paper</text>`
    + `</g></svg>`;
}

export async function thumbPng(v) {
  if (!ready) ready = initWasm(RESVG_WASM);
  await ready;
  const r = new Resvg(thumbSvg(v), {
    font: { fontBuffers: [new Uint8Array(CJK), new Uint8Array(MONO_LIGHT)], loadSystemFonts: false, defaultFontFamily: 'Noto Sans Mono CJK JP' },
    fitTo: { mode: 'original' },
  });
  return r.render().asPng();
}
