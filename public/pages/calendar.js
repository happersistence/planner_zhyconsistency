/* Yearly Overview và New Month Things */
{
  const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const filled = (s) => !!s && s.trim() !== '';
  const composing = (e) => e.isComposing || e.keyCode === 229;   // đang gõ dấu tiếng Việt
  /* Mũi tên lên ở đầu chữ: -1, xuống ở cuối chữ: 1, còn lại: 0 */
  const arrowStep = (e) => {
    const t = e.target;
    if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || t.selectionStart !== t.selectionEnd) return 0;
    if (e.key === 'ArrowUp' && t.selectionStart === 0) return -1;
    if (e.key === 'ArrowDown' && t.selectionStart === t.value.length) return 1;
    return 0;
  };
  /* Đặt con trỏ sao cho bấm tiếp cùng mũi tên là đi tiếp */
  const enter = (t, step) => { t.focus(); const p = step < 0 ? 0 : t.value.length; t.setSelectionRange(p, p); };

  /* ---------- Yearly Overview ---------- */
  PAGES.overview = () => {
    const y = ui.y, key = `overview/${y}`, now = today();
    const notes = peek(key) || {};
    const boxes = {};
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    const count = live(() => {
      const n = Object.values(peek(key) || {}).filter(filled).length;
      return n ? `${n} ngày có sự kiện` : 'Bấm vào một ô để ghi sự kiện quan trọng.';
    }, 'overview-count muted');

    const cell = (m, d) => {
      if (d > daysIn(y, m)) return h('td', { class: 'overview-none' });
      const k = `${m}-${d}`, w = dow(y, m, d);
      const text = boxes[k] = autoText(notes[k], (v) => {
        const doc = get(key);
        if (filled(v)) doc[k] = v; else delete doc[k];
        td.classList.toggle('has', filled(v));
        save(key);
        count.refresh();
      }, { label: `${WEEKDAYS[w]} ${d}/${m}`, class: 'auto plain overview-text', 'data-k': k });
      const td = h('td', { class: [w % 6 === 0 && 'weekend', filled(notes[k]) && 'has', isToday(y, m, d) && 'today'].filter(Boolean).join(' ') },
        h('div', { class: 'overview-cell' }, h('small', { 'aria-hidden': 'true' }, DOW[w]), text));
      return td;
    };

    const table = h('table', {
      class: 'overview-table',
      onclick: (e) => { if (e.target.tagName !== 'TEXTAREA') e.target.closest('td')?.querySelector('textarea')?.focus(); },
      onkeydown: (e) => {
        if (!e.target.dataset.k || composing(e)) return;
        const step = arrowStep(e);
        const [m, d] = e.target.dataset.k.split('-').map(Number);
        const to = step && boxes[`${m}-${d + step}`];
        if (to) { e.preventDefault(); enter(to, step); }
      },
    },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'overview-corner' }, 'Ngày'), months.map((m) =>
      h('th', { scope: 'col', class: now.y === y && now.m === m ? 'now' : '' },
        h('button', { type: 'button', title: `Mở tháng ${m} trong New Month Things`, onclick: () => goto('month', y, m) }, `Tháng ${m}`))))),
    h('tbody', {}, Array.from({ length: 31 }, (_, i) => h('tr', {}, h('th', { scope: 'row' }, i + 1), months.map((m) => cell(m, i + 1))))));

    const scroller = h('div', { class: 'scroll overview-scroll', 'data-scroll': 'overview' }, table);
    const toToday = () => {
      const td = boxes[`${now.m}-${now.d}`].closest('td');
      scroller.scrollLeft = td.offsetLeft - (scroller.clientWidth - td.offsetWidth) / 2;
      scroller.scrollTop = td.offsetTop - (scroller.clientHeight - td.offsetHeight) / 2;
    };
    // Mới mở trang (không phải vẽ lại): đưa hôm nay vào giữa khung
    if (now.y === y && drawn !== 'overview') queueMicrotask(toToday);

    return [
      h('div', { class: 'overview-top' }, count, now.y === y && btn('Hôm nay', () => { toToday(); boxes[`${now.m}-${now.d}`].focus({ preventScroll: true }); }, { kind: 'small' })),
      scroller,
    ];
  };

  /* ---------- New Month Things ---------- */
  const BULLET = /^\s*(?:(?:[-*+•◦–]|\d+[.)])\s+)?(?:\[[ xX]?\]\s*)?/;

  /* To-do và diary của một ngày. Dòng trống chỉ nằm trên màn hình, không ghi vào dữ liệu.
     notify(chữ, hoàn tác) báo khi xoá một to-do có chữ. */
  function dayEditor(y, m, d, { onchange, notify }) {
    const key = `month/${y}-${m}`, at = `${d}/${m}`;
    const p = { y, m, d };
    let list = Todos.of(y, m, d).filter((t) => !Todos.apart(t)).map((t) => ({ ...t }));
    const skip = new Set(Todos.skipOf(p));                       // chuỗi lặp đã bỏ ở ngày này

    const commit = () => {
      // Lần lặp chưa đụng tới (virt) thì không ghi; xoá trống chữ của một lần lặp là bỏ lần đó
      // Việc chỉ thuộc trang Lịch không nằm trong list nên phải ghi lại kèm theo
      const apart = Todos.of(y, m, d).filter((t) => Todos.apart(t) && !t.virt);
      Todos.put(p, [...list.filter((t) => filled(t.text) && !t.virt), ...apart], [...skip, ...list.filter((t) => t.rep && !filled(t.text)).map((t) => t.rep)]);
      save(key);
      onchange();
    };
    const gone = (t) => { if (t.rep) skip.add(t.rep); };
    const blank = (text = '') => ({ id: uid(), text, done: false });
    const ul = h('ul', { class: 'month-todos' });
    const textAt = (i) => ul.children[i]?.querySelector('textarea');
    const draw = (focus = -1, pos = 0) => {
      ul.replaceChildren(...list.map(row));
      if (ul.isConnected) growAll(ul);
      const t = textAt(focus);
      if (t) { t.focus(); t.setSelectionRange(pos, pos); }
    };

    /* Chữ có xuống dòng (dán nhiều dòng, hoặc Enter của bàn phím điện thoại): mỗi dòng một bullet */
    const spread = (i, value, caret, wasBlank) => {
      const raw = value.split(/\r\n|\r|\n/);
      const tail = value.slice(caret).split(/\r\n|\r|\n/)[0].length;
      const lines = raw.map((s, n) => (n || wasBlank ? s.replace(BULLET, '') : s))
        .filter((s, n) => filled(s) || (raw.length === 2 && n === 1));
      if (!lines.length) lines.push('');
      list[i].text = lines[0]; delete list[i].virt;
      list.splice(i + 1, 0, ...lines.slice(1).map(blank));
      commit();
      const last = i + lines.length - 1;
      draw(last, Math.max(0, list[last].text.length - tail));
    };

    const remove = (i) => {
      const [t] = list.splice(i, 1);
      gone(t);
      commit();
      draw();
      add.focus();
      if (filled(t.text)) notify('Đã xoá to-do', () => {
        list.splice(Math.min(i, list.length), 0, t);
        skip.delete(t.rep);
        commit();
        if (el.isConnected) draw(); else render();
      });
    };

    const onkey = (e, i) => {
      if (composing(e)) return;
      const t = e.target, { value, selectionStart: a, selectionEnd: b } = t;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!filled(value)) return;
        if (b === 0) { list.splice(i, 0, blank()); draw(i + 1); return; }   // Enter ở đầu dòng: chèn dòng trống phía trên
        if (a < value.length) { list[i].text = value.slice(0, a); delete list[i].virt; }
        list.splice(i + 1, 0, blank(value.slice(b).trimStart()));
        if (a < value.length) commit();
        draw(i + 1);
      } else if (e.key === 'Backspace' && value === '') {
        e.preventDefault();
        if (e.repeat) return;                                            // giữ phím để xoá chữ thì dừng ở dòng này
        gone(list[i]);
        list.splice(i, 1);
        if (skip.size) commit();
        const to = Math.max(0, i - 1);
        draw(to, i ? list[to].text.length : 0);
        if (!list.length) add.focus();
      } else {
        const step = arrowStep(e), to = step && textAt(i + step);
        if (to) { e.preventDefault(); enter(to, step); }
      }
    };

    const row = (t, i) => {
      const text = autoText(t.text, (v) => {
        if (/[\r\n]/.test(v)) { spread(i, v, text.selectionStart, !filled(t.text)); return; }
        t.text = v; delete t.virt;
        commit();
      }, { label: `To-do ngày ${at}`, class: 'auto plain month-text', onkeydown: (e) => onkey(e, i) });
      const li = h('li', { class: t.done ? 'done' : '', 'data-id': t.id }, Todos.grip(p, t),
        h('input', { type: 'checkbox', checked: !!t.done, 'aria-label': `Xong to-do ${i + 1} ngày ${at}`, onchange: (e) => {
          t.done = e.target.checked; delete t.virt;
          li.classList.toggle('done', t.done);
          commit();
        } }),
        Todos.badge(p, t), text, iconBtn('trash', 'Xoá to-do', () => remove(i), { kind: 'month-del' }));
      return li;
    };

    const add = h('button', { type: 'button', class: 'month-add', 'aria-label': `Thêm to-do ngày ${at}`, onclick: () => {
      if (!list.length || filled(list.at(-1).text)) list.push(blank());
      draw(list.length - 1);
    } }, icon('plus'), 'to-do');

    const el = h('div', { class: 'month-edit' }, ul, add,
      Diary.cell(y, m, d, onchange));

    // Rời khỏi ngày: dọn dòng trống. Chờ một chút để khung không co lại giữa cú click sang chỗ khác.
    el.addEventListener('focusout', () => setTimeout(() => {
      if (el.contains(document.activeElement) || list.every((t) => filled(t.text))) return;
      list.filter((t) => !filled(t.text)).forEach(gone);
      list = list.filter((t) => filled(t.text));
      draw();
    }, 300));
    draw();
    return el;
  }

  function openDay(y, m, d, { onchange, onclose }) {
    const undo = h('div', { class: 'month-undo', role: 'status' });
    const event = peek(`overview/${y}`)?.[`${m}-${d}`];
    let changed = false;
    // Toast nằm dưới lớp dialog nên hoàn tác được đặt ngay trong dialog
    const editor = dayEditor(y, m, d, {
      onchange: () => { changed = true; undo.replaceChildren(); onchange(); },
      notify: (msg, run) => undo.replaceChildren(msg, btn('Hoàn tác', () => { undo.replaceChildren(); run(); editor.querySelector('.month-add').focus(); }, { kind: 'small' })),
    });
    const dlg = dialog(`${WEEKDAYS[dow(y, m, d)]}, ${d}/${m}/${y}`, filled(event) && h('p', { class: 'month-event' }, event), Diary.moodPick(y, m, d, () => { changed = true; }), editor, undo, h('footer', {}, btn('Mở trang Nhật ký', () => { dlg.close(); Diary.open(y, m, d); }), btn('Xong', () => dlg.close(), { kind: 'primary' })));
    dlg.classList.add('month-dialog');
    dlg.addEventListener('close', () => onclose(changed));
    growAll(dlg);
    editor.querySelector('.month-add').focus();
  }

  /* Màn hình hẹp: lưới tháng gọn, bấm ngày nào thì ngày đó mở ra bên dưới. dayBox là ô ngày của bản rộng. */
  const NARROW = matchMedia('(max-width: 1000px)');
  NARROW.addEventListener('change', () => section() === 'month' && render());
  let picked = null;
  const inMonth = (t) => filled(t.text) && !Todos.apart(t);
  const repeats = () => btn(`↻ Lặp lại${Todos.rules().some(inMonth) ? ` (${Todos.rules().filter(inMonth).length})` : ''}`, Todos.listAll, { kind: 'small' });
  function compactMonth(y, m, { summary, events, dayBox }) {
    const now = today();
    if (picked?.y !== y || picked.m !== m) picked = { y, m, d: now.y === y && now.m === m ? now.d : 1 };
    const marks = (d) => {
      const x = peek(`month/${y}-${m}`)?.days?.[d], todos = Todos.of(y, m, d).filter(inMonth), left = todos.filter((t) => !t.done).length;
      return [todos.length && (left ? ['todo', `${left} to-do chưa xong`] : ['done', 'to-do đã xong hết']), filled(events[`${m}-${d}`]) && ['event', 'có sự kiện'], x && Diary.written(x) && ['diary', 'có nhật ký']].filter(Boolean);
    };
    const cell = (d) => {
      const w = dow(y, m, d), al = Almanac.lunar(d, m, y);
      const b = h('button', { type: 'button', class: `mini-day${w % 6 === 0 ? ' weekend' : ''}${isToday(y, m, d) ? ' today' : ''}`, 'data-day': iso(y, m, d), onclick: () => pick(d) });
      b.refresh = () => {
        const ms = marks(d);
        b.setAttribute('aria-label', [`${WEEKDAYS[w]} ${d}/${m}${isToday(y, m, d) ? ', hôm nay' : ''}`, `âm lịch ${al.d}/${al.m}`, ...ms.map(([, t]) => t)].join(', '));
        b.setAttribute('aria-pressed', String(picked.d === d));
        b.replaceChildren(h('b', {}, d), h('small', {}, al.d === 1 ? `1/${al.m}` : al.d), h('span', { class: 'mini-marks' }, ms.map(([k]) => h('i', { class: k }))));
      };
      b.refresh();
      return b;
    };
    const cells = Array.from({ length: daysIn(y, m) }, (_, i) => cell(i + 1));
    const panel = live(() => dayBox(picked.d, () => cells[picked.d - 1].refresh()), 'mini-panel');
    const pick = (d) => {
      const old = picked.d;
      picked.d = d;
      cells[old - 1].refresh(); cells[d - 1].refresh();
      panel.refresh(); growAll(panel);
    };
    return [
      h('div', { class: 'month-top' }, summary, repeats(), btn('Hôm nay', () => { picked = { ...now }; goto('month', now.y, now.m); }, { kind: 'small' })),
      h('div', { class: 'mini-layout' },
        h('section', { class: 'card mini-month', 'aria-label': `Lịch tháng ${m}` },
          h('div', { class: 'mini-grid' }, [1, 2, 3, 4, 5, 6, 0].map((w) => h('div', { class: 'month-dow', 'aria-hidden': 'true' }, DOW[w])),
            Array.from({ length: (dow(y, m, 1) + 6) % 7 }, () => h('div')), cells),
          h('p', { class: 'mini-key', 'aria-hidden': 'true' }, [['todo', 'to-do'], ['done', 'xong hết'], ['event', 'sự kiện'], ['diary', 'diary']].map(([k, t]) => h('span', {}, h('i', { class: k }), t)))),
        panel),
    ];
  }

  PAGES.month = () => {
    const { y, m } = ui, key = `month/${y}-${m}`;
    const events = peek(`overview/${y}`) || {}, birth = Fate.chart();

    const summary = live(() => {
      const todos = Array.from({ length: daysIn(y, m) }, (_, i) => Todos.of(y, m, i + 1)).flat().filter(inMonth);
      const done = todos.filter((t) => t.done).length;
      if (!todos.length) return h('p', { class: 'muted' }, 'Tháng này chưa có to-do nào.');
      return [h('p', {}, h('strong', { class: 'num' }, `${done}/${todos.length}`), ` to-do đã xong (${pct(done, todos.length)}%)`),
        progress(done, todos.length, { label: 'To-do đã xong trong tháng' })];
    }, 'month-sum');

    const dayBox = (d, changed = () => {}) => {
      const w = dow(y, m, d), event = events[`${m}-${d}`], isNow = isToday(y, m, d);
      const expand = iconBtn('expand', `Mở rộng ngày ${d}/${m}`, () => openDay(y, m, d, {
        onchange: () => summary.refresh(),
        onclose: (changed) => {
          if (!changed || !box.isConnected) return;
          const fresh = dayBox(d);
          box.replaceWith(fresh);
          growAll(fresh);
          fresh.querySelector('.month-open').focus({ preventScroll: true });
        },
      }), { kind: 'month-open' });
      const box = h('section', { class: `month-day${w % 6 === 0 ? ' weekend' : ''}${isNow ? ' today' : ''}`, 'aria-label': `${WEEKDAYS[w]} ${d}/${m}${isNow ? ', hôm nay' : ''}`, tabindex: isNow ? -1 : null, 'data-day': iso(y, m, d) },
        h('header', {}, h('strong', { class: 'month-num' }, d), h('span', { class: 'month-wd' }, WEEKDAYS[w]), Diary.entry(y, m, d).mood ? h('span', { class: 'month-mood', title: Diary.mood(Diary.entry(y, m, d).mood)?.[2] }, Diary.faceOf(Diary.entry(y, m, d))) : null, expand),
        Fate.chip(y, m, d, birth),
        filled(event) && h('button', { type: 'button', class: 'month-event', title: `${event}\n(mở Yearly Overview)`, onclick: () => goto('overview', y) }, h('span', {}, event)),
        dayEditor(y, m, d, {
          onchange: () => { summary.refresh(); changed(); },
          notify: (msg, run) => { toast(msg, { label: 'Hoàn tác', run }); undoKey = key; },
        }));
      return box;
    };

    if (NARROW.matches) return compactMonth(y, m, { summary, events, dayBox });

    const grid = h('div', { class: 'month-grid' },
      [1, 2, 3, 4, 5, 6, 0].map((w) => h('div', { class: 'month-dow', 'aria-hidden': 'true' }, DOW[w])),
      Array.from({ length: (dow(y, m, 1) + 6) % 7 }, () => h('div', { class: 'month-blank', 'aria-hidden': 'true' })),
      Array.from({ length: daysIn(y, m) }, (_, i) => dayBox(i + 1)));

    return [
      h('div', { class: 'month-top' }, summary, h('div', { class: 'row' }, h('span', { class: 'muted month-tip' }, 'Kéo ⠿ để dời việc, bấm ⠿ để đặt giờ, lặp lại'), repeats())),
      grid,
    ];
  };
}
