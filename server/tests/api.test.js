/* API tests against an in-memory MongoDB (mongodb-memory-server downloads a mongod binary on first run). */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');

let mongo;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function register(body) {
  const res = await request(app).post('/api/auth/register').send({ password: 'secret123', ...body });
  expect(res.status).toBe(201);
  return res.body;
}

describe('Canteen Portal API', () => {
  let vendor;
  let student;
  let itemId;

  test('vendor registration creates a canteen', async () => {
    vendor = await register({ name: 'V', email: 'v@x.com', role: 'vendor', canteenName: 'Juice Corner' });
    expect(vendor.canteen.name).toBe('Juice Corner');
    student = await register({ name: 'S', email: 's@x.com', role: 'consumer' });
  });

  test('duplicate email and bad login are rejected', async () => {
    const dup = await request(app).post('/api/auth/register').send({ name: 'X', email: 'S@x.com', password: 'secret123', role: 'consumer' });
    expect(dup.status).toBe(409);
    const login = await request(app).post('/api/auth/login').send({ email: 's@x.com', password: 'nope' });
    expect(login.status).toBe(401);
  });

  test('vendor adds menu items; consumers cannot', async () => {
    const res = await request(app)
      .post('/api/canteens/mine/menu')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({ name: 'Mango Shake', price: 60, category: 'Drinks' });
    expect(res.status).toBe(201);
    itemId = res.body._id;
    const forbidden = await request(app)
      .post('/api/canteens/mine/menu')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ name: 'Hack', price: 1 });
    expect(forbidden.status).toBe(403);
  });

  test('anyone can browse canteens and menus', async () => {
    const list = await request(app).get('/api/canteens');
    expect(list.body).toHaveLength(1);
    const menu = await request(app).get(`/api/canteens/${list.body[0]._id}/menu`);
    expect(menu.body.items[0].name).toBe('Mango Shake');
  });

  test('order total is computed by the server and the vendor moves it through its statuses', async () => {
    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ canteenId: vendor.canteen._id, items: [{ menuItemId: itemId, quantity: 2, price: 1 }] });
    expect(order.status).toBe(201);
    expect(order.body.total).toBe(120);

    const vendorOrders = await request(app).get('/api/orders/mine').set('Authorization', `Bearer ${vendor.token}`);
    expect(vendorOrders.body).toHaveLength(1);

    const bad = await request(app)
      .patch(`/api/orders/${order.body._id}/status`)
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({ status: 'completed' });
    expect(bad.status).toBe(409);

    for (const status of ['accepted', 'ready', 'completed']) {
      const r = await request(app)
        .patch(`/api/orders/${order.body._id}/status`)
        .set('Authorization', `Bearer ${vendor.token}`)
        .send({ status });
      expect(r.body.status).toBe(status);
    }
    const cancel = await request(app).post(`/api/orders/${order.body._id}/cancel`).set('Authorization', `Bearer ${student.token}`);
    expect(cancel.status).toBe(409);
  });

  test('cannot order from a closed canteen', async () => {
    await request(app).patch('/api/canteens/mine').set('Authorization', `Bearer ${vendor.token}`).send({ isOpen: false });
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ canteenId: vendor.canteen._id, items: [{ menuItemId: itemId, quantity: 1 }] });
    expect(res.status).toBe(409);
  });
});
