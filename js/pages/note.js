const id = params.get('b');
function editNote(id, n) {
  const type = select(TYPES, n ? n.type : 'history'), level = select(LEVELS, n ? n.level : 'book');
  const ref = el('input', { value:n ? n.ref : '', placeholder:'например 1:1–5' });
  const body = el('textarea', { value:n ? n.body : '', style:'min-height:220px' });
  const source = el('input', { value:n ? n.source : '' });
  const save = btn('Сохранить', guard(async () => {
    if (!body.value.trim()) return alert('Текст пустой');
    save.disabled = true;
    try {
      const saved = await db.saveNote({ ...(n ? { id:n.id } : {}), book_id:id, type:type.value, level:level.value,
        ref:ref.value.trim(), body:body.value.trim(), source:source.value.trim(), updated_at:new Date().toISOString() });
      go('pages/book.html?b=' + id);
    } finally { save.disabled = false; }
  }), 'main');
  show(el('h1', { textContent:byId[id].name + ': запись' }),
    'Тип', type, 'Уровень', level, 'Место (глава:стих)', ref, 'Текст', body, 'Источник', source,
    row(save, back('pages/book.html?b=' + id, 'Отмена'), n && btn('Удалить', guard(async () => {
      if (!confirm('Удалить запись?')) return;
      await db.deleteNote(n.id);
      go('pages/book.html?b=' + id);
    }))));
  scrollTo(0, 0);
}

run(() => byId[id] ? editNote(id, notes.find(x => String(x.id) === params.get('n'))) : go('index.html'));
