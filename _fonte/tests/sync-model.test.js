import test from 'node:test'
import assert from 'node:assert/strict'
import { readBook, DEFAULT_FEN, importPgn } from '../src/chess-data.js'
import { record, study } from '../src/progress.js'
import { applyPatch, difference, documents, reconcile } from '../src/sync-model.js'

const base = () =>
  readBook(
    {
      format: 'gambito-book',
      version: 1,
      id: 'livro',
      title: 'Teste',
      chapters: [{ id: 'partida', title: 'Centro', category: 'Partidas', moves: [{ move: 'e4' }] }],
      exercises: [
        { id: 'posicao', title: 'Tática', prompt: 'Jogue', fen: DEFAULT_FEN, solution: [{ move: 'e4' }] },
      ],
    },
    { keepId: true },
  )
const context = () => ({
  books: [base()],
  preferences: { bookId: 'livro', theme: 'light' },
  cloud: { base: documents([base()]), revision: 4 },
})
const merge = (s, b) => reconcile(s, { revision: 5, changes: difference(s.cloud.base, documents([b])) })

test('Nova instalação mantém a nuvem e evita reenviar livros iguais', () => {
  const state = context()
  state.cloud = { base: {}, revision: 0 }
  const doc = documents([base(), { ...base(), id: 'pessoal' }])
  const result = reconcile(state, { revision: 5, changes: doc }, [base()])
  assert.equal(result.books.length, 2)
  assert.deepEqual(difference(doc, documents(result.books)), {})
  assert.equal(result.preferences.theme, 'light')
  assert.equal(result.cloud.revision, 5)
})

test('Notas simultâneas e variantes diferentes sobrevivem na mesma partida', () => {
  const s = context(),
    r = base(),
    l = s.books[0]
  const a = l.chapters[0].root.children[0],
    b = r.chapters[0].root.children[0]
  a.note = 'Campo central'
  b.note = 'Procure a ruptura'
  a.children = [{ move: 'e5', children: [], nags: [], personal: true }]
  b.children = [{ move: 'c5', children: [], nags: [], personal: true }]
  l.chapters[0].bookmark = { at: '2026-12-01T00:00:00Z', path: 'e2e4/e7e5' }
  r.chapters[0].bookmark = { at: '2026-12-02T00:00:00Z', path: 'e2e4/c7c5' }
  const result = merge(s, r),
    ch = result.books[0].chapters[0],
    move = ch.root.children[0]
  assert.match(move.note, /Campo central/)
  assert.match(move.note, /Procure a ruptura/)
  assert.deepEqual(
    move.children.map((v) => v.move),
    ['c5', 'e5'],
  )
  assert.equal(ch.bookmark.path, 'e2e4/c7c5')
  assert.equal(result.cloud.conflicts, 0)
  const again = merge(result, result.books[0])
  assert.equal(again.books[0].chapters[0].root.children[0].note, move.note)
})

test('Histórico de tentativas offline é unido por ID e considera o último acerto limpo', () => {
  const s = context(),
    r = base(),
    l = s.books[0]
  const a = l.exercises[0],
    b = r.exercises[0]
  record(a, { type: 'errors', san: 'a4', id: 'erro' })
  a.tracking.history[0].at = '2026-01-01T00:00:00Z'
  record(b, { type: 'solved', path: 'e2e4', id: 'resolvido' })
  b.tracking.history[0].at = '2026-01-02T00:00:00Z'
  const result = merge(s, r)
  const ex = result.books[0].exercises[0]
  assert.deepEqual(ex.stats, { errors: 1, solved: 1, revealed: 0 })
  assert.equal(ex.tracking.history.length, 2)
  assert.equal(ex.tracking.pending, false)
  const again = merge(result, result.books[0]).books[0].exercises[0]
  assert.deepEqual(again.stats, ex.stats)
  assert.equal(again.tracking.history.length, 2)
})

test('O mesmo exercício com duas soluções incompatíveis vira duas cópias', () => {
  const s = context(),
    r = base()
  s.books[0].exercises[0].root.children[0].move = 'c4'
  r.exercises[0].root.children[0].move = 'd4'
  const result = merge(s, r)
  const list = result.books[0].exercises
  assert.equal(result.cloud.conflicts, 1)
  assert.notEqual(list[0].id, list[1].id)
  assert.match(list[1].title, /cópia em conflito/)
  assert.deepEqual(
    list.map((item) => item.root.children[0].move),
    ['d4', 'c4'],
  )
})

test('Exclusão comum se propaga e uma edição concorrente é recuperada', () => {
  const s = context(),
    r = base()
  r.chapters = []
  assert.equal(merge(s, r).books[0].chapters.length, 0)
  s.books[0].chapters[0].root.note = 'Preservar'
  const merged = merge(s, r)
  assert.equal(merged.books[0].chapters[0].root.note, 'Preservar')
  assert.equal(merged.cloud.conflicts, 1)
  const docs = documents([r])
  assert.deepEqual(applyPatch(s.cloud.base, difference(s.cloud.base, docs)), docs)
})

test('Só o documento de progresso precisa mudar depois de avançar no tabuleiro', () => {
  const s = context(),
    item = s.books[0].chapters[0]
  study(item, item.root.children[0], true)
  assert.deepEqual(Object.keys(difference(s.cloud.base, documents(s.books))), ['p:livro:partida'])
})

test('Dados incompletos ou inválidos são rejeitados antes de trocar a base', () => {
  const s = context(),
    copy = structuredClone(s.cloud.base)
  for (const changes of [
    { 'b:livro': null },
    { 'c:livro:partida': '{}' },
    { shelf: '[]' },
    { 'b:inv:alido': '[]' },
    { shelf: '["livro","livro"]' },
    { 'p:livro:partida': '{"tracking":3}' },
  ]) {
    assert.throws(() => reconcile(s, { revision: 5, changes }))
    assert.deepEqual(s.cloud.base, copy)
  }
})
test('Importação de torneio separa jogadores, preserva evento, comentários e variantes', () => {
  const pgn =
    '[Event "Copa"]\n[White "Ana"]\n[Black "Rui"]\n\n1. e4 {Centro} e5 (1... c5) *\n\n[Event "Copa"]\n[White "Leo"]\n[Black "Eva"]\n\n1. d4 d5 *'
  const b = importPgn(pgn, 'Jogos', 'Partidas')
  assert.deepEqual(
    b.chapters.map((it) => it.title),
    ['Ana × Rui', 'Leo × Eva'],
  )
  assert.equal(b.chapters[0].tags.Event, 'Copa')
  assert.equal(b.chapters[0].root.children[0].comment, 'Centro')
  assert.equal(b.chapters[0].root.children[0].children.length, 2)
})
