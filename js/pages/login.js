let message = '';
function login() {
  const email = el('input', { type:'email', placeholder:t('email'), autocomplete:'username' });
  const pass = el('input', { type:'password', placeholder:t('password'), autocomplete:'current-password' });
  show(row(back()), el('h1', { textContent:t('login') }), email, pass,
    btn(t('login'), async () => {
      try { await db.signIn(email.value.trim(), pass.value); go('index.html'); }
      catch (e) { message = e.message; draw(); }
    }, 'main'), el('div', { className:'err', textContent:message }));
}
run(login);
