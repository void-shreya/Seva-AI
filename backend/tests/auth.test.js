import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createInMemoryDb } from './helpers/mockDb.js';

describe('SEVA AI Authentication, Profile & Scheme APIs', () => {
  let app;
  let db;

  beforeEach(() => {
    db = createInMemoryDb();
    app = createApp({ db });
  });

  it('returns service health metadata on GET /api and GET /api/health', async () => {
    const rootRes = await request(app).get('/api');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.success).toBe(true);
    expect(rootRes.body.data.endpoints).toContain('/api/chat');

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('seva-ai-backend');
  });

  it('registers a new citizen, hashes password, and issues a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      preferredLanguage: 'en',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('aarav@example.com');
    expect(res.body.data.user.password_hash).toBeUndefined();
    expect(db._stores.users[0].password_hash).not.toBe('Password123');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    const dup = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Duplicate',
      email: 'AARAV@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  it('rejects weak passwords or mismatched confirmation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test User',
      email: 'weak@example.com',
      password: 'abc',
      confirmPassword: 'xyz',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in valid users and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Priya Verma',
      email: 'priya@example.com',
      password: 'SecurePass9',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'SecurePass9',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.data.token).toBeTruthy();
  });

  it('protects /api/auth/me and /api/users/profile from unauthenticated or tampered tokens', async () => {
    const noAuth = await request(app).get('/api/auth/me');
    expect(noAuth.status).toBe(401);

    const badToken = await request(app)
      .get('/api/users/profile')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);
  });

  it('isolates profile updates strictly to the JWT authenticated user', async () => {
    const reg1 = await request(app).post('/api/auth/register').send({
      fullName: 'User One',
      email: 'one@example.com',
      password: 'Password123',
    });
    const reg2 = await request(app).post('/api/auth/register').send({
      fullName: 'User Two',
      email: 'two@example.com',
      password: 'Password123',
    });

    const token1 = reg1.body.data.token;
    const user2Id = reg2.body.data.user.id;

    // Attempt to pass another user's userId in payload (should be ignored)
    const updateRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token1}`)
      .send({
        userId: user2Id,
        state: 'Madhya Pradesh',
        district: 'Bhopal',
        annualFamilyIncome: 220000,
        isStudent: true,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.email).toBe('one@example.com');
    expect(updateRes.body.data.profile.state).toBe('Madhya Pradesh');

    // Verify User Two's profile was untouched
    const user2Profile = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${reg2.body.data.token}`);
    expect(user2Profile.body.data.profile.state).toBeNull();
  });

  it('lists and searches government schemes', async () => {
    const res = await request(app).get('/api/schemes/search?state=Madhya%20Pradesh');
    expect(res.status).toBe(200);
    expect(res.body.data.schemes.length).toBe(1);
    expect(res.body.data.schemes[0].slug).toBe('mp-post-matric-scholarship-obc');
  });
});
