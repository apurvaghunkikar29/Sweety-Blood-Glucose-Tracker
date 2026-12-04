const {
  app,
  pool,
  request,
  ensureSchema,
  resetDatabase,
  registerUser,
} = require('./helpers');

describe('Authentication', () => {
  beforeAll(ensureSchema);
  beforeEach(resetDatabase);
  afterAll(() => pool.end());

  test('registers a user, hashes the password, and sets an auth cookie', async () => {
    const agent = request.agent(app);
    const { response, data } = await registerUser(agent);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ name: data.name, email: data.email });
    expect(response.body.user.password_hash).toBeUndefined();
    expect(response.headers['set-cookie'][0]).toMatch(/sweety_token=/);

    const storedUser = await pool.query('SELECT password_hash FROM users WHERE email = $1', [data.email]);
    expect(storedUser.rows[0].password_hash).not.toBe(data.password);
    expect(storedUser.rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email registration case-insensitively', async () => {
    const agent = request.agent(app);
    await registerUser(agent);

    const secondResponse = await agent
      .post('/api/auth/register')
      .send({ name: 'Another Patient', email: 'PATIENT@EXAMPLE.COM', password: 'Password123' });

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error).toBe('An account with this email already exists.');
  });

  test('logs in with valid credentials and rejects an incorrect password', async () => {
    const registerAgent = request.agent(app);
    await registerUser(registerAgent);

    const loginAgent = request.agent(app);
    const success = await loginAgent
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'Password123' });

    expect(success.status).toBe(200);
    expect(success.body.user.email).toBe('patient@example.com');
    expect(success.headers['set-cookie'][0]).toMatch(/sweety_token=/);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'patient@example.com', password: 'WrongPassword123' });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error).toBe('Invalid email or password.');
  });

  test('returns 401 for protected routes without a session', async () => {
    const agent = request.agent(app);

    const meResponse = await agent.get('/api/auth/me');
    const readingsResponse = await agent.get('/api/readings');
    const reportsResponse = await agent.get('/api/reports/daily');

    expect(meResponse.status).toBe(401);
    expect(readingsResponse.status).toBe(401);
    expect(reportsResponse.status).toBe(401);
  });

  test('returns the logged-in user and can log out', async () => {
    const agent = request.agent(app);
    await registerUser(agent);

    const meResponse = await agent.get('/api/auth/me');
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.user.email).toBe('patient@example.com');
    expect(meResponse.body.user.password_hash).toBeUndefined();

    const logoutResponse = await agent.post('/api/auth/logout');
    expect(logoutResponse.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  test('validates registration fields', async () => {
    const agent = request.agent(app);

    const invalidEmail = await agent
      .post('/api/auth/register')
      .send({ name: 'Test Patient', email: 'not-an-email', password: 'Password123' });
    expect(invalidEmail.status).toBe(400);
    expect(invalidEmail.body.error).toBe('Please enter a valid email address.');

    const shortPassword = await agent
      .post('/api/auth/register')
      .send({ name: 'Test Patient', email: 'short@example.com', password: 'short' });
    expect(shortPassword.status).toBe(400);
    expect(shortPassword.body.error).toBe('Password must be at least 8 characters.');
  });
});
