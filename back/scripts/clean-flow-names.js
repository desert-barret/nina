/**
 * One-time script: removes [xxx] patterns from all flow names in the DB.
 * Run from the backend directory:  node scripts/clean-flow-names.js
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST,
    port:     Number(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [rows] = await conn.execute("SELECT id, name FROM flows");
  const toUpdate = rows.filter(r => /\[.*?\]/.test(r.name));

  if (!toUpdate.length) {
    console.log('No flows with [brackets] found. Nothing to do.');
    await conn.end();
    return;
  }

  console.log(`Cleaning ${toUpdate.length} flow(s):\n`);
  for (const row of toUpdate) {
    const cleaned = row.name.replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim();
    await conn.execute('UPDATE flows SET name = ? WHERE id = ?', [cleaned, row.id]);
    console.log(`  [${row.id}] "${row.name}"  →  "${cleaned}"`);
  }

  await conn.end();
  console.log('\nDone.');
}

main().catch(err => { console.error(err.message); process.exit(1); });
