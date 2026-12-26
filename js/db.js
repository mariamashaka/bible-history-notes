// Ключ publishable открытый по задумке: доступ к данным закрывают правила в базе.
const client = supabase.createClient(
  'https://oemyyvlzbagllmqkdhat.supabase.co',
  'sb_publishable__shpWgxygHxXwpUVq94zvA_n0J7rmui',
  { auth: { storageKey: 'bible-notes-auth' } });

function ok(r) { if (r.error) throw new Error(r.error.message); return r.data; }

// читаем всё порциями: Supabase отдаёт не больше 1000 строк за раз
async function all(table, key) {
  let rows = [];
  for (;;) {
    const part = ok(await client.from(table).select('*').order(key).range(rows.length, rows.length + 999));
    rows = rows.concat(part);
    if (part.length < 1000) return rows;
  }
}

const db = {
  async session() { return ok(await client.auth.getSession()).session; },
  async signIn(email, password) { ok(await client.auth.signInWithPassword({ email, password })); },
  async signOut() { await client.auth.signOut(); },
  async isMe() { return ok(await client.rpc('bible_is_me')); },
  async canRead() { return ok(await client.rpc('bible_can_read')); },
  async extra(id) { return ok(await client.rpc('bible_extra', { p_book:id })); },
  books() { return all('bible_books', 'book_id'); },
  notes() { return all('bible_notes', 'id'); },
  church() { return all('bible_church', 'book_id'); },
  labels() { return all('bible_labels', 'key'); },
  readers() { return all('bible_readers', 'email'); },
  async saveBook(row) { ok(await client.from('bible_books').upsert(row)); },
  async saveChurch(row) { ok(await client.from('bible_church').upsert(row)); },
  async saveNote(row) { return ok(await client.from('bible_notes').upsert(row).select().single()); },
  async deleteNote(id) { ok(await client.from('bible_notes').delete().eq('id', id)); },
  async addReader(email) { ok(await client.from('bible_readers').upsert({ email })); },
  async removeReader(email) { ok(await client.from('bible_readers').delete().eq('email', email)); }
};
