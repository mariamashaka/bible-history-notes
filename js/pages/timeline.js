function timeline() {
  show(row(back()), el('h1', { textContent:'Лента времени' }),
    el('div', { className:'card', textContent:'Её ещё нет: это следующий шаг. Здесь будут время событий и время написания.' }));
}

run(timeline);
