const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/user');
const Period = require('../models/period');
const Reading = require('../models/reading');

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/electrack_admin_test';

beforeAll(async () => {
  await mongoose.connect(TEST_MONGO_URI);
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.close();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Period.deleteMany({});
  await Reading.deleteMany({});
});

describe('ElecTrack Admin Integration Tests', () => {
  const mockAdmin = {
    name: 'mradminop',
    email: 'mradminop@example.com',
    password: 'adminpassword123',
    houseNumber: 'Admin Office'
  };

  const mockUser = {
    name: 'Normal User',
    email: 'user@example.com',
    password: 'userpassword123',
    houseNumber: 'Unit 4'
  };

  const getTokens = async () => {
    // 1. First registered user automatically becomes admin
    const adminReg = await request(app).post('/api/auth/register').send(mockAdmin);
    const adminToken = adminReg.body.accessToken;

    // 2. Second registered user becomes normal user
    const userReg = await request(app).post('/api/auth/register').send(mockUser);
    if (!userReg.body.user) {
      console.error('REGISTRATION FAILED FOR NORMAL USER:', userReg.status, userReg.body);
    }
    const userToken = userReg.body.accessToken;
    const userId = userReg.body.user?._id;

    return { adminToken, userToken, userId };
  };

  test('Non-admin users should be blocked from administrative routes', async () => {
    const { userToken } = await getTokens();

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  test('Admin users can successfully list all users', async () => {
    const { adminToken } = await getTokens();

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(2); // Admin and Normal User
    expect(res.body[0]).toHaveProperty('periodCount');
  });

  test('Admin users can toggle roles of other users but not themselves', async () => {
    const { adminToken, userId } = await getTokens();

    // 1. Toggle normal user to admin
    const res = await request(app)
      .patch(`/api/admin/users/${userId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send();

    expect(res.statusCode).toBe(200);
    expect(res.body.role).toBe('admin');

    // 2. Admin cannot demote themselves
    const myProfile = await User.findOne({ email: mockAdmin.email });
    const demoteRes = await request(app)
      .patch(`/api/admin/users/${myProfile._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send();

    expect(demoteRes.statusCode).toBe(400);
    expect(demoteRes.body.code).toBe('SELF_DEMOTION_BLOCKED');
  });

  test('Admin users can perform cascade deletion of a user', async () => {
    const { adminToken, userId } = await getTokens();

    // 1. Create a period and a reading for the user
    const period = await Period.create({
      userId,
      label: 'May 2026',
      startDate: new Date('2026-05-01'),
      totalDays: 31,
      subsidyKwh: 108,
      startReading: 12000
    });

    await Reading.create({
      periodId: period._id,
      userId,
      date: new Date('2026-05-05'),
      dayNumber: 5,
      meterReading: 12020,
      totalUsed: 20,
      expectedByDay: 17.41,
      difference: -2.59
    });

    // Verify records exist
    expect(await Period.countDocuments({ userId })).toBe(1);
    expect(await Reading.countDocuments({ userId })).toBe(1);

    // 2. Delete user via admin
    const res = await request(app)
      .delete(`/api/admin/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send();

    expect(res.statusCode).toBe(200);
    
    // Verify records are cascade deleted
    expect(await User.findById(userId)).toBeNull();
    expect(await Period.countDocuments({ userId })).toBe(0);
    expect(await Reading.countDocuments({ userId })).toBe(0);
  });

  test('Admin users can fetch a user period details and list readings, while non-admins are blocked', async () => {
    const { adminToken, userToken, userId } = await getTokens();

    const period = await Period.create({
      userId,
      label: 'May 2026',
      startDate: new Date('2026-05-01'),
      totalDays: 31,
      subsidyKwh: 100,
      startReading: 1000
    });

    await Reading.create({
      periodId: period._id,
      userId,
      date: new Date('2026-05-02'),
      dayNumber: 2,
      meterReading: 1010,
      totalUsed: 10,
      expectedByDay: 6.45,
      difference: -3.55
    });

    // 1. Admin gets period details
    const adminPeriodRes = await request(app)
      .get(`/api/admin/periods/${period._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminPeriodRes.statusCode).toBe(200);
    expect(adminPeriodRes.body.label).toBe('May 2026');
    expect(adminPeriodRes.body.summary).toBeDefined();

    // 2. Admin gets period readings
    const adminReadingsRes = await request(app)
      .get(`/api/admin/periods/${period._id}/readings`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminReadingsRes.statusCode).toBe(200);
    expect(adminReadingsRes.body.length).toBeGreaterThan(0);

    // 3. Non-admin is blocked from period details
    const userPeriodRes = await request(app)
      .get(`/api/admin/periods/${period._id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userPeriodRes.statusCode).toBe(403);

    // 4. Non-admin is blocked from period readings
    const userReadingsRes = await request(app)
      .get(`/api/admin/periods/${period._id}/readings`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userReadingsRes.statusCode).toBe(403);
  });

  test('Admin users can fetch user session logs, while non-admins are blocked', async () => {
    const { adminToken, userToken, userId } = await getTokens();

    // 1. Admin gets user sessions (should have at least 1 session created on registration)
    const adminRes = await request(app)
      .get(`/api/admin/users/${userId}/sessions`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.statusCode).toBe(200);
    expect(adminRes.body.length).toBeGreaterThan(0);
    expect(adminRes.body[0]).toHaveProperty('loginTime');

    // 2. Non-admin is blocked from fetching sessions
    const userRes = await request(app)
      .get(`/api/admin/users/${userId}/sessions`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.statusCode).toBe(403);
  });
});

