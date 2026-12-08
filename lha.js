// ホワイトペーパー lha.js 第1版（2026-12-08）
// LZH（LHA）書庫の展開。ボートレース公式ダウンロード（番組表B・競走成績K・期別成績fan）用。
//   対応：ヘッダーのレベル0・1・2、圧縮方式 -lh0-（無圧縮）・-lh5-・-lh6-・-lh7-。展開後に CRC-16 を照合する。
//   使い方：unlha(Uint8Array) → [{ name, method, size, crcOk, data: Uint8Array }]

const CRC_TABLE = (() => {
  const t = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1;
    t[i] = c;
  }
  return t;
})();

export function crc16(buf) {
  let c = 0;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c;
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const ascii = (b, o, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(b[o + i]); return s; };

// 書庫の中のファイルを順に読む
export function unlha(buf) {
  const out = [];
  let pos = 0;
  while (pos < buf.length && buf[pos] !== 0) {
    const level = buf[pos + 20];
    let method, packed, size, name = '', crc = null, dataAt;
    if (level === 0 || level === 1) {
      const hsize = buf[pos];
      method = ascii(buf, pos + 2, 5);
      packed = u32(buf, pos + 7);
      size = u32(buf, pos + 11);
      const nlen = buf[pos + 21];
      name = ascii(buf, pos + 22, nlen);
      crc = u16(buf, pos + 22 + nlen);
      dataAt = pos + 2 + hsize;
      if (level === 1) {
        // 拡張ヘッダー（サイズは packed に含まれる）
        let next = u16(buf, dataAt - 2);
        while (next) {
          if (buf[dataAt] === 0x01) name = ascii(buf, dataAt + 1, next - 3);
          packed -= next;
          const n2 = u16(buf, dataAt + next - 2);
          dataAt += next;
          next = n2;
        }
      }
    } else if (level === 2) {
      const total = u16(buf, pos);
      method = ascii(buf, pos + 2, 5);
      packed = u32(buf, pos + 7);
      size = u32(buf, pos + 11);
      crc = u16(buf, pos + 21);
      let at = pos + 24, next = u16(buf, at);
      at += 2;
      while (next) {
        if (buf[at] === 0x01) name = ascii(buf, at + 1, next - 3);
        const n2 = u16(buf, at + next - 2);
        at += next;
        next = n2;
      }
      dataAt = pos + total;
    } else {
      throw new Error('lha: unsupported header level ' + level);
    }
    const src = buf.subarray(dataAt, dataAt + packed);
    let data;
    if (method === '-lh0-') data = src.slice();
    else if (method === '-lh5-') data = decode(src, size, 13);
    else if (method === '-lh6-') data = decode(src, size, 15);
    else if (method === '-lh7-') data = decode(src, size, 16);
    else throw new Error('lha: unsupported method ' + method);
    out.push({ name, method, size, crcOk: crc === null ? null : crc16(data) === crc, data });
    pos = dataAt + packed;
  }
  return out;
}

// -lh5-/-lh6-/-lh7- の展開（静的ハフマン＋スライド辞書）
const NC = 510, NT = 19, CBIT = 9, TBIT = 5, THRESHOLD = 3;

function decode(src, size, dicbit) {
  const NP = dicbit + 1;
  const PBIT = dicbit <= 13 ? 4 : 5;
  const out = new Uint8Array(size);
  let op = 0;

  let inp = 0, bitbuf = 0, subbitbuf = 0, bitcount = 0;
  const fillbuf = (n) => {
    bitbuf = (bitbuf << n) & 0xffff;
    while (n > bitcount) {
      n -= bitcount;
      bitbuf |= (subbitbuf << n) & 0xffff;
      subbitbuf = inp < src.length ? src[inp++] : 0;
      bitcount = 8;
    }
    bitcount -= n;
    bitbuf |= subbitbuf >>> bitcount;
  };
  const getbits = (n) => { const x = bitbuf >>> (16 - n); fillbuf(n); return x; };

  const left = new Uint16Array(2 * NC - 1), right = new Uint16Array(2 * NC - 1);
  const cLen = new Uint8Array(NC), ptLen = new Uint8Array(Math.max(NT, NP));
  const cTable = new Uint16Array(4096), ptTable = new Uint16Array(256);

  const makeTable = (nchar, bitlen, tablebits, table) => {
    const count = new Uint32Array(17), weight = new Uint32Array(17), start = new Uint32Array(18);
    for (let i = 0; i < nchar; i++) count[bitlen[i]]++;
    start[1] = 0;
    for (let i = 1; i <= 16; i++) start[i + 1] = start[i] + (count[i] << (16 - i));
    if (start[17] !== 65536) throw new Error('lha: bad table');
    const jutbits = 16 - tablebits;
    for (let i = 1; i <= tablebits; i++) { start[i] >>>= jutbits; weight[i] = 1 << (tablebits - i); }
    for (let i = tablebits + 1; i <= 16; i++) weight[i] = 1 << (16 - i);
    let i = start[tablebits + 1] >>> jutbits;
    const k0 = 1 << tablebits;
    while (i < k0) table[i++] = 0;
    let avail = nchar;
    const mask = 1 << (15 - tablebits);
    for (let ch = 0; ch < nchar; ch++) {
      const len = bitlen[ch];
      if (len === 0) continue;
      const nextcode = start[len] + weight[len];
      if (len <= tablebits) {
        for (let j = start[len]; j < nextcode; j++) table[j] = ch;
      } else {
        let k = start[len];
        // p は「どの配列の何番目」かで持つ
        let arr = table, idx = k >>> jutbits;
        let n = len - tablebits;
        while (n !== 0) {
          if (arr[idx] === 0) { right[avail] = 0; left[avail] = 0; arr[idx] = avail++; }
          const node = arr[idx];
          if (k & mask) { arr = right; idx = node; } else { arr = left; idx = node; }
          k <<= 1;
          n--;
        }
        arr[idx] = ch;
      }
      start[len] = nextcode;
    }
  };

  const readPtLen = (nn, nbit, iSpecial) => {
    const n = getbits(nbit);
    if (n === 0) {
      const c = getbits(nbit);
      ptLen.fill(0, 0, nn);
      ptTable.fill(c);
      return;
    }
    let i = 0;
    while (i < n) {
      let c = bitbuf >>> 13;
      if (c === 7) {
        let m = 1 << 12;
        while (m & bitbuf) { m >>>= 1; c++; }
      }
      fillbuf(c < 7 ? 3 : c - 3);
      ptLen[i++] = c;
      if (i === iSpecial) {
        let z = getbits(2);
        while (--z >= 0) ptLen[i++] = 0;
      }
    }
    while (i < nn) ptLen[i++] = 0;
    makeTable(nn, ptLen, 8, ptTable);
  };

  const readCLen = () => {
    const n = getbits(CBIT);
    if (n === 0) {
      const c = getbits(CBIT);
      cLen.fill(0);
      cTable.fill(c);
      return;
    }
    let i = 0;
    while (i < n) {
      let c = ptTable[bitbuf >>> 8];
      if (c >= NT) {
        let m = 1 << 7;
        do { c = bitbuf & m ? right[c] : left[c]; m >>>= 1; } while (c >= NT);
      }
      fillbuf(ptLen[c]);
      if (c <= 2) {
        if (c === 0) c = 1;
        else if (c === 1) c = getbits(4) + 3;
        else c = getbits(CBIT) + 20;
        while (--c >= 0) cLen[i++] = 0;
      } else {
        cLen[i++] = c - 2;
      }
    }
    while (i < NC) cLen[i++] = 0;
    makeTable(NC, cLen, 12, cTable);
  };

  const decodeC = () => {
    let j = cTable[bitbuf >>> 4];
    if (j >= NC) {
      let m = 1 << 3;
      do { j = bitbuf & m ? right[j] : left[j]; m >>>= 1; } while (j >= NC);
    }
    fillbuf(cLen[j]);
    return j;
  };
  const decodeP = () => {
    let j = ptTable[bitbuf >>> 8];
    if (j >= NP) {
      let m = 1 << 7;
      do { j = bitbuf & m ? right[j] : left[j]; m >>>= 1; } while (j >= NP);
    }
    fillbuf(ptLen[j]);
    if (j !== 0) j = (1 << (j - 1)) + getbits(j - 1);
    return j;
  };

  fillbuf(16);
  let blocksize = 0;
  while (op < size) {
    if (blocksize === 0) {
      blocksize = getbits(16);
      readPtLen(NT, TBIT, 3);
      readCLen();
      readPtLen(NP, PBIT, -1);
    }
    blocksize--;
    const c = decodeC();
    if (c < 256) {
      out[op++] = c;
    } else {
      let len = c - 256 + THRESHOLD;
      let from = op - decodeP() - 1;
      if (from < 0) throw new Error('lha: bad distance');
      while (len-- > 0 && op < size) out[op++] = out[from++];
    }
  }
  return out;
}
