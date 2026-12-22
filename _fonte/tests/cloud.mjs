import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { database } from './postgres.mjs'
import { endpoint, publishable } from '../src/cloud-config.js'

// Offline integration harness. All auth and API calls are intercepted locally.
// PGlite executes the unmodified migrations, not a JS replacement for the SQL.
const { db, add, rpc } = await database()
const users = [crypto.randomUUID(), crypto.randomUUID()]
for (const user of users) await add(user)
const base = '/TreinamentodexadrezInsano/'
const url = 'http://127.0.0.1:4192' + base
const server = await preview({ base, preview: { host: '127.0.0.1', port: 4192, strictPort: true } })
const b = await chromium.launch({
  executablePath: process.env.GAMBITO_CHROMIUM || undefined,
  args: ['--no-sandbox'],
})
const errors = [],
  batches = []
let trace
async function device(mobile = false) {
  const ctx = await b.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.log('page', err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text().slice(0, 130))
  })
  await ctx.route(endpoint + '/**', async (route) => {
    const request = route.request()
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const path = new URL(request.url()).pathname
    try {
      assert.equal(request.headers()['apikey'], publishable)
      if (path === '/auth/v1/token') {
        const { email } = request.postDataJSON()
        const id = users[email.startsWith('another') ? 1 : 0]
        return await route.fulfill({
          headers,
          json: {
            user: {
              id,
              email,
              role: 'authenticated',
              aud: 'authenticated',
              app_metadata: {},
              user_metadata: {},
            },
            access_token: id,
            refresh_token: 'test-only',
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
          },
        })
      }
      if (path === '/auth/v1/logout') return route.fulfill({ status: 204, headers })
      const id = request.headers().authorization.slice('Bearer '.length)
      assert(users.includes(id))
      const args = request.postDataJSON()
      assert.equal(args.account, id)
      const data = await rpc(id, path.split('/').at(-1), args)
      if (args.changes) batches.push(Object.keys(args.changes))
      return await route.fulfill({ headers, json: data })
    } catch (e) {
      console.error('intercept', path, e.message.slice(0, 180))
      errors.push(e.message)
      await route.fulfill({ status: 400, headers, json: { message: 'test' } })
    }
  })
  const loc = (sel) => page.locator(sel)
  const act = (action) =>
    loc('[data-action="' + action + '"]:visible')
      .first()
      .click()
  const fill = (sel, str) => loc(sel).fill(str)
  const submit = (id) => loc('#' + id + ' [type=submit]').click()
  const closed = () => loc('dialog').waitFor({ state: 'hidden' })
  const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor()
  const synced = () =>
    page.waitForFunction(() => document.querySelector('.nav-account small')?.dataset.cloudState === 'ok')
  const menu = async () => {
    if (mobile) await act('more')
    await act('account')
  }
  const login = async (other = false) => {
    await menu()
    await fill('[name=email]', other ? 'another@example.test' : 'tester@example.test')
    await fill('[name=password]', 'local-simulation')
    if (other) await loc('[name=include]').uncheck()
    await submit('cloud-login')
    await synced()
  }
  const backup = async () => {
    if (mobile) await act('more')
    await act('settings')
    const wait = page.waitForEvent('download')
    await act('export-backup')
    const raw = await (await wait).createReadStream()
    let text = ''
    for await (const chunk of raw) text += chunk.toString()
    assert(
      !text.includes('test-only') &&
        !text.includes('local-simulation') &&
        !text.includes('tester@example') &&
        !text.includes('"cloud":'),
    )
    await act('close')
    return JSON.parse(text).data
  }
  const sync = async () => {
    await menu()
    await act('cloud-sync')
    await synced()
    await act('close')
  }
  const note = async (text) => {
    await act('edit-note')
    await fill('#note-input', text)
    await submit('note-form')
    await closed()
    await loc('.personal-panel').filter({ hasText: text }).waitFor()
  }
  const title = async (name) => {
    await act('browse')
    await act('new-book')
    await fill('#manage-form [name=title]', name)
    await submit('manage-form')
    await loc('.book-select').filter({ hasText: name }).waitFor()
  }
  await page.goto(url)
  await heading('Defesa Siciliana')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  return {
    ctx,
    page,
    act,
    fill,
    loc,
    submit,
    closed,
    heading,
    synced,
    menu,
    login,
    sync,
    note,
    title,
    backup,
  }
}
try {
  const pc = (trace = await device())
  await pc.note('Lembrete do visitante')
  await pc.login()
  await pc.title('Meus estudos')
  await pc.act('new-game')
  await pc.fill('#ed-white', 'Ana')
  await pc.fill('#ed-black', 'Convidado')
  await pc.loc('#ed-result').selectOption('1-0')
  await pc.fill('#ed-sequence', 'e4 e5 Nf3')
  await pc.submit('position-form')
  await pc.heading('Ana × Convidado')
  await pc.act('browse')
  await pc.act('manage')
  await pc.loc('[data-action=manage][data-kind=chapters]').click()
  await pc.act('manage-edit')
  await pc.loc('[name=result]').selectOption('1/2-1/2')
  await pc.submit('manage-form')
  await pc.act('manage-open')
  await pc.closed()
  await pc.act('next')
  await pc.note('Depois de e4')
  await pc.act('browse')
  await pc.act('new-exercise')
  await pc.fill('#ed-title', 'Defesa francesa')
  await pc.fill('#ed-sequence', 'e6')
  await pc.submit('position-form')
  await pc.heading('Defesa francesa')
  await pc.synced()
  console.log('PC · primeira cópia, jogo, nota e exercício sincronizados')
  const phone = (trace = await device(true))
  await phone.act('more')
  await phone.act('account')
  await phone.act('close')
  await phone.login()
  const check = await phone.backup()
  assert.equal(check.books.length, 3)
  assert.equal(check.books[2].chapters[0].tags.White, 'Ana')
  assert.equal(check.books[2].chapters[0].result, '1/2-1/2')
  assert.equal(check.books[2].exercises[0].title, 'Defesa francesa')
  await phone.act('browse')
  await phone.loc('.resume-study').click()
  await phone.heading('Ana × Convidado')
  await phone.loc('.personal-panel').filter({ hasText: 'Depois de e4' }).waitFor()
  await phone.synced()
  await pc.sync()
  console.log('Celular · retomada em e4 e biblioteca completa')
  await phone.ctx.setOffline(true)
  await phone.page.reload()
  await phone.heading('Ana × Convidado')
  await phone.act('next')
  await phone.note('Nota offline')
  await phone.page.reload()
  await phone.loc('.personal-panel').filter({ hasText: 'Nota offline' }).waitFor()
  await pc.act('study')
  await pc.heading('Ana × Convidado')
  await pc.note('Nota do computador')
  await pc.synced()
  await phone.ctx.setOffline(false)
  await phone.synced()
  await pc.sync()
  const before = await pc.backup(),
    after = await phone.backup()
  assert.deepEqual(before.books, after.books)
  const game = after.books[2].chapters[0]
  assert.equal(game.moves[0].note, 'Nota do computador')
  assert.equal(game.moves[0].children[0].note, 'Nota offline')
  console.log('Reconexão · edições em posições diferentes se combinaram')
  await pc.act('browse')
  await pc.act('append-pgn')
  assert.equal(await pc.loc('#import-group').inputValue(), 'Partidas')
  assert.equal(await pc.loc('#import-target').inputValue(), 'append')
  await pc.fill('#import-text', '[Event "Jogo da noite"]\n\n1. d4 Nf6 2. c4 *')
  await pc.submit('import-form')
  await pc.heading('Jogo da noite')
  await pc.synced()
  await phone.sync()
  assert.equal((await phone.backup()).books[2].chapters.length, 2)
  await phone.act('exercise')
  await phone.act('solution')
  await phone.synced()
  await pc.sync()
  assert.equal((await pc.backup()).books[2].exercises[0].stats.revealed, 1)
  assert(batches.at(-1).every((key) => key.startsWith('q:')))
  console.log('Importação PGN e histórico de exercícios nos dois sentidos')
  await pc.menu()
  await pc.act('cloud-exit')
  await pc.submit('confirm-form')
  await pc.heading('Defesa Siciliana')
  const guest = await pc.backup()
  assert.equal(guest.books.length, 2)
  assert(JSON.stringify(guest).includes('Lembrete do visitante'))
  await pc.login(true)
  const another = await pc.backup()
  assert(!JSON.stringify(another).includes('Lembrete do visitante'))
  assert.equal(another.books.length, 2)
  assert.deepEqual(errors, [])
  console.log('Logout, retorno à biblioteca local, isolamento de outra conta e backup sem sessão OK')
} catch (e) {
  console.log((await trace?.page.locator('body').innerText())?.slice(0, 850))
  throw e
} finally {
  await b.close()
  await server.close()
  await db.close()
}
