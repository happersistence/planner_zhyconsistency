'use strict';
/* Year in Review, Yearly Goals, Financial Goals */
{
  /* ---------- Year in Review ---------- */
  const REVIEW = [
    ['highlights', "Past Year's Highlights", 'Những khoảnh khắc, thành quả, chuyến đi, người đã gặp đáng nhớ nhất trong năm'],
    ['takeaways', 'Takeaways', 'Năm qua dạy mình điều gì? Điều gì nên giữ, điều gì nên bỏ?'],
    ['reflection', 'Reflection', 'Mình đã thay đổi thế nào? Muốn nhắn gì cho bản thân năm tới?'],
  ];
  PAGES.review = () => {
    const key = `review/${ui.y}`;
    const doc = get(key, () => ({ highlights: '', takeaways: '', reflection: '' }));
    return h('div', { class: 'review-grid' }, REVIEW.map(([id, title, placeholder]) => h('section', { class: `review-${id}` },
      h('h2', {}, title),
      autoText(doc[id], (v) => { doc[id] = v; save(key); }, { label: title, placeholder, class: 'auto review-paper' }))));
  };

  /* ---------- Yearly Goals ---------- */
  // Sửa thanh tại chỗ thay vì tạo lại, để có chuyển động khi tick
  const setBar = (bar, p) => {
    bar.firstChild.style.width = `${clamp(p, 0, 100)}%`;
    bar.setAttribute('aria-valuenow', clamp(p, 0, 100));
    bar.setAttribute('aria-valuetext', `${p}%`);
  };
  const enterTo = (fn) => (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); fn(e.target); } };
  function dueText(due) {
    const [y, m, d] = (due || '').split('-').map(Number);
    if (!d) return '';
    const t = today();
    const n = Math.round((new Date(y, m - 1, d) - new Date(t.y, t.m - 1, t.d)) / 864e5);
    return n === 0 ? 'Hạn hôm nay' : n > 0 ? `Còn ${n} ngày` : `Quá hạn ${-n} ngày`;
  }

  function goalCard(key, doc, g, onprogress) {
    g.steps ??= [];
    const bar = progress(0, 100, { label: `Tiến độ: ${g.title || 'goal'}` });
    const percent = h('strong', { class: 'goals-pct num' });
    const status = h('span', { class: 'goals-status' });
    const update = () => {
      const p = goalPct(g), done = p >= 100;
      setBar(bar, p);
      percent.textContent = `${p}%`;
      card.classList.toggle('done', done);
      const due = dueText(g.due);
      status.classList.toggle('late', !done && due.startsWith('Quá'));
      status.replaceChildren(...(done ? [icon('check'), 'Đã hoàn thành'] : [due]));
      manual.hidden = g.steps.length > 0;
    };
    const changed = () => { save(key); update(); onprogress(); };

    const range = h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Phần trăm hoàn thành', value: g.manual || 0, oninput: () => { g.manual = Number(range.value); changed(); } });
    const manual = h('div', { class: 'goals-manual' }, range, h('small', { class: 'muted' }, 'Kéo để tự đặt %, hoặc thêm các bước bên dưới để tính tự động.'));

    const steps = live(() => g.steps.length > 0 && h('ul', { class: 'goals-steps' }, g.steps.map((s) => {
      const li = h('li', { class: s.done ? 'done' : '' },
        h('input', { type: 'checkbox', checked: !!s.done, 'aria-label': `Xong bước: ${s.text}`, onchange: (e) => { s.done = e.target.checked; li.classList.toggle('done', s.done); changed(); } }),
        autoText(s.text, (v) => { s.text = v; save(key); }, { label: 'Nội dung bước', placeholder: 'Bước chưa có tên', class: 'auto plain', onkeydown: enterTo(() => stepField.focus()) }),
        iconBtn('trash', 'Xoá bước', () => removeWithUndo(key, () => { g.steps = g.steps.filter((x) => x !== s); }, 'Đã xoá bước')));
      return li;
    })));
    const stepField = h('input', { type: 'text', placeholder: 'Thêm bước nhỏ', 'aria-label': 'Thêm bước nhỏ', autocomplete: 'off' });
    const addStep = h('form', { class: 'goals-addstep', onsubmit: (e) => {
      e.preventDefault();
      const text = stepField.value.trim();
      if (text) {
        g.steps.push({ id: uid(), text, done: false });
        stepField.value = '';
        steps.refresh(); growAll(steps); changed();
      }
      stepField.focus();
    } }, stepField, h('button', { type: 'submit', class: 'ibtn', 'aria-label': 'Thêm bước', title: 'Thêm bước' }, icon('plus')));

    const card = h('article', { class: 'card goals-card' },
      h('header', {},
        autoText(g.title, (v) => { g.title = v; bar.setAttribute('aria-label', `Tiến độ: ${v || 'goal'}`); save(key); }, { label: 'Tên goal', placeholder: 'Tên goal', class: 'auto plain goals-title', onkeydown: enterTo((el) => el.blur()) }),
        iconBtn('trash', 'Xoá goal', () => removeWithUndo(key, () => { doc.goals = doc.goals.filter((x) => x !== g); }, 'Đã xoá goal'))),
      h('div', { class: 'goals-progress' }, bar, percent),
      manual, steps, addStep,
      autoText(g.note, (v) => { g.note = v; save(key); }, { label: 'Ghi chú', placeholder: 'Ghi chú: vì sao muốn làm, cần chuẩn bị gì', class: 'auto plain goals-note' }),
      h('footer', {}, h('label', {}, 'Hạn', h('input', { type: 'date', value: g.due || '', oninput: (e) => { g.due = e.target.value; save(key); update(); } })), status));
    update();
    return card;
  }

  PAGES.goals = () => {
    const key = `goals/${ui.y}`;
    const doc = get(key, () => ({ goals: [] }));
    doc.goals ??= [];

    const bar = progress(0, 100, { label: 'Tiến độ trung bình cả năm' });
    const percent = h('strong', { class: 'goals-pct num' });
    const count = h('span', { class: 'muted' });
    const overall = h('div', { class: 'goals-overall' }, h('span', { class: 'goals-overall-label' }, 'Trung bình cả năm'), count, h('div', { class: 'goals-progress' }, bar, percent));
    const update = () => {
      const all = doc.goals.map(goalPct);
      const avg = all.length ? Math.round(sum(all) / all.length) : 0;
      overall.hidden = !all.length;
      setBar(bar, avg);
      percent.textContent = `${avg}%`;
      count.textContent = `${all.filter((p) => p >= 100).length}/${all.length} goal đã xong`;
    };

    const list = live(() => (doc.goals.length
      ? h('div', { class: 'goals-grid' }, doc.goals.map((g) => goalCard(key, doc, g, update)))
      : h('div', { class: 'empty' }, h('h2', {}, `Năm ${ui.y} muốn đạt được điều gì?`), h('p', {}, 'Viết goal đầu tiên ở ô phía trên, rồi chia thành vài bước nhỏ để tick dần.'))));
    const field = h('input', { type: 'text', placeholder: 'Goal mới, ví dụ: Thi IELTS 7.0', 'aria-label': 'Tên goal mới', autocomplete: 'off' });
    const form = h('form', { class: 'goals-add', onsubmit: (e) => {
      e.preventDefault();
      const title = field.value.trim();
      if (title) {
        doc.goals.push({ id: uid(), title, note: '', due: '', steps: [], manual: 0 });
        save(key);
        field.value = '';
        list.refresh(); growAll(list); update();
      }
      field.focus();
    } }, field, h('button', { type: 'submit', class: 'btn primary' }, icon('plus'), 'Thêm goal'));
    update();
    return h('div', { class: 'stack goals-page' }, form, overall, list);
  };

  /* ---------- Financial Goals ---------- */
  const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
  const FUNDS = [
    { id: 'income', title: 'Income Goal', now: 'Đã kiếm được', hint: 'Cộng thu nhập các tháng từ Sổ thu chi',
      auto: (y) => sum(MONTHS.map((m) => incomeOf(y, m))), empty: 'Ghi các khoản thu chưa có trong Sổ thu chi.' },
    { id: 'savings', title: 'Savings Goal', now: 'Đã để dành', hint: 'Cộng tiền để dành các tháng từ Sổ thu chi', neg: true,
      auto: (y) => sum(MONTHS.map((m) => savedOf(y, m))), empty: 'Ghi các khoản để dành chưa có trong Sổ thu chi.' },
    { id: 'emergency', title: 'Emergency Fund Goal', now: 'Đang có trong quỹ', neg: true,
      empty: 'Quỹ đã có sẵn từ trước thì ghi một khoản cho số dư đầu năm.' },
  ];

  function fundCard(key, doc, F) {
    const f = (doc[F.id] ??= { target: null, auto: !!F.auto, entries: [] });
    f.entries ??= [];
    const y = ui.y;
    const autoSum = F.auto ? F.auto(y) : 0;
    const total = () => sum(f.entries.map((e) => e.amount)) + (F.auto && f.auto ? autoSum : 0);

    const status = live(() => {
      const now = total(), target = f.target;
      const reached = target > 0 && now >= target;
      const p = pct(now, target);
      return h('div', { class: 'finance-status' },
        h('span', { class: 'muted' }, F.now), h('strong', { class: 'finance-now num' }, money(now)),
        target > 0
          ? [h('div', { class: 'goals-progress' }, progress(now, target, { label: F.title }), h('strong', { class: 'goals-pct num' }, `${reached ? p : clamp(p, 0, 99)}%`)),
            h('p', { class: reached ? 'finance-reached' : 'muted' }, reached ? [icon('check'), now > target ? `Đã đạt, dư ${money(now - target)}` : 'Đã đạt mục tiêu'] : `Còn ${money(target - now)} nữa`)]
          : h('p', { class: 'finance-notarget' }, 'Chưa có mục tiêu. Nhập số tiền ở trên để xem tiến độ.'));
    });

    const autoLine = live(() => f.auto && h('p', { class: 'finance-autosum' }, h('span', { class: 'muted' }, 'Từ Sổ thu chi'), h('span', { class: 'num' }, money(autoSum))));
    const auto = F.auto && h('div', { class: 'finance-auto' },
      h('label', {}, h('input', { type: 'checkbox', checked: !!f.auto, onchange: (e) => { f.auto = e.target.checked; save(key); autoLine.refresh(); status.refresh(); } }), F.hint), autoLine);

    const t = today();
    const firstDate = t.y === y ? iso(t.y, t.m, t.d) : iso(y, 1, 1);
    let date = firstDate;
    // Vẽ lại form sau mỗi lần thêm: moneyInput nhớ số cũ, xoá chữ trong ô là chưa đủ
    const form = live(() => {
      let typed = '';
      const amount = moneyInput(null, () => {}, { neg: F.neg, label: F.neg ? 'Số tiền, số âm là rút ra' : 'Số tiền', placeholder: 'Số tiền', oninput: () => { typed = amount.value; } });
      const day = h('input', { type: 'date', 'aria-label': 'Ngày', value: date });
      const note = h('input', { type: 'text', placeholder: 'Ghi chú', 'aria-label': 'Ghi chú', autocomplete: 'off' });
      return h('form', { class: 'finance-add', onsubmit: (e) => {
        e.preventDefault();
        const n = parseMoney(amount.value, F.neg);
        if (!n) {   // gõ sai thì moneyInput đã báo rồi
          if (!typed.trim() || n === 0) toast('Nhập số tiền trước nhé, ví dụ 500k.');
          typed = ''; amount.focus();
          return;
        }
        date = day.value || firstDate;
        f.entries.push({ id: uid(), date, amount: n, note: note.value.trim() });
        save(key);
        form.refresh(); list.refresh(); status.refresh();
        form.querySelector('.money').focus();
      } }, day, amount, note, h('button', { type: 'submit', class: 'btn' }, icon('plus'), 'Thêm'),
      F.neg && h('small', { class: 'muted' }, 'Rút tiền ra thì gõ số âm, ví dụ -500k.'));
    });

    const list = live(() => {
      if (!f.entries.length) return h('p', { class: 'muted finance-none' }, F.empty);
      const rows = f.entries.map((e, i) => [e, i]).sort(([a, i], [b, j]) => (b.date || '').localeCompare(a.date || '') || j - i);
      return h('ul', { class: 'finance-list', 'data-scroll': `finance-${F.id}`, tabindex: 0, 'aria-label': `Các khoản của ${F.title}` }, rows.map(([e]) => h('li', {},
        h('span', { class: 'finance-what' }, h('span', { class: 'muted num' }, (e.date || '').split('-').reverse().join('/')), h('span', {}, e.note || (e.amount < 0 ? 'Rút ra' : ''))),
        h('strong', { class: `num${e.amount < 0 ? ' finance-out' : ''}` }, money(e.amount)),
        iconBtn('trash', 'Xoá khoản này', () => removeWithUndo(key, () => { f.entries = f.entries.filter((x) => x !== e); }, 'Đã xoá khoản tiền')))));
    });

    return h('section', { class: 'card finance-card' }, h('h2', {}, F.title),
      h('label', { class: 'finance-target' }, 'Mục tiêu năm', moneyInput(f.target, (n) => { f.target = n || null; save(key); status.refresh(); }, { label: `Mục tiêu ${F.title}`, placeholder: 'Ví dụ 100tr' })),
      status, auto, form, list);
  }

  PAGES.finance = () => {
    const key = `finance/${ui.y}`;
    const doc = get(key);
    return h('div', { class: 'stack' }, h('div', { class: 'finance-grid' }, FUNDS.map((F) => fundCard(key, doc, F))), MoneyPages.pots());
  };
}
