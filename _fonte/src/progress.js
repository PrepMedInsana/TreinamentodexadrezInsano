// All calendar keys follow the local day on the device on which the event occurred.
export function dayKey(time = new Date()) {
  const date = new Date(time)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function dateLabel(iso) {
  return iso ? new Date(iso).toLocaleDateString('pt-BR') : 'Sem revisão'
}
const fresh = (item) => ({
  visits: 0,
  last: '',
  days: [],
  completed: [],
  history: [],
  pending: Boolean(item.stats?.errors || item.stats?.revealed),
})
export const tracking = (item) => item.tracking ?? fresh(item)
export const pending = (item) => tracking(item).pending
export const status = (item) =>
  item.studied ? 'Concluído' : tracking(item).visits ? 'Em andamento' : 'Não iniciado'

export function touch(item, visit = false, time = new Date()) {
  const t = (item.tracking ??= fresh(item))
  if (visit || !t.visits) t.visits++
  t.last = time.toISOString()
  const today = dayKey(time)
  if (!t.days.includes(today)) t.days.push(today)
  return t
}

export function study(item, node, visit) {
  const t = touch(item, visit)
  if (node && node.ply && (node.gameEnd || !node.children.length) && !t.completed.includes(node.path))
    t.completed.push(node.path)
}

export function record(item, event) {
  const t = touch(item)
  let session = t.history.find((row) => row.id === event.id)
  if (!session) {
    session = { id: event.id, at: t.last, moves: [], mistakes: [], hint: false, result: 'open' }
    t.history.push(session)
  }
  session.at = t.last
  if (event.path) session.moves = event.path.split('/')
  switch (event.type) {
    case 'hint':
      session.hint = true
      break
    case 'errors':
      item.stats.errors++
      session.mistakes.push({ ply: session.moves.length, san: event.san })
      t.pending = true
      break
    case 'revealed':
      item.stats.revealed++
      session.result = 'revealed'
      t.pending = true
      break
    case 'solved':
      item.stats.solved++
      session.result = session.mistakes.length || session.hint ? 'assisted' : 'clean'
      if (session.result === 'clean') t.pending = false
      break
  }
}

export function lines(chapter) {
  const seen = new Set(tracking(chapter).completed)
  let total = 0,
    done = 0
  const stack = [...chapter.root.children]
  while (stack.length) {
    const node = stack.pop()
    if (node.children.length) stack.push(...node.children)
    if (node.gameEnd || !node.children.length) {
      total++
      if (seen.has(node.path)) done++
    }
  }
  return { total, done }
}

export function summary(books, today = new Date()) {
  const days = new Set(),
    history = [],
    errors = []
  let total = 0,
    done = 0,
    solved = 0,
    exercises = 0

  for (const book of books) {
    for (const item of [...book.chapters, ...book.exercises]) {
      const t = tracking(item)
      for (const day of t.days) days.add(day)
      const entry = { book, item, mode: item.stats ? 'exercise' : 'study' }
      if (item.stats) {
        exercises++
        if (item.stats.solved) solved++
        for (const row of t.history) history.push({ ...entry, row })
      } else {
        const value = lines(item)
        total += value.total
        done += value.done
      }
      if (item.stats && t.pending) errors.push(entry)
    }
  }
  history.sort((a, b) => b.row.at.localeCompare(a.row.at))

  const closed = history.filter(({ row }) => row.result !== 'open' || row.mistakes.length)
  const clean = closed.filter(({ row }) => row.result === 'clean').length
  const accuracy = closed.length ? Math.round((clean * 100) / closed.length) + '%' : '—'
  return {
    total,
    done,
    solved,
    exercises,
    days,
    history,
    errors,

    clean,
    attempts: closed.length,
    accuracy,
  }
}

export function readTracking(data) {
  if (data === undefined) return undefined
  const validDate = (x) => typeof x === 'string' && Number.isFinite(Date.parse(x))
  const list = (values, check) => Array.isArray(values) && values.every(check)
  const uci = /^[a-h][1-8][a-h][1-8][qrbn]?$/
  const validMove = (m) => typeof m === 'string' && uci.test(m)
  const count = (x) => Number.isSafeInteger(x) && x >= 0
  if (
    !data ||
    !count(data.visits) ||
    !(data.last === '' || validDate(data.last)) ||
    !list(data.days, (day) => validDate(day) && /^\d{4}-\d{2}-\d{2}$/.test(day)) ||
    !list(data.completed, (path) => typeof path === 'string' && path.split('/').every(validMove)) ||
    typeof data.pending !== 'boolean' ||
    !list(
      data.history,
      (row) =>
        row &&
        typeof row.id === 'string' &&
        validDate(row.at) &&
        list(row.moves, validMove) &&
        typeof row.hint === 'boolean' &&
        list(row.mistakes, (err) => err && count(err.ply) && typeof err.san === 'string') &&
        ['open', 'revealed', 'assisted', 'clean'].includes(row.result),
    )
  ) {
    throw new Error('O histórico do backup está incompleto ou inválido.')
  }
  return data
}
