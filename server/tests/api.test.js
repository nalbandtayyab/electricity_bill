const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user');
const Period = require('../models/period');
const Reading = require('../models/reading');

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/electrack_test';

beforeAll(async () => {
  // Connect to the test database
  await mongoose.connect(TEST_MONGO_URI);
});

afterAll(async () => {
  // Drop database and close connection
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(async () => {
  // Clear collections before each test to ensure test isolation
  await User.deleteMany({});
  await Period.deleteMany({});
  await Reading.deleteMany({});
});

describe('ElecTrack Integration Tests', () => {
  const mockUser = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'password123',
    houseNumber: '108-A'
  };

  test('POST /api/auth/register should create a new user and return accessToken', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(mockUser);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body.user.name).toBe(mockUser.name);
    expect(res.body.user.email).toBe(mockUser.email);
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  test('POST /api/auth/login should authenticate user and set cookie', async () => {
    // Register first
    await request(app).post('/api/auth/register').send(mockUser);

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: mockUser.email,
        password: mockUser.password
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.headers['set-cookie'][0]).toContain('refreshToken');
  });

  test('Protected routes should block requests without authorization header', async () => {
    const res = await request(app).get('/api/periods');
    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe('TOKEN_MISSING');
  });

  test('Full Period and Reading lifecycle', async () => {
    // 1. Register & Login
    const regRes = await request(app).post('/api/auth/register').send(mockUser);
    const token = regRes.body.accessToken;

    // 2. Create Period
    const periodData = {
      label: 'May 2026',
      startDate: '2026-05-01',
      totalDays: 31,
      subsidyKwh: 108,
      startReading: 12500.0
    };

    const periodRes = await request(app)
      .post('/api/periods')
      .set('Authorization', `Bearer ${token}`)
      .send(periodData);

    expect(periodRes.statusCode).toBe(201);
    expect(periodRes.body.label).toBe('May 2026');
    expect(periodRes.body.dailyAvg).toBe(Number((108 / 31).toFixed(4)));

    const periodId = periodRes.body._id;

    // 3. Post Reading (Day 15)
    const readingData = {
      date: '2026-05-15',
      meterReading: 12550.0 // totalUsed = 50.0
    };

    const readingRes = await request(app)
      .post(`/api/periods/${periodId}/readings`)
      .set('Authorization', `Bearer ${token}`)
      .send(readingData);

    expect(readingRes.statusCode).toBe(201);
    expect(readingRes.body.reading.dayNumber).toBe(15);
    expect(readingRes.body.reading.totalUsed).toBe(50.0);
    
    // expectedByDay = 15 * (108/31) = 52.258
    // difference = expectedByDay - totalUsed = 52.258 - 50 = +2.258 (positive -> under budget)
    expect(readingRes.body.reading.difference).toBeCloseTo(2.258, 2);

    // currentDailyRate = 50 / 15 = 3.333
    // projectedTotal = 50 + (16 * 3.333) = 103.33
    // Since projectedTotal (103.33) <= subsidyKwh (108) and difference >= 0, status is ON_TRACK
    expect(readingRes.body.summary.status).toBe('ON_TRACK');

    // 4. Get Readings (should return 31 days with gap estimates)
    const listRes = await request(app)
      .get(`/api/periods/${periodId}/readings`)
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.statusCode).toBe(200);
    expect(listRes.body).toHaveLength(31);
    
    // Day 15 should be a real reading
    expect(listRes.body[14].isEstimated).toBe(false);
    expect(listRes.body[14].meterReading).toBe(12550.0);
    
    // Day 16 should be estimated (gap days = 1, based on Day 15 reading of 12550.0)
    expect(listRes.body[15].isEstimated).toBe(true);
    expect(listRes.body[15].meterReading).toBeCloseTo(12550.0 + 3.4839, 2);
  });
});
