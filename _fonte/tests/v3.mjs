import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readBackup, getNode } from '../src/chess-data.js'

const server = await preview({
  base: '/gambito/',
  preview: { host: '127.0.0.1', port: 4176, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.GAMBITO_CHROMIUM || undefined,
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
    console.error(error.message)
  })
  const loc = (s) => page.locator(s)
  const act = (action, suffix = '') =>
    loc('[data-action="' + action + '"]' + suffix + ':visible')
      .first()
      .click()
  const submit = (id) => loc('#' + id + ' [type=submit]').click()
  const wait = async (sel, text) => loc(sel).filter({ hasText: text }).first().waitFor()
  const typed = async (san) => {
    await act('keyboard')
    await loc('#move-input').fill(san)
    await submit('move-form')
    await loc('dialog').waitFor({ state: 'hidden' })
  }
  const backup = async () => {
    await act('settings')
    const file = page.waitForEvent('download')
    await act('export-backup')
    const data = await readFile(await (await file).path(), 'utf8')
    await act('close')
    return data
  }
  await page.goto('http://127.0.0.1:4176/gambito/')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.reload()
  await act('stockfish')
  await loc('#fish-depth').selectOption('8')
  await wait('#fish-result', 'Análise concluída')
  assert.equal(await loc('.pv').count(), 3)
  assert.equal(await loc('#analysis-arrows g').count(), 3)
  assert.ok(await loc('#evaluation').isVisible())
  await act('fish-arrows')
  assert.equal(await loc('#analysis-arrows g').count(), 0)
  const moves = await loc('.pv > span').last().innerText()
  await act('insert-pv', '[data-rank="3"]')
  await wait('#toast', 'Linha adicionada')
  const demo = readBackup(JSON.parse(await backup())).books[0]
  let position = getNode(demo.chapters[0].root, 'e2e4/c7c5/g1f3/d7d6/d2d4/c5d4')
  for (const san of moves.trim().split(/\s+/)) {
    position = position.children.find((node) => node.move === san)
    assert.ok(position, san)
  }
  await act('stockfish')
  await act('bot')
  await loc('#bot-level').selectOption('0')
  await act('lab-start', '[data-kind=bot][data-color=b]')
  await wait('.session', 'Sua vez')
  assert.ok((await loc('.session-moves').innerText()).trim())
  await act('lab-exit')
  await act('exercise')
  assert.equal(await loc('[data-action=stockfish]').count(), 0)
  await act('solution')
  await act('stockfish')
  await wait('#fish-result', 'M1')
  await typed('Re7')
  await wait('.session-moves', 'Re7')
  await act('free-root')
  await wait('#fish-result', 'M1')
  await act('lab-exit')
  await act('study')
  console.log(
    'Offline: Stockfish WASM, MultiPV, setas, avaliação, variante salva, bot e análise de exercício.',
  )
  await act('browse')
  await act('new-book')
  await loc('#manage-form [name=title]').fill('Repertório de teste')
  await submit('manage-form')
  await act('new-chapter')
  await loc('#ed-title').fill('Jogo aberto')
  await loc('#ed-sequence').fill('e4 e5 Nf3\ne4 c5 Nf3')
  await submit('position-form')
  await wait('#chapter-header', 'Jogo aberto')
  await act('train')
  await act('lab-start', '[data-kind=train][data-color=w]')
  await typed('e4')
  await wait('.session', 'Após e5')
  await typed('Nf3')
  await wait('.session', 'Próxima revisão')
  await act('training-again')
  await typed('d4')
  await wait('.session', 'fora do repertório')
  await typed('e4')
  await wait('.session', 'Após c5')
  await typed('Nf3')
  await wait('.session', 'Repita hoje')
  await act('progress')
  await wait('[data-action=due]', 'Treinar hoje')
  await act('due')
  await act('training-hint')
  await wait('.session', 'Jogue e4')
  await act('lab-exit')
  await act('import')
  await loc('#import-target').selectOption('append')
  await loc('#import-group').selectOption('Meio-jogo')
  await loc('#import-text').fill('[Event "Luta pelo centro"]\n\n1. d4 Nf6 (1... d5) *')
  await submit('import-form')
  await wait('#chapter-header', 'Luta pelo centro')
  assert.equal(await loc('[data-action=train]').count(), 0)
  await act('browse')
  await loc('#library-search').fill('abertúras aberto')
  assert.equal(await loc('[data-action=item]:visible').count(), 1)
  await wait('[data-action=item]', 'Jogo aberto')
  await loc('#library-search').fill('inexistente')
  await loc('#no-match').waitFor()
  await act('manage')
  await act('move-down')
  await wait('.managed:first-child', 'Luta pelo centro')
  await act('manage-edit')
  await loc('#manage-form [name=title]').fill('Centro')
  await submit('manage-form')
  await wait('.managed:first-child', 'Centro')
  await act('manage-delete')
  await submit('confirm-form')
  await wait('#chapter-header', 'Jogo aberto')
  console.log(
    'Biblioteca: livro, capítulos, anexar PGN, edição, ordem, exclusão e treino exclusivo de aberturas.',
  )
  await act('browse')
  await act('list-exercise')
  await act('new-exercise')
  const edit = (key) => loc('[data-edit="' + key + '"]').click()
  const cell = (sq) => loc('[data-cell="' + sq + '"]').click()
  await edit('clear')
  await edit('record')
  await wait('.form-error', 'um rei de cada cor')
  for (const [code, ...squares] of [
    ['K', 'g1'],
    ['k', 'g8'],
    ['R', 'e1'],
    ['p', 'f7', 'g7', 'h7'],
  ]) {
    await loc('[data-piece-code="' + code + '"]').click()
    for (const sq of squares) await cell(sq)
  }
  await edit('record')
  await cell('e1')
  await cell('e8')
  assert.equal(await loc('#ed-sequence').inputValue(), 'Re8#')
  await edit('undo')
  assert.equal(await loc('#ed-sequence').inputValue(), '')
  await cell('e1')
  await cell('e8')
  await edit('end')
  await loc('#ed-title').fill('Mate criado')
  await submit('position-form')
  await wait('#chapter-header', 'Mate criado')
  await typed('Re8#')
  await wait('#analysis', 'Exercício resolvido')
  await act('browse')
  await act('manage')
  await act('manage-edit')
  await loc('#ed-title').fill('Meu mate')
  await submit('position-form')
  await wait('#chapter-header', 'Meu mate')
  const json = await backup()
  const saved = readBackup(JSON.parse(json))
  const last = saved.books.at(-1)
  assert.equal(last.title, 'Repertório de teste')
  assert.equal(last.chapters.length, 1)
  assert.equal(last.exercises[0].stats.solved, 1)
  assert.equal(last.chapters[0].repertoire.w.rounds, 2)
  assert.equal(last.chapters[0].repertoire.w.level, 0)
  await act('settings')
  await act('restore')
  await loc('#backup-file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  })
  await submit('restore-form')
  await submit('confirm-form')
  await wait('#toast', 'Backup restaurado')
  await page.reload()
  await act('progress')
  assert.equal(await loc('[data-action=due]').count(), 1)
  await wait('[data-action=due]', 'Treinar hoje')
  console.log(
    'Editor e backup: posição manual, gravação, validação, solução, histórico e agenda restaurados.',
  )
  await page.setViewportSize({ width: 375, height: 812 })
  await act('more')
  await act('editor')
  assert.ok(
    await page.evaluate(
      () => document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth,
    ),
  )
  await edit('reset')
  await edit('record')
  await cell('e2')
  await cell('e4')
  assert.equal(await loc('#ed-sequence').inputValue(), 'e4')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
