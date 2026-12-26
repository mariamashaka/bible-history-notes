function overview() {
  const text = bookRow('_overview').card.general || 'Пока пусто.';
  show(row(back()), el('h1', { textContent:'Обзор' }),
    el('div', { className:'card', textContent:text, style:'white-space:pre-wrap' }));
}

run(overview);
