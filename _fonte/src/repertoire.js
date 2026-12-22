import { dayKey, touch } from './progress.js'
import { getNode } from './chess-data.js'

export const intervals = [1, 3, 7, 14, 30, 60]
export function isOpening(chapter) {
  return chapter && !chapter.stats && (chapter.category ?? 'Aberturas') === 'Aberturas'
}

export function trainable(chapter, color) {
  if (!isOpening(chapter) || !chapter.root.children.length) return false
  return (
    chapter.root.fen.split(' ')[1] === color || chapter.root.children.some((next) => next.children.length)
  )
}

export function readSchedule(raw) {
  if (raw === undefined) return undefined
  const result = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Agenda de abertura inválida.')
  for (const [color, data] of Object.entries(raw)) {
    if (
      !['w', 'b'].includes(color) ||
      !data ||
      !Number.isInteger(data.level) ||
      data.level < 0 ||
      data.level > intervals.length ||
      !Number.isSafeInteger(data.rounds) ||
      data.rounds < 1 ||
      !Number.isSafeInteger(data.hits) ||
      data.hits < 0 ||
      data.hits > data.rounds ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.due) ||
      !Number.isFinite(Date.parse(data.due)) ||
      new Date(data.due).toISOString().slice(0, 10) !== data.due ||
      !data.choices ||
      Array.isArray(data.choices) ||
      typeof data.choices !== 'object' ||
      !Object.entries(data.choices).every(
        ([path, n]) => /^[a-h1-8qnr/]*$/.test(path) && Number.isSafeInteger(n) && n >= 0,
      )
    )
      throw Error('Agenda de abertura inválida.')
    result[color] = data
  }
  return result
}

export function scheduleRound(chapter, color, clean, choices, time = new Date()) {
  if (!trainable(chapter, color)) throw Error('Escolha uma abertura com lances para essa cor.')
  touch(chapter, true, time)
  chapter.repertoire ??= {}
  const prev = chapter.repertoire[color]
  const today = dayKey(time)
  const early = prev && prev.due > today
  const level = !clean ? 0 : Math.min(intervals.length, (prev?.level ?? 0) + (early ? 0 : 1))
  const next = new Date(time)
  next.setDate(next.getDate() + (intervals[level - 1] ?? 0))
  const due = early && clean ? prev.due : dayKey(next)
  return (chapter.repertoire[color] = {
    level,
    due,
    rounds: (prev?.rounds ?? 0) + 1,
    hits: (prev?.hits ?? 0) + Number(clean),
    choices: clean ? choices : (prev?.choices ?? {}),
  })
}
export function queue(books, today = dayKey()) {
  const result = []
  for (const book of books)
    for (const chapter of book.chapters)
      for (const color of ['w', 'b']) {
        if (!trainable(chapter, color)) continue
        const schedule = chapter.repertoire?.[color]
        if (schedule) result.push({ book, chapter, color, schedule, ready: schedule.due <= today })
      }
  return result.sort((a, b) => a.schedule.due.localeCompare(b.schedule.due))
}
export function reply(chapter, session) {
  const node = getNode(chapter.root, session.path)
  const moves = node.path ? node.children : node.children.filter((n) => n.children.length)
  const options = moves.length ? moves : node.children
  if (!options.length) return
  const n = session.choices[node.path] ?? 0
  const move = options[n % options.length]
  session.choices[node.path] = n + 1
  session.path = move.path
  return move
}
