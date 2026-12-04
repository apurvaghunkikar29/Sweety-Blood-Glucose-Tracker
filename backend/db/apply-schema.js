const fs = require('fs');
const path = require('path');
const { pool } = require('../src/db');

async function applySchema() {
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schemaSql);
  console.log('Database schema applied successfully.');
}

applySchema()
  .catch((error) => {
    console.error('Could not apply the database schema:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
