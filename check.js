const Database = require('better-sqlite3');
const db = new Database('safepark.db', { readonly: true });

const tablas = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('Tablas:', tablas);

for (const t of tablas) {
  const { c } = db.prepare(`SELECT COUNT(*) AS c FROM "${t.name}"`).get();
  console.log(t.name, '->', c, 'filas');
}
