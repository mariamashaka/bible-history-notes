// открытый текст: то, что видят все
const id = params.get('b');
const KEYS = ['author','written','about','history','analysis'];
let drafts;
function form() {
  const c = churchRow(id);
  drafts = drafts || { data:JSON.parse(JSON.stringify(c.data)), published:c.published };
  const d = drafts.data[lang] = drafts.data[lang] || {};
  const pub = el('input', { type:'checkbox', checked:drafts.published });
  pub.onchange = () => { drafts.published = pub.checked; };
  show(el('h1', { textContent:bookName(byId[id]) + ': открытый текст' }),
    el('div', { className:'legend', textContent:'Это увидят все. Язык полей меняется кнопками SW, EN, RU сверху.' }),
    ...KEYS.flatMap(k => {
      const a = el('textarea', { value:d[k] || '' });
      a.oninput = () => { d[k] = a.value; };
      return [el('div', { className:'lab', textContent:t(k) + ' (' + lang.toUpperCase() + ')' }), a];
    }),
    el('label', { className:'check' }, pub, 'Открыть всем (все три языка)'),
    row(btn(t('save'), guard(async () => {
      await db.saveChurch({ book_id:id, data:drafts.data, published:drafts.published, updated_at:new Date().toISOString() });
      go('pages/book.html?b=' + id);
    }), 'main'), back('pages/book.html?b=' + id, t('cancel'))));
}
runMine(() => { if (!byId[id]) return go('index.html'); draw = form; form(); });
