const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');

let schemaReady = false;

async function ensureSchema() {
  if (schemaReady) {
    return;
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(schemaSql);
  schemaReady = true;
}

async function resetDatabase() {
  await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
}

async function registerUser(agent, overrides = {}) {
  const data = {
    name: 'Test Patient',
    email: 'patient@example.com',
    password: 'Password123',
    ...overrides,
  };

  const response = await agent.post('/api/auth/register').send(data);
  return { response, data };
}

async function createReading(agent, overrides = {}) {
  const data = {
    reading_date: '2025-06-15',
    slot: 'morning',
    glucose_value: 100,
    ...overrides,
  };

  const response = await agent.post('/api/readings').send(data);
  return { response, data };
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

module.exports = {
  app,
  pool,
  request,
  ensureSchema,
  resetDatabase,
  registerUser,
  createReading,
  addDays,
};
