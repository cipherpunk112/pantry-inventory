const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { app, Product } = require('../server');

test('pantry CRUD, atomic adjustment condition, validation, and static page', async () => {
  const store = new Map();
  const names = ['create', 'find', 'findById', 'findByIdAndUpdate', 'findByIdAndDelete', 'findOneAndUpdate', 'exists'];
  const originals = Object.fromEntries(names.map(k => [k, Product[k]]));
  Product.create = async body => { const doc = new Product(body); await doc.validate(); const value = doc.toObject(); store.set(String(value._id), value); return value; };
  Product.find = () => ({ sort: async () => [...store.values()] });
  Product.findById = async id => store.get(id) || null;
  Product.findByIdAndUpdate = async (id, update) => { const old = store.get(id); if (!old) return null; const doc = new Product({ ...old, ...update.$set }); await doc.validate(); const value = doc.toObject(); store.set(id, value); return value; };
  Product.findByIdAndDelete = async id => { const old = store.get(id); store.delete(id); return old || null; };
  Product.findOneAndUpdate = async (query, update) => {
    const old = store.get(query._id);
    if (!old || (query.quantity && old.quantity < query.quantity.$gte)) return null;
    const doc = new Product({ ...old, quantity: old.quantity + update.$inc.quantity }); await doc.validate();
    const value = doc.toObject(); store.set(query._id, value); return value;
  };
  Product.exists = async query => store.has(query._id);
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (route, method = 'GET', body) => fetch(base + route, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  try {
    assert.equal((await request('/')).status, 200);
    assert.equal((await request('/api/health').then(r => r.json())).db, false);
    assert.equal((await request('/api/products', 'POST', { name: ' Rice ', category: 'Grains', quantity: 1, minimum: 2, unit: 'kg', owner: 'fake' })).status, 201);
    const rows = await request('/api/products').then(r => r.json());
    assert.equal(rows[0].name, 'Rice'); assert.equal(rows[0].owner, undefined);
    const id = rows[0]._id;
    assert.equal((await request('/api/products/' + id).then(r => r.json())).quantity, 1);
    assert.equal((await request('/api/products/' + id + '/adjust', 'PATCH', { delta: -1 }).then(r => r.json())).quantity, 0);
    assert.equal((await request('/api/products/' + id + '/adjust', 'PATCH', { delta: -1 })).status, 409);
    assert.equal((await request('/api/products/' + id + '/adjust', 'PATCH', { delta: 1 }).then(r => r.json())).quantity, 1);
    assert.equal((await request('/api/products/' + id + '/adjust', 'PATCH', { delta: 2 })).status, 400);
    assert.equal((await request('/api/products/' + id, 'PUT', { minimum: 5 })).status, 200);
    assert.equal((await request('/api/products/' + id, 'PUT', { quantity: -1 })).status, 400);
    assert.equal((await request('/api/products', 'POST', { name: 'Milk', category: 'Wrong', quantity: 1, minimum: 1 })).status, 400);
    assert.equal((await request('/api/products', 'POST', { name: 'Milk', quantity: 1.2, minimum: 1 })).status, 400);
    assert.equal((await request('/api/products/invalid')).status, 400);
    assert.equal((await request('/api/products/' + new mongoose.Types.ObjectId())).status, 404);
    assert.equal((await request('/api/products/' + id, 'DELETE')).status, 204);
    assert.equal((await request('/api/products').then(r => r.json())).length, 0);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const [key, value] of Object.entries(originals)) Product[key] = value;
  }
});
