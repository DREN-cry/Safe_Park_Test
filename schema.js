const Database = require('better-sqlite3');
const db = new Database('safepark.db', { readonly: true });

const filas = db.prepare(
  "SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%'"
).all();

console.log(filas.map(f => f.sql + ';').join('\n\n'));