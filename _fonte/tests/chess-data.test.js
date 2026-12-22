import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import demo from '../examples/Primeiros-Lances.json' with { type: 'json' }
import schema from '../examples/Gambito-Livro.schema.json' with { type: 'json' }
import {
  applyMove,
  backupToJson,
  createChild,
  exportPgn,
  getNode,
  importPgn,
  mainLine,
  readBackup,
  readBook,
} from '../src/chess-data.js'

test('livro de exemplo, lances de ambos os lados e subvariantes', () => {
  const book = readBook(demo)
  assert.equal(schema.properties.version.const, 1)
  assert.equal(book.chapters.length, 1)
  assert.equal(book.exercises.length, 3)
  const root = book.chapters[0].root
  assert.equal(mainLine(root).at(-1).move, 'Nf6')
  assert.equal(getNode(root, 'e2e4/c7c5/c2c3/d7d5/e4d5/d8d5').move, 'Qxd5')
  assert.deepEqual(
    mainLine(book.exercises[1].root).map((node) => node.move),
    ['Nh6+', 'Kh8', 'Qg8+', 'Rxg8', 'Nf7#'],
  )
  assert.equal(mainLine(book.exercises[2].root)[0].children[1].move, 'Kf1')
})

test('rejeita FEN ruim, lance ilegal e variações duplicadas após normalizar SAN/UCI', () => {
  const sample = { ...demo, chapters: [{ title: 'Teste', fen: 'inválida' }], exercises: [] }
  assert.throws(() => readBook(sample), /FEN inválida/)
  sample.chapters = [{ title: 'Teste', moves: [{ move: 'Qxe8' }] }]
  assert.throws(() => readBook(sample), /lance ilegal/)
  sample.chapters = [{ title: 'Teste', moves: [{ move: 'e4' }, { move: 'e2e4' }] }]
  assert.throws(() => readBook(sample), /repete o lance/)
})

test('importa vários jogos em PGN, numerados a partir de FEN, comentários e NAG', () => {
  const text = `[Event "Abertura"]
[Result "*"]

{Posição inicial} 1. e4 {Pós e4} 1... {Pré defesa} c5 $1
(1... e5 2. Nf3 (2. Bc4 {Bispo}) Nc6) 2. Nf3 *

[Event "Final"]
[SetUp "1"]
[FEN "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 27"]

27. Re8# 1-0`
  const book = importPgn(text, 'Meu PGN')
  assert.equal(book.chapters.length, 2)
  const first = book.chapters[0].root
  assert.equal(first.comment, 'Posição inicial')
  assert.equal(first.children[0].comment, 'Pós e4')
  assert.equal(mainLine(first)[1].comment, 'Pré defesa')
  assert.deepEqual(mainLine(first)[1].nags, ['$1'])
  assert.equal(getNode(first, 'e2e4/e7e5/f1c4').comment, 'Bispo')
  assert.equal(book.chapters[1].root.fen.split(' ').at(-1), '27')
  assert.match(exportPgn(book.chapters[1]), /27\. Re8# 1-0/)
})

test('PGN preserva separação editorial, nota, emojis, promoção e ramo novo', () => {
  const first = readBook(demo).chapters[0]
  const root = first.root
  const note = 'Minha ideia 💡\nSegunda linha {entre chaves}'
  root.note = note
  const game = new Chess(root.fen)
  const move = applyMove(game, { from: 'd2', to: 'd4' })
  root.children.push(
    createChild(game, root, move, { note, comment: 'Comentário editorial', personal: true }),
  )
  const reimported = importPgn(exportPgn(first)).chapters[0].root
  assert.equal(reimported.comment, root.comment)
  assert.equal(reimported.note, note)
  assert.equal(reimported.children[1].note, note)
  assert.equal(reimported.children[1].comment, 'Comentário editorial')
  assert.equal(reimported.children[1].personal, true)
  assert.equal(getNode(reimported, 'e2e4/c7c5/c2c3/d7d5').move, 'd5')
  const [promotion] = importPgn('[FEN "7k/P7/8/8/8/8/7K/8 w - - 0 45"]\n\n45. a8=N *').chapters
  assert.equal(promotion.root.children[0].path, 'a7a8n')
})

test('backup recupera progresso, estado e notas e rejeita IDs repetidos', () => {
  const book = readBook(demo, { keepId: true })
  book.chapters[0].studied = true
  book.exercises[0].stats = { solved: 2, errors: 3, revealed: 1 }
  book.exercises[0].note = 'Observar a oitava'
  const value = { books: [book], preferences: { bookId: book.id, theme: 'light' } }
  const data = JSON.parse(backupToJson(value))
  assert.deepEqual(readBackup(data), value)
  data.data.books.push(data.data.books[0])
  assert.throws(() => readBackup(data), /IDs repetidos/)
})
