const {
  app,
  pool,
  request,
  ensureSchema,
  resetDatabase,
  registerUser,
  createReading,
} = require('./helpers');

async function addReading(agent, readingDate, slot, glucoseValue) {
  const { response } = await createReading(agent, {
    reading_date: readingDate,
    slot,
    glucose_value: glucoseValue,
  });

  expect(response.status).toBe(201);
}

describe('Reports', () => {
  let agent;

  beforeAll(ensureSchema);

  beforeEach(async () => {
    await resetDatabase();
    agent = request.agent(app);
    await registerUser(agent);
  });

  afterAll(() => pool.end());

  test('calculates the daily report with highest, lowest, average, count, and readings', async () => {
    await addReading(agent, '2025-06-15', 'morning', 90);
    await addReading(agent, '2025-06-15', 'after_breakfast', 120);
    await addReading(agent, '2025-06-15', 'after_lunch', 150);

    const response = await agent.get('/api/reports/daily?date=2025-06-15');

    expect(response.status).toBe(200);
    expect(response.body.range).toEqual({ start: '2025-06-15', end: '2025-06-15' });
    expect(response.body.summary).toEqual({ highest: 150, lowest: 90, average: 120, count: 3 });
    expect(response.body.readings).toHaveLength(3);
    expect(response.body.readings[0].slot).toBe('morning');
  });

  test('rounds the average to one decimal place', async () => {
    await addReading(agent, '2025-06-15', 'morning', 100);
    await addReading(agent, '2025-06-15', 'after_breakfast', 101);
    await addReading(agent, '2025-06-15', 'after_lunch', 101);

    const response = await agent.get('/api/reports/daily?date=2025-06-15');

    expect(response.body.summary.average).toBe(100.7);
  });

  test('calculates month-to-date from the first day of the selected month', async () => {
    await addReading(agent, '2025-02-28', 'morning', 80);
    await addReading(agent, '2025-03-01', 'morning', 100);
    await addReading(agent, '2025-03-14', 'after_lunch', 140);
    await addReading(agent, '2025-03-15', 'morning', 120);
    await addReading(agent, '2025-04-01', 'morning', 200);

    const response = await agent.get('/api/reports/month-to-date?date=2025-03-15');

    expect(response.status).toBe(200);
    expect(response.body.range).toEqual({ start: '2025-03-01', end: '2025-03-15' });
    expect(response.body.summary).toEqual({ highest: 140, lowest: 100, average: 120, count: 3 });
  });

  test('calculates the monthly report for the complete previous calendar month', async () => {
    await addReading(agent, '2025-02-01', 'morning', 90);
    await addReading(agent, '2025-02-28', 'after_dinner', 110);
    await addReading(agent, '2025-03-01', 'morning', 130);

    const response = await agent.get('/api/reports/monthly?date=2025-03-15');

    expect(response.status).toBe(200);
    expect(response.body.range).toEqual({ start: '2025-02-01', end: '2025-02-28' });
    expect(response.body.summary).toEqual({ highest: 110, lowest: 90, average: 100, count: 2 });
  });

  test('handles a previous-month report across a year boundary', async () => {
    await addReading(agent, '2025-12-01', 'morning', 100);
    await addReading(agent, '2025-12-31', 'after_lunch', 160);
    await addReading(agent, '2026-01-01', 'morning', 200);

    const response = await agent.get('/api/reports/monthly?date=2026-01-15');

    expect(response.status).toBe(200);
    expect(response.body.range).toEqual({ start: '2025-12-01', end: '2025-12-31' });
    expect(response.body.summary).toEqual({ highest: 160, lowest: 100, average: 130, count: 2 });
  });

  test('includes 29 February in a leap-year previous month', async () => {
    await addReading(agent, '2024-02-28', 'morning', 115);
    await addReading(agent, '2024-02-29', 'after_dinner', 125);

    const response = await agent.get('/api/reports/monthly?date=2024-03-15');

    expect(response.status).toBe(200);
    expect(response.body.range).toEqual({ start: '2024-02-01', end: '2024-02-29' });
    expect(response.body.summary).toEqual({ highest: 125, lowest: 115, average: 120, count: 2 });
  });

  test('returns an empty summary when there are no readings', async () => {
    const daily = await agent.get('/api/reports/daily?date=2025-06-15');
    const monthly = await agent.get('/api/reports/monthly?date=2025-06-15');

    expect(daily.status).toBe(200);
    expect(daily.body.summary).toEqual({ highest: null, lowest: null, average: null, count: 0 });
    expect(daily.body.readings).toEqual([]);

    expect(monthly.status).toBe(200);
    expect(monthly.body.summary).toEqual({ highest: null, lowest: null, average: null, count: 0 });
    expect(monthly.body.range).toEqual({ start: '2025-05-01', end: '2025-05-31' });
  });

  test('rejects an invalid report date', async () => {
    const response = await agent.get('/api/reports/daily?date=not-a-date');
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Please enter a valid date.');
  });
});
