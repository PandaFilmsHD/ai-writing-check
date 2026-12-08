// BERT/ELECTRA uncased WordPiece tokenizer + the same sentence splitter used in training.
(function (G) {
  function WordPiece(vocabText) {
    this.v = new Map();
    vocabText.split('\n').forEach((w, i) => { w = w.replace(/\r$/, ''); if (w !== '' || i === 0) this.v.set(w, i); });
    this.unk = this.v.get('[UNK]'); this.cls = this.v.get('[CLS]'); this.sep = this.v.get('[SEP]'); this.pad = this.v.get('[PAD]');
  }
  const isPunc = c => {
    const cp = c.codePointAt(0);
    if ((cp >= 33 && cp <= 47) || (cp >= 58 && cp <= 64) || (cp >= 91 && cp <= 96) || (cp >= 123 && cp <= 126)) return true;
    return /\p{P}/u.test(c);
  };
  const isCJK = cp => (cp >= 0x4E00 && cp <= 0x9FFF) || (cp >= 0x3400 && cp <= 0x4DBF) || (cp >= 0x20000 && cp <= 0x2A6DF) ||
    (cp >= 0x2A700 && cp <= 0x2B73F) || (cp >= 0x2B740 && cp <= 0x2B81F) || (cp >= 0x2B820 && cp <= 0x2CEAF) ||
    (cp >= 0xF900 && cp <= 0xFAFF) || (cp >= 0x2F800 && cp <= 0x2FA1F);
  WordPiece.prototype.basic = function (text) {
    let out = '';
    for (const c of text) {
      const cp = c.codePointAt(0);
      if (cp === 0 || cp === 0xFFFD || (/\p{C}/u.test(c) && !/[\t\n\r]/.test(c))) continue;
      if (isCJK(cp)) { out += ' ' + c + ' '; continue; }
      out += /\s/.test(c) ? ' ' : c;
    }
    out = out.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
    const toks = [];
    for (const w of out.trim().split(/\s+/)) {
      if (!w) continue;
      let cur = '';
      for (const c of w) { if (isPunc(c)) { if (cur) toks.push(cur); toks.push(c); cur = ''; } else cur += c; }
      if (cur) toks.push(cur);
    }
    return toks;
  };
  WordPiece.prototype.wordpiece = function (w) {
    const chars = [...w]; if (chars.length > 100) return [this.unk];
    const ids = []; let s = 0;
    while (s < chars.length) {
      let e = chars.length, id = null;
      while (s < e) { let sub = chars.slice(s, e).join(''); if (s > 0) sub = '##' + sub; if (this.v.has(sub)) { id = this.v.get(sub); break; } e--; }
      if (id === null) return [this.unk];
      ids.push(id); s = e;
    }
    return ids;
  };
  WordPiece.prototype.encodeRaw = function (text, maxLen) {
    const ids = [];
    for (const w of this.basic(text)) { ids.push(...this.wordpiece(w)); if (ids.length >= maxLen) break; }
    return ids.slice(0, maxLen);
  };
  // Round 4 sentence-labeling models: pack whole sentences into windows (each starts halfway into the last),
  // score every token, average token scores per sentence, then average each sentence over its windows.
  // run(batch of id arrays) must resolve to {data: Float32Array of logits, dims: [B, L, H]}.
  async function scoreTokens(ss, wp, run, MAXLEN, onBatch) {
    const enc = ss.map(s => wp.encodeRaw(s, MAXLEN - 2)), W = [];
    for (let st = 0; st < enc.length;) {
      let n = 0, tot = 0;
      while (st + n < enc.length && (tot + enc[st + n].length <= MAXLEN - 2 || n === 0)) { tot += enc[st + n].length; n++; }
      W.push([st, n]);
      if (st + n >= enc.length) break;
      st += Math.max(1, Math.floor(n / 2));
    }
    const H = 2, acc = ss.map(() => new Array(H).fill(0)), cnt = new Array(ss.length).fill(0);
    for (let b = 0; b < W.length; b += 2) {
      const batch = W.slice(b, b + 2), seqs = [], spans = [];
      for (const [st, n] of batch) {
        const ids = [wp.cls], sp = [];
        for (let k = st; k < st + n; k++) { const t = enc[k].slice(0, MAXLEN - 1 - ids.length); sp.push([k, ids.length, ids.length + t.length]); ids.push(...t); }
        ids.push(wp.sep); seqs.push(ids); spans.push(sp);
      }
      const out = await run(seqs), L = out.dims[1], h = out.dims[2];
      spans.forEach((sp, bi) => sp.forEach(([k, s0, s1]) => {
        if (s1 <= s0) return;
        for (let c = 0; c < H; c++) { let m = 0; for (let t = s0; t < s1; t++) m += 1 / (1 + Math.exp(-out.data[(bi * L + t) * h + c])); acc[k][c] += m / (s1 - s0); }
        cnt[k]++;
      }));
      onBatch && onBatch(W, b, Math.min(W.length, b + 2));
      await new Promise(r => setTimeout(r, 0));
    }
    return { ai: acc.map((a, i) => a[0] / Math.max(1, cnt[i])), pol: acc.map((a, i) => a[1] / Math.max(1, cnt[i])) };
  }
  WordPiece.prototype.encode = function (text, maxLen) {
    let ids = [];
    for (const w of this.basic(text)) { ids.push(...this.wordpiece(w)); if (ids.length > maxLen) break; }
    ids = ids.slice(0, maxLen - 2);
    return [this.cls, ...ids, this.sep];
  };
  // ---- same normalization + sentence split as training (textutil.py)
  // humanizer tricks: hidden characters and look-alike letters from other alphabets
  const HIDDEN = /[​-‏⁠-⁤﻿­᠎]/g;
  const ODDSPACE = /[  -   　]/g;
  const HOMO = {'а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x','і':'i','ј':'j','ѕ':'s','ԁ':'d','ӏ':'l','һ':'h','ԛ':'q','ԝ':'w',
    'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','У':'Y','І':'I','Ј':'J','Ѕ':'S',
    'ο':'o','α':'a','ε':'e','ν':'v','ι':'i','κ':'k','ρ':'p','τ':'t','υ':'u','χ':'x','Ο':'O','Α':'A','Β':'B','Ε':'E','Ζ':'Z','Η':'H','Ι':'I','Κ':'K','Μ':'M','Ν':'N','Ρ':'P','Τ':'T','Υ':'Y','Χ':'X'};
  const HOMORE = new RegExp('[' + Object.keys(HOMO).join('') + ']', 'g');
  const LAT = /[A-Za-z]/;
  const nearLatin = (str, i) => LAT.test(str[i - 1] || '') || LAT.test(str[i + 1] || '');
  function tricks(t) {
    t = String(t);
    const hidden = (t.match(HIDDEN) || []).length, spaces = (t.match(ODDSPACE) || []).length; let look = 0;
    t.replace(HOMORE, (c, i, str) => { if (nearLatin(str, i)) look++; return c; });
    return { hidden, spaces, look, total: hidden + look };
  }
  function clean(t) {
    t = String(t).replace(HIDDEN, '').replace(ODDSPACE, ' ');
    return t.replace(HOMORE, (c, i, str) => nearLatin(str, i) ? HOMO[c] : c);
  }
  function norm(t) {
    t = clean(t).replace(/’|‘/g, "'").replace(/“|”/g, '"');
    t = t.replace(/[*#_]{1,3}/g, '');
    t = t.replace(/^\s*(Title|Introduction|Conclusion|Essay)\s*:?\s*$/gim, '');
    return t.replace(/\r/g, '');
  }
  const SENT = /(?<=[.!?])["')\]]?\s+(?=["'(\[]?[A-Z0-9])/;
  function sents(t) {
    const out = [];
    for (let p of norm(t).split(/\n\s*\n|\n/)) {
      p = p.trim(); if (p.split(/\s+/).length < 4) continue;
      for (const s of p.split(SENT)) if (s && s.trim().split(/\s+/).length >= 3) out.push(s.trim());
    }
    return out;
  }
  G.WordPiece = WordPiece; G.scoreTokens = scoreTokens; G.splitSentences = sents; G.textTricks = tricks; G.cleanText = clean;
})(typeof window !== 'undefined' ? window : globalThis);
