/* Tách công thức từ chữ tự do thành các trường. Không đụng tới giao diện, nên thử riêng được. */
const Parse = (() => {
  const CATS = { Bread: 'Bánh mì', Pastry: 'Bánh ngọt', Cake: 'Bánh kem', Other: 'Khác' };
  const DIFF = { Easy: 'Dễ', Medium: 'Vừa', Hard: 'Khó' };
  const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  const FLOUR = /(\bflour\b|bột mì|bột bánh mì|bột nguyên cám|bột lúa mạch|semolina)/i;
  const END = '(?![\\p{L}\\p{M}])';
  const UNITS = ['muỗng cà phê', 'muỗng canh', 'thìa cà phê', 'thìa canh', 'tablespoons', 'tablespoon', 'teaspoons', 'teaspoon', 'grams', 'gram', 'cups', 'cup',
    'tbsp', 'tsp', 'pinch', 'sticks', 'stick', 'nhúm', 'quả', 'trái', 'cái', 'gói', 'lòng đỏ', 'lòng trắng', 'ống', 'nhánh', 'miếng', 'lát', 'lít', 'pcs', 'pc', 'kg', 'gr', 'ml', 'oz', 'lb', 'g', 'l'];
  const U = '(' + UNITS.join('|') + ')';
  const A = '((?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\s?[½¼¾⅓⅔]|\\d+(?:[.,]\\d+)*)(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?)';
  const re = (s) => new RegExp(s, 'iu');
  const FRONT = re('^' + A + '(?:\\s*' + U + END + ')?\\s*(\\p{L}.*)$');
  const BACK = re('^(\\p{L}.*?)[\\s:–-]+' + A + '\\s*' + U + END + '\\s*(.*)$');
  const COLON = re('^(\\p{L}[^:]*?)\\s*[:–]\\s*' + A + '\\s*(.*)$');
  const CELL = re('^' + A + '\\s*' + U + '?$');

  const unit = (u) => { u = String(u || '').trim(); return /^(gr|gram|grams)$/i.test(u) ? 'g' : /^lít$/i.test(u) ? 'l' : u; };
  const fine = (u) => /^(g|ml)$/i.test(unit(u));

  // Đọc số kiểu Việt hoặc Anh. "1.000 g" là một nghìn; "1,5" là một rưỡi. Khoảng "2-3" giữ nguyên chữ.
  function num(v, u) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    const s = String(v == null ? '' : v).trim();
    let m;
    if ((m = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/)) && +m[3]) return (+m[1] || 0) + m[2] / m[3];
    if ((m = s.match(/^(\d*)\s?([½¼¾⅓⅔])$/))) return (+m[1] || 0) + FR[m[2]];
    if (fine(u) && /^[1-9]\d{0,2}([.,]\d{3})+$/.test(s)) return +s.replace(/[.,]/g, '');
    return /^\d+([.,]\d+)?$/.test(s) ? parseFloat(s.replace(',', '.')) : NaN;
  }
  function amount(v, u) {
    const n = num(v, u);
    if (isNaN(n)) return String(v == null ? '' : v).trim();
    const k = fine(u) ? 100 : 1000;
    return Math.round(n * k) / k;
  }
  function item(n, a, u, note) {
    n = String(n || '').trim().replace(/^of\s+/i, '');
    const p = n.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
    if (p && p[1]) { n = (p[1] + ' ' + p[3]).trim(); note = [p[2], note].filter(Boolean).join(', '); }
    n = n.replace(/[\s:;,.–-]+$/, '');
    note = String(note || '').trim().replace(/^[\s(,;:–-]+|[\s),;]+$/g, '');
    const o = { n: n && n[0].toUpperCase() + n.slice(1), a: amount(a, u), u: unit(u) };
    if (note) o.note = note;
    if (FLOUR.test(n)) o.flour = true;
    return o;
  }
  // Trả về null nếu dòng không giống nguyên liệu có định lượng
  function ingredient(line) {
    const cells = line.split('\t').map((c) => c.trim());
    if (cells.length > 1 && cells[0]) {
      const c = (cells[1] || '').match(CELL);
      if (c) { const own = !c[2] && re('^' + U + '$').test(cells[2] || ''); return item(cells[0], c[1], c[2] || (own ? cells[2] : 'g'), cells.slice(own ? 3 : 2).join(' ')); }
    }
    const s = line.replace(/\s+/g, ' ').trim();
    if (/°|\d\s*(phút|giờ|tiếng|min|hour)/i.test(s)) return null;
    let m = s.match(FRONT); if (m) return item(m[3], m[1], m[2], '');
    m = s.match(BACK); if (m) return item(m[1], m[2], m[3], m[4]);
    m = s.match(COLON); if (m) return item(m[1], m[2], '', m[3]);
    return null;
  }

  const HEAD = [
    ['ing', re('^(nguyên liệu|thành phần|ingredients?)' + END)],
    ['steps', re('^(cách làm|cách thực hiện|các bước(?: thực hiện| làm)?|hướng dẫn|thực hiện|steps?|method|instructions?|directions?|preparation)' + END + '(?!\\s*\\d)')],
    ['tips', re('^(mẹo(?: và lưu ý| hay)?|lưu ý|ghi chú|tips?|notes?)' + END)]
  ];
  function category(t) {
    if (/croissant|pain au|tart|puff|danish|cookie|bánh quy|éclair|eclair|choux|su kem|muffin|scone/i.test(t)) return 'Pastry';
    if (/cake|sponge|gato|gateau|bông lan|bánh kem|mousse|cheesecake/i.test(t)) return 'Cake';
    if (/baguette|bread|bánh mì|brioche|ciabatta|focaccia|sourdough|loaf|pizza|bagel/i.test(t)) return 'Bread';
    return '';
  }
  function recipe(text) {
    const r = { name: '', ingredients: [], steps: '', tips: '' }, steps = [], tips = [];
    let sec = '', group = '';
    for (let line of String(text || '').normalize('NFC').split(/\r?\n/)) {
      const tab = line.includes('\t');
      line = tab ? line.replace(/\s+$/, '') : line.trim();
      if (!line.trim()) continue;
      const plain = line.replace(/^[#*\s]+|\*+/g, '').trim();
      const url = plain.match(/https?:\/\/\S+/);
      if (url && sec !== 'steps') { if (/youtu\.?be|vimeo|tiktok/i.test(url[0])) r.video_url = url[0]; else r.source = url[0]; continue; }
      let m;
      if (sec !== 'steps' && sec !== 'tips' || /^[^.]{0,30}:/.test(plain)) {
        if ((m = plain.match(/^(?:tổng\s*)?(?:thời gian|total time|time)[^:]{0,15}:\s*(.+)/i))) { r.total_time = m[1]; continue; }
        if ((m = plain.match(/^(?:nhiệt độ|oven|lò)[^:]{0,20}:\s*(\d{2,3})\s*°?\s*([CF])?/i))) { r.oven_temp = /f/i.test(m[2]) ? Math.round((m[1] - 32) / 9) * 5 : +m[1]; continue; }
        if ((m = plain.match(/^(?:thành phẩm|ra được|khẩu phần|yields?|makes|serves|servings)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(.*)$/i))) { r.yield_amount = num(m[1]); r.yield_unit = m[2] || (/khẩu phần|serv/i.test(plain) ? 'phần' : ''); continue; }
      }
      const h = HEAD.find(([, x]) => x.test(plain));
      const tail = h ? plain.replace(h[1], '').trim() : '';
      if (h && (!tail || /^(\([^)]*\))?\s*:/.test(tail) || /^\([^)]*\)$/.test(tail))) {
        sec = h[0]; group = '';
        const rest = tail.replace(/^(\([^)]*\))?\s*:?\s*/, '');
        if (!rest) continue;
        if (sec === 'ing') { rest.split(/[,;](?!\d)/).forEach((z) => { z = z.trim(); if (z) r.ingredients.push(ingredient(z) || item(z, '', '')); }); continue; }
        line = rest;
      }
      const numbered = /^\s*(bước\s*\d+\s*[:.)-]?|step\s*\d+\s*[:.)-]?|\d+\s*[.)](?!\d))\s*/i;
      const bare = line.replace(/^\s*[-•*+▢□]\s+/, '');
      if (!r.name && !sec && !numbered.test(line) && !(ingredient(bare) && /\d/.test(bare))) { r.name = plain.replace(/:$/, '').slice(0, 120); continue; }
      if (sec === 'tips') { tips.push(line); continue; }
      if (sec === 'steps') {
        const z = bare.replace(numbered, '').trim();
        if (z) steps.push(/^#+\s/.test(line) || (/:$/.test(z) && z.length < 40) ? '## ' + z.replace(/^#+\s*|:$/g, '') : z);
        continue;
      }
      if (/:$/.test(plain) && !/\d/.test(plain) && plain.length < 40) { group = plain.slice(0, -1); continue; }
      const it = numbered.test(line) && sec !== 'ing' ? null : ingredient(sec === 'ing' ? bare.replace(numbered, '') : bare);
      if (it) { if (group) it.note = [group, it.note].filter(Boolean).join(', '); r.ingredients.push(it); }
      else if (sec === 'ing') r.ingredients.push(item(bare, '', '', group));
      else steps.push(bare.replace(numbered, '').trim());
    }
    r.steps = steps.join('\n'); r.tips = tips.join('\n');
    if (!r.oven_temp) {
      const c = r.steps.match(/(\d{3})\s*(?:°|độ)\s*C?(?![\p{L}])/iu), f = r.steps.match(/(\d{3})\s*°?\s*F(?![\p{L}])/iu);
      if (f) r.oven_temp = Math.round((f[1] - 32) / 9) * 5; else if (c) r.oven_temp = +c[1];
    }
    r.category = category(r.name);
    return r;
  }

  const str = (v, n = 20000) => (v == null || typeof v === 'object' ? '' : String(v)).normalize('NFC').trim().slice(0, n);
  const opt = (v) => { const n = num(typeof v === 'number' ? v : str(v)); return isNaN(n) ? null : n; };
  // Đưa mọi nguồn (ô nhập, Claude, tệp nhập) về đúng một dạng trước khi lưu
  function clean(x) {
    x = x || {};
    return {
      name: str(x.name, 120), category: CATS[x.category] ? x.category : 'Other', difficulty: DIFF[x.difficulty] ? x.difficulty : '',
      total_time: str(x.total_time, 80), oven_temp: opt(x.oven_temp), yield_amount: opt(x.yield_amount), yield_unit: str(x.yield_unit, 60),
      learned_on: /^\d{4}-\d\d-\d\d$/.test(x.learned_on) ? x.learned_on : '', source: str(x.source, 500),
      ingredients: (Array.isArray(x.ingredients) ? x.ingredients : []).filter((i) => i && str(i.n)).slice(0, 100).map((i) => {
        const o = { n: str(i.n, 120), a: amount(typeof i.a === 'number' ? i.a : str(i.a, 40), i.u), u: unit(str(i.u, 30)) };
        if (str(i.note)) o.note = str(i.note, 300);
        if (i.flour === true) o.flour = true;
        return o;
      }),
      steps: str(Array.isArray(x.steps) ? x.steps.join('\n') : x.steps), tips: str(Array.isArray(x.tips) ? x.tips.join('\n') : x.tips),
      photos: (Array.isArray(x.photos) ? x.photos : []).filter((p) => typeof p === 'string' && /^[\w.-]{1,200}$/.test(p)),
      video_url: /^https?:\/\//i.test(x.video_url) ? str(x.video_url, 500) : '', status: x.status === 'ready' ? 'ready' : 'draft'
    };
  }
  // Bản sao lưu của "Sổ tay làm bánh" (index.html) dùng tên trường khác
  function fromNotebook(r) {
    return {
      name: r.name, category: r.cat, difficulty: r.diff, total_time: r.time, oven_temp: r.oven, yield_amount: r.yn, yield_unit: r.yu, learned_on: r.date,
      ingredients: (r.ings || []).map((i) => ({ n: i.n, a: i.a, u: i.u, note: i.note, flour: FLOUR.test(i.n) })),
      steps: r.steps, tips: r.tips, photos: (r.media || []).filter((m) => m.type === 'image').map((m) => m.src)
    };
  }
  const slug = (s) => String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mon';
  return { CATS, DIFF, FLOUR, num, amount, unit, ingredient, recipe, clean, fromNotebook, slug };
})();
if (typeof module !== 'undefined') module.exports = Parse;
