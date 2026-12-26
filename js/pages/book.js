const id = params.get('b');
const CHECKS = [['text','Текст прочитан'],['history','Исторические справки'],['thought','Мои мысли и вопросы'],['summary','Конспект'],['general','Общий комментарий']];
const TYPES = {history:'История и контекст', words:'Слова и реалии', interp:'Трактовки', thought:'Мои мысли и вопросы'};
const LEVELS = {book:'Вся книга', passage:'Отрывок', verse:'Стих'};
const YV = { sw:164, en:111, ru:400 };
const FIELDS = ['action_time','written_real','author_real','about','why','summary','general'];
let extra = null, chaptersOpen = false;

const field = (name, text) => text ? [el('div', { className:'lab', textContent:name }), el('div', { textContent:text, className:'text' })] : [];

function openCard() {
  const c = churchRow(id), d = c.data[lang] || {};
  const card = el('div', { className:'card' }, ...['author','written','about','history','analysis'].flatMap(k => field(t(k), d[k])));
  if (!card.children.length) card.textContent = t('soon');
  return card;
}
function extraBlock() {
  if (!withExtra() || (!me && !extra)) return null;
  const all = me ? { ru:bookRow(id).card, ...bookRow(id).card_i18n } : extra;
  const d = all[lang] || {};
  const card = el('div', { className:'card extra' }, ...FIELDS.flatMap(k => field(label(k), d[k])));
  if (!card.children.length) card.textContent = t('soon');
  const list = notes.filter(n => n.book_id === id && n.type !== 'thought')
    .sort((x,y) => x.ref.localeCompare(y.ref, 'ru', { numeric:true }));
  return el('section', null, el('h2', { textContent:label('block') }), card, ...(me ? [] : list.map(noteCard)));
}
function noteCard(n) {
  return el('div', { className:'card note ' + n.type },
    el('div', { className:'lab', textContent:`${TYPES[n.type]} · ${LEVELS[n.level]}${n.ref ? ' ' + n.ref : ''}` }),
    el('div', { textContent:n.body }),
    n.source ? el('div', { className:'lab', textContent:'Источник: ' + n.source }) : null,
    me ? row(btn('Изменить', () => go('pages/note.html?b=' + id + '&n=' + n.id))) : null);
}
function mine() {
  if (!me) return [];
  const b = bookRow(id), info = byId[id];
  const checks = CHECKS.map(([k, name]) => {
    const box = el('input', { type:'checkbox', checked:!!b.checks[k] });
    box.onchange = guard(async () => {
      try { await saveBook(id, { checks:{ ...bookRow(id).checks, [k]:box.checked } }); }
      finally { draw(); }
    });
    return el('label', { className:'check' }, box, name);
  });
  const chapters = el('details', { open:chaptersOpen },
    el('summary', { textContent:`Главы: прочитано ${b.chapters.length} из ${info.ch}` }),
    el('div', { className:'ch' }, ...Array.from({ length:info.ch }, (_, i) => i + 1).map(n =>
      btn(String(n), guard(async () => {
        const now = new Set(bookRow(id).chapters);
        now.has(n) ? now.delete(n) : now.add(n);
        await saveBook(id, { chapters:[...now].sort((x,y) => x - y), checks:{ ...bookRow(id).checks, text:now.size === info.ch } });
        draw();
      }), b.chapters.includes(n) ? 'on' : ''))));
  chapters.ontoggle = () => { chaptersOpen = chapters.open; };
  // при выключенном переключателе личное и научное не показывается: можно давать смотреть с экрана
  const list = extraOn ? notes.filter(n => n.book_id === id).sort((x,y) => x.ref.localeCompare(y.ref, 'ru', { numeric:true })) : [];
  return [
    row(btn('Изменить открытый текст', () => go('pages/church.html?b=' + id)),
        extraOn && btn('Изменить карточку', () => go('pages/card.html?b=' + id))),
    el('h2', { textContent:'Сделано' }), ...checks, chapters,
    extraOn && el('h2', { textContent:'Записи' }),
    extraOn && row(btn('+ Добавить запись', () => go('pages/note.html?b=' + id), 'main')),
    ...list.map(noteCard)
  ];
}
function book() {
  const info = byId[id];
  const link = el('a', { className:'btn', target:'_blank', rel:'noopener',
    href:`https://www.bible.com/bible/${YV[lang]}/${id}.1`, textContent:t('read') });
  show(
    row(back(), link),
    el('h1', { textContent:bookName(info) }),
    me && el('div', { className:'legend', textContent:churchRow(id).published ? 'Открытый текст виден всем.' : 'Открытый текст пока виден только тебе.' }),
    openCard(),
    extraSwitch(),
    extraBlock(),
    ...mine()
  );
}
run(async () => {
  if (!byId[id]) return go('index.html');
  if (trusted && !me) extra = await db.extra(id);
  draw = book; book();
});
