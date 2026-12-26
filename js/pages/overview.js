runMine(() => {
  draw = () => show(row(back()), el('h1', { textContent:'Обзор' }),
    el('div', { className:'card text', textContent:bookRow('_overview').card.general || 'Пока пусто.' }));
  draw();
});
