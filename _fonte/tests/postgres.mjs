import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'

// Local PostgreSQL running the production SQL, with Supabase's JWT claims simulated.
export async function database() {
  const db = new PGlite()
  await db.exec(`
   create role anon;
   create role authenticated;
   create schema auth;
   create table auth.users(id uuid primary key);
   create function auth.jwt() returns jsonb language sql stable as 'select current_setting(''request.jwt.claims'',true)::jsonb';
   create function auth.uid() returns uuid language sql stable as 'select (auth.jwt()->>''sub'')::uuid';
   grant usage on schema auth to authenticated, anon;
 `)
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const file of (await readdir(dir)).filter((s) => s.endsWith('.sql')).sort()) {
    await db.exec(await readFile(new URL(file, dir), 'utf8'))
  }
  async function add(id) {
    await db.query('insert into auth.users(id) values($1)', [id])
  }
  async function as(id, callback, anonymous = false) {
    return db.transaction(async (tx) => {
      await tx.exec(id ? 'set local role authenticated' : 'set local role anon')
      await tx.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify({ sub: id, is_anonymous: anonymous }),
      ])
      return callback(tx)
    })
  }
  async function rpc(id, name, args) {
    return as(id, async (tx) => {
      const { account, since, expected, changes } = args
      if (name === 'gambito_pull_v1')
        return (await tx.query('select public.gambito_pull_v1($1,$2) as data', [account, since])).rows[0]
          .data
      if (name === 'gambito_push_v1')
        return (
          await tx.query('select public.gambito_push_v1($1,$2,$3::jsonb) as data', [
            account,
            expected,
            JSON.stringify(changes),
          ])
        ).rows[0].data
      throw Error('RPC inválida')
    })
  }
  return { db, as, add, rpc }
}
