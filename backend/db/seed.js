const bcrypt = require('bcrypt');
const { pool } = require('../src/db');
const { todayLocalDate } = require('../src/utils/dates');

const DEMO_EMAIL = 'demo@sweety.local';
const DEMO_PASSWORD = 'Demo1234!';

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function buildDemoReadings() {
  const today = todayLocalDate();
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const readings = [
    { date: today, slot: 'morning', value: 104 },
    { date: today, slot: 'after_breakfast', value: 142 },
    { date: today, slot: 'after_lunch', value: 158 },
    { date: today, slot: 'after_dinner', value: 126 },
  ];

  // A couple of earlier days in the current month, so the month-to-date
  // report has data even when the seed is run early in the month.
  const earlierDays = [`${year}-${month}-01`, `${year}-${month}-02`];

  for (const date of earlierDays) {
    if (date >= today) {
      continue;
    }

    readings.push(
      { date, slot: 'morning', value: 112 },
      { date, slot: 'after_dinner', value: 149 }
    );
  }

  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthMiddle = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  readings.push(
    { date: formatLocalDate(previousMonthStart), slot: 'morning', value: 98 },
    { date: formatLocalDate(previousMonthStart), slot: 'after_lunch', value: 155 },
    { date: formatLocalDate(previousMonthMiddle), slot: 'morning', value: 108 },
    { date: formatLocalDate(previousMonthMiddle), slot: 'after_breakfast', value: 163 },
    { date: formatLocalDate(previousMonthMiddle), slot: 'after_dinner', value: 137 },
    { date: formatLocalDate(previousMonthEnd), slot: 'morning', value: 94 },
    { date: formatLocalDate(previousMonthEnd), slot: 'after_dinner', value: 128 }
  );

  return readings;
}

async function seed() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
       RETURNING id`,
      ['Demo Patient', DEMO_EMAIL, passwordHash]
    );

    const userId = userResult.rows[0].id;
    const readings = buildDemoReadings();

    for (const reading of readings) {
      await client.query(
        `INSERT INTO readings (user_id, reading_date, slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot)
         DO UPDATE SET glucose_value = EXCLUDED.glucose_value, updated_at = NOW()`,
        [userId, reading.date, reading.slot, reading.value]
      );
    }

    await client.query('COMMIT');
    console.log(`Seed complete: ${readings.length} demo readings for ${DEMO_EMAIL}`);
    console.log(`Demo password: ${DEMO_PASSWORD}`);
    console.log(`Today used for the demo: ${addDays(todayLocalDate(), 0)}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seed()
  .catch((error) => {
    console.error('Could not seed the database:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
