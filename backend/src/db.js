const { Pool, types } = require('pg');
const { databaseUrl } = require('./config');

// Keep PostgreSQL DATE values as "YYYY-MM-DD" strings.
// The default pg parser turns them into JavaScript Dates, which can shift the
// calendar date when the value is converted to JSON.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({ connectionString: databaseUrl });

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

function query(text, params) {
  return pool.query(text, params);
}

module.exports = { pool, query };
