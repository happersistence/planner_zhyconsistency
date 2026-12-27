/* Vision Board (cửu cung 9x9) và Side Quest of the Year */
{
  const filled = (c) => !!(c && (c.text || c.img));
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');

  /* Bắt kéo thả cho cả vùng: thả trượt ra khe giữa các ô thì trình duyệt cũng không mở file ảnh.
     ondropfile(ô, file) được gọi với phần tử khớp selector nằm dưới con trỏ. */
  function dropZone(root, selector, ondropfile) {
    let over = null;
    const mark = (el) => { if (over === el) return; over?.classList.remove('is-over'); over = el; over?.classList.add('is-over'); };
    root.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      const el = e.target.closest(selector);
      e.dataTransfer.dropEffect = el ? 'copy' : 'none';
      mark(el);
    });
    root.addEventListener('dragleave', (e) => { if (!root.contains(e.relatedTarget)) mark(null); });
    root.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      mark(null);
      const el = e.target.closest(selector);
      const file = e.dataTransfer.files[0];
      if (el && file) ondropfile(el, file);
    });
  }
  async function uploadTo(el, file) {
    el.classList.add('is-busy');
    try { return await uploadImage(file); } finally { el.classList.remove('is-busy'); }
  }
  /* Tải ảnh xong mà trang đã được vẽ lại thì các ô cũ không còn dùng được */
  const refreshOr = (root, sec, refresh) => { if (root.isConnected) refresh(); else if (section() === sec) render(); };
  const summary = (label, done, all) => [
    h('div', { class: 'boards-count' }, h('strong', { class: 'num' }, `${done}/${all}`), h('span', { class: 'muted' }, label)),
    progress(done, all, { label }),
  ];
  const checkMark = (cls) => h('span', { class: cls, 'aria-hidden': 'true' }, icon('check'));

  /* ---------- Vision Board ---------- */
  const AREA_NAMES = ['Sức khoẻ', 'Quan hệ xã hội', 'Sự nghiệp', 'Nghề tay trái', 'Quản lý thời gian', 'Tự phát triển', 'Tài chính', 'Sở thích'];
  const newVision = () => ({
    center: { text: 'Phát triển bản thân', img: '' },
    areas: AREA_NAMES.map((text) => ({ text, img: '', cells: Array.from({ length: 8 }, () => ({ text: '', img: '', done: false })) })),
  });
  const MID = 4;
  const toIndex = (p) => (p < MID ? p : p - 1);

  PAGES.vision = () => {
    const key = `vision/${ui.y}`;
    const doc = () => get(key, newVision);
    const areaName = (a) => doc().areas[a].text || `Lĩnh vực ${a + 1}`;
    const tally = (a) => {
      const cells = doc().areas[a].cells.filter(filled);
      return { n: cells.filter((c) => c.done).length, m: cells.length };
    };
    const paints = [];                       // {a, paint}: a = lĩnh vực mà ô phụ thuộc, null = ô chủ đề
    const refresh = (a) => { paints.forEach((p) => p.a === a && p.paint()); head.refresh(); };

    const head = live(() => {
      const all = doc().areas.map((_, a) => tally(a));
      return summary('mục tiêu đã xong', sum(all.map((t) => t.n)), sum(all.map((t) => t.m)));
    });

    /* kind: 'center' | 'area' | 'goal' */
    function cell(kind, a, i) {
      const data = () => (kind === 'center' ? doc().center : kind === 'area' ? doc().areas[a] : doc().areas[a].cells[i]);
      const heading = () => (kind === 'center' ? 'Chủ đề của năm' : kind === 'area' ? `Lĩnh vực ${a + 1}` : `${areaName(a)}, mục tiêu ${i + 1}`);
      const store = (v) => {
        const c = data();
        c.text = v.text; c.img = v.img;
        if (kind === 'goal' && !filled(c)) c.done = false;
        save(key);
      };
      const edit = () => editCell(heading(), data(), (v) => {
        store(v); refresh(a);
        // Ô vừa bị xoá trống thì nút sửa biến mất, trả focus về ô
        setTimeout(() => { if (document.activeElement === document.body && main.isConnected) main.focus({ preventScroll: true }); });
      }, { placeholder: kind === 'goal' ? 'Một mục tiêu nhỏ' : kind === 'area' ? 'Tên lĩnh vực' : 'Chủ đề của năm', ratio: 1 });

      const main = h('button', { type: 'button', class: 'vision-main', onclick: () => {
        const c = data();
        if (kind !== 'goal' || !filled(c)) { edit(); return; }
        c.done = !c.done;
        save(key); refresh(a);
      } });
      const pen = kind === 'goal' ? iconBtn('edit', 'Sửa ô', edit, { kind: 'vision-pen' }) : null;
      const el = h('div', { class: `vision-cell is-${kind}` }, main, pen);

      let shown = null;                      // chỉ dựng lại ruột nút khi nội dung đổi, để hiệu ứng mờ chạy mượt
      const paint = () => {
        const c = data();
        const has = filled(c);
        const t = kind === 'area' ? tally(a) : null;
        const done = kind === 'goal' ? has && !!c.done : !!t && t.m > 0 && t.n === t.m;
        const count = t && t.m > 0 ? `${t.n}/${t.m}` : '';
        const text = c.text || (kind === 'area' ? areaName(a) : kind === 'center' && !c.img ? 'Chủ đề của năm' : '');
        const sig = JSON.stringify([text, c.img, count]);
        if (sig !== shown) {
          shown = sig;
          main.replaceChildren(...[
            c.img && h('img', { src: c.img, alt: '', draggable: 'false' }),
            (text || count) && h('span', { class: 'vision-label' }, text && h('span', { class: 'vision-text' }, text), count && h('small', { class: 'num' }, count)),
            !has && kind === 'goal' && icon('plus'),
            kind !== 'center' && checkMark('vision-check'),
          ].filter(Boolean));
        }
        el.classList.toggle('has-img', !!c.img);
        el.classList.toggle('is-empty', !has);
        el.classList.toggle('is-done', done);
        if (kind === 'goal') {
          pen.hidden = !has;
          pen.setAttribute('aria-label', `Sửa ${heading()}`);
          if (has) main.setAttribute('aria-pressed', String(done)); else main.removeAttribute('aria-pressed');
          main.setAttribute('aria-label', has ? `${areaName(a)}: ${c.text || `mục tiêu ${i + 1} (hình)`}` : `Thêm mục tiêu ${i + 1} cho ${areaName(a)}`);
        } else {
          main.setAttribute('aria-label', kind === 'center' ? `Sửa chủ đề của năm: ${text || 'hình'}` : `Sửa lĩnh vực ${text}${count ? `, xong ${count}` : ''}`);
        }
        if (text) main.title = text; else main.removeAttribute('title');
      };
      paint();
      paints.push({ a, paint });
      el.dropImage = async (file) => {
        const img = await uploadTo(el, file);
        if (!img) return;
        store({ text: data().text, img });
        refreshOr(board, 'vision', () => refresh(a));
      };
      return el;
    }

    const nine = (make) => Array.from({ length: 9 }, (_, p) => make(p));
    const board = h('div', { class: 'vision-board' }, nine((b) => {
      const a = toIndex(b);
      const block = h('div', { class: `vision-block${b === MID ? ' is-mid' : ''}`, role: 'group' }, nine((p) =>
        (b === MID ? (p === MID ? cell('center', null) : cell('area', toIndex(p))) : p === MID ? cell('area', a) : cell('goal', a, toIndex(p)))));
      const name = () => block.setAttribute('aria-label', b === MID ? 'Chủ đề và 8 lĩnh vực' : areaName(a));
      name();
      if (b !== MID) paints.push({ a, paint: name });
      return block;
    }));
    dropZone(board, '.vision-cell', (el, file) => el.dropImage(file));

    return h('div', { class: 'stack' },
      h('p', { class: 'muted' }, 'Bấm ô trống để viết hoặc thêm hình, kéo thả hình vào ô cũng được. Làm được rồi thì bấm vào ô cho mờ đi.'),
      h('div', { class: 'boards-head' }, head),
      h('div', { class: 'vision-scroll', 'data-scroll': 'vision' }, board));
  };

  /* ---------- Side Quest ---------- */
  PAGES.quest = () => {
    const key = `quest/${ui.y}`;
    const doc = () => get(key, () => ({ tiles: [] }));

    const head = live(() => { const ts = doc().tiles; return summary('quest đã xong', ts.filter((t) => t.done).length, ts.length); });
    const headBox = h('div', { class: 'boards-head' }, head);
    const empty = h('div', { class: 'empty quest-empty' }, icon('star'), h('h3', {}, `Chưa có side quest nào cho ${ui.y}`),
      h('p', {}, 'Những điều nho nhỏ muốn thử trong năm: học làm một món mới, đi xem hoà nhạc, ngắm bình minh ở biển.'));
    const refresh = () => { const none = !doc().tiles.length; empty.hidden = !none; headBox.hidden = none; head.refresh(); };

    function tile(id) {
      const data = () => doc().tiles.find((t) => t.id === id);
      const name = () => data().text || 'quest có hình';
      const main = h('button', { type: 'button', class: 'quest-main', onclick: () => {
        const t = data();
        t.done = !t.done;
        save(key); paint(); refresh();
      } });
      const pen = iconBtn('edit', 'Sửa quest', () => editCell('Sửa quest', data(), (v) => {
        if (!filled(v)) { toast('Quest cần có chữ hoặc hình nên vẫn giữ nội dung cũ. Muốn bỏ thì bấm nút xoá.'); return; }
        Object.assign(data(), v);
        save(key); paint();
      }));
      const bin = iconBtn('trash', 'Xoá quest', () => {
        removeWithUndo(key, () => { const d = doc(); d.tiles = d.tiles.filter((t) => t.id !== id); }, 'Đã xoá quest');
        document.querySelector('.quest-add')?.focus({ preventScroll: true });
      });
      const el = h('div', { class: 'quest-tile' }, main, h('div', { class: 'quest-tools' }, pen, bin));

      let shown = null;
      const paint = () => {
        const t = data();
        const sig = JSON.stringify([t.text, t.img]);
        if (sig !== shown) {
          shown = sig;
          main.replaceChildren(...[
            t.img && h('img', { src: t.img, alt: '', draggable: 'false' }),
            t.text && h('span', { class: 'quest-text' }, t.text),
            checkMark('quest-check'),
          ].filter(Boolean));
        }
        el.classList.toggle('has-img', !!t.img);
        el.classList.toggle('is-done', !!t.done);
        main.setAttribute('aria-pressed', String(!!t.done));
        main.setAttribute('aria-label', name());
        if (t.text) main.title = t.text; else main.removeAttribute('title');
        pen.setAttribute('aria-label', `Sửa ${name()}`);
        bin.setAttribute('aria-label', `Xoá ${name()}`);
      };
      paint();
      el.dropImage = async (file) => {
        const img = await uploadTo(el, file);
        if (!img || !data()) return;
        data().img = img;
        save(key);
        refreshOr(grid, 'quest', paint);
      };
      return el;
    }

    const create = (v) => {
      const t = { id: uid(), text: v.text, img: v.img, done: false };
      doc().tiles.push(t);
      save(key);
      refreshOr(grid, 'quest', () => { add.before(tile(t.id)); refresh(); });
    };
    const add = h('button', { type: 'button', class: 'quest-add', onclick: () =>
      editCell('Thêm quest', { text: '', img: '' }, (v) => { if (filled(v)) create(v); }, { placeholder: 'Muốn thử điều gì?' }) }, icon('plus'), 'Thêm quest');
    add.dropImage = async (file) => { const img = await uploadTo(add, file); if (img) create({ text: '', img }); };

    /* Chuyển quest sang năm sau: dời hẳn, không chép. Lưu năm sau trước, để lỡ mất điện giữa chừng thì chỉ bị trùng chứ không mất */
    function carry() {
      const y = ui.y, to = `quest/${y + 1}`, all = doc().tiles, open = all.filter((t) => !t.done);
      const go = (pick) => {
        d.close();
        const ids = new Set(pick.map((t) => t.id)), before = structuredClone(doc().tiles), next = get(to, () => ({ tiles: [] }));
        next.tiles = [...(next.tiles || []).filter((t) => !ids.has(t.id)), ...pick.map((t) => ({ ...t }))];
        save(to);
        doc().tiles = doc().tiles.filter((t) => !ids.has(t.id));
        save(key);
        goto('quest', y + 1);
        toast(`Đã chuyển ${pick.length} quest sang ${y + 1}`, { label: 'Hoàn tác', run: () => {
          const src = get(key), dst = get(to), now = new Set(src.tiles.map((t) => t.id));
          // Trả về đúng chỗ cũ, giữ quest mới thêm sau đó
          src.tiles = [...before.filter((t) => ids.has(t.id) || now.has(t.id)).map((t) => src.tiles.find((x) => x.id === t.id) || t), ...src.tiles.filter((t) => !before.some((x) => x.id === t.id))];
          save(key);
          dst.tiles = dst.tiles.filter((t) => !ids.has(t.id)); save(to);
          goto('quest', y);
        } });
      };
      const choice = (label, note, pick) => h('button', { type: 'button', class: 'm-plan', onclick: () => go(pick) }, h('b', {}, label), h('span', { class: 'muted' }, note));
      const d = dialog(`Chuyển sang ${y + 1}`, h('div', { class: 'stack' }, open.length ? choice(`${open.length} quest chưa xong`, open.length < all.length ? `Quest đã xong ở lại năm ${y}.` : `Trang năm ${y} sẽ trống.`, open) : null,
        open.length < all.length ? choice(`Cả ${all.length} quest`, `Trang năm ${y} sẽ trống. Quest đã xong vẫn giữ dấu xong.`, all) : null), h('footer', {}, btn('Huỷ', () => d.close())));
    }
    const nextYear = h('div', { class: 'quest-next' }, btn(`Chuyển sang ${ui.y + 1}`, carry));
    headBox.append(nextYear);
    const grid = h('div', { class: 'quest-grid' }, doc().tiles.map((t) => tile(t.id)), add);
    dropZone(grid, '.quest-tile, .quest-add', (el, file) => el.dropImage(file));
    refresh();

    return h('div', { class: 'stack' },
      h('p', { class: 'muted' }, 'Xong quest nào thì bấm vào ô đó để đổi màu. Kéo thả hình vào ô để thêm hình.'),
      headBox, empty, grid);
  };
}
