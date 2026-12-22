import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { lineInfo, judgement, addVariation } from '../src/engine.js'
import { reply, trainable, queue, scheduleRound, readSchedule } from '../src/repertoire.js'
import { decode, placement, validatePosition, parseLines } from '../src/editor.js'
import { newBook, appendContent } from '../src/library.js'
import { readBook, DEFAULT_FEN, backupToJson, readBackup, getNode } from '../src/chess-data.js'

function sample() {
  return readBook({
    format: 'gambito-book',
    version: 1,
    title: 'Repertório',
    chapters: [
      {
        title: 'Jogo',
        category: 'Aberturas',
        moves: parseLines(DEFAULT_FEN, '1.e4 e5 2.Nf3\ne4 c5\nd4'),
      },
    ],
  })
}
test('Editor traduz FEN e rejeita reis, peões, roque e en passant incompatíveis', () => {
  assert.equal(placement(decode(DEFAULT_FEN)), DEFAULT_FEN.split(' ')[0])
  assert.equal(validatePosition(DEFAULT_FEN), DEFAULT_FEN)
  assert.throws(() => validatePosition('8/8/8/8/8/8/8/8 w - - 0 1'))
  assert.throws(() => validatePosition('8/8/8/8/8/8/4k3/4K3 w - - 0 1'))
  assert.throws(() => validatePosition('3k3P/8/8/8/8/8/8/4K3 w - - 0 1'))
  assert.throws(() => validatePosition('3k4/8/8/8/8/8/8/4K3 w K - 0 1'))
  assert.throws(() => validatePosition('3k4/8/8/8/8/8/8/4K3 w - e6 0 1'))
  const ep = '3k4/8/8/3Pp3/8/8/8/4K3 w - e6 0 8'
  assert.equal(validatePosition(ep), ep)
  assert.equal(parseLines(ep, '8. dxe6')[0].move, 'dxe6')
})

test('Solução do editor une alternativas SAN e UCI e aceita subpromoção', () => {
  const lines = parseLines(DEFAULT_FEN, '1.e4 c7c5 2.Nf3\ne2e4 e5\ne4 c5 g1f3')
  assert.equal(lines.length, 1)
  assert.equal(lines[0].children.length, 2)
  assert.equal(lines[0].children[0].children.length, 1)
  assert.equal(parseLines('6k1/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8n')[0].move, 'a8=N')
  assert.throws(() => parseLines(DEFAULT_FEN, 'e4 c6 e6'))
  assert.throws(() => parseLines(DEFAULT_FEN, ''))
  assert.deepEqual(parseLines(DEFAULT_FEN, '', false), [])
})

test('Avaliação UCI, mate, SAN, limites e perdas para cada cor', () => {
  const row = lineInfo(DEFAULT_FEN, 'info depth 12 multipv 2 score cp 37 pv e2e4 c7c5 g1f3')
  assert.deepEqual(row.san, ['e4', 'c5', 'Nf3'])
  assert.equal(row.rank, 2)
  assert.equal(row.label, '+0.37')
  const game = new Chess()
  game.move('e4')
  const black = lineInfo(game.fen(), 'info depth 8 score cp 131 pv c7c5')
  assert.equal(black.label, '-1.31')
  assert.equal(judgement(row, black, 'w', 'e2e4'), 'Melhor lance')
  assert.match(judgement(row, black, 'w', 'd2d4'), /^Erro ·/)
  assert.match(judgement(black, row, 'b', 'e7e5'), /^Erro ·/)
  assert.match(judgement(row, { cp: -15 }, 'w', 'g1f3'), /^Imprecisão/)
  assert.match(judgement(row, { cp: -300 }, 'w', 'g1f3'), /^Erro grave/)
  assert.equal(lineInfo(game.fen(), 'info depth 8 score mate 2 pv e7e5').label, '−M2')
  assert.equal(lineInfo(DEFAULT_FEN, 'info depth 4 score cp -22 upperbound pv d2d4'), undefined)
})

test('Linhas do Stockfish conservam os lances, as notas e os ramos existentes', () => {
  const { root } = sample().chapters[0]
  root.children[0].note = 'Mantida'
  const pv = ['e2e4', 'c7c5', 'g1f3']
  addVariation(root, pv)
  const path = addVariation(root, pv)
  assert.equal(root.children.length, 2)
  assert.equal(root.children[0].note, 'Mantida')
  assert.equal(getNode(root, path).personal, true)
  assert.equal(getNode(root, 'e2e4/c7c5').children.length, 1)
})

test('Revisão é exclusiva das aberturas por cor, com intervalos sucessivos e reinício', () => {
  const book = sample(),
    ch = book.chapters[0],
    at = (n) => new Date(2026, 0, n, 12)
  const play = (n, clean = true) => scheduleRound(ch, 'w', clean, {}, at(n))
  assert.equal(play(1).due, '2026-01-02')
  assert.equal(play(1).level, 1)
  assert.equal(play(2).due, '2026-01-05')
  assert.equal(play(5).due, '2026-01-12')
  assert.equal(play(12).due, '2026-01-26')
  assert.equal(play(26).due, '2026-02-25')
  assert.equal(play(56).due, '2026-04-26')
  assert.equal(scheduleRound(ch, 'b', true, {}, at(56)).due, '2026-02-26')
  assert.equal(play(57, false).due, '2026-02-26')
  assert.equal(queue([book], '2026-02-26').filter((x) => x.ready).length, 2)
  assert.equal(play(57).level, 1)
  assert.equal(queue([book], '2026-02-26').filter((x) => x.ready).length, 1)
  assert.equal(ch.repertoire.b.hits, 1)
  assert.equal(ch.repertoire.w.hits, 8)
  for (const phase of ['Meio-jogo', 'Finais']) {
    ch.category = phase
    assert.equal(queue([book]).length, 0)
    assert.equal(trainable(ch, 'w'), false)
    assert.throws(() => play(58))
  }
  assert.throws(() => readSchedule({ w: { ...ch.repertoire.w, due: '2026-02-31' } }))
})

test('Respostas alternadas incluem defesas curtas e evitam rodadas sem jogada do aluno', () => {
  const ch = sample().chapters[0]
  const s = { path: '', choices: {} }
  assert.equal(reply(ch, s).move, 'e4')
  assert.equal(reply(ch, s).move, 'e5')
  s.path = ''
  assert.equal(reply(ch, s).move, 'e4')
  assert.equal(reply(ch, s).move, 'c5')
})

test('Backups de livros vazios, importação em livro aberto e calendário das duas cores', () => {
  const book = sample()
  const blank = newBook('Vazio')
  const incoming = sample()
  appendContent(book, incoming)
  assert.notEqual(book.chapters[0].id, book.chapters[1].id)
  for (const color of ['w', 'b']) scheduleRound(book.chapters[0], color, true, { e2e4: 2 })
  const raw = JSON.parse(backupToJson({ books: [blank, book], preferences: { bookId: blank.id } }))
  const restored = readBackup(raw)
  assert.equal(restored.books[0].chapters.length, 0)
  assert.deepEqual(restored.books[1].chapters[0].repertoire, book.chapters[0].repertoire)
  delete raw.data.books[1].chapters[0].repertoire
  assert.equal(queue(readBackup(raw).books).length, 0)
})
