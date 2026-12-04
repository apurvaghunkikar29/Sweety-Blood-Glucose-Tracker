const {
  app,
  pool,
  request,
  ensureSchema,
  resetDatabase,
  registerUser,
  createReading,
  addDays,
} = require('./helpers');
const { todayLocalDate } = require('../src/utils/dates');

const DATE = '2025-06-15';
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

describe('Reading validation and CRUD', () => {
  let agent;

  beforeAll(ensureSchema);

  beforeEach(async () => {
    await resetDatabase();
    agent = request.agent(app);
    await registerUser(agent);
  });

  test('creates a valid reading', async () => {
    const { response } = await createReading(agent, {
      reading_date: DATE,
      slot: 'after_lunch',
      glucose_value: 135,
    });

    expect(response.status).toBe(201);
    expect(response.body.reading).toMatchObject({
      reading_date: DATE,
      slot: 'after_lunch',
      glucose_value: 135,
    });
    expect(typeof response.body.reading.id).toBe('number');
  });

  test('rejects a missing glucose value', async () => {
    const response = await agent.post('/api/readings').send({
      reading_date: DATE,
      slot: 'morning',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Please enter a glucose value.');
  });

  test.each([
    [39, 'Value must be between 40 and 600 mg/dl.'],
    [601, 'Value must be between 40 and 600 mg/dl.'],
    [100.5, 'Value must be between 40 and 600 mg/dl.'],
    ['abc', 'Value must be between 40 and 600 mg/dl.'],
    ['', 'Please enter a glucose value.'],
  ])('rejects invalid glucose value %p', async (glucoseValue, expectedError) => {
    const response = await agent.post('/api/readings').send({
      reading_date: DATE,
      slot: 'morning',
      glucose_value: glucoseValue,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe(expectedError);
  });

  test('rejects a future date', async () => {
    const response = await agent.post('/api/readings').send({
      reading_date: addDays(todayLocalDate(), 1),
      slot: 'morning',
      glucose_value: 100,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Date cannot be in the future.');
  });

  test('rejects an invalid slot and an invalid date', async () => {
    const invalidSlot = await agent.post('/api/readings').send({
      reading_date: DATE,
      slot: 'night',
      glucose_value: 100,
    });
    expect(invalidSlot.status).toBe(400);
    expect(invalidSlot.body.error).toBe('Please select a valid time slot.');

    const invalidDate = await agent.post('/api/readings').send({
      reading_date: '2025-02-30',
      slot: 'morning',
      glucose_value: 100,
    });
    expect(invalidDate.status).toBe(400);
    expect(invalidDate.body.error).toBe('Please enter a valid date.');
  });

  test('rejects a duplicate slot for the same date', async () => {
    await createReading(agent, { reading_date: DATE, slot: 'after_lunch', glucose_value: 120 });

    const response = await agent.post('/api/readings').send({
      reading_date: DATE,
      slot: 'after_lunch',
      glucose_value: 150,
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('rejects a fifth reading for the same day', async () => {
    for (const [index, slot] of SLOTS.entries()) {
      const { response } = await createReading(agent, {
        reading_date: DATE,
        slot,
        glucose_value: 100 + index,
      });
      expect(response.status).toBe(201);
    }

    const fifth = await agent.post('/api/readings').send({
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 180,
    });

    expect(fifth.status).toBe(409);
    expect(fifth.body.error).toBe('You can add only 4 readings per day.');
  });

  test('lists and fetches only the user readings', async () => {
    await createReading(agent, { reading_date: DATE, slot: 'morning', glucose_value: 100 });
    await createReading(agent, { reading_date: DATE, slot: 'after_dinner', glucose_value: 140 });

    const listResponse = await agent.get('/api/readings');
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.readings).toHaveLength(2);

    const readingId = listResponse.body.readings[0].id;
    const getResponse = await agent.get(`/api/readings/${readingId}`);
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.reading.id).toBe(readingId);
  });

  test('updates a reading and does not count the reading against itself', async () => {
    for (const [index, slot] of SLOTS.entries()) {
      await createReading(agent, {
        reading_date: DATE,
        slot,
        glucose_value: 100 + index,
      });
    }

    const listResponse = await agent.get('/api/readings');
    const morning = listResponse.body.readings.find((reading) => reading.slot === 'morning');

    const response = await agent
      .put(`/api/readings/${morning.id}`)
      .send({ reading_date: DATE, slot: 'morning', glucose_value: 110 });

    expect(response.status).toBe(200);
    expect(response.body.reading.glucose_value).toBe(110);
  });

  test('rejects an invalid update and a duplicate slot update', async () => {
    const first = await createReading(agent, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 100,
    });
    const second = await createReading(agent, {
      reading_date: DATE,
      slot: 'after_lunch',
      glucose_value: 130,
    });

    const invalidUpdate = await agent
      .put(`/api/readings/${first.response.body.reading.id}`)
      .send({ reading_date: DATE, slot: 'morning', glucose_value: 601 });
    expect(invalidUpdate.status).toBe(400);
    expect(invalidUpdate.body.error).toBe('Value must be between 40 and 600 mg/dl.');

    const duplicateUpdate = await agent
      .put(`/api/readings/${second.response.body.reading.id}`)
      .send({ reading_date: DATE, slot: 'morning', glucose_value: 130 });
    expect(duplicateUpdate.status).toBe(409);
    expect(duplicateUpdate.body.error).toBe('You already have a Morning (fasting) reading for this date.');
  });

  test('rejects moving a reading to a day that already has four readings', async () => {
    const fullDate = '2025-06-16';

    for (const [index, slot] of SLOTS.entries()) {
      await createReading(agent, {
        reading_date: fullDate,
        slot,
        glucose_value: 100 + index,
      });
    }

    const other = await createReading(agent, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 90,
    });

    const response = await agent
      .put(`/api/readings/${other.response.body.reading.id}`)
      .send({ reading_date: fullDate, slot: 'morning', glucose_value: 90 });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('You can add only 4 readings per day.');
  });

  test('rejects a future date on update', async () => {
    const created = await createReading(agent, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 100,
    });

    const response = await agent
      .put(`/api/readings/${created.response.body.reading.id}`)
      .send({ reading_date: addDays(todayLocalDate(), 1), slot: 'morning', glucose_value: 100 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Date cannot be in the future.');
  });

  test('deletes a reading', async () => {
    const created = await createReading(agent, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 100,
    });
    const readingId = created.response.body.reading.id;

    const deleteResponse = await agent.delete(`/api/readings/${readingId}`);
    expect(deleteResponse.status).toBe(204);

    const getResponse = await agent.get(`/api/readings/${readingId}`);
    expect(getResponse.status).toBe(404);
  });
});

describe('User isolation', () => {
  let agentA;
  let agentB;

  beforeAll(ensureSchema);

  beforeEach(async () => {
    await resetDatabase();

    agentA = request.agent(app);
    agentB = request.agent(app);
    await registerUser(agentA, { email: 'patient-a@example.com' });
    await registerUser(agentB, { email: 'patient-b@example.com' });
  });

  test("prevents one user from reading, editing, or deleting another user's reading", async () => {
    const created = await createReading(agentA, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 100,
    });
    const readingId = created.response.body.reading.id;

    const readResponse = await agentB.get(`/api/readings/${readingId}`);
    const updateResponse = await agentB
      .put(`/api/readings/${readingId}`)
      .send({ reading_date: DATE, slot: 'morning', glucose_value: 200 });
    const deleteResponse = await agentB.delete(`/api/readings/${readingId}`);

    expect(readResponse.status).toBe(404);
    expect(updateResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);

    const ownerGet = await agentA.get(`/api/readings/${readingId}`);
    expect(ownerGet.status).toBe(200);
    expect(ownerGet.body.reading.glucose_value).toBe(100);
  });

  test("lists and reports only the authenticated user's readings", async () => {
    await createReading(agentA, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 100,
    });
    await createReading(agentB, {
      reading_date: DATE,
      slot: 'morning',
      glucose_value: 200,
    });

    const listA = await agentA.get('/api/readings');
    const reportA = await agentA.get(`/api/reports/daily?date=${DATE}`);

    expect(listA.body.readings).toHaveLength(1);
    expect(listA.body.readings[0].glucose_value).toBe(100);
    expect(reportA.body.summary).toEqual({ highest: 100, lowest: 100, average: 100, count: 1 });
  });
});

afterAll(() => pool.end());
