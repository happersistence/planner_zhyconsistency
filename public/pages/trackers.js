/* Habit Tracker, Study Time Tracker và Jogging. */
{
  const dayName = (y, m, d) => `${DOW[dow(y, m, d)]} ${d}/${m}`;
  const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
  /* Nhãn trục ngày: bỏ nhãn sát hôm nay để không đè lên nhau */
  const dayTick = (y, m, d) => (!isToday(y, m, d) && [d - 1, d + 1].some((x) => isToday(y, m, x)) ? '' : d);
  const isNowMonth = (y, m) => today().y === y && today().m === m;

  /* ================= HABIT TRACKER ================= */
  const habitDoc = () => {
    const doc = get(`habit/${ui.y}`, () => ({ habits: [], log: {} }));
    doc.habits ??= []; doc.log ??= {};
    return doc;
  };
  /* Tháng bắt đầu tính, cùng cách với habitPct */
  const startOf = (doc, hb) => Math.min(hb.from || 1, ...Object.keys(doc.log?.[hb.id] || {}).map((k) => parseInt(k, 10)));

  function ring(p, label) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('aria-hidden', 'true');
    const circle = (cls, dash) => {
      const c = document.createElementNS(NS, 'circle');
      Object.entries({ cx: 60, cy: 60, r: 50, pathLength: 100, class: cls }).forEach(([k, v]) => c.setAttribute(k, v));
      if (dash != null) c.setAttribute('stroke-dasharray', `${dash} 100`);
      svg.append(c);
    };
    circle('track');
    if (p) circle('arc', p);
    const text = p == null ? 'chưa có' : `${p}%`;
    return h('div', { class: 'habit-ring', role: 'img', 'aria-label': `${label}: ${text}` }, svg,
      h('div', {}, h('strong', { class: p == null ? 'none' : '' }, text), h('span', {}, label)));
  }

  function habitTable(doc, y, m, onchange) {
    const days = range(daysIn(y, m));
    const rowPcts = [];
    const week = (d) => `${isToday(y, m, d) ? 'now' : ''}${dow(y, m, d) === 1 && d > 1 ? ' wk' : ''}`;

    const row = (hb) => {
      const cellLabel = (d) => `${hb.name}, ${dayName(y, m, d)}`;
      const tabStop = isNowMonth(y, m) ? today().d : 1;
      const cells = days.map((d) => {
        const k = `${m}-${d}`;
        const b = h('button', {
          type: 'button', class: 'habit-tick', 'data-d': d, tabindex: d === tabStop ? 0 : -1, disabled: isFuture(y, m, d),
          'aria-pressed': String(!!doc.log?.[hb.id]?.[k]), 'aria-label': cellLabel(d),
          onclick: () => {
            const log = (habitDoc().log[hb.id] ??= {});
            if (log[k]) delete log[k]; else log[k] = 1;
            b.setAttribute('aria-pressed', String(!!log[k]));
            save(`habit/${y}`);
            rowPcts.forEach((x) => x.refresh());
            onchange();
          },
        }, icon('check'));
        return b;
      });
      const name = h('input', {
        class: 'plain', value: hb.name, 'aria-label': 'Tên thói quen', maxlength: 80, autocomplete: 'off',
        onchange: () => {
          const v = name.value.trim();
          const target = habitDoc().habits.find((x) => x.id === hb.id);
          if (!v || !target) { name.value = hb.name; return; }
          target.name = hb.name = name.value = v;
          name.title = v;
          cells.forEach((b, i) => b.setAttribute('aria-label', cellLabel(i + 1)));
          save(`habit/${y}`);
          onchange();
        },
      });
      name.title = hb.name;
      const p = live(() => {
        const v = habitPct(y, m, hb.id);
        const start = startOf(doc, hb);
        return v != null ? h('strong', {}, `${v}%`) : h('small', { class: 'muted' }, m < start ? `từ T${start}` : 'chưa có');
      });
      rowPcts.push(p);
      return h('tr', {},
        h('th', { scope: 'row', class: 'habit-name' }, h('div', {}, name, iconBtn('trash', 'Xoá thói quen', () => removeWithUndo(`habit/${y}`, () => {
          const cur = habitDoc();
          cur.habits = cur.habits.filter((x) => x.id !== hb.id);
          delete cur.log[hb.id];
        }, `Đã xoá “${hb.name}” và các ngày đã tick`)))),
        cells.map((b, i) => h('td', { class: week(i + 1) }, b)),
        h('td', { class: 'habit-pct num' }, p));
    };

    /* Mỗi hàng một điểm Tab, phím mũi tên để đi giữa các ô */
    const onkeydown = (e) => {
      const b = e.target.closest('.habit-tick');
      const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (!b || !step) return;
      e.preventDefault();
      let tr = b.closest('tr');
      if (step[0]) tr = step[0] < 0 ? tr.previousElementSibling : tr.nextElementSibling;
      tr?.querySelector(`.habit-tick[data-d="${Number(b.dataset.d) + step[1]}"]:not(:disabled)`)?.focus();
    };
    const onfocusin = (e) => {
      if (!e.target.matches('.habit-tick')) return;
      e.target.closest('tr').querySelectorAll('.habit-tick[tabindex="0"]').forEach((b) => { b.tabIndex = -1; });
      e.target.tabIndex = 0;
    };

    const box = h('div', { class: 'scroll habit-scroll', 'data-scroll': 'habit' },
      h('table', { class: 'habit-grid', 'aria-label': `Thói quen tháng ${m}/${y}`, onkeydown, onfocusin },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'habit-name' }, 'Thói quen'),
          days.map((d) => h('th', { scope: 'col', class: week(d), 'aria-current': isToday(y, m, d) ? 'date' : null }, h('small', {}, DOW[dow(y, m, d)]), d)),
          h('th', { scope: 'col', class: 'habit-pct' }, `T${m}`))),
        h('tbody', {}, doc.habits.map(row))));
    return box;
  }

  function habitCharts(y, m) {
    const doc = peek(`habit/${y}`);
    const active = doc.habits.filter((hb) => startOf(doc, hb) <= m);
    const daily = range(daysIn(y, m)).map((d) => {
      const none = !active.length || isFuture(y, m, d);
      const hit = active.filter((hb) => doc.log?.[hb.id]?.[`${m}-${d}`]).length;
      const value = none ? null : pct(hit, active.length);
      return { label: dayTick(y, m, d), value, now: isToday(y, m, d), tip: `${dayName(y, m, d)}: ${none ? 'chưa có' : `${value}% (${hit}/${active.length} thói quen)`}` };
    });
    const monthly = range(12).map((mm) => {
      const value = habitPct(y, mm);
      return { label: `T${mm}`, value, now: isNowMonth(y, mm), tip: `Tháng ${mm}: ${value == null ? 'chưa có' : `${value}%`}` };
    });
    const fmt = (v) => `${v}%`;
    return [
      h('section', { class: 'card stack' }, h('h2', {}, `Mỗi ngày trong tháng ${m}`), columns(daily, { max: 100, fmt, every: 5, label: `% hoàn thành mỗi ngày trong tháng ${m}/${y}` })),
      h('section', { class: 'card stack' }, h('h2', {}, `12 tháng của ${y}`), columns(monthly, { max: 100, fmt, label: `% hoàn thành mỗi tháng năm ${y}` })),
      h('section', { class: 'card stack habit-wide' }, h('h2', {}, `Từng thói quen trong năm ${y}`),
        h('ul', { class: 'habit-rows' }, doc.habits.map((hb) => {
          const p = habitPct(y, null, hb.id);
          return h('li', {}, h('span', {}, hb.name), p == null ? h('span') : progress(p, 100, { label: hb.name }), h('span', { class: p == null ? 'muted' : 'num' }, p == null ? 'chưa có' : `${p}%`));
        }))),
    ];
  }

  let habitView = '';
  PAGES.habit = () => {
    const { y, m } = ui;
    const doc = peek(`habit/${y}`);
    const has = !!doc?.habits?.length;
    const old = peek(`habit/${y - 1}`)?.habits || [];

    const name = h('input', { placeholder: 'Ví dụ: Uống 2 lít nước', 'aria-label': 'Thói quen mới', maxlength: 80, autocomplete: 'off' });
    const add = h('form', { class: 'row habit-add', onsubmit: (e) => {
      e.preventDefault();
      const v = name.value.trim();
      if (!v) { name.focus(); return; }
      habitDoc().habits.push({ id: uid(), name: v, from: m });
      save(`habit/${y}`);
      render();
      document.querySelector('.habit-add input')?.focus();
    } }, name, h('button', { type: 'submit', class: 'btn primary' }, icon('plus'), 'Thêm thói quen'));

    if (!has) {
      return h('div', { class: 'stack' },
        h('div', { class: 'empty stack' }, h('p', {}, `Năm ${y} chưa có thói quen nào. Thêm thói quen đầu tiên, tính từ tháng ${m}.`),
          old.length > 0 && h('div', {}, btn(`Chép thói quen từ ${y - 1}`, () => {
            habitDoc().habits = old.map((hb) => ({ id: uid(), name: hb.name, from: 1 }));
            save(`habit/${y}`);
            render();
          }))),
        add);
    }

    const rings = live(() => [ring(habitPct(y, m), '% tháng này'), ring(habitPct(y), '% cả năm')]);
    const charts = live(() => habitCharts(y, m));
    const table = habitTable(doc, y, m, () => { rings.refresh(); charts.refresh(); });

    /* Mới mở trang hoặc đổi tháng: đưa cột hôm nay vào giữa. Vẽ lại tại chỗ thì render() tự giữ vị trí. */
    const view = `${y}-${m}`;
    if (drawn !== 'habit' || habitView !== view) {
      requestAnimationFrame(() => {
        const now = table.querySelector('thead .now');
        table.scrollLeft = now ? now.offsetLeft - table.clientWidth / 2 : 0;
      });
    }
    habitView = view;

    return h('div', { class: 'stack' },
      h('div', { class: 'habit-head' }, rings, h('p', { class: 'muted' }, 'Chỉ tính những ngày đã qua (gồm hôm nay), từ tháng bắt đầu thói quen.')),
      table, add, h('div', { class: 'habit-charts' }, charts));
  };

  /* ================= STUDY TIME TRACKER ================= */
  const TIMER = 'planner-timer';
  const HALF_DAY = 12 * 3600e3;
  let draft = {};                       // chữ đang gõ trong form, giữ lại khi trang vẽ lại

  const studyDoc = (y) => {
    const doc = get(`study/${y}`, () => ({ goal: null, logs: [] }));
    doc.logs ??= [];
    return doc;
  };
  const readTimer = () => {
    try { const t = JSON.parse(localStorage.getItem(TIMER)); return Number.isFinite(t?.start) ? t : null; } catch (e) { return null; }
  };
  const writeTimer = (t) => (t ? localStorage.setItem(TIMER, JSON.stringify(t)) : localStorage.removeItem(TIMER));
  /* "2.5" hoặc "2,5" -> số. Rỗng -> null. Sai -> NaN */
  const parseNum = (s) => { const t = s.trim(); return !t ? null : /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN; };
  const niceTop = (minutes) => {
    const t = Math.max(...minutes, 0) / 60;
    const step = t <= 12 ? 2 : t <= 40 ? 4 : 20;
    return Math.max(step, Math.ceil(t / step) * step);
  };
  /* Chuỗi ngày học liên tục. Hôm nay chưa học thì vẫn giữ chuỗi tới hôm qua. */
  function streak() {
    const t = today();
    let n = 0;
    for (let i = 0; ; i++) {
      const x = new Date(t.y, t.m - 1, t.d - i);
      if (studyMin(x.getFullYear(), x.getMonth() + 1, x.getDate()) > 0) n++;
      else if (i > 0) return n;
    }
  }
  function addLog(y, m, d, min, note) {
    studyDoc(y).logs.push({ id: uid(), m, d, min, note });
    save(`study/${y}`);
    toast(`Đã ghi ${hours(min)} vào ${dayName(y, m, d)}`);
  }

  function studyStats(y, m) {
    const perDay = range(daysIn(y, m)).map((d) => studyMin(y, m, d));
    const total = sum(perDay);
    const n = perDay.filter((v) => v > 0).length;
    const goal = peek(`study/${y}`)?.goal;
    const run = streak();
    return [
      isNowMonth(y, m) && stat('Hôm nay', hours(perDay[today().d - 1]), goal ? `mục tiêu ${hours(goal)}` : null),
      stat(`Tháng ${m}`, hours(total), n ? `${n} ngày có học` : null),
      stat('Trung bình mỗi ngày có học', n ? hours(total / n) : 'chưa có'),
      stat(`Cả năm ${y}`, hours(sum(range(12).map((mm) => studyMin(y, mm))))),
      stat('Chuỗi hiện tại', `${run} ngày`, run > 0 && !studyMin(today().y, today().m, today().d) ? 'hôm nay chưa học' : null),
    ];
  }

  function studyCharts(y, m) {
    const goal = peek(`study/${y}`)?.goal;
    const perDay = range(daysIn(y, m)).map((d) => studyMin(y, m, d));
    const perMonth = range(12).map((mm) => studyMin(y, mm));
    const fmt = (v) => `${v}h`;
    return [
      h('section', { class: 'card stack' }, h('h2', {}, `Số giờ mỗi ngày, tháng ${m}`),
        columns(perDay.map((v, i) => ({ label: dayTick(y, m, i + 1), value: v / 60, now: isToday(y, m, i + 1), tip: `${dayName(y, m, i + 1)}: ${v ? hours(v) : isFuture(y, m, i + 1) ? 'chưa tới' : 'chưa học'}` })),
          { max: niceTop([...perDay, goal || 0]), fmt, every: 5, label: `Số giờ học mỗi ngày trong tháng ${m}/${y}`, line: goal ? { value: goal / 60, label: `mục tiêu ${hours(goal)}` } : null })),
      h('section', { class: 'card stack' }, h('h2', {}, `Tổng giờ mỗi tháng, ${y}`),
        columns(perMonth.map((v, i) => ({ label: `T${i + 1}`, value: v / 60, now: isNowMonth(y, i + 1), tip: `Tháng ${i + 1}: ${v ? hours(v) : 'chưa có'}` })),
          { max: niceTop(perMonth), fmt, label: `Tổng số giờ học mỗi tháng năm ${y}` })),
    ];
  }

  function studyList(y, m) {
    const logs = (peek(`study/${y}`)?.logs || []).filter((l) => l.m === m).reverse();
    const days = [...new Set(logs.map((l) => l.d))].sort((a, b) => b - a);
    if (!days.length) return h('p', { class: 'empty' }, `Tháng ${m} chưa có giờ học nào.`);
    return days.map((d) => h('section', { class: 'study-day' },
      h('header', {}, h('h3', {}, dayName(y, m, d)), h('strong', { class: 'num' }, hours(studyMin(y, m, d)))),
      h('ul', {}, logs.filter((l) => l.d === d).map((l) => h('li', {},
        h('span', { class: l.note ? '' : 'muted' }, l.note || 'Không ghi môn'), h('span', { class: 'num' }, hours(l.min)),
        iconBtn('trash', `Xoá ${hours(l.min)}${l.note ? ` ${l.note}` : ''}, ${dayName(y, m, d)}`, () => removeWithUndo(`study/${y}`, () => {
          const doc = studyDoc(y);
          doc.logs = doc.logs.filter((x) => x.id !== l.id);
        }, `Đã xoá ${hours(l.min)} của ${dayName(y, m, d)}`)))))));
  }

  /* Đồng hồ. onlog() khi đã ghi vào tháng đang xem */
  function studyTimer(onlog) {
    const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
    const redraw = () => { box.refresh(); box.querySelector('.btn')?.focus(); };

    const stop = () => {
      const t = readTimer();
      if (!t) { redraw(); return; }     // đã dừng ở tab khác
      writeTimer(null);
      const ms = Date.now() - t.start;
      if (ms < 60e3) { toast('Chưa tới 1 phút nên không ghi lại.'); redraw(); return; }
      const min = Math.round(ms / 60e3);
      const s = new Date(t.start);
      const [y, m, d] = [s.getFullYear(), s.getMonth() + 1, s.getDate()];
      const long = ms > HALF_DAY;
      if (long || studyMin(y, m, d) + min > 1440) {
        draft = { view: `${y}-${m}`, date: iso(y, m, d), h: String(Math.floor(min / 60)), min: String(min % 60), note: t.note || '',
          msg: long ? `Đồng hồ đã chạy ${hours(min)}, có thể bạn quên tắt. Sửa lại số giờ rồi bấm Ghi lại.` : `Thêm ${hours(min)} thì ngày này quá 24 giờ. Kiểm tra lại rồi bấm Ghi lại.` };
        goto('study', y, m);
        document.querySelector('.study-form [name=h]')?.focus();
        return;
      }
      addLog(y, m, d, min, (t.note || '').trim());
      if (y !== ui.y || m !== ui.m) { goto('study', y, m); return; }
      onlog();
      redraw();
    };

    const box = live(() => {
      const t = readTimer();
      const note = h('input', { placeholder: 'Đang học gì? (không bắt buộc)', 'aria-label': 'Nội dung đang học', maxlength: 200, value: t?.note || '',
        oninput: () => { const cur = readTimer(); if (cur) writeTimer({ ...cur, note: note.value }); } });
      if (!t) {
        return [h('div', { class: 'study-clock idle', 'aria-hidden': 'true' }, '0:00:00'), note,
          h('div', { class: 'row' }, btn('Bắt đầu', () => { if (!readTimer()) writeTimer({ start: Date.now(), note: note.value }); redraw(); }, { ico: 'play', kind: 'primary' }))];
      }
      const face = h('div', { class: 'study-clock', role: 'timer', 'aria-label': 'Thời gian đã học' }, clock(Date.now() - t.start));
      const tick = setInterval(() => {
        if (!face.isConnected) { clearInterval(tick); return; }
        const cur = readTimer();
        if (!cur || cur.start !== t.start) { clearInterval(tick); box.refresh(); return; }
        face.textContent = clock(Date.now() - t.start);
      }, 1000);
      const s = new Date(t.start);
      return [face, h('p', { class: 'muted' }, `Bắt đầu lúc ${pad(s.getHours())}:${pad(s.getMinutes())}, ${dayName(s.getFullYear(), s.getMonth() + 1, s.getDate())}`), note,
        h('div', { class: 'row' }, btn('Dừng và ghi', stop, { ico: 'stop', kind: 'primary' }),
          btn('Bỏ lần này', () => {
            const cur = readTimer();
            writeTimer(null); redraw();
            if (cur) toast('Đã bỏ lần đo này', { label: 'Hoàn tác', run: () => { if (!readTimer()) writeTimer(cur); box.refresh(); } });
          }))];
    }, 'study-timer');
    return h('section', { class: 'card stack' }, h('h2', {}, 'Bấm giờ'), box);
  }

  function studyForm(y, m, onlog) {
    const view = `${y}-${m}`;
    if (draft.view !== view) draft = { ...draft, view, date: null, msg: '' };
    const t = today();
    const firstDay = isNowMonth(y, m) || isFuture(y, m, 1) ? iso(t.y, t.m, t.d) : iso(y, m, 1);

    const err = h('p', { class: 'study-err', id: 'study-err', role: 'alert' }, draft.msg || '');
    const say = (msg, el) => { draft.msg = msg; err.textContent = msg; el?.focus(); };
    const input = (name, props) => {
      const el = h('input', { name, 'aria-describedby': 'study-err', autocomplete: 'off', value: draft[name] || '', oninput: () => { draft[name] = el.value; if (err.textContent) say(''); }, ...props });
      return el;
    };
    const date = input('date', { type: 'date', max: iso(t.y, t.m, t.d), min: '2000-01-01', value: draft.date || firstDay });
    const hh = input('h', { inputmode: 'decimal', placeholder: '0' });
    const mm = input('min', { inputmode: 'numeric', placeholder: '0' });
    const note = input('note', { placeholder: 'Không bắt buộc', maxlength: 200 });
    const field = (label, el, cls = '') => h('label', { class: cls }, h('span', {}, label), el);

    const submit = (e) => {
      e.preventDefault();
      const [yy, mo, d] = date.value.split('-').map(Number);
      if (!d || yy < 2000 || yy > 2100) return say('Chọn ngày học.', date);
      if (isFuture(yy, mo, d)) return say('Ngày này chưa tới.', date);
      const a = parseNum(hh.value), b = parseNum(mm.value);
      if (Number.isNaN(a)) return say('Số giờ chưa đúng. Thử gõ như 2 hoặc 1,5.', hh);
      if (Number.isNaN(b)) return say('Số phút chưa đúng. Thử gõ như 30.', mm);
      const min = Math.round((a || 0) * 60 + (b || 0));
      if (min <= 0) return say('Nhập số giờ hoặc số phút đã học.', hh);
      if (min > 1440) return say('Một ngày chỉ có 24 giờ.', hh);
      const had = studyMin(yy, mo, d);
      if (had + min > 1440) return say(`Ngày này đã ghi ${hours(had)}, thêm nữa là quá 24 giờ.`, hh);
      const text = note.value.trim();
      const here = yy === y && mo === m;
      draft = here ? { view, date: draft.date } : {};
      addLog(yy, mo, d, min, text);
      if (!here) { goto('study', yy, mo); return; }
      hh.value = mm.value = note.value = err.textContent = '';
      onlog();
      hh.focus();
    };
    return h('section', { class: 'card stack' }, h('h2', {}, 'Ghi giờ học'),
      h('form', { class: 'study-form', novalidate: true, onsubmit: submit }, field('Ngày', date, 'wide'), field('Giờ', hh), field('Phút', mm), field('Môn hoặc nội dung', note, 'wide'),
        err, h('button', { type: 'submit', class: 'btn primary' }, icon('plus'), 'Ghi lại')));
  }

  function studyGoal(y, onsave) {
    const show = () => { const g = peek(`study/${y}`)?.goal; return g ? (g / 60).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : ''; };
    const el = h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '2,5', value: show(), onchange: () => {
      const n = parseNum(el.value);
      const goal = n == null ? null : Math.round(n * 60);
      if (goal != null && !(goal > 0 && goal <= 1440)) { toast('Mục tiêu cần lớn hơn 0 và không quá 24 giờ, ví dụ 2,5.'); el.value = show(); return; }
      studyDoc(y).goal = goal;
      save(`study/${y}`);
      el.value = show();
      onsave();
    } });
    return h('label', { class: 'study-goal' }, 'Mục tiêu mỗi ngày', el, 'giờ');
  }

  PAGES.study = () => {
    const { y, m } = ui;
    const stats = live(() => studyStats(y, m), 'stats');
    const charts = live(() => studyCharts(y, m));
    const list = live(() => studyList(y, m), 'study-list');
    const sums = () => { stats.refresh(); charts.refresh(); };
    const all = () => { sums(); list.refresh(); };
    return h('div', { class: 'stack' },
      stats, studyGoal(y, sums),
      h('div', { class: 'study-pair' }, studyTimer(all), studyForm(y, m, all)),
      h('div', { class: 'study-pair' }, charts),
      h('section', { class: 'card stack' }, h('h2', {}, `Đã học trong tháng ${m}`), list));
  };

  /* ================= JOGGING ================= */
  let walkDraft = {};                   // chữ đang gõ trong form, giữ lại khi trang vẽ lại
  const walkDoc = (y) => {
    const doc = get(`walk/${y}`, () => ({ goal: null, logs: [] }));
    doc.logs ??= [];
    return doc;
  };
  const round2 = (n) => Math.round(n * 100) / 100;
  /* m, d bỏ trống: cộng cả năm, cả tháng */
  const walkKm = (y, m, d) => round2(sum((peek(`walk/${y}`)?.logs || []).filter((l) => (m == null || l.m === m) && (d == null || l.d === d)).map((l) => l.km)));
  const kmNum = (n) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const km = (n) => `${kmNum(n)} km`;
  const kmTop = (xs) => { const t = Math.max(...xs, 0); return [2, 4, 6, 10, 20, 40, 60, 100, 200, 400, 600, 1000, 2000].find((v) => v >= t) || Math.ceil(t / 1000) * 1000; };
  const ymd = (x) => [x.getFullYear(), x.getMonth() + 1, x.getDate()];
  /* Tuần từ thứ 2 đến chủ nhật có chứa ngày này. Tuần vắt qua năm mới vẫn cộng đủ 7 ngày. */
  function walkWeek(y, m, d) {
    const back = (dow(y, m, d) + 6) % 7, days = range(7).map((i) => ymd(new Date(y, m - 1, d - back + i - 1)));
    const [a, b] = [days[0], days[6]];
    return { days, km: round2(sum(days.map((x) => walkKm(...x)))), now: days.some((x) => isToday(...x)), future: isFuture(...a), name: `${a[2]}/${a[1]} - ${b[2]}/${b[1]}` };
  }

  function walkStats(y, m) {
    const t = today(), week = walkWeek(t.y, t.m, t.d), n = new Set((peek(`walk/${y}`)?.logs || []).filter((l) => l.m === m).map((l) => l.d)).size;
    return [
      stat('Hôm nay', km(walkKm(t.y, t.m, t.d))),
      stat('Tuần này', km(week.km), week.name),
      stat(`Tháng ${m}/${y}`, km(walkKm(y, m)), n ? `${n} ngày có chạy` : null),
      stat(`Cả năm ${y}`, km(walkKm(y))),
    ];
  }

  function walkCharts(y, m) {
    const card = (title, wide, items, opt) => h('section', { class: `card stack${wide ? ' habit-wide' : ''}` }, h('h2', {}, title), columns(items, { max: kmTop(items.map((x) => x.value)), fmt: kmNum, label: `${title}, tính bằng km`, ...opt }));
    const said = (v, future) => (v ? km(v) : future ? 'chưa tới' : 'chưa chạy');
    const weeks = [];
    for (let i = 1; ; i += 7) {
      const w = walkWeek(...ymd(new Date(y, 0, i)));
      if (w.days[0][0] > y) break;
      weeks.push(w);
    }
    const years = range(5).map((i) => Math.max(y, today().y) - 5 + i);
    return [
      card(`Mỗi ngày, tháng ${m}/${y}`, true, range(daysIn(y, m)).map((d) => { const v = walkKm(y, m, d); return { label: dayTick(y, m, d), value: v, now: isToday(y, m, d), tip: `${dayName(y, m, d)}: ${said(v, isFuture(y, m, d))}` }; }), { every: 5 }),
      // Nhãn tháng đặt ở tuần có ngày 1
      card(`Mỗi tuần, năm ${y}`, true, weeks.map((w) => { const first = w.days.find((x) => x[0] === y && x[2] === 1); return { label: first ? `T${first[1]}` : '', value: w.km, now: w.now, tip: `Tuần ${w.name}: ${said(w.km, w.future)}` }; }), {}),
      card(`Mỗi tháng, năm ${y}`, false, range(12).map((mm) => { const v = walkKm(y, mm); return { label: `T${mm}`, value: v, now: isNowMonth(y, mm), tip: `Tháng ${mm}: ${said(v, isFuture(y, mm, 1))}` }; }), {}),
      card('Mỗi năm', false, years.map((yy) => { const v = walkKm(yy); return { label: yy, value: v, now: yy === today().y, tip: `Năm ${yy}: ${said(v, yy > today().y)}` }; }), {}),
    ];
  }

  function walkList(y, m) {
    const logs = (peek(`walk/${y}`)?.logs || []).filter((l) => l.m === m).reverse();
    const days = [...new Set(logs.map((l) => l.d))].sort((a, b) => b - a);
    if (!days.length) return h('p', { class: 'empty' }, `Tháng ${m} chưa ghi lần jogging nào.`);
    return days.map((d) => h('section', { class: 'study-day' },
      h('header', {}, h('h3', {}, dayName(y, m, d)), h('strong', { class: 'num' }, km(walkKm(y, m, d)))),
      h('ul', {}, logs.filter((l) => l.d === d).map((l) => h('li', {},
        h('span', { class: l.note ? '' : 'muted' }, l.note || 'Jogging'), h('span', { class: 'num' }, km(l.km)),
        iconBtn('trash', `Xoá ${km(l.km)}, ${dayName(y, m, d)}`, () => removeWithUndo(`walk/${y}`, () => {
          const doc = walkDoc(y);
          doc.logs = doc.logs.filter((x) => x.id !== l.id);
        }, `Đã xoá ${km(l.km)} của ${dayName(y, m, d)}`)))))));
  }

  function walkForm(y, m, onlog) {
    const t = today(), view = `${y}-${m}`;
    if (walkDraft.view !== view) walkDraft = { ...walkDraft, view, date: null };
    const err = h('p', { class: 'study-err', id: 'walk-err', role: 'alert' });
    const say = (msg, el) => { err.textContent = msg; el.focus(); };
    const input = (name, props) => {
      const el = h('input', { name, 'aria-describedby': 'walk-err', autocomplete: 'off', value: walkDraft[name] || '', oninput: () => { walkDraft[name] = el.value; err.textContent = ''; }, ...props });
      return el;
    };
    const date = input('date', { type: 'date', max: iso(t.y, t.m, t.d), min: '2000-01-01', value: walkDraft.date || (isNowMonth(y, m) || isFuture(y, m, 1) ? iso(t.y, t.m, t.d) : iso(y, m, 1)) });
    const dist = input('km', { inputmode: 'decimal', placeholder: '3,5' });
    const note = input('note', { placeholder: 'Không bắt buộc', maxlength: 200 });
    const submit = (e) => {
      e.preventDefault();
      const [yy, mo, d] = date.value.split('-').map(Number);
      if (!d || yy < 2000 || yy > 2100) return say('Chọn ngày jogging.', date);
      if (isFuture(yy, mo, d)) return say('Ngày này chưa tới.', date);
      const n = parseNum(dist.value), v = round2(n || 0);
      if (Number.isNaN(n)) return say('Số km chưa đúng. Thử gõ như 3 hoặc 3,5.', dist);
      if (v <= 0) return say('Nhập số km đã chạy.', dist);
      if (walkKm(yy, mo, d) + v > 200) return say('Một ngày quá 200 km. Kiểm tra lại số km.', dist);
      walkDoc(yy).logs.push({ id: uid(), m: mo, d, km: v, note: note.value.trim() });
      save(`walk/${yy}`);
      toast(`Đã ghi ${km(v)} vào ${dayName(yy, mo, d)}`);
      const here = yy === y && mo === m;
      walkDraft = here ? { view, date: walkDraft.date } : {};
      if (!here) { goto('walk', yy, mo); return; }
      dist.value = note.value = err.textContent = '';
      onlog();
      dist.focus();
    };
    const field = (label, el, cls = 'wide') => h('label', { class: cls }, h('span', {}, label), el);
    return h('section', { class: 'card stack' }, h('h2', {}, 'Ghi số km'),
      h('form', { class: 'study-form', novalidate: true, onsubmit: submit }, field('Ngày', date), field('Số km', dist), field('Ghi chú', note, 'walk-note'),
        err, h('button', { type: 'submit', class: 'btn primary' }, icon('plus'), 'Ghi lại')));
  }

  function walkGoal(y, onsave) {
    const show = () => { const g = peek(`walk/${y}`)?.goal; return g ? String(g).replace('.', ',') : ''; };
    const el = h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '1000', value: show(), onchange: () => {
      const n = parseNum(el.value), goal = n == null ? null : round2(n);
      if (goal != null && !(goal > 0 && goal <= 50000)) { toast('Mục tiêu cần là số km lớn hơn 0, ví dụ 1000.'); el.value = show(); return; }
      walkDoc(y).goal = goal;
      save(`walk/${y}`);
      el.value = show();
      onsave();
    } });
    return h('label', { class: 'study-goal walk-goal' }, `Mục tiêu năm ${y}`, el, 'km');
  }

  PAGES.walk = () => {
    const { y, m } = ui;
    const stats = live(() => walkStats(y, m), 'stats');
    const charts = live(() => walkCharts(y, m));
    const list = live(() => walkList(y, m), 'study-list');
    const bar = live(() => {
      const goal = peek(`walk/${y}`)?.goal, done = walkKm(y);
      return goal ? [progress(done, goal, { label: `Mục tiêu jogging năm ${y}` }), h('p', { class: 'muted' }, done >= goal ? `Đã đạt mục tiêu ${km(goal)}.` : `Đã chạy ${km(done)} trên ${km(goal)}, còn ${km(round2(goal - done))}.`)]
        : h('p', { class: 'muted' }, 'Đặt mục tiêu để thấy đã chạy được bao nhiêu phần. Không bắt buộc.');
    }, 'stack');
    return h('div', { class: 'stack' },
      stats,
      h('div', { class: 'study-pair' }, walkForm(y, m, () => { stats.refresh(); bar.refresh(); charts.refresh(); list.refresh(); }),
        h('section', { class: 'card stack' }, h('h2', {}, 'Mục tiêu'), walkGoal(y, bar.refresh), bar)),
      h('div', { class: 'habit-charts' }, charts),
      h('section', { class: 'card stack' }, h('h2', {}, `Đã chạy trong tháng ${m}`), list));
  };
}
