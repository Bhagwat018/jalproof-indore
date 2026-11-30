import 'dotenv/config';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:4000';

// 1x1 PNG base64 for testing AI frame verification
const TINY_FRAME =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function runTests() {
  console.log('Starting JalProof Indore E2E Test Suite...\n');

  // 1. Health Check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200, 'Health check should return 200');
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'ok');
  console.log('PASS [1/8] GET /api/health');

  // 2. Indore Wards
  const wardsRes = await fetch(`${BASE_URL}/api/wards`);
  assert.equal(wardsRes.status, 200);
  const wardsJson = await wardsRes.json();
  assert.ok(Array.isArray(wardsJson.wards) && wardsJson.wards.length >= 10);
  console.log('PASS [2/8] GET /api/wards');

  // 3. Signup & Duplicate Signup
  const uniqueName = `E2E Citizen ${Date.now()}`;
  const form = new FormData();
  form.append('name', uniqueName);
  form.append('password', 'test1234');
  form.append('indore_ward', 'IMC-W54');

  const signupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: 'POST',
    body: form,
  });
  assert.equal(signupRes.status, 201, 'Signup should return 201');
  const signupJson = await signupRes.json();
  assert.ok(signupJson.token, 'Signup should return JWT token');
  const token = signupJson.token as string;

  const dupSignupRes = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: 'POST',
    body: form,
  });
  assert.equal(dupSignupRes.status, 409, 'Duplicate signup should return 409');
  console.log('PASS [3/8] POST /api/auth/signup & duplicate check');

  // 4. Login & Auth Me
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: uniqueName, password: 'test1234' }),
  });
  assert.equal(loginRes.status, 200, 'Login should return 200');

  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200, 'GET /api/auth/me should return 200');
  console.log('PASS [4/8] POST /api/auth/login & GET /api/auth/me');

  // 5. AI Frame Verification (gemini-3.8-flash)
  const testHash = `e2e_hash_${Date.now()}_${'a'.repeat(32)}`;
  const aiRes = await fetch(`${BASE_URL}/api/ai/verify-frames`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      sha256Hash: testHash,
      frames: [TINY_FRAME, TINY_FRAME, TINY_FRAME, TINY_FRAME],
    }),
  });
  const aiJson = await aiRes.json();
  assert.equal(aiRes.status, 200, `AI verify should return 200, got ${aiRes.status}: ${JSON.stringify(aiJson)}`);
  assert.equal(typeof aiJson.verification.isValid, 'boolean');
  assert.equal(typeof aiJson.verification.actionName, 'string');
  assert.equal(typeof aiJson.verification.litresSaved, 'number');
  assert.equal(typeof aiJson.verification.points, 'number');
  assert.equal(typeof aiJson.verification.reason, 'string');
  console.log(`PASS [5/8] POST /api/ai/verify-frames (isValid=${aiJson.verification.isValid})`);

  // 6. Leaderboard Endpoints
  const indoreRes = await fetch(`${BASE_URL}/api/leaderboard/indore`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(indoreRes.status, 200);
  const indoreJson = await indoreRes.json();
  assert.ok(Array.isArray(indoreJson.leaderboard));
  assert.ok(indoreJson.myRank && typeof indoreJson.myRank.rank === 'number');
  console.log('PASS [6/8] GET /api/leaderboard/indore');

  const myWardRes = await fetch(`${BASE_URL}/api/leaderboard/my-ward`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(myWardRes.status, 200);

  const battleRes = await fetch(`${BASE_URL}/api/leaderboard/wards-battle`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(battleRes.status, 200);
  console.log('PASS [7/8] GET /api/leaderboard/my-ward & /wards-battle');

  // 7. Activity Feed
  const feedRes = await fetch(`${BASE_URL}/api/feed/activity`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(feedRes.status, 200);
  const feedJson = await feedRes.json();
  assert.ok(Array.isArray(feedJson.feed));
  console.log('PASS [8/8] GET /api/feed/activity');

  console.log('\nALL 8 E2E TEST SCENARIOS PASSED!');
}

runTests().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
