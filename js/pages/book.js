const id = params.get('b');
function book(id) {
  const info = byId[id], b = bookRow(id);

  const checks = CHECKS.map(([k, name]) => {
    const box = el('input', { type:'checkbox', checked:!!b.checks[k] });
    box.onchange = guard(async () => {
      try { await saveBook(id, { checks:{ ...bookRow(id).checks, [k]:box.checked } }); }
      finally { draw(); }
    });
    return el('label', { className:'check' }, box, name);
  });

  const chapters = el('details', { open:!!chapters_open[id] },
    el('summary', { textContent:`Главы: прочитано ${b.chapters.length} из ${info.ch}` }),
    el('div', { className:'ch' }, ...Array.from({ length:info.ch }, (_, i) => i + 1).map(n =>
      btn(String(n), guard(async () => {
        const now = new Set(bookRow(id).chapters);
        now.has(n) ? now.delete(n) : now.add(n);
        await saveBook(id, { chapters:[...now].sort((x,y) => x - y), checks:{ ...bookRow(id).checks, text:now.size === info.ch } });
        draw();
      }), b.chapters.includes(n) ? 'on' : ''))));
  chapters.ontoggle = () => { chapters_open[id] = chapters.open; };

  const card = el('div', { className:'card' }, ...FIELDS.flatMap(([k, name]) =>
    b.card[k] ? [el('div', { className:'lab', textContent:name }), el('div', { textContent:b.card[k], style:'white-space:pre-wrap' })] : []));
  if (!card.children.length) card.textContent = 'Карточка пока пустая.';

  const list = notes.filter(n => n.book_id === id)
    .sort((x,y) => x.ref.localeCompare(y.ref, 'ru', { numeric:true }));

  show(
    row(back(),
        el('a', { className:'btn', target:'_blank', rel:'noopener', href:`https://www.bible.com/bible/400/${id}.1`, textContent:'Читать (Синодальный)' })),
    el('h1', { textContent:info.name }),
    card,
    row(btn('Изменить карточку', () => go('pages/card.html?b=' + id)), btn('Лента времени', () => go('pages/timeline.html'))),
    el('h2', { textContent:'Сделано' }), ...checks, chapters,
    el('h2', { textContent:'Записи' }),
    row(btn('+ Добавить запись', () => go('pages/note.html?b=' + id), 'main')),
    ...list.map(n => el('div', { className:'card note ' + n.type },
      el('div', { className:'lab', textContent:`${TYPES[n.type]} · ${LEVELS[n.level]}${n.ref ? ' ' + n.ref : ''}` }),
      el('div', { textContent:n.body }),
      n.source ? el('div', { className:'lab', textContent:'Источник: ' + n.source }) : null,
      row(btn('Изменить', () => go('pages/note.html?b=' + id + '&n=' + n.id)))))
  );
}
const chapters_open = {};

run(() => byId[id] ? book(id) : go('index.html'));
