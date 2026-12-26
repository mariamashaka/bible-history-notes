runMine(() => {
  draw = () => show(row(back()), el('h1', { textContent:'Лента времени' }),
    el('div', { className:'card', textContent:'Её ещё нет: это следующий шаг.' }));
  draw();
});
