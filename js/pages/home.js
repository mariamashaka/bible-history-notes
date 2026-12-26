const CHECK_KEYS = ['text','history','thought','summary','general'];
function status(id) {
  if (!me) return churchRow(id).published ? 'work' : '';
  const b = bookRow(id);
  if (CHECK_KEYS.every(k => b.checks[k])) return 'done';
  return (b.updated_at || notes.some(n => n.book_id === id)) ? 'work' : '';
}

function backup() {
  const blob = new Blob([JSON.stringify({ books:Object.values(books), notes, church:Object.values(church) }, null, 1)], { type:'application/json' });
  const a = el('a', { href:URL.createObjectURL(blob), download:`bible-notes-${new Date().toISOString().slice(0,10)}.json` });
  document.body.append(a); a.click(); a.remove();
}
function pickFile() {
  const f = el('input', { type:'file', accept:'.json,application/json' });
  f.onchange = guard(async () => {
    const data = JSON.parse(await f.files[0].text());
    if (!Array.isArray(data.books) || !Array.isArray(data.notes)) throw new Error('это не файл заметок');
    for (const b of data.books) {
      const old = books[b.book_id];
      // если карточку уже правили в приложении, её поля не затираются
      const card = old && old.updated_at ? { ...b.card, ...old.card } : { ...(old && old.card), ...b.card };
      const next = old ? { ...old, card } : { checks:{}, chapters:[], updated_at:null, ...b };
      await db.saveBook(next);
      books[b.book_id] = next;
    }
    for (const n of data.notes) {
      if (notes.some(x => x.id === n.id)) continue;
      notes.push(await db.saveNote({ updated_at:new Date().toISOString(), ...n }));
    }
    // открытые тексты из копии: только те, которых ещё нет; всегда закрытыми
    for (const c of data.church || []) {
      if (church[c.book_id]) continue;
      const next = { ...c, published:false };
      await db.saveChurch(next);
      church[c.book_id] = next;
    }
    alert('Загружено');
    draw();
  });
  f.click();
}

function home() {
  const last = me && [...Object.values(books).filter(b => b.updated_at).map(b => [b.updated_at, b.book_id]),
                ...notes.map(n => [n.updated_at, n.book_id])]
    .filter(([, id]) => byId[id])
    .sort((a,b) => Date.parse(b[0]) - Date.parse(a[0]))[0];
  const done = me && Object.keys(byId).filter(id => status(id) === 'done').length;
  const legend = me
    ? ['Светлый корешок: не начата.', 'Цветной: в работе.', 'С золотыми полосами: готова.']
    : [];
  show(
    pic('polka', 'hero'),
    el('h1', { textContent:t('title') }),
    me && el('div', { className:'count', textContent:`Книг сделано: ${done} из 66` }),
    me && el('div', { className:'legend' }, ...legend.map(x => el('div', { textContent:x }))),
    last && btn('Ты остановилась на: ' + byId[last[1]].name, () => go('pages/book.html?b=' + last[1]), 'main wide'),
    me && row(btn('Лента времени', () => go('pages/timeline.html')), btn('Обзор', () => go('pages/overview.html')), btn('Люди', () => go('pages/people.html'))),
    ...sections.flatMap((s, i) => [
      el('h2', { textContent:s[lang] || s.section }),
      el('div', { className:'shelf s' + i + (s.books.some(b => status(b.id)) ? ' started' : '') },
        ...s.books.map(b => btn(bookName(b), () => go('pages/book.html?b=' + b.id), 'book ' + status(b.id))))
    ]),
    me && el('h2', { textContent:'Копия' }),
    me && row(btn('Скачать все заметки', backup), btn('Загрузить из файла', pickFile)),
    row(signed ? btn(t('logout'), async () => { await db.signOut(); location.reload(); })
               : btn(t('login'), () => go('pages/login.html')))
  );
}
run(home);
