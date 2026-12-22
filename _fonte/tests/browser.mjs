import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { importPgn } from '../src/chess-data.js'

const server = await preview({
  base: '/gambito/',
  preview: { host: '127.0.0.1', port: 4175, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.GAMBITO_CHROMIUM || undefined,
    args: ['--no-sandbox'],
  })
  const url = 'http://127.0.0.1:4175/gambito/'
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const shown = (text) => page.getByText(text, { exact: false }).first().waitFor()
  const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor()
  const square = (name) => page.locator('#board rect[data-square="' + name + '"]')
  async function onBoard(from, to) {
    await square(from).click()
    await square(to).click()
  }
  async function typed(move) {
    await button('Digitar lance').click()
    await page.getByLabel('Lance em SAN ou UCI').fill(move)
    await button('Jogar lance').click()
    await page.locator('dialog').waitFor({ state: 'hidden' })
  }
  async function downloaded(name) {
    const event = page.waitForEvent('download')
    await button(name).click()
    return readFile(await (await event).path(), 'utf-8')
  }

  await page.goto(url)
  await heading('Defesa Siciliana')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  const manifest = await context.request.get(url + 'manifest.json')
  assert.equal((await manifest.json()).display, 'standalone')
  const protocol = await context.newCDPSession(page)
  const installability = await protocol.send('Page.getInstallabilityErrors')
  assert.deepEqual(installability.installabilityErrors, [])
  await page.waitForFunction(() => document.querySelectorAll('#board .pieces-layer use').length === 31)
  await button('Copiar FEN').click()
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), / w KQkq /)

  await onBoard('b1', 'c3')
  await page.locator('.notation-move[aria-current="true"]').getByText('Nc3').waitFor()
  await button('Adicionar nota').click()
  await page.locator('#note-input').fill('Minha nova variante 💡')
  await button('Salvar nota').click()
  await shown('Minha nova variante 💡')
  await button('Editar minha nota').click()
  await page.locator('#note-input').fill('Ideia revisada 💡')
  await button('Salvar nota').click()
  await shown('Ideia revisada 💡')
  await button('Concluir capítulo').click()
  await button('Concluído').waitFor()

  const exported = await downloaded('Exportar PGN')
  const chapter = importPgn(exported).chapters[0]
  assert.match(exported, /Minha nota: Ideia revisada 💡/)
  assert.equal(chapter.root.children[0].move, 'e4')
  await button('Virar tabuleiro').click()
  assert.equal(await button('Virar tabuleiro').getAttribute('aria-pressed'), 'true')
  await button('Ativar tema claro').click()
  await page.locator('html[data-theme="light"]').waitFor()

  await button('Exercícios').click()
  await heading('Mate na última fileira')
  await typed('Re7')
  await shown('Esse lance não faz parte da solução.')
  await button('Dica').click()
  await shown('Origem: e1.')
  await onBoard('e1', 'e8')
  await shown('Exercício resolvido!')
  await shown('Explicação do livro')
  await button('Adicionar nota').click()
  await page.locator('#note-input').fill('Olhar as casas de fuga')
  await button('Salvar nota').click()
  await shown('Olhar as casas de fuga')
  await page.getByLabel('Erros para revisar').check()
  await button('Biblioteca').click()
  assert.equal(await page.locator('#sidebar .entry').count(), 1)
  await button('Fechar').click()
  await page.locator('#chapter-header input[data-filter]').uncheck()

  await button('Biblioteca').click()
  await page.locator('#sidebar .entry').filter({ hasText: 'Mate abafado' }).click()
  await typed('Nh6+')
  await shown('Defesa: Kh8')
  await typed('Qg8+')
  await shown('Defesa: Rxg8')
  await typed('Nf7#')
  await shown('Exercício resolvido!')
  await button('Tentar novamente').click()
  await button('Ver solução').click()
  await shown('Solução exibida')
  await button('Fim da linha').click()
  assert.equal(await page.locator('.solution-line [aria-current="true"]').innerText(), '3. Nf7#')

  await button('Backup e instalação').click()
  const backupEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: /Exportar backup/ }).click()
  const backup = await readFile(await (await backupEvent).path(), 'utf-8')
  await button('Fechar').click()
  assert.match(backup, /Olhar as casas de fuga/)
  assert.match(backup, /Ideia revisada/)
  await page.reload()
  await heading('Defesa Siciliana')
  await button('Concluído').waitFor()
  await page.locator('.notation-move').getByText('Nc3', { exact: true }).first().click()
  await shown('Ideia revisada')
  await button('Excluir minha nota').click()
  await button('Excluir nota').click()
  await button('Adicionar nota').waitFor()

  await button('Importar').click()
  await page
    .locator('#import-text')
    .fill('[Event "Promoção de teste"]\n[FEN "7k/P7/8/8/8/8/7K/8 w - - 0 45"]\n\n*')
  await page.locator('#import-form button[type="submit"]').click()
  await heading('Promoção de teste')
  await onBoard('a7', 'a8')
  await heading('Promover peão')
  await page.getByRole('button', { name: /Cavalo/ }).click()
  await page.locator('.notation-move[aria-current="true"]').getByText('a8=N').waitFor()

  await button('Importar').click()
  const example = await readFile(new URL('../examples/Primeiros-Lances.json', import.meta.url), 'utf8')
  await page
    .locator('#import-file')
    .setInputFiles({
      name: 'livro.json',
      mimeType: 'application/json',
      buffer: Buffer.from(example.replace('Primeiros lances', 'Meu livro JSON')),
    })
  await page.locator('#import-form button[type="submit"]').click()
  await heading('Defesa Siciliana')
  await shown('Meu livro JSON')
  await square('f1').scrollIntoViewIfNeeded()
  const from = await square('f1').boundingBox()
  const to = await square('b5').boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 })
  await page.mouse.up()
  await page.locator('.notation-move[aria-current="true"]').getByText('Bb5+', { exact: true }).waitFor()

  await button('Backup e instalação').click()
  await page.getByRole('button', { name: /Importar backup/ }).click()
  await page
    .locator('#backup-file')
    .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
  await button('Validar backup').click()
  await button('Restaurar agora').click()
  await shown('Backup restaurado.')
  await button('Concluído').waitFor()
  await button('Exercícios').click()
  await button('Biblioteca').click()
  await page.locator('#sidebar .entry').filter({ hasText: 'Mate abafado' }).click()
  assert.equal(await page.locator('.stats-panel strong').first().innerText(), '1')

  await button('Progresso').click()
  await heading('Erros para revisar (2)')
  await shown('33%')
  await page
    .locator('.dashboard-grid > section .jump')
    .filter({ hasText: 'Mate na última fileira' })
    .click()
  await typed('Re8#')
  await shown('Exercício resolvido!')
  await button('Progresso').click()
  await heading('Erros para revisar (1)')
  await shown('50%')
  await page.locator('.dashboard-grid > section .jump').first().click()
  await heading('Mate abafado')
  await button('Estudo').click()
  await button('Posição inicial').click()
  await button('Avançar um lance').click()
  await button('Fim da linha').click()
  await page.locator('.notation-move[aria-current=true]').filter({ hasText: 'Nf6' }).waitFor()
  await button('Voltar um lance').click()
  await page.locator('.notation-move[aria-current=true]').filter({ hasText: 'Nxd4' }).waitFor()
  await button('Biblioteca').click()
  const repertoire = await downloaded('PGN do livro')
  assert.equal(importPgn(repertoire).chapters.length, 1)
  await button('Importar').click()
  await page.locator('#import-text').fill('7k/P7/8/8/8/8/8/7K/8 w - - 0 1')
  await page.locator('#import-form button[type="submit"]').click()
  await page.locator('#import-form .form-error').waitFor()
  await page.locator('#import-text').fill('7k/P7/8/8/8/8/8/7K w - - 0 1')
  await page.locator('#import-group').selectOption('Finais')
  await page.locator('#import-form button[type="submit"]').click()
  await heading('Análise livre')
  await button('Finais').waitFor()
  await button('Biblioteca').click()
  await page.locator('.book-select').click()
  await page.locator('[data-action="choose-book"]').filter({ hasText: 'Primeiros lances' }).click()
  await page.locator('dialog .entry').first().click()
  await context.setOffline(true)
  await page.reload()
  await heading('Defesa Siciliana')
  await page.waitForFunction(() => document.querySelectorAll('#board .pieces-layer use').length === 31)
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
  const cachedTexture = await page.evaluate(async () => {
    const background = getComputedStyle(document.body, '::before').backgroundImage
    const texture = background.match(/url\("(.*?\.webp)"\)/)?.[1]
    return Boolean(texture && (await fetch(texture)).ok)
  })
  assert.equal(cachedTexture, true)
  assert.equal(errors.length, 0, errors.join('\n'))

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const touch = await mobile.newPage()
  await touch.goto(url)
  await touch.getByRole('heading', { name: 'Defesa Siciliana' }).waitFor()
  assert.equal(await touch.evaluate(() => document.documentElement.scrollWidth), 390)
  await touch.locator('#board rect[data-square="b1"]').tap()
  await touch.locator('#board rect[data-square="c3"]').tap()
  await touch.locator('.notation-move[aria-current="true"]').getByText('Nc3').waitFor()
  await touch.getByRole('button', { name: 'Biblioteca', exact: true }).tap()
  await touch.locator('dialog .entry').filter({ hasText: 'Defesa Siciliana' }).tap()
  await touch.locator('dialog').waitFor({ state: 'hidden' })
  await touch.getByRole('button', { name: 'Exercícios', exact: true }).tap()
  await touch.locator('.speech').waitFor({ timeout: 4000 })
  assert.ok(
    await touch.evaluate(
      () =>
        document.querySelector('.speech').getBoundingClientRect().top >=
        document.querySelector('#board').getBoundingClientRect().bottom,
    ),
  )
  await touch.locator('#board rect[data-square="e1"]').tap()
  await touch.locator('#board rect[data-square="e8"]').tap()
  await touch.getByText('Exercício resolvido!').first().waitFor({ timeout: 4000 })
  await touch.locator('.nav-more').tap()
  await touch.locator('dialog [data-action="settings"]').tap()
  await touch.locator('[data-action="restore"]').waitFor({ timeout: 4000 })
  console.log(
    'Chromium: estudo, clique, toque, promoção, notas, PGN, tática, backup, subdiretório e offline.',
  )
} finally {
  await browser?.close()
  await server.close()
}
