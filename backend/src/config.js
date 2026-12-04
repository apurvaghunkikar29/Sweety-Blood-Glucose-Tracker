const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const isTest = process.env.NODE_ENV === 'test';
const databaseUrl = isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    isTest
      ? 'TEST_DATABASE_URL is missing. Add it to backend/.env before running tests.'
      : 'DATABASE_URL is missing. Add it to backend/.env before starting the server.'
  );
}

if (isTest) {
  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, '');

  if (!databaseName.toLowerCase().includes('test')) {
    throw new Error('Refusing to run tests: TEST_DATABASE_URL must point to a database whose name contains "test".');
  }
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long.');
}

const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

module.exports = {
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT) || 4000,
  databaseUrl,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl,
};
