const id = params.get('b');
function editCard(id) {
  const b = bookRow(id);
  const inputs = FIELDS.map(([k, name]) => [k, name, el('textarea', { value:b.card[k] || '' })]);
  show(el('h1', { textContent:byId[id].name + ': карточка' }),
    ...inputs.flatMap(([, name, t]) => [el('div', { className:'lab', textContent:name }), t]),
    row(btn('Сохранить', guard(async () => {
      await saveBook(id, { card:Object.fromEntries(inputs.map(([k, , t]) => [k, t.value.trim()])) });
      go('pages/book.html?b=' + id);
    }), 'main'), back('pages/book.html?b=' + id, 'Отмена')));
  scrollTo(0, 0);
}

run(() => byId[id] ? editCard(id) : go('index.html'));
