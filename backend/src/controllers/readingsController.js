const { pool, query } = require('../db');
const {
  validateReadingInput,
  duplicateSlotMessage,
} = require('../utils/validation');

const READING_COLUMNS = `id, reading_date, slot, glucose_value, created_at, updated_at`;

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
END`;

function parseReadingId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function listReadings(req, res, next) {
  try {
    const result = await query(
      `SELECT ${READING_COLUMNS}
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC, ${SLOT_ORDER}`,
      [req.userId]
    );

    return res.json({ readings: result.rows });
  } catch (error) {
    return next(error);
  }
}

async function getReading(req, res, next) {
  const readingId = parseReadingId(req.params.id);

  if (!readingId) {
    return res.status(404).json({ error: 'Reading not found.' });
  }

  try {
    const result = await query(
      `SELECT ${READING_COLUMNS}
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [readingId, req.userId]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.json({ reading: result.rows[0] });
  } catch (error) {
    return next(error);
  }
}

async function createReading(req, res, next) {
  const { errors, values } = validateReadingInput(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0] });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Locking the user's row serialises this user's reading writes. Two
    // simultaneous requests cannot both read "3 readings" and then insert.
    const userResult = await client.query(
      'SELECT id FROM users WHERE id = $1 FOR UPDATE',
      [req.userId]
    );

    if (userResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(401).json({ error: 'Your account could not be found.' });
    }

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [req.userId, values.reading_date]
    );

    if (countResult.rows[0].count >= 4) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    const duplicateResult = await client.query(
      `SELECT id
       FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND slot = $3`,
      [req.userId, values.reading_date, values.slot]
    );

    if (duplicateResult.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: duplicateSlotMessage(values.slot) });
    }

    const insertResult = await client.query(
      `INSERT INTO readings (user_id, reading_date, slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [req.userId, values.reading_date, values.slot, values.glucose_value]
    );

    await client.query('COMMIT');
    return res.status(201).json({ reading: insertResult.rows[0] });
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    if (error.code === '23505') {
      return res.status(409).json({ error: duplicateSlotMessage(values.slot) });
    }

    return next(error);
  } finally {
    if (client) {
      client.release();
    }
  }
}

async function updateReading(req, res, next) {
  const readingId = parseReadingId(req.params.id);

  if (!readingId) {
    return res.status(404).json({ error: 'Reading not found.' });
  }

  const { errors, values } = validateReadingInput(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0] });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [req.userId]);

    const existingResult = await client.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [readingId, req.userId]
    );

    if (existingResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Reading not found.' });
    }

    // Exclude this reading from the count. Moving a reading within the same
    // day must not make it count against itself.
    const countResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [req.userId, values.reading_date, readingId]
    );

    if (countResult.rows[0].count >= 4) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    const duplicateResult = await client.query(
      `SELECT id
       FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4`,
      [req.userId, values.reading_date, values.slot, readingId]
    );

    if (duplicateResult.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: duplicateSlotMessage(values.slot) });
    }

    const updateResult = await client.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, glucose_value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_COLUMNS}`,
      [values.reading_date, values.slot, values.glucose_value, readingId, req.userId]
    );

    await client.query('COMMIT');
    return res.json({ reading: updateResult.rows[0] });
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }

    if (error.code === '23505') {
      return res.status(409).json({ error: duplicateSlotMessage(values.slot) });
    }

    return next(error);
  } finally {
    if (client) {
      client.release();
    }
  }
}

async function deleteReading(req, res, next) {
  const readingId = parseReadingId(req.params.id);

  if (!readingId) {
    return res.status(404).json({ error: 'Reading not found.' });
  }

  try {
    const result = await query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listReadings,
  getReading,
  createReading,
  updateReading,
  deleteReading,
};
