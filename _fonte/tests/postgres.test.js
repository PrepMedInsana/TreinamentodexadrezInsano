import test from 'node:test'
import assert from 'node:assert/strict'
import { database } from './postgres.mjs'
test('PostgreSQL · RLS, escritas concorrentes, exclusão e isolamento entre contas', async (t) => {
  const { db, add, rpc, as } = await database()
  t.after(() => db.close())
  const a = crypto.randomUUID(),
    b = crypto.randomUUID()
  await add(a)
  await add(b)
  const pull = (user, since = 0, account = user) => rpc(user, 'gambito_pull_v1', { account, since })
  const push = (user, expected, changes, account = user) =>
    rpc(user, 'gambito_push_v1', { account, expected, changes })
  const docs = { shelf: '["abc"]', 'b:abc': '{"title":"Estudo"}' }
  assert.deepEqual(await pull(a), { changes: {}, revision: 0 })
  assert.deepEqual(await push(a, 0, docs), { retry: false, revision: 1 })
  assert.deepEqual(await pull(a), { changes: docs, revision: 1 })
  assert.deepEqual(await pull(b), { changes: {}, revision: 0 })
  await assert.rejects(pull(null, 0, a), { code: '42501' })
  await assert.rejects(push(null, 0, docs, a), { code: '42501' })
  await assert.rejects(pull(b, 0, a), { code: '42501' })
  await assert.rejects(push(b, 1, docs, a), { code: '42501' })
  await assert.rejects(
    as(a, (tx) => tx.query('select public.gambito_pull_v1($1,0)', [a]), true),
    { code: '42501' },
  )
  assert.equal((await as(b, (tx) => tx.query('select * from gambito_private.documents'))).rows.length, 0)
  assert.equal(
    (await as(b, (tx) => tx.query("update gambito_private.documents set body='outra' returning *"))).rows
      .length,
    0,
  )
  await assert.rejects(
    as(a, (tx) => tx.query('update gambito_private.shelves set owner=$1', [b])),
    { code: '42501' },
  )
  await assert.rejects(push(a, 1, { invalid: 'x' }), { code: '22023' })
  assert.deepEqual(await push(a, 0, docs), { retry: true, revision: 1 })
  assert.deepEqual(await push(a, 1, { 'b:abc': null, shelf: '["def"]' }), { retry: false, revision: 2 })
  assert.deepEqual(await pull(a, 1), { revision: 2, changes: { 'b:abc': null, shelf: '["def"]' } })
  assert.deepEqual(await pull(a, 2), { changes: {}, revision: 2 })
  await assert.rejects(pull(a, 3), { code: '22023' })
})
