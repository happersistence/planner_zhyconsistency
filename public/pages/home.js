'use strict';
{
  // Trang chủ nói về hôm nay, nên link trong trang mở đúng tháng này

  const panel = (title, sec, ...kids) => h('section', { class: 'home-panel', 'data-sec': sec, style: { '--h': hueOf(sec) } },
    h('header', {}, h('h2', {}, title), h('a', { href: `#/${sec}`, onclick: () => { const t = today(); ui.y = t.y; ui.m = t.m; saveUi(); }, 'aria-label': `Mở ${SECTIONS[sec][0]}` }, 'Mở', icon('right'))), ...kids, art(SECTION_ART[sec][0], 'wm'));
  const line = (label, value, bar) => h('div', { class: 'home-line' }, h('span', {}, label), h('span', { class: 'num muted' }, value), bar);

  const HOME = Object.fromEntries(Custom.all('home').map((x) => [x.id, x.name]));    // tên gốc, dữ liệu chưa tải ở bước này
  PAGES.homeTitle = () => {
    const { y, m, d } = today(), hour = new Date().getHours();
    const hello = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    return h('div', {}, h('p', { class: 'home-date' }, `${dow(y, m, d) ? `Thứ ${dow(y, m, d) + 1}` : 'Chủ nhật'}, ${d}/${m}/${y}`), h('h1', {}, hello));
  };

  PAGES.home = () => {
    const { y, m, d } = today();
    const key = `month/${y}-${m}`;
    const todosNow = () => Todos.of(y, m, d);
    const todos = live(() => (todosNow().length ? h('ul', { class: 'home-list' }, todosNow().map((t) => h('li', {}, h('label', {},
      h('input', { type: 'checkbox', checked: !!t.done, onchange: (e) => Todos.tick({ y, m, d }, t, e.target.checked) }), h('span', {}, t.text || '(trống)')), Todos.badge({ y, m, d }, t), Todos.grip({ y, m, d }, t))))
      : h('p', { class: 'muted' }, 'Hôm nay chưa có việc nào.')));
    const google = Gcal.of(y, m, d).slice().sort((a, b) => (a.at ?? -1) - (b.at ?? -1));
    const field = h('input', { type: 'text', placeholder: 'Thêm việc cho hôm nay', 'aria-label': 'Thêm việc cho hôm nay' });
    const add = h('form', { class: 'home-add', onsubmit: (e) => {
      e.preventDefault();
      const text = field.value.trim(); if (!text) return;
      const days = (get(key).days ??= {});
      ((days[d] ??= {}).todos ??= []).push({ id: uid(), text, done: false });
      save(key); field.value = ''; todos.refresh();
    } }, field, h('button', { class: 'btn', type: 'submit' }, icon('plus'), 'Thêm'));

    const hk = `habit/${y}`;
    const tickKey = `${m}-${d}`;
    const habits = peek(hk)?.habits || [];
    const habitSum = live(() => h('p', { class: 'muted' }, `Tháng này hoàn thành ${habitPct(y, m) ?? 0}%`));

    const limit = expenseLimit(y, m), spent = spentOf(y, m); const pace = Money.pace(y, m), bills = Money.billsOf(y, m).filter((b) => !b.paid && b.gap <= Custom.num('billDays'));
    const goals = peek(`goals/${y}`)?.goals || [];
    const t0 = new Date(y, m - 1, d);
    const events = [y, y + 1].flatMap((yy) => Object.entries(peek(`overview/${yy}`) || {}).map(([k, text]) => { const [mm, dd] = k.split('-').map(Number); return { mm, dd, text, days: Math.round((new Date(yy, mm - 1, dd) - t0) / 864e5) }; }))
      .filter((e) => e.text && e.days >= 0).sort((a, b) => a.days - b.days).slice(0, 5);
    const vision = (peek(`vision/${y}`)?.areas || []).flatMap((a) => a.cells || []).filter((c) => c && (c.text || c.img));
    const quests = peek(`quest/${y}`)?.tiles || [];
    const studyGoal = peek(`study/${y}`)?.goal, studied = studyMin(y, m, d);

    const panels = {
      month: () => panel('Việc hôm nay', 'month', todos, google.length ? h('ul', { class: 'gc-list', 'aria-label': 'Lịch Google hôm nay' }, google.map((e) => h('li', {}, h('button', { type: 'button', style: { '--cal': Gcal.feed(e.feed)?.color }, onclick: () => Gcal.view(e) }, h('small', { class: 'num' }, e.at == null ? 'Cả ngày' : Todos.clock(e.at)), h('span', {}, e.text))))) : null, add),
      habit: () => panel('Thói quen hôm nay', 'habit', habits.length ? [h('ul', { class: 'home-list' }, habits.map((hb) => h('li', {}, h('label', {},
          h('input', { type: 'checkbox', checked: !!peek(hk).log?.[hb.id]?.[tickKey], onchange: (e) => {
            const log = ((get(hk).log ??= {})[hb.id] ??= {});
            if (e.target.checked) log[tickKey] = 1; else delete log[tickKey];
            save(hk); habitSum.refresh();
          } }), h('span', {}, hb.name || '(chưa đặt tên)'))))), habitSum] : h('p', { class: 'muted' }, 'Mở Habit Tracker để thêm thói quen đầu tiên.')),
      study: () => panel('Học hôm nay', 'study', h('strong', { class: 'home-big' }, hours(studied)), studyGoal ? [progress(studied, studyGoal, { label: 'Mục tiêu học hôm nay' }), h('p', { class: 'muted' }, `Mục tiêu ${hours(studyGoal)} mỗi ngày`)] : null,
          h('p', { class: 'muted' }, `Cả tháng: ${hours(studyMin(y, m))}`)),
      diary: () => Diary.homePanel(),
      expense: () => panel('Tiền hôm nay', 'expense', limit == null ? [h('span', { class: 'muted' }, 'Hôm nay đã chi'), h('strong', { class: 'home-big' }, money(pace.todaySpent)), h('p', { class: 'muted' }, `Tháng này đã chi ${money(spent)}. Chọn mức tháng để biết mỗi ngày còn tiêu được bao nhiêu.`), h('div', { class: 'row' }, btn('Đặt hạn mức', () => MoneyPages.limitDialog(y, m), { kind: 'small' }))]
        : [h('span', { class: 'muted' }, 'Còn tiêu được'), h('button', { type: 'button', class: 'm-tapnum', 'aria-label': 'Sửa hoặc xoá hạn mức', onclick: () => MoneyPages.limitDialog(y, m) }, h('strong', { class: 'home-big' }, money(Math.max(0, pace.perDay - pace.todaySpent))), icon('edit')), progress(spent, limit, { label: 'Đã dùng so với hạn mức', over: spent > limit }),
          h('p', { class: spent > limit ? 'home-bad' : 'muted' }, spent > limit ? `Tháng này vượt hạn mức ${money(spent - limit)}` : `Tháng này đã chi ${money(spent)} / ${moneyShort(limit)}`)],
          bills.length ? h('p', { class: 'home-bad' }, `🔔 Sắp phải trả: ${bills.map((b) => b.name).join(', ')}`) : null),
      overview: () => panel('Sắp tới', 'overview', events.length ? h('ul', { class: 'home-events' }, events.map((e) => h('li', {}, h('strong', { class: 'num' }, `${e.dd}/${e.mm}`), h('span', {}, e.text), h('small', { class: 'muted' }, e.days === 0 ? 'hôm nay' : `còn ${e.days} ngày`))))
          : h('p', { class: 'muted' }, 'Ghi sự kiện vào Yearly Overview, chúng sẽ hiện ở đây.')),
      goals: () => panel(`Mục tiêu ${y}`, 'goals', goals.slice(0, 5).map((g) => line(g.title || '(chưa đặt tên)', `${goalPct(g)}%`, progress(goalPct(g), 100, { label: g.title }))),
          goals.length ? null : h('p', { class: 'muted' }, 'Chưa có goal nào cho năm nay.'),
          vision.length ? line('Vision Board', `${vision.filter((c) => c.done).length}/${vision.length}`, progress(vision.filter((c) => c.done).length, vision.length, { label: 'Vision Board' })) : null,
          quests.length ? line('Side Quest', `${quests.filter((q) => q.done).length}/${quests.length}`, progress(quests.filter((q) => q.done).length, quests.length, { label: 'Side Quest' })) : null),
    };
    // Khung liền nhau cùng loại đứng chung một lưới, nên xếp thứ tự nào cũng được
    const fate = Fate.homePanels(), names = Object.fromEntries(Custom.all('home').map((x) => [x.id, x.name])), runs = [];
    for (const { id } of Custom.list('home')) {
      const kind = fate[id] !== undefined ? 'home-fate' : 'home-grid', node = kind === 'home-fate' ? fate[id] : panels[id]?.();
      if (!node) continue;
      if (names[id] && names[id] !== HOME[id]) node.querySelector('h2').textContent = names[id];
      if (runs.at(-1)?.className !== kind) runs.push(h('div', { class: kind }));
      runs.at(-1).append(node);
    }
    const tips = Smart.panel();
    return runs.length ? [tips, runs] : h('p', { class: 'empty' }, 'Bạn đã bỏ hết các khung. Bấm Tuỳ biến để lấy lại.');
  };
}
