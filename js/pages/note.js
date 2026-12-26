const id = params.get('b');
const TYPES = {history:'История и контекст', words:'Слова и реалии', interp:'Трактовки', thought:'Мои мысли и вопросы'};
const LEVELS = {book:'Вся книга', passage:'Отрывок', verse:'Стих'};
function editNote() {
  const n = notes.find(x => String(x.id) === params.get('n'));
  const type = select(TYPES, n ? n.type : 'history'), level = select(LEVELS, n ? n.level : 'book');
  const ref = el('input', { value:n ? n.ref : '', placeholder:'например 1:1–5' });
  const body = el('textarea', { value:n ? n.body : '', style:'min-height:220px' });
  const source = el('input', { value:n ? n.source : '' });
  const done = () => go('pages/book.html?b=' + id);
  const save = btn('Сохранить', guard(async () => {
    if (!body.value.trim()) return alert('Текст пустой');
    save.disabled = true;
    try {
      await db.saveNote({ ...(n ? { id:n.id } : {}), book_id:id, type:type.value, level:level.value,
        ref:ref.value.trim(), body:body.value.trim(), source:source.value.trim(), updated_at:new Date().toISOString() });
      done();
    } finally { save.disabled = false; }
  }), 'main');
  show(el('h1', { textContent:byId[id].name + ': запись' }),
    'Тип', type, 'Уровень', level, 'Место (глава:стих)', ref, 'Текст', body, 'Источник', source,
    row(save, back('pages/book.html?b=' + id, 'Отмена'), n && btn('Удалить', guard(async () => {
      if (!confirm('Удалить запись?')) return;
      await db.deleteNote(n.id);
      done();
    }))));
}
runMine(() => { if (!byId[id]) return go('index.html'); editNote(); });
