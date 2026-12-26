const id = params.get('b');
const KEYS = ['action_time','written_real','author_real','about','why','summary','general'];
let drafts;
function form() {
  const b = bookRow(id);
  drafts = drafts || JSON.parse(JSON.stringify({ ru:b.card || {}, ...(b.card_i18n || {}) }));
  const d = drafts[lang] = drafts[lang] || {};
  show(el('h1', { textContent:bookName(byId[id]) + ': ' + label('block') }),
    ...KEYS.flatMap(k => {
      const a = el('textarea', { value:d[k] || '' });
      a.oninput = () => { d[k] = a.value.trim(); };
      return [el('div', { className:'lab', textContent:label(k) + ' (' + lang.toUpperCase() + ')' }), a];
    }),
    row(btn(t('save'), guard(async () => {
      const { ru, ...rest } = drafts;
      await saveBook(id, { card:ru, card_i18n:rest });
      go('pages/book.html?b=' + id);
    }), 'main'), back('pages/book.html?b=' + id, t('cancel'))));
  scrollTo(0, 0);
}
runMine(() => { if (!byId[id]) return go('index.html'); draw = form; form(); });
