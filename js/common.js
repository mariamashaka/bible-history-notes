const app = document.getElementById('app');
const ROOT = location.pathname.includes('/pages/') ? '../' : '';
const params = new URLSearchParams(location.search);
const LANGS = ['sw', 'en', 'ru'];
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
let lang = LANGS.includes(pref('bible-lang')) ? pref('bible-lang') : 'sw';
let extraOn = pref('bible-extra') === '1';

const UI = {
  title:['Vitabu vya Biblia','Books of the Bible','Книги Библии'],
  back:['← Vitabu vyote','← All books','← Все книги'],
  login:['Ingia','Sign in','Войти'], logout:['Toka','Sign out','Выйти'],
  email:['Barua pepe','Email','Почта'], password:['Nenosiri','Password','Пароль'],
  author:['Mwandishi','Author','Автор'], written:['Wakati wa kuandikwa','Date of writing','Время написания'],
  about:['Kitabu kinahusu nini','What the book is about','О чём книга'],
  history:['Historia','Background','Историческая справка'], analysis:['Uchambuzi','Analysis','Анализ'],
  soon:['Bado haijawekwa.','Not added yet.','Ещё не добавлено.'],
  read:['Soma','Read','Читать'], save:['Hifadhi','Save','Сохранить'], cancel:['Ghairi','Cancel','Отмена']
};
const t = k => UI[k][LANGS.indexOf(lang)];

let sections = [], byId = {}, books = {}, notes = [], church = {}, labels = {};
let me = false, trusted = false, signed = false;
let draw = () => {};

function el(tag, props, ...kids) {
  const e = Object.assign(document.createElement(tag), props || {});
  e.append(...kids.filter(k => k != null && k !== false));
  return e;
}
const btn = (text, onclick, cls) => el('button', { type:'button', textContent:text, onclick, className:cls || '' });
const show = (...kids) => { app.replaceChildren(langBar(), ...kids.filter(Boolean)); };
const row = (...kids) => el('div', { className:'row' }, ...kids);
const select = (map, value) => {
  const s = el('select', null, ...Object.entries(map).map(([v,x]) => el('option', { value:v, textContent:x })));
  s.value = value; return s;
};
// любая ошибка сохранения должна быть видна
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { alert('Не сохранилось: ' + e.message); } };
const go = url => { location.href = ROOT + url; };
const pic = (name, cls) => el('img', { src:ROOT + 'img/' + name + '.png', alt:'', className:cls });
const back = (url = 'index.html', text) => btn(text || t('back'), () => go(url));
const label = k => (labels[k] && (labels[k][lang] || labels[k].ru)) || k;
const bookName = b => b[lang] || b.name;
const withExtra = () => trusted && extraOn;

function langBar() {
  return el('nav', { className:'langs' }, ...LANGS.map(l =>
    btn(l.toUpperCase(), () => { lang = l; pref('bible-lang', l); document.documentElement.lang = l; draw(); }, l === lang ? 'on' : '')));
}
function extraSwitch() {
  if (!trusted) return null;
  const box = el('input', { type:'checkbox', checked:extraOn });
  box.onchange = () => { extraOn = box.checked; pref('bible-extra', extraOn ? '1' : '0'); draw(); };
  return el('label', { className:'check' }, box, label('toggle'));
}

const bookRow = id => books[id] || { book_id:id, card:{}, card_i18n:{}, checks:{}, chapters:[], updated_at:null };
const churchRow = id => church[id] || { book_id:id, published:false, data:{} };
async function saveBook(id, change) {
  const next = { ...bookRow(id), ...change, updated_at:new Date().toISOString() };
  await db.saveBook(next);
  books[id] = next;
}

async function start(page) {
  document.documentElement.lang = lang;
  if (!sections.length) {
    sections = await (await fetch(ROOT + 'data/books.json?v=3')).json();
    sections.forEach(s => s.books.forEach(b => { byId[b.id] = b; }));
  }
  signed = !!await db.session();
  if (signed) { me = await db.isMe(); trusted = me || await db.canRead(); }
  church = Object.fromEntries((await db.church()).map(c => [c.book_id, c]));
  if (trusted) labels = Object.fromEntries((await db.labels()).map(l => [l.key, l.value]));
  if (me) books = Object.fromEntries((await db.books()).map(b => [b.book_id, b]));
  if (trusted) notes = await db.notes();
  draw = page;
  draw();
}
const run = page => start(page).catch(e => { app.textContent = 'Ошибка: ' + e.message; });
// страницы только для хозяйки
const runMine = page => run(() => me ? page() : go('index.html'));
// возврат кнопкой «назад» должен показывать свежие данные
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
