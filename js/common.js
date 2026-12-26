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


const ROOT = location.pathname.includes('/pages/') ? '../' : '';
const params = new URLSearchParams(location.search);
const go = url => { location.href = ROOT + url; };
const pic = (name, cls) => el('img', { src:ROOT + 'img/' + name + '.png', alt:'', className:cls });
const back = (url = 'index.html', text = '← Все книги') => btn(text, () => go(url));
let draw = () => {};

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

let page;
async function start(fn) {
  if (fn) page = fn;
  if (!sections.length) {
    sections = await (await fetch(ROOT + 'data/books.json?v=2')).json();
    sections.forEach(s => s.books.forEach(b => { byId[b.id] = b; }));
  }
  if (!await db.session()) return login();
  if (!await db.isMe()) { await db.signOut(); return login('У этой почты нет доступа к заметкам.'); }
  books = Object.fromEntries((await db.books()).map(b => [b.book_id, b]));
  notes = await db.notes();
  draw = page;
  draw();
}
const run = fn => start(fn).catch(e => { app.textContent = 'Ошибка: ' + e.message; });
// возврат кнопкой «назад» должен показывать свежие данные
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
