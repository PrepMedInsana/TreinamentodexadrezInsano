import test from 'node:test'
import assert from 'node:assert/strict'
import demo from '../examples/Primeiros-Lances.json' with { type: 'json' }
import {
  readBook,
  backupToJson,
  readBackup,
  exportRepertoire,
  importPgn,
  mainLine,
  fromFen,
} from '../src/chess-data.js'
import { lines, pending, record, status, study, summary, touch } from '../src/progress.js'

const fixture = () => readBook(demo, { keepId: true })

test('As folhas da árvore são distintas, o acesso é contado uma vez e a conclusão é manual', () => {
  const book = fixture(),
    [chapter] = book.chapters
  assert.equal(status(chapter), 'Não iniciado')
  study(chapter, chapter.root, true)
  assert.equal(status(chapter), 'Em andamento')
  const node = mainLine(chapter.root).at(-1)
  study(chapter, node, false)
  study(chapter, node, false)
  assert.deepEqual(lines(chapter), { done: 1, total: 5 })
  assert.equal(chapter.tracking.visits, 1)
  chapter.studied = true
  assert.equal(status(chapter), 'Concluído')
})

test('Uma solução aberta ou um erro exigem nova resolução sem ajuda, mesmo após backup', () => {
  const book = fixture(),
    [first, second] = book.exercises
  record(first, { id: '1', type: 'errors', san: 'Re7' })
  record(first, { id: '1', type: 'solved', path: 'e1e8' })
  record(second, { id: '2', type: 'revealed' })
  assert.equal(summary([book]).errors.length, 2)
  record(first, { id: '3', type: 'hint' })
  record(first, { id: '3', type: 'solved', path: 'e1e8' })
  assert.ok(pending(first))
  const data = JSON.parse(backupToJson({ books: [book], preferences: { bookId: book.id, theme: 'dark' } }))
  const restored = readBackup(data).books[0]
  assert.deepEqual(restored, book)
  record(restored.exercises[0], { id: '4', type: 'solved', path: 'e1e8' })
  const stats = summary([restored])
  assert.equal(stats.accuracy, '25%')
  assert.equal(stats.solved, 1)
  assert.equal(stats.errors.length, 1)
  assert.equal(stats.errors[0].item.id, second.id)
  data.data.books[0].exercises[0].tracking.history[0].at = 'sem data'
  assert.throws(() => readBackup(data), /histórico/)
})

test('Dias repetidos contam uma vez e não há fila geral por tempo', () => {
  const book = fixture()
  touch(book.chapters[0], true, new Date(2026, 0, 1, 16))
  touch(book.exercises[0], true, new Date(2026, 0, 1, 17))
  touch(book.exercises[1], true, new Date(2026, 0, 2, 9))
  const stats = summary([book], new Date(2026, 0, 8, 12))
  assert.equal(stats.days.size, 2)
  assert.equal(stats.stale, undefined)
})

test('PGN do livro mantém capítulos, categoria, FEN, comentários e marcações', () => {
  const book = importPgn(
    '1. e4 {Importante [%cal Gf1c4]} e5 2. Nf3 (2. Bc4 {Bispo}) *',
    'Meu teste',
    'Meio-jogo',
  )
  const [last] = fromFen('7k/P7/8/8/8/8/8/7K w - - 0 45', 'Promoção', 'Finais').chapters
  book.chapters.push(last)
  const exported = importPgn(exportRepertoire(book))
  assert.equal(exported.chapters.length, 2)
  assert.equal(exported.chapters[1].category, 'Finais')
  assert.equal(exported.chapters[0].category, 'Meio-jogo')
  assert.equal(exported.chapters[1].root.fen, last.root.fen)
  assert.equal(exported.chapters[0].root.children[0].comment, 'Importante [%cal Gf1c4]')
})

test('Recusa erro de schema, lance nulo e FEN com reis adjacentes', () => {
  assert.throws(() => readBook({ ...demo, chapter: 'Teste' }), /desconhecido/)
  assert.throws(() => readBook({ ...demo, chapters: [{ title: 'X', moves: [{ move: '--' }] }] }), /ilegal/)
  assert.throws(() => fromFen('8/8/8/8/8/8/2k5/2K5 w - - 0 1', 'Reis'), /FEN inválida/)
})
