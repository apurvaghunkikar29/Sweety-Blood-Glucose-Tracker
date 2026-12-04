const app = require('./app');
const { port } = require('./config');
const { pool } = require('./db');

async function startServer() {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    console.error('Could not connect to PostgreSQL:', error.message);
    process.exit(1);
  }

  const server = app.listen(port, () => {
    console.log(`Sweety API running at http://localhost:${port}`);
  });

  function shutdown() {
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
