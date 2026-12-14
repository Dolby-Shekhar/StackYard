// End-to-end checks. Start the API against a throwaway database, then: npm run test:e2e
import assert from 'node:assert/strict';

const API = process.env.API_URL ?? 'http://localhost:5000/api';
const call = async (method, path, token, body) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Cookie: token }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json(), cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
};
const signUp = async (role) => {
  const email = `${role}-${Math.random().toString(36).slice(2)}@example.com`;
  await call('POST', '/auth/register', null, { firstName: 'Test', lastName: 'User', email, password: 'Str0ng!Passw0rd', role });
  const { data, cookie } = await call('POST', '/auth/login', null, { email, password: 'Str0ng!Passw0rd' });
  assert.ok(cookie, JSON.stringify(data));
  return cookie;
};

const vendor = await signUp('vendor');
const [a, b] = [await signUp('buyer'), await signUp('buyer')];
const created = await call('POST', '/marketplace/products', vendor, { name: 'Last unit', description: 'Test item', category: 'Software', price: 100, inventory: 1 });
const productId = created.data.product._id;
const address = { street: '1 Test Road', city: 'Pune', postalCode: '411001', country: 'India' };

for (const token of [a, b]) await call('POST', '/marketplace/cart', token, { productId, quantity: 1 });
assert.equal((await call('POST', '/marketplace/checkout', a, {})).status, 400);
const results = await Promise.all([a, b].map((token) => call('POST', '/marketplace/checkout', token, { address })));
assert.deepEqual(results.map((r) => r.status).sort(), [201, 400], JSON.stringify(results));
console.log('ok - only one buyer gets the last unit');

const winner = results[0].status === 201 ? a : b;
const order = results.find((r) => r.status === 201).data.order;
const review = { productId, rating: 5, comment: 'Works well' };
assert.equal((await call('POST', '/marketplace/reviews', winner, review)).status, 403);
for (const status of ['shipped', 'delivered']) {
  assert.equal((await call('PATCH', `/marketplace/sales/${order._id}`, vendor, { status })).status, 200);
}
assert.equal((await call('POST', '/marketplace/reviews', winner, review)).status, 201);
assert.equal((await call('POST', '/marketplace/reviews', winner, review)).status, 409);
console.log('ok - reviews need a delivered order, once each');

await call('PATCH', `/marketplace/products/${productId}`, vendor, { inventory: 1 });
await call('POST', '/marketplace/cart', a, { productId, quantity: 1 });
const second = (await call('POST', '/marketplace/checkout', a, { address })).data.order;
await call('PATCH', `/marketplace/sales/${second._id}`, vendor, { status: 'cancelled' });
assert.equal((await call('GET', `/marketplace/products/${productId}`)).data.product.inventory, 1);
console.log('ok - cancelling restores stock');
