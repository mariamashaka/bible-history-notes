function home() {
  const last = [...Object.values(books).filter(b => b.updated_at).map(b => [b.updated_at, b.book_id]),
                ...notes.map(n => [n.updated_at, n.book_id])]
    .sort((a,b) => Date.parse(b[0]) - Date.parse(a[0]))[0];
  const done = Object.keys(byId).filter(id => status(id) === 'done').length;
  show(
    pic('polka', 'hero'),
    el('h1', { textContent:'Мои заметки по Библии' }),
    el('div', { className:'count', textContent:`Книг сделано: ${done} из 66` }),
    el('div', { className:'legend' }, ...['Светлый корешок: не начата.', 'Цветной: в работе.', 'С золотыми полосами: готова.'].map(x => el('div', { textContent:x }))),
    last && btn('Ты остановилась на: ' + byId[last[1]].name, () => go('pages/book.html?b=' + last[1]), 'main wide'),
    row(btn('Лента времени', () => go('pages/timeline.html')), btn('Обзор', () => go('pages/overview.html'))),
    ...sections.flatMap((s, i) => [
      el('h2', { textContent:s.section }),
      el('div', { className:'shelf s' + i + (s.books.some(b => status(b.id)) ? ' started' : '') }, ...s.books.map(b => btn(b.name, () => go('pages/book.html?b=' + b.id), 'book ' + status(b.id))))
    ]),
    el('h2', { textContent:'Копия' }),
    row(btn('Скачать все заметки', backup), btn('Загрузить из файла', pickFile), btn('Выйти', async () => { await db.signOut(); location.reload(); }))
  );
}

function backup() {
  const blob = new Blob([JSON.stringify({ books:Object.values(books), notes }, null, 1)], { type:'application/json' });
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
    alert('Загружено');
    draw();
  });
  f.click();
}

run(home);
