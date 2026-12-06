const app = document.getElementById('app');
const CHECKS = [['text','Текст прочитан'],['history','Исторические справки'],['thought','Мои мысли и вопросы'],['summary','Конспект'],['general','Общий исторический комментарий']];
const FIELDS = [['action_time','Время действия'],['written_church','Время написания (церковь)'],['written_real','Время написания (наука)'],['author_church','Автор (церковь)'],['author_real','Реальный автор / среда'],['about','О чём книга'],['why','Зачем написали (исторический контекст)'],['summary','Конспект'],['general','Общий исторический комментарий']];
const TYPES = {history:'История и контекст', words:'Слова и реалии', interp:'Трактовки', thought:'Мои мысли и вопросы'};
const LEVELS = {book:'Вся книга', passage:'Отрывок', verse:'Стих'};
let sections = [], byId = {}, books = {}, notes = [];

function el(tag, props, ...kids) {
  const e = Object.assign(document.createElement(tag), props || {});
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
}
const btn = (text, onclick, cls) => el('button', { type:'button', textContent:text, onclick, className:cls || '' });
const show = (...kids) => { app.replaceChildren(...kids.filter(Boolean)); };
const row = (...kids) => el('div', { className:'row' }, ...kids);
const select = (map, value) => {
  const s = el('select', null, ...Object.entries(map).map(([v,t]) => el('option', { value:v, textContent:t })));
  s.value = value; return s;
};
// любая ошибка сохранения должна быть видна
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { alert('Не сохранилось: ' + e.message); } };

const bookRow = id => books[id] || { book_id:id, card:{}, checks:{}, chapters:[], updated_at:null };
function status(id) {
  const b = bookRow(id);
  if (CHECKS.every(([k]) => b.checks[k])) return 'done';
  return (b.updated_at || notes.some(n => n.book_id === id)) ? 'work' : '';
}
async function saveBook(id, change) {
  const next = { ...bookRow(id), ...change, updated_at:new Date().toISOString() };
  await db.saveBook(next);
  books[id] = next;
}
const go = hash => { if (location.hash === hash) draw(); else location.hash = hash; };

function home() {
  const last = [...Object.values(books).filter(b => b.updated_at).map(b => [b.updated_at, b.book_id]),
                ...notes.map(n => [n.updated_at, n.book_id])]
    .sort((a,b) => Date.parse(b[0]) - Date.parse(a[0]))[0];
  const done = Object.keys(byId).filter(id => status(id) === 'done').length;
  show(
    el('h1', { textContent:'Мои заметки по Библии' }),
    el('div', { textContent:`Книг сделано: ${done} из 66. Серые не начаты, синие в работе, зелёные готовы.` }),
    row(last && btn('Ты остановилась на: ' + byId[last[1]].name, () => go('#b/' + last[1]), 'main'),
        btn('Лента времени', () => go('#time')), btn('Обзор', () => go('#over'))),
    ...sections.flatMap(s => [
      el('h2', { textContent:s.section }),
      el('div', { className:'grid' }, ...s.books.map(b => btn(b.name, () => go('#b/' + b.id), 'book ' + status(b.id))))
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

function overview() {
  const text = bookRow('_overview').card.general || 'Пока пусто.';
  show(row(btn('← Все книги', () => go('#'))), el('h1', { textContent:'Обзор' }),
    el('div', { className:'card', textContent:text, style:'white-space:pre-wrap' }));
}

function timeline() {
  show(row(btn('← Все книги', () => go('#'))), el('h1', { textContent:'Лента времени' }),
    el('div', { className:'card', textContent:'Её ещё нет: это следующий шаг. Здесь будут время событий и время написания.' }));
}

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
    row(btn('← Все книги', () => go('#')),
        el('a', { className:'btn', target:'_blank', rel:'noopener', href:`https://www.bible.com/bible/400/${id}.1`, textContent:'Читать (Синодальный)' })),
    el('h1', { textContent:info.name }),
    card,
    row(btn('Изменить карточку', () => editCard(id)), btn('Лента времени', () => go('#time'))),
    el('h2', { textContent:'Сделано' }), ...checks, chapters,
    el('h2', { textContent:'Записи' }),
    row(btn('+ Добавить запись', () => editNote(id), 'main')),
    ...list.map(n => el('div', { className:'card note ' + n.type },
      el('div', { className:'lab', textContent:`${TYPES[n.type]} · ${LEVELS[n.level]}${n.ref ? ' ' + n.ref : ''}` }),
      el('div', { textContent:n.body }),
      n.source ? el('div', { className:'lab', textContent:'Источник: ' + n.source }) : null,
      row(btn('Изменить', () => editNote(id, n)))))
  );
}
const chapters_open = {};

function editCard(id) {
  const b = bookRow(id);
  const inputs = FIELDS.map(([k, name]) => [k, name, el('textarea', { value:b.card[k] || '' })]);
  show(el('h1', { textContent:byId[id].name + ': карточка' }),
    ...inputs.flatMap(([, name, t]) => [el('div', { className:'lab', textContent:name }), t]),
    row(btn('Сохранить', guard(async () => {
      await saveBook(id, { card:Object.fromEntries(inputs.map(([k, , t]) => [k, t.value.trim()])) });
      draw();
    }), 'main'), btn('Отмена', draw)));
  scrollTo(0, 0);
}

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
      notes = notes.filter(x => x.id !== saved.id).concat(saved);
      draw();
    } finally { save.disabled = false; }
  }), 'main');
  show(el('h1', { textContent:byId[id].name + ': запись' }),
    'Тип', type, 'Уровень', level, 'Место (глава:стих)', ref, 'Текст', body, 'Источник', source,
    row(save, btn('Отмена', draw), n && btn('Удалить', guard(async () => {
      if (!confirm('Удалить запись?')) return;
      await db.deleteNote(n.id);
      notes = notes.filter(x => x.id !== n.id);
      draw();
    }))));
  scrollTo(0, 0);
}

function login(message) {
  const email = el('input', { type:'email', placeholder:'Почта', autocomplete:'username' });
  const pass = el('input', { type:'password', placeholder:'Пароль', autocomplete:'current-password' });
  const err = el('div', { className:'err', textContent:message || '' });
  show(el('h1', { textContent:'Мои заметки по Библии' }), email, pass,
    btn('Войти', async () => {
      try { await db.signIn(email.value.trim(), pass.value); await start(); }
      catch (e) { err.textContent = e.message; }
    }, 'main'), err);
}

function draw() {
  const [page, id] = location.hash.slice(1).split('/');
  if (page === 'b' && byId[id]) book(id);
  else if (page === 'time') timeline();
  else if (page === 'over') overview();
  else home();
}

let ready = false;
onhashchange = () => { if (ready) { draw(); scrollTo(0, 0); } };

async function start() {
  if (!sections.length) {
    sections = await (await fetch('data/books.json?v=2')).json();
    sections.forEach(s => s.books.forEach(b => { byId[b.id] = b; }));
  }
  if (!await db.session()) return login();
  if (!await db.isMe()) { await db.signOut(); return login('У этой почты нет доступа к заметкам.'); }
  books = Object.fromEntries((await db.books()).map(b => [b.book_id, b]));
  notes = await db.notes();
  ready = true;
  draw();
}
start().catch(e => { app.textContent = 'Ошибка: ' + e.message; });
