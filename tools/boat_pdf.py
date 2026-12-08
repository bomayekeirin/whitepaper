# ホワイトペーパー tools/boat_pdf.py 第1版（2026-12-08）
# ボートの前日予想 PDF（各場サイトの /uploads/cdn/pdf/z_yosou/YYYYMMDD.pdf）から選手コメントを読む。
#   PDF のコメント欄は、ページに登録されていない書体で書かれていて、Worker の pdf.js では文字が取れない（2026-12-08 実測）。
#   そのため GitHub Actions（Python・pdfplumber）で読み、Worker の受け口へ送る。AI は使わない。
#   読み方（場サイト共通の様式。実測：とこなめ・下関）：
#     レースの区画ごとに「選手コメント」の見出しがある。区画の左側の 登番（4桁）の行の高さで艇を分け、
#     見出しの左60pt から「早見」列の手前までの文字を、行の高さごとに並べて1艇分のコメントにする（文字は1字ずつ置かれているので文字単位で読む）。
import json, os, re, sys, urllib.request, io

UA = {'User-Agent': 'Mozilla/5.0 (WhitePaper collector)'}


def fetch(url, data=None, headers=None, timeout=60):
    h = dict(UA)
    if headers: h.update(headers)
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()


def parse_pdf(buf):
    import pdfplumber
    out = {}
    with pdfplumber.open(io.BytesIO(buf)) as pdf:
        for page in pdf.pages:
            chars = [c for c in page.chars if c['text'].strip()]
            words = page.extract_words(use_text_flow=False, keep_blank_chars=False)
            heads = sorted([w for w in words if '選手コメント' in w['text']], key=lambda w: w['top'])
            hayami = [w for w in words if w['text'] == '早']
            for i, h in enumerate(heads):
                top = h['bottom'] + 1
                bottom = heads[i + 1]['top'] - 1 if i + 1 < len(heads) else page.height
                # コメント欄：見出しの左 60pt から「早見」列の手前まで（見出しは欄の中ほどに置かれている）
                x0 = h['x0'] - 60
                hy = [w for w in hayami if abs(w['top'] - h['top']) < 8]
                x1 = (hy[0]['x0'] - 3) if hy else h['x1'] + 60
                # 艇の行：区画内の左端（登番の列）の文字を行ごとにつなぎ、4桁の数字を登番とする
                left = [c for c in chars if c['x0'] < 120 and top <= c['top'] < bottom]
                lines = {}
                for c in left: lines.setdefault(round(c['top']), []).append(c)
                regs = []
                for y, cs in sorted(lines.items()):
                    m = re.search(r'(\d{4})', ''.join(c['text'] for c in sorted(cs, key=lambda c: c['x0'])))
                    if m: regs.append((int(m.group(1)), y))
                if not regs: continue
                col = [c for c in chars if x0 <= c['x0'] < x1 and top <= c['top'] < bottom]
                for k, (reg, y) in enumerate(regs):
                    a = y - 3 if k else top
                    b = regs[k + 1][1] - 3 if k + 1 < len(regs) else bottom
                    cs = sorted([c for c in col if a <= c['top'] < b], key=lambda c: (round(c['top']), c['x0']))
                    text = ''.join(c['text'] for c in cs).strip()
                    if text and reg not in out: out[reg] = text
    return out


def main():
    base = os.environ['WP_BASE'].rstrip('/')
    token = os.environ['WP_COLLECTOR_TOKEN']
    auth = {'Authorization': 'Bearer ' + token}
    st, body = fetch(base + '/api/collector/targets', headers=auth)
    targets = json.loads(body).get('targets', [])
    for t in targets:
        url = t['pdf_url']
        try:
            st, buf = fetch(url)
        except Exception as e:
            print('fetch fail', url, e); res = {'status': 'fetch_error'}; items = {}
        else:
            if not buf.startswith(b'%PDF'):
                print('not pdf', url); items = {}; res = {'status': 'not_pdf'}
            else:
                try:
                    items = parse_pdf(buf); res = {'status': 'ok'}
                except Exception as e:
                    print('parse fail', url, e); items = {}; res = {'status': 'parse_error'}
        payload = {'jcd': t['jcd'], 'race_date': t['race_date'], 'src': 'pdf', 'source_url': url, 'status': res['status'],
                   'items': [{'reg_no': k, 'kind': 'zenjitsu', 'text': v} for k, v in items.items()]}
        st, body = fetch(base + '/api/collector/boat-comments', data=json.dumps(payload).encode(), headers={**auth, 'Content-Type': 'application/json'})
        print(t['jcd'], t['race_date'], res['status'], len(items), st, body[:120])


if __name__ == '__main__':
    if len(sys.argv) > 1:      # 手元の確認用：python boat_pdf.py file.pdf
        print(json.dumps(parse_pdf(open(sys.argv[1], 'rb').read()), ensure_ascii=False, indent=1))
    else:
        main()
