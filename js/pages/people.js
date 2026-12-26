let list = [];
function people() {
  const email = el('input', { type:'email', placeholder:'Почта человека' });
  show(row(back()), el('h1', { textContent:'Люди' }),
    el('div', { className:'card' },
      el('div', { textContent:'Они видят дополнительный слой и ничего не меняют. Твои мысли и вопросы они не видят.' }),
      el('div', { className:'lab', textContent:'Сначала создай человеку вход: supabase.com → med-learn → Authentication → Users → Add user. Потом добавь его почту сюда.' })),
    email,
    row(btn('Добавить', guard(async () => {
      const v = email.value.trim().toLowerCase();
      if (!v.includes('@')) return alert('Проверь почту');
      await db.addReader(v); list = await db.readers(); draw();
    }), 'main')),
    ...list.map(r => el('div', { className:'card' }, el('div', { textContent:r.email }),
      row(btn('Убрать', guard(async () => {
        if (!confirm('Убрать доступ: ' + r.email + '?')) return;
        await db.removeReader(r.email); list = await db.readers(); draw();
      }))))));
}
runMine(async () => { list = await db.readers(); draw = people; people(); });
