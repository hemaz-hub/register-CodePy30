'use strict';
const assert = require('assert');
const { answerDoubt, cleanMessages } = require('./lib');

function fakeDb({ allowed = [], admins = [], used = 0 }) {
  const store = { usage: { count: used } , wrote: null };
  const doc = (col, id) => ({
    get: async () => ({ exists: (col === 'allowed' ? allowed : col === 'admins' ? admins : []).includes(id), data: () => store.usage }),
    update: async (d) => { store.usage.count += 1 * (d.count && d.count.__inc || 0); },
    _col: col
  });
  return { store, collection: (c) => ({ doc: (id) => doc(c, id) }),
    runTransaction: async (fn) => fn({ get: async () => ({ exists: used > 0, data: () => store.usage }), set: (_r, d) => { store.wrote = d; } }) };
}
const FV = { serverTimestamp: () => 'TS', increment: (n) => ({ __inc: n }) };
const okClient = (txt) => ({ messages: { create: async (p) => { okClient.last = p; return { content: [{ type: 'text', text: txt }] }; } } });
const req = (email, data) => ({ auth: email ? { uid: 'u1', token: { email } } : null, data });
const base = { FieldValue: FV, model: 'm', dailyLimit: 3 };

(async () => {
  // happy path
  let r = await answerDoubt(req('S@x.com', { messages: [{ role: 'user', content: ' what is a loop? ' }], day: 5 }), { ...base, db: fakeDb({ allowed: ['s@x.com'] }), client: okClient('A loop repeats.') });
  assert.strictEqual(r.reply, 'A loop repeats.');
  assert.strictEqual(okClient.last.messages[0].content, 'what is a loop?');
  assert.ok(okClient.last.system.includes('day 5 of the 30-day course'));
  // not signed in / not approved
  await assert.rejects(answerDoubt(req(null, {}), { ...base, db: fakeDb({}), client: okClient('x') }), (e) => e.code === 'unauthenticated');
  await assert.rejects(answerDoubt(req('z@x.com', { messages: [{ role: 'user', content: 'hi' }] }), { ...base, db: fakeDb({ allowed: ['s@x.com'] }), client: okClient('x') }), (e) => e.code === 'permission-denied');
  // admin may use it
  r = await answerDoubt(req('a@x.com', { messages: [{ role: 'user', content: 'hi' }] }), { ...base, db: fakeDb({ admins: ['a@x.com'] }), client: okClient('hello') });
  assert.strictEqual(r.reply, 'hello');
  // daily limit
  await assert.rejects(answerDoubt(req('s@x.com', { messages: [{ role: 'user', content: 'hi' }] }), { ...base, db: fakeDb({ allowed: ['s@x.com'], used: 3 }), client: okClient('x') }), (e) => e.code === 'resource-exhausted');
  // model failure -> friendly error
  const bad = { messages: { create: async () => { throw new Error('boom'); } } };
  await assert.rejects(answerDoubt(req('s@x.com', { messages: [{ role: 'user', content: 'hi' }] }), { ...base, db: fakeDb({ allowed: ['s@x.com'] }), client: bad }), (e) => e.code === 'unavailable');
  // message cleaning
  assert.deepStrictEqual(cleanMessages([{ role: 'assistant', content: 'hi' }, { role: 'user', content: 'a' }, { role: 'user', content: 'b' }]), [{ role: 'user', content: 'a\n\nb' }]);
  assert.throws(() => cleanMessages([{ role: 'assistant', content: 'only me' }]));
  assert.throws(() => cleanMessages('nope'));
  assert.strictEqual(cleanMessages([{ role: 'user', content: 'x'.repeat(9000) }])[0].content.length, 4000);
  console.log('all function tests passed');
})().catch((e) => { console.error('TEST FAILED', e); process.exit(1); });
