import { readSchedule } from './repertoire.js'
import bookSchema from '../examples/Gambito-Livro.schema.json' with { type: 'json' }
import { readTracking } from './progress.js'
import { Chess, DEFAULT_POSITION } from 'chess.js'
import { parseGames } from '@mliebelt/pgn-parser'

export const MAX_BYTES = 12 * 1024 * 1024
export const DEFAULT_FEN = DEFAULT_POSITION

const NAGS = /^(?:\$\d{1,3})$/
const RESULTS = new Set(['1-0', '0-1', '1/2-1/2', '*'])
const ID = /^[a-zA-Z0-9_-]{1,100}$/
const RECORD = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

function requireValue(condition, message) {
  if (!condition) throw new Error(message)
}

function textValue(value, label, required = false) {
  if (value === undefined && !required) return ''
  requireValue(
    typeof value === 'string' && (!required || value.trim()),
    label + ' deve ser um texto' + (required ? ' preenchido.' : '.'),
  )
  return value.trim()
}

function checkFields(record, definition, label) {
  for (const key of Object.keys(record)) {
    if (!Object.hasOwn(definition.properties, key))
      throw new Error(label + ' · campo desconhecido “' + key + '”.')
    requireValue(record[key] !== null, label + ' · o campo ' + key + ' não pode ser nulo.')
  }
}

function checkId(value, fallback, label) {
  const id = value ?? fallback
  requireValue(typeof id === 'string' && ID.test(id), label + ' tem um ID inválido.')
  return id
}

function newGame(fen, label) {
  try {
    if (fen && fen.split(/\s+/).length !== 6) throw new Error('Informe todos os seis campos.')
    const position = new Chess(fen || DEFAULT_FEN)
    const opposite = position.turn() === 'w' ? 'b' : 'w'
    const [king] = position.findPiece({ type: 'k', color: opposite })
    if (position.isAttacked(king, position.turn()))
      throw new Error('O rei do lado que acabou de jogar está em xeque.')
    return position
  } catch (error) {
    throw new Error(label + ' tem uma FEN inválida. ' + error.message)
  }
}

export function applyMove(chess, move) {
  try {
    if (move == null || (typeof move === 'string' && move.trim() === '--')) return null
    return chess.move(move)
  } catch {
    return null
  }
}

function readSource(raw, label) {
  if (raw === undefined) return
  requireValue(RECORD(raw), label + ' · fonte inválida.')
  checkFields(raw, bookSchema.$defs.source, label)
  const lines = raw.lines ?? []
  requireValue(Array.isArray(lines), label + ' · variantes inválidas.')
  return {
    es: textValue(raw.es, label + ' · original', true),
    page: textValue(raw.page, label + ' · página', true),
    ...(raw.editor && { editor: textValue(raw.editor, label + ' · nota de edição') }),
    ...(lines.length && {
      lines: lines.map((line) => {
        requireValue(RECORD(line), label + ' · referência inválida.')
        checkFields(line, bookSchema.$defs.reference, label)
        const { from, san } = line
        requireValue(
          Number.isInteger(from) &&
            from >= 0 &&
            Array.isArray(san) &&
            san.length > 0 &&
            from + san.length <= 600,
          label + ' · sequência inválida.',
        )
        return { from, san: san.map((move) => textValue(move, label + ' · lance da variante', true)) }
      }),
    }),
  }
}

export function resolveLine(line, { from, san }) {
  const moves = []
  let parent = line[from]
  for (const move of san) {
    const next = parent?.children.find((child) => child.move === move)
    if (!next) return []
    moves.push(next)
    parent = next
  }
  return moves
}

function positionNode(chess, source, path, move) {
  return {
    path,
    move: move?.san ?? '',
    from: move?.from,
    to: move?.to,
    fen: chess.fen(),
    ply: path ? path.split('/').length : 0,
    children: [],
    comment: source.comment ?? '',
    ...(source.source && { source: source.source }),
    note: source.note ?? '',
    nags: source.nags ?? [],
    personal: source.personal === true,
  }
}

export function createChild(chess, parent, move, source = {}) {
  const path = [parent.path, move.lan].filter(Boolean).join('/')
  return positionNode(chess, source, path, move)
}

function compileChildren(chess, parent, list, label, privateFields) {
  requireValue(Array.isArray(list), label + ' deve ter uma lista de lances.')
  requireValue(parent.ply < 600 || list.length === 0, label + ' excede 600 meias-jogadas na mesma linha.')
  const siblings = new Set()
  for (const item of list) {
    requireValue(RECORD(item), label + ' contém um lance inválido.')
    if (!privateFields) checkFields(item, bookSchema.$defs.move, label)
    const san = textValue(item.move, label + ' · lance', true)
    const move = applyMove(chess, san)
    requireValue(
      move,
      label + ' · lance ilegal "' + san + '" após ' + (parent.path || 'a posição inicial') + '.',
    )
    requireValue(
      !siblings.has(move.lan),
      label + ' repete o lance "' + move.san + '" na mesma posição. Agrupe as continuações em children.',
    )
    siblings.add(move.lan)
    const nags = item.nags ?? []
    requireValue(
      Array.isArray(nags) && nags.every((nag) => typeof nag === 'string' && NAGS.test(nag)),
      label + ' tem um NAG inválido.',
    )
    requireValue(new Set(nags).size === nags.length, label + ' tem um NAG duplicado.')
    const node = createChild(chess, parent, move, {
      source: readSource(item.source, label),
      comment: textValue(item.comment, label + ' · comentário'),
      note: privateFields ? textValue(item.note, label + ' · nota') : '',
      personal: privateFields && item.personal === true,
      nags: [...new Set(nags)],
    })
    parent.children.push(node)
    compileChildren(chess, node, item.children ?? [], label, privateFields)
    chess.undo()
  }
}

function readTags(object, label) {
  requireValue(RECORD(object), label + ' · tags deve ser um objeto.')
  const entries = Object.entries(object)
  for (const [key, value] of entries) {
    requireValue(
      /^[A-Za-z0-9_]+$/.test(key) && typeof value === 'string',
      label + ' tem uma tag de PGN inválida.',
    )
  }
  return Object.fromEntries(entries)
}

function idList(items, label) {
  const ids = new Set(items.map((item) => item.id))
  requireValue(ids.size === items.length, label + ' contém IDs repetidos.')
  return items
}

function readChapter(raw, i, privateFields) {
  const label = 'Capítulo ' + (i + 1)
  requireValue(RECORD(raw), label + ' deve ser um objeto.')
  if (!privateFields) checkFields(raw, bookSchema.$defs.chapter, label)
  const title = textValue(raw.title, label + ' · título', true)
  const chess = newGame(textValue(raw.fen, label + ' · FEN', raw.fen !== undefined), label)
  const root = positionNode(
    chess,
    {
      source: readSource(raw.source, label),
      comment: textValue(raw.comment, label + ' · comentário inicial'),
      note: privateFields ? textValue(raw.note, label + ' · nota inicial') : '',
    },
    '',
  )
  compileChildren(chess, root, raw.moves ?? [], label, privateFields)
  const tags = readTags(raw.tags ?? {}, label)
  if (tags.GambitoBook === 'zurique-1953' && /^\d+$/.test(tags.PlyCount)) {
    // Bronstein also analyzes the unplayed continuations after a draw.
    const played = mainLine(root, Number(tags.PlyCount))
    if (played.length && played.length === Number(tags.PlyCount)) played.at(-1).gameEnd = true
  }
  const line = [root, ...mainLine(root)]
  for (const node of line) {
    for (const ref of node.source?.lines ?? []) {
      requireValue(resolveLine(line, ref).length, label + ' · variante ausente na árvore de lances.')
    }
  }
  const result = raw.result ?? '*'
  requireValue(RESULTS.has(result), label + ' tem um resultado inválido.')
  const startPly = raw.startPly ?? 0
  requireValue(
    Number.isInteger(startPly) && startPly >= 0 && startPly < 601,
    label + ' tem um startPly inválido.',
  )
  return {
    id: checkId(raw.id, 'capitulo-' + (i + 1), label),
    title,
    description: textValue(raw.description, label + ' · descrição'),
    tags,
    result,
    startPly,
    category: category(raw.category),
    tracking: privateFields ? readTracking(raw.tracking) : undefined,
    repertoire: privateFields ? readSchedule(raw.repertoire) : undefined,
    studied: privateFields && raw.studied === true,
    ...(privateFields &&
    typeof raw.bookmark?.path === 'string' &&
    raw.bookmark.path.length < 3601 &&
    typeof raw.bookmark.at === 'string' &&
    Number.isFinite(Date.parse(raw.bookmark.at)) &&
    getNode(root, raw.bookmark.path)
      ? { bookmark: { path: raw.bookmark.path, at: raw.bookmark.at } }
      : {}),
    root,
  }
}

export const categories = ['Aberturas', 'Meio-jogo', 'Finais', 'Partidas']
function category(value) {
  requireValue(
    value === undefined || categories.includes(value),
    'Categoria inválida. Use Aberturas, Meio-jogo, Finais ou Partidas.',
  )
  return value ?? 'Aberturas'
}

const EMPTY_STATS = { solved: 0, errors: 0, revealed: 0 }

function readStats(raw, label) {
  if (raw === undefined) return { ...EMPTY_STATS }
  requireValue(RECORD(raw), label + ' · stats deve ser um objeto.')
  const entries = Object.keys(EMPTY_STATS).map((key) => {
    const count = raw[key] ?? 0
    requireValue(Number.isSafeInteger(count) && count >= 0, label + ' tem uma contagem inválida.')
    return [key, count]
  })
  return Object.fromEntries(entries)
}

function readExercise(raw, i, privateFields) {
  const label = 'Exercício ' + (i + 1)
  requireValue(RECORD(raw), label + ' deve ser um objeto.')
  if (!privateFields) checkFields(raw, bookSchema.$defs.exercise, label)
  const fen = textValue(raw.fen, label + ' · FEN', true)
  const chess = newGame(fen, label)
  const root = positionNode(chess, {}, '')
  compileChildren(chess, root, raw.solution, label + ' · solução', false)
  requireValue(root.children.length, label + ' precisa de ao menos um lance na solução.')
  return {
    id: checkId(raw.id, 'exercicio-' + (i + 1), label),
    title: textValue(raw.title, label + ' · título', true),
    prompt: textValue(raw.prompt, label + ' · enunciado', true),
    theme: textValue(raw.theme, label + ' · tema'),
    hint: textValue(raw.hint, label + ' · dica'),
    explanation: textValue(raw.explanation, label + ' · explicação'),
    note: privateFields ? textValue(raw.note, label + ' · nota') : '',
    tracking: privateFields ? readTracking(raw.tracking) : undefined,
    stats: readStats(privateFields ? raw.stats : undefined, label),
    root,
  }
}

export function readBook(raw, { privateFields = false, keepId = false } = {}) {
  requireValue(
    RECORD(raw) && raw.format === 'gambito-book' && raw.version === 1,
    'O livro precisa de format "gambito-book" e version 1.',
  )
  if (!privateFields) {
    checkFields(raw, bookSchema, 'Livro')
    if (raw.id !== undefined) checkId(raw.id, undefined, 'Livro')
  }
  const chapters = raw.chapters ?? []
  const exercises = raw.exercises ?? []
  requireValue(
    Array.isArray(chapters) &&
      Array.isArray(exercises) &&
      ((privateFields && keepId) || chapters.length + exercises.length > 0),
    'Inclua ao menos um capítulo ou exercício.',
  )
  return {
    id: keepId ? checkId(raw.id, undefined, 'Livro') : crypto.randomUUID(),
    title: textValue(raw.title, 'Título do livro', true),
    author: textValue(raw.author, 'Autor'),
    description: textValue(raw.description, 'Descrição do livro'),
    chapters: idList(
      chapters.map((item, i) => readChapter(item, i, privateFields)),
      'O livro',
    ),
    exercises: idList(
      exercises.map((item, i) => readExercise(item, i, privateFields)),
      'O livro',
    ),
  }
}

function writeNode(node) {
  return {
    move: node.move,
    ...(node.comment && { comment: node.comment }),
    ...(node.source && { source: node.source }),
    ...(node.note && { note: node.note }),
    ...(node.nags.length && { nags: node.nags }),
    ...(node.personal && { personal: true }),
    ...(node.children.length && { children: node.children.map(writeNode) }),
  }
}

export function writeBook(book) {
  return {
    format: 'gambito-book',
    version: 1,
    id: book.id,
    title: book.title,
    author: book.author,
    description: book.description,
    chapters: book.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      description: chapter.description,
      fen: chapter.root.fen,
      comment: chapter.root.comment,
      ...(chapter.root.source && { source: chapter.root.source }),
      note: chapter.root.note,
      result: chapter.result,
      tags: chapter.tags,
      startPly: chapter.startPly,
      category: chapter.category,
      tracking: chapter.tracking,
      repertoire: chapter.repertoire,
      studied: chapter.studied,
      ...(chapter.bookmark && { bookmark: chapter.bookmark }),
      moves: chapter.root.children.map(writeNode),
    })),
    exercises: book.exercises.map((exercise) => ({
      id: exercise.id,
      title: exercise.title,
      prompt: exercise.prompt,
      fen: exercise.root.fen,
      theme: exercise.theme,
      hint: exercise.hint,
      explanation: exercise.explanation,
      tracking: exercise.tracking,
      stats: exercise.stats,
      note: exercise.note,
      solution: exercise.root.children.map(writeNode),
    })),
  }
}

export function getNode(root, path) {
  let node = root
  if (!path) return node
  let prefix = ''
  for (const step of path.split('/')) {
    prefix = prefix ? prefix + '/' + step : step
    node = node.children.find((child) => child.path === prefix)
    if (!node) return undefined
  }
  return node
}

export function mainLine(root, limit = Infinity) {
  const nodes = []
  while (!root.gameEnd && root.children.length && nodes.length < limit) {
    root = root.children[0]
    nodes.push(root)
  }
  return nodes
}

export function pathNodes(root, path) {
  const list = []
  for (const move of path.split('/').filter(Boolean)) {
    const last = list.at(-1) ?? root
    const prefix = [last.path, move].filter(Boolean).join('/')
    const node = last.children.find((child) => child.path === prefix)
    if (!node) break
    list.push(node)
  }
  return list
}

export function moveNumber(parent) {
  const [, turn, , , , number] = parent.fen.split(' ')
  return number + (turn === 'w' ? '.' : '…')
}

function extractAnnotation(comment = '', diag = {}) {
  const encoded = diag?.['gambito-note']
  let note = ''
  if (typeof encoded === 'string' && /^[a-zA-Z0-9_-]+$/.test(encoded)) {
    try {
      const bytes = Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (letter) =>
        letter.charCodeAt(0),
      )
      note = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      const preview = notePreview(note)
      const suffix = 'Minha nota: ' + preview
      if (comment.endsWith(suffix)) comment = comment.slice(0, -suffix.length).trimEnd()
    } catch {
      // Keep the readable PGN comment if the private marker is malformed.
    }
  }
  const annotations = Object.entries(diag ?? {}).filter(
    ([k]) => !['comment', 'gambito-branch', 'gambito-note'].includes(k),
  )
  for (let [key, value] of annotations) {
    key = { colorArrows: 'cal', colorFields: 'csl' }[key] ?? key
    if (value !== null && (typeof value !== 'object' || Array.isArray(value))) {
      comment = (comment + ' [%' + key + ' ' + value + ']').trim()
    }
  }
  return { comment, note, personal: diag?.['gambito-branch'] === '1' }
}

function convertLine(line, parent) {
  for (const item of line) {
    const move = item.notation.notation
    const annotation = extractAnnotation(
      [item.commentMove, item.commentAfter].filter(Boolean).join('\n\n'),
      item.commentDiag,
    )
    let node = parent.find((child) => child.move === move)
    if (!node) {
      node = { move, ...annotation, nags: item.nag ?? [], children: [] }
      parent.push(node)
    } else {
      if (annotation.comment && !node.comment.includes(annotation.comment)) {
        node.comment = [node.comment, annotation.comment].filter(Boolean).join('\n\n')
      }
      node.note ||= annotation.note
      node.nags = [...new Set([...node.nags, ...(item.nag ?? [])])]
    }
    for (const variation of item.variations) convertLine(variation, parent)
    parent = node.children
  }
}

function normalizePgn(source) {
  const pgn = source
    .replace(/^\uFEFF/, '')
    .replace(/^%[^\n]*(?:\n|$)/gm, '')
    .trim()
  // The PGN parser expects a move immediately after its explicit move number.
  const movableComments =
    /"(?:\\.|[^"\\])*"|\{[^}]*\}|;[^\r\n]*|\b(\d+\.(?:\.\.)?)\s*((?:(?:\{[^}]*\}|;[^\r\n]*[\r\n]+)\s*)+)([^\s{}()[\];]+)((?:[ \t]+\$\d+)*)/g
  return pgn.replace(movableComments, (match, number, comments, move, nags) => {
    if (!number) return match
    const wrapped = comments
      .trimEnd()
      .replace(
        /(\{[^}]*\})|;([^\r\n]*)/g,
        (_, braces, line) => braces ?? '{' + safeComment(line.trim()) + '}',
      )
    return number + ' ' + move + nags + ' ' + wrapped + ' '
  })
}

export function importPgn(source, title, group = 'Aberturas') {
  let games
  try {
    games = parseGames(normalizePgn(source))
  } catch (error) {
    const location = error.location?.start
    throw new Error(
      'PGN inválido' +
        (location ? ' na linha ' + location.line + ', coluna ' + location.column : '') +
        '. ' +
        error.message,
    )
  }
  const chapters = games.map((game, i) => {
    const tags = Object.fromEntries(
      Object.entries(game.tags ?? {}).flatMap(([key, data]) => {
        const value =
          key === 'PlyCount' && typeof data === 'number'
            ? String(data)
            : typeof data === 'object'
              ? data?.value
              : data
        return key !== 'messages' && typeof value === 'string' ? [[key, value]] : []
      }),
    )
    const event = tags.Event && tags.Event !== '?' ? tags.Event : ''
    const players = [tags.White, tags.Black].filter((value) => value && value !== '?').join(' × ')
    const moves = []
    convertLine(game.moves, moves)
    return {
      title: (group === 'Partidas' && players) || event || players || 'Partida ' + (i + 1),
      description: group === 'Partidas' ? tags.Opening || (players && event) || '' : '',
      category: categories.includes(tags.GambitoCategory) ? tags.GambitoCategory : group,
      fen: tags.FEN,
      tags,
      moves,
      result: tags.Result || '*',
      ...extractAnnotation(game.gameComment?.comment, game.gameComment),
    }
  })
  requireValue(
    chapters.length && chapters.some((chapter) => chapter.moves.length || chapter.fen),
    'O PGN precisa conter lances ou uma posição FEN.',
  )
  return readBook(
    { format: 'gambito-book', version: 1, title: title || 'Livro importado de PGN', chapters },
    { privateFields: true },
  )
}

function notePreview(note) {
  return safeComment(note).replace(/\s+/g, ' ').trim()
}

function safeComment(text) {
  return text.replaceAll('{', '｛').replaceAll('}', '｝')
}

function pgnAnnotation(node) {
  const parts = []
  if (node.personal) parts.push('[%gambito-branch 1]')
  if (node.note) {
    const bytes = new TextEncoder().encode(node.note)
    const encoded = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
    parts.push('[%gambito-note ' + encoded + ']')
  }
  if (node.comment) parts.push(safeComment(node.comment))
  if (node.source?.editor) parts.push('Nota da edição do app. ' + safeComment(node.source.editor))
  if (node.note) parts.push('Minha nota: ' + notePreview(node.note))
  return parts.length ? '{' + parts.join(' ') + '}' : ''
}

function wrapPgn(tokens) {
  const lines = []
  let line = ''
  for (const token of tokens.filter(Boolean)) {
    if (line && line.length + token.length + 1 > 92) {
      lines.push(line)
      line = ''
    }
    line += (line ? ' ' : '') + token
  }
  if (line) lines.push(line)
  return lines.join('\n')
}

export function exportPgn(chapter) {
  const headers = new Map(
    Object.entries({
      Event: chapter.title,
      Site: '?',
      Date: '????.??.??',
      Round: '?',
      White: '?',
      Black: '?',
      Result: chapter.result,
    }),
  )
  for (const [key, value] of Object.entries(chapter.tags)) {
    if (!['FEN', 'SetUp', 'Result', 'GambitoGuide'].includes(key)) headers.set(key, value)
  }
  headers.set('GambitoCategory', chapter.category ?? 'Aberturas')
  if (chapter.root.fen !== DEFAULT_FEN) {
    headers.set('SetUp', '1')
    headers.set('FEN', chapter.root.fen)
  }
  const tags = [...headers].map(([key, value]) => {
    const escaped = value
      .replace(/[\r\n]/g, ' ')
      .replaceAll('\\', '\\\\')
      .replaceAll('"', '\\"')
    return '[' + key + ' "' + escaped + '"]'
  })
  const tokens = [pgnAnnotation(chapter.root)]
  function line(parent, index, showSiblings) {
    const move = parent.children[index]
    if (!move) return
    const number = moveNumber(parent).replace('…', '...')
    tokens.push(number + ' ' + move.move, ...move.nags, pgnAnnotation(move))
    if (showSiblings) {
      for (let i = 1; i < parent.children.length; i++) {
        tokens.push('(')
        line(parent, i, false)
        tokens.push(')')
      }
    }
    if (move.gameEnd && move.children.length) {
      // A PGN variation begins from the position *before* the preceding move.
      tokens.push('(', number + ' ' + move.move)
      line(move, 0, true)
      tokens.push(')')
    } else {
      line(move, 0, true)
    }
  }
  line(chapter.root, 0, true)
  tokens.push(chapter.result)
  return tags.join('\n') + '\n\n' + wrapPgn(tokens) + '\n'
}

export function fromFen(source, title, category = 'Finais') {
  return readBook({
    format: 'gambito-book',
    version: 1,
    title: title || 'Posição importada',
    chapters: [{ title: title || 'Análise livre', fen: textValue(source, 'FEN', true), category }],
  })
}

export function exportRepertoire(book) {
  return book.chapters.map(exportPgn).join('\n')
}

export function backupToJson(state) {
  return JSON.stringify(
    {
      format: 'gambito-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { books: state.books.map(writeBook), preferences: state.preferences },
    },
    null,
    2,
  )
}

export function readBackup(raw) {
  requireValue(
    RECORD(raw) && raw.format === 'gambito-backup' && raw.version === 1,
    'Selecione um backup JSON do Gambito versão 1.',
  )
  requireValue(
    RECORD(raw.data) && Array.isArray(raw.data.books) && raw.data.books.length,
    'O backup precisa conter a biblioteca.',
  )
  const books = idList(
    raw.data.books.map((book) => readBook(book, { privateFields: true, keepId: true })),
    'O backup',
  )
  const prefs = raw.data.preferences
  const preferences = {
    bookId: books.some((book) => book.id === prefs?.bookId) ? prefs.bookId : books[0].id,
    theme: prefs?.theme === 'light' ? 'light' : 'dark',
    ...(prefs?.zurichInstalled === true && { zurichInstalled: true }),
    ...(['es', 'en'].includes(prefs?.bookLanguage) && { bookLanguage: prefs.bookLanguage }),
  }
  return { books, preferences }
}
