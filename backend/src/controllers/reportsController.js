const { query } = require('../db');
const { todayLocalDate, isValidDateString } = require('../utils/dates');

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
END`;

function summarize(readings) {
  if (readings.length === 0) {
    return { highest: null, lowest: null, average: null, count: 0 };
  }

  const values = readings.map((reading) => reading.glucose_value);
  const total = values.reduce((sum, value) => sum + value, 0);

  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((total / values.length) * 10) / 10,
    count: values.length,
  };
}

function selectedDateFrom(req, res) {
  const date = req.query.date || todayLocalDate();

  if (!isValidDateString(date)) {
    res.status(400).json({ error: 'Please enter a valid date.' });
    return null;
  }

  return date;
}

async function getReadingsInRange(userId, startDate, endDate) {
  const result = await query(
    `SELECT glucose_value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2::date AND $3::date`,
    [userId, startDate, endDate]
  );

  return result.rows;
}

async function dailyReport(req, res, next) {
  const date = selectedDateFrom(req, res);

  if (!date) {
    return;
  }

  try {
    const result = await query(
      `SELECT id, reading_date, slot, glucose_value, created_at, updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2::date
       ORDER BY ${SLOT_ORDER}`,
      [req.userId, date]
    );

    return res.json({
      date,
      range: { start: date, end: date },
      summary: summarize(result.rows),
      readings: result.rows,
    });
  } catch (error) {
    return next(error);
  }
}

async function monthToDateReport(req, res, next) {
  const date = selectedDateFrom(req, res);

  if (!date) {
    return;
  }

  try {
    const rangeResult = await query(
      `SELECT date_trunc('month', $1::date)::date::text AS start_date,
              $1::date::text AS end_date`,
      [date]
    );

    const { start_date: startDate, end_date: endDate } = rangeResult.rows[0];
    const readings = await getReadingsInRange(req.userId, startDate, endDate);

    return res.json({
      date,
      range: { start: startDate, end: endDate },
      summary: summarize(readings),
    });
  } catch (error) {
    return next(error);
  }
}

async function monthlyReport(req, res, next) {
  const date = selectedDateFrom(req, res);

  if (!date) {
    return;
  }

  try {
    const rangeResult = await query(
      `SELECT (date_trunc('month', $1::date) - INTERVAL '1 month')::date::text AS start_date,
              (date_trunc('month', $1::date) - INTERVAL '1 day')::date::text AS end_date`,
      [date]
    );

    const { start_date: startDate, end_date: endDate } = rangeResult.rows[0];
    const readings = await getReadingsInRange(req.userId, startDate, endDate);

    return res.json({
      date,
      range: { start: startDate, end: endDate },
      summary: summarize(readings),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { dailyReport, monthToDateReport, monthlyReport };
