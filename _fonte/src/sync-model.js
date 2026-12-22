import { readBackup, writeBook } from './chess-data.js'

// The server stores only compact, portable book data. Each game and its progress
// are separate so moving a piece does not upload an entire book.
export function documents(books) {
  const docs = { shelf: JSON.stringify(books.map((b) => b.id)) }
  for (const book of books) {
    const { chapters, exercises, ...meta } = writeBook(book)
    docs['b:' + book.id] = JSON.stringify({
      ...meta,
      chapters: chapters.map((c) => c.id),
      exercises: exercises.map((e) => e.id),
    })
    for (const [prefix, progress, items] of [
      ['c', 'p', chapters],
      ['e', 'q', exercises],
    ]) {
      for (const { tracking, repertoire, studied, bookmark, stats, ...item } of items) {
        const suffix = ':' + book.id + ':' + item.id
        docs[prefix + suffix] = JSON.stringify(item)
        docs[progress + suffix] = JSON.stringify({ tracking, repertoire, studied, bookmark, stats })
      }
    }
  }
  return docs
}

export function difference(base, next) {
  const patch = {}
  for (const key of new Set([...Object.keys(base), ...Object.keys(next)])) {
    if (base[key] !== next[key]) patch[key] = next[key] ?? null
  }
  return patch
}

export function applyPatch(base, changes) {
  const result = { ...base }
  for (const [key, body] of Object.entries(changes)) {
    if (
      !/^(shelf|b:[a-z0-9_-]{1,100}|[cepq]:[a-z0-9_-]{1,100}:[a-z0-9_-]{1,100})$/i.test(key) ||
      (body !== null && typeof body !== 'string')
    )
      throw Error('Documento de sincronização inválido.')
    if (body === null) delete result[key]
    else result[key] = body
  }
  return result
}

export function bytes(docs) {
  const enc = new TextEncoder()
  return Object.values(docs).reduce((sum, body) => sum + enc.encode(body).length, 0)
}

function unpack(docs) {
  const read = (slot) => {
    if (typeof docs[slot] !== 'string') throw Error('A biblioteca recebida está incompleta.')
    return JSON.parse(docs[slot])
  }
  return read('shelf').map((id) => {
    const book = read('b:' + id)
    if (book.id !== id) throw Error('Identificador de livro inválido.')
    for (const [key, prefix, stats] of [
      ['chapters', 'c', 'p'],
      ['exercises', 'e', 'q'],
    ]) {
      book[key] = book[key].map((itemId) => {
        const suffix = ':' + id + ':' + itemId
        const item = { ...read(prefix + suffix), ...read(stats + suffix) }
        if (item.id !== itemId) throw Error('Identificador de item inválido.')
        return item
      })
    }
    return book
  })
}

function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false
  if (Array.isArray(a) && a.length !== b.length) return false
  for (const key of Object.keys(a)) if (!same(a[key], b[key])) return false
  for (const key of Object.keys(b)) if (!Object.hasOwn(a, key) && b[key] !== undefined) return false
  return true
}
const distinct = (a = [], b = []) => [...new Set([...a, ...b])]
const EMPTY = { visits: 0, last: '', days: [], completed: [], history: [], pending: false }
const moreRecent = (left, right, field = 'at') =>
  (left?.[field] || '') > (right?.[field] || '') ? left : right

function joinTracking(base = EMPTY, local = EMPTY, remote = EMPTY) {
  if (same(local, base) || same(local, remote)) return remote
  if (same(remote, base)) return local
  const sessions = new Map(remote.history.map((x) => [x.id, x]))
  for (const row of local.history) {
    const old = sessions.get(row.id)
    if (
      !old ||
      (old.result === 'open' &&
        (row.result !== 'open' ||
          old.moves.length < row.moves.length ||
          old.mistakes.length < row.mistakes.length ||
          row.hint))
    )
      sessions.set(row.id, row)
  }
  const history = [...sessions.values()].sort((a, b) => a.at.localeCompare(b.at))
  const recent = moreRecent(local, remote, 'last')
  const lastResult = history.findLast(
    (s) => s.result === 'clean' || s.result === 'revealed' || s.mistakes.length,
  )
  return {
    visits: Math.max(local.visits, remote.visits, local.visits + remote.visits - base.visits),
    last: recent.last,
    days: distinct(local.days, remote.days).sort(),
    completed: distinct(remote.completed, local.completed),
    history,
    pending: lastResult ? lastResult.result !== 'clean' : recent.pending,
  }
}

function joinSchedule(base = {}, local = {}, remote = {}, localLater) {
  const result = {}
  for (const color of ['w', 'b']) {
    const a = local[color],
      b = remote[color],
      o = base[color]
    if (!a && !b) continue
    if (!a || !b || same(a, b) || same(a, o) || same(b, o)) {
      result[color] = same(a, o) ? b : a || b
      continue
    }
    const latest = localLater ? a : b
    const rounds = Math.max(a.rounds, b.rounds, a.rounds + b.rounds - (o?.rounds || 0))
    const hits = Math.max(a.hits, b.hits, a.hits + b.hits - (o?.hits || 0))
    result[color] = { ...latest, rounds, hits: Math.min(hits, rounds) }
  }
  return Object.keys(result).length ? result : undefined
}

function combineStats(a, b, history = []) {
  // Sessions have stable IDs, including attempts made offline. Legacy counters
  // without history remain a lower bound after restoring an old backup.
  const counts = { solved: 0, errors: 0, revealed: 0 }
  for (const row of history) {
    counts.errors += row.mistakes.length
    if (row.result === 'revealed') counts.revealed++
    if (['clean', 'assisted'].includes(row.result)) counts.solved++
  }
  for (const key in counts) counts[key] = Math.max(counts[key], a[key], b[key])
  return counts
}

class Collision extends Error {}
function fields(base, local, remote, excluded) {
  const result = Object.create(null)
  for (const key of distinct(Object.keys(remote), Object.keys(local))) {
    if (excluded.includes(key)) continue
    const a = local[key],
      b = remote[key],
      o = base?.[key]
    if (same(a, b) || same(a, o)) result[key] = b
    else if (same(b, o)) result[key] = a
    else if (!base && !a) result[key] = b
    else if (!base && !b) result[key] = a
    else if ((key === 'note' || key === 'comment') && a && b) {
      const parts = distinct(b.split('\n\n— Outra versão —\n\n'), a.split('\n\n— Outra versão —\n\n'))
      result[key] = parts.join('\n\n— Outra versão —\n\n')
    } else throw new Collision()
  }
  return result
}

function byKey(list = [], key = 'id') {
  return new Map(list.map((it) => [it[key], it]))
}
function joinMoves(base = [], local = [], remote = []) {
  const result = []
  const a = byKey(local, 'move'),
    b = byKey(remote, 'move'),
    o = byKey(base, 'move')
  for (const [san, r] of b) {
    const l = a.get(san),
      old = o.get(san)
    if (!l || same(l, r) || same(l, old)) result.push(r)
    else if (same(r, old)) result.push(l)
    else {
      const move = fields(old, l, r, ['children'])
      const children = joinMoves(old?.children, l.children, r.children)
      if (children.length) move.children = children
      result.push(move)
    }
  }
  for (const [san, l] of a) if (!b.has(san)) result.push(l)
  return result
}

function joinItem(base, a, b) {
  const result = fields(base, a, b, ['tracking', 'repertoire', 'bookmark', 'stats', 'moves'])
  if (a.tracking || b.tracking) result.tracking = joinTracking(base?.tracking, a.tracking, b.tracking)
  if (a.moves && b.moves) {
    result.moves = joinMoves(base?.moves, a.moves, b.moves)
    result.bookmark = moreRecent(a.bookmark, b.bookmark)
    result.repertoire = joinSchedule(
      base?.repertoire,
      a.repertoire,
      b.repertoire,
      (a.tracking?.last || '') > (b.tracking?.last || ''),
    )
  } else {
    result.stats = combineStats(a.stats, b.stats, result.tracking?.history)
  }
  return result
}

export function mergeLists(base = [], local = [], remote = [], onConflict = () => {}) {
  const result = []
  const a = byKey(local),
    b = byKey(remote),
    o = byKey(base)
  // Preserve a local reorder if the remote order was unchanged.
  const order = same([...b.keys()], [...o.keys()])
    ? distinct([...a.keys()], [...b.keys()])
    : distinct([...b.keys()], [...a.keys()])
  for (const id of order) {
    const l = a.get(id),
      r = b.get(id),
      old = o.get(id)
    if (same(l, r) || same(l, old)) {
      if (r) result.push(r)
      continue
    }
    if (same(r, old)) {
      if (l) result.push(l)
      continue
    }
    if (!l || !r) {
      result.push(l || r)
      onConflict()
      continue
    }
    try {
      if (l.chapters) {
        const meta = fields(old, l, r, ['chapters', 'exercises'])
        for (const key of ['chapters', 'exercises'])
          meta[key] = mergeLists(old?.[key], l[key], r[key], onConflict)
        result.push(meta)
      } else result.push(joinItem(old, l, r))
    } catch (error) {
      if (!(error instanceof Collision)) throw error
      // Incompatible edits such as two solutions to the same exercise are kept separately.
      result.push(r, { ...l, id: crypto.randomUUID(), title: l.title + ' · cópia em conflito' })
      onConflict()
    }
  }
  return result
}

export function reconcile(state, response, defaults = []) {
  const previous = state.cloud.base
  const docs = applyPatch(previous, response.changes)
  const remote = unpack(docs)
  if (!remote.length) throw Error('A biblioteca recebida está vazia.')
  const validate = (books) =>
    readBackup({ format: 'gambito-backup', version: 1, data: { books, preferences: state.preferences } })
  // A malformed remote snapshot must never become a new merge base.
  const checked = validate(remote)
  const first = !previous.shelf
  const baseline = first ? defaults.map(writeBook) : unpack(previous)
  let conflicts = 0
  const local = state.books.map(writeBook)
  // A new device must not delete remote books just because they aren't installed locally.
  const common = first ? baseline.filter((book) => local.some((b) => b.id === book.id)) : baseline
  const merged = mergeLists(common, local, remote, () => conflicts++)
  if (!merged.length) {
    merged.push(...local)
    conflicts++
  }
  const result = same(remote, merged) ? checked : validate(merged)
  result.cloud = {
    ...state.cloud,
    revision: response.revision,
    base: docs,
    bytes: bytes(docs),
    conflicts: (state.cloud.conflicts || 0) + conflicts,
    dirty: true,
  }
  return result
}
