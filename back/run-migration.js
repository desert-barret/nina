const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const file = process.argv[2] || '001';
const sqlFile = path.join(__dirname, `src/database/migrations/${file}_*.sql`);

const files = require('glob').sync(sqlFile.replace('*', '*'));
const actualFile = files[0] || path.join(__dirname, `src/database/migrations/${file}.sql`);

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });

  const sql = fs.readFileSync(actualFile, 'utf8');
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    try {
      await conn.execute(stmt);
      console.log('OK:', stmt.substring(0, 60).replace(/\n/g, ' '));
    } catch (err) {
      const ignorable = ['ER_DUP_FIELDNAME', 'ER_DUP_KEYNAME', 'ER_FK_DUP_NAME', 'ER_TABLE_EXISTS_ERROR'];
      if (ignorable.includes(err.code)) {
        console.log('SKIP (already applied):', stmt.substring(0, 60).replace(/\n/g, ' '));
      } else {
        console.error('ERROR:', err.message, '\nSQL:', stmt.substring(0, 100));
      }
    }
  }

  await conn.end();
  console.log('\nMigration done.');
}

run().catch(console.error);
