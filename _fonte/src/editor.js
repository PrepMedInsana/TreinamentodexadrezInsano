import { Chess } from 'chess.js'
import { categories, DEFAULT_FEN, readBook, applyMove, fromFen } from './chess-data.js'
import { button, escape } from './views.js'

const types = { k: 'Rei', q: 'Dama', r: 'Torre', b: 'Bispo', n: 'Cavalo', p: 'Peão' }
const name = (code) =>
  types[code.toLowerCase()] + ' · ' + (code === code.toUpperCase() ? 'Brancas' : 'Pretas')
const svg = (code) =>
  code
    ? `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#${code === code.toUpperCase() ? 'w' : 'b'}${code.toLowerCase()}"/></svg>`
    : ''
const squares = Array.from({ length: 64 }, (_, i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8)))
const mini = (action, label) =>
  `<button class="button mini" type="button" data-edit="${action}">${label}</button>`
const field = (key, label, value = '', required = false) =>
  `<label>${label}<input id="ed-${key}" value="${escape(value)}" ${required ? 'required' : ''}/></label>`
const $ = (id) => document.getElementById('ed-' + id)

export function decode(fen) {
  const cells = fen
    .split(' ')[0]
    .replaceAll('/', '')
    .replace(/[1-8]/g, (n) => '.'.repeat(+n))
  return Object.fromEntries(squares.flatMap((sq, i) => (cells[i] === '.' ? [] : [[sq, cells[i]]])))
}
export function placement(board) {
  const ranks = []
  for (let i = 0; i < 64; i += 8)
    ranks.push(
      squares
        .slice(i, i + 8)
        .map((sq) => board[sq] || '.')
        .join('')
        .replace(/\.+/g, (x) => x.length),
    )
  return ranks.join('/')
}
export function validatePosition(fen) {
  const [pieces, turn, castle, ep] = fen.split(/\s+/)
  const board = decode(pieces)
  if (!/^[wb]$/.test(turn) || !/^(?:-|K?Q?k?q?)$/.test(castle)) throw Error('Revise a vez e os roques.')
  if (
    Object.values(board).filter((x) => x === 'k').length !== 1 ||
    Object.values(board).filter((x) => x === 'K').length !== 1
  )
    throw Error('Coloque exatamente um rei de cada cor.')
  for (const [right, king, rook] of [
    ['K', 'e1', 'h1'],
    ['Q', 'e1', 'a1'],
    ['k', 'e8', 'h8'],
    ['q', 'e8', 'a8'],
  ]) {
    if (
      castle.includes(right) &&
      (board[king] !== (king === 'e1' ? 'K' : 'k') || board[rook] !== (king === 'e1' ? 'R' : 'r'))
    )
      throw Error('Direito de roque incompatível com a posição de rei ou torre.')
  }
  if (ep && ep !== '-') {
    const white = turn === 'w'
    if (
      board[ep] ||
      board[ep[0] + (white ? '5' : '4')] !== (white ? 'p' : 'P') ||
      board[ep[0] + (white ? '7' : '2')]
    )
      throw Error('Confira a casa de captura en passant e o peão que avançou duas casas.')
  }
  for (const color of ['w', 'b']) {
    const pieces = Object.values(board).filter((x) =>
      color === 'w' ? x === x.toUpperCase() : x === x.toLowerCase(),
    )
    if (pieces.length > 16 || pieces.filter((x) => x.toLowerCase() === 'p').length > 8)
      throw Error('Há peças ou peões em excesso.')
  }
  return fromFen(fen, 'Validação').chapters[0].root.fen
}
export function parseLines(fen, src, required = true) {
  const tree = []
  const lines = src
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!lines.length && required) throw Error('Grave ou digite uma solução para o exercício.')
  for (const line of lines) {
    const game = new Chess(fen)
    let list = tree
    const tokens = line
      .replace(/\d+\.(?:\.\.)?|\d+…/g, ' ')
      .trim()
      .split(/\s+/)
    for (const raw of tokens) {
      const move = applyMove(game, raw)
      if (!move) throw Error('Lance inválido na sequência — ' + raw + '. Use SAN internacional ou UCI.')
      let node = list.find((item) => item.move === move.san)
      if (!node) {
        node = { move: move.san, children: [] }
        list.push(node)
      }
      list = node.children
    }
  }
  return tree
}
function allLines(root) {
  let lines = []
  function visit(node, path) {
    const next = [...path, node.move]
    if (!node.children.length) lines.push(next.join(' '))
    for (const child of node.children) visit(child, next)
  }
  for (const move of root.children) visit(move, [])
  return lines.join('\n')
}

export function positionDialog(
  api,
  { exercise = false, gameMode = false, fen = DEFAULT_FEN, existing = null } = {},
) {
  const book = api.book()
  const current = api.currentFen()
  let cells = {},
    chosen = 'P',
    flip = false,
    game = null,
    origin = '',
    previous = '',
    snapshot = ''
  const palette = 'KQRBNPkqrbnp'
    .split('')
    .map(
      (code) =>
        `<button type="button" title="${name(code)}" aria-label="${name(code)}" data-piece-code="${code}">${svg(code)}</button>`,
    )
    .join('')
  api.showDialog(
    existing ? 'Editar exercício' : gameMode ? 'Nova partida' : 'Editor de posições',
    `<form id="position-form">
    <div class="ed-grid"><div class="ed-main">
      <div class="ed-tools">${mini('reset', 'Inicial')}${mini('clear', 'Limpar')}${mini('current', 'Posição atual')}${mini('flip', 'Virar')}</div>
      <div id="ed-board" aria-label="Montar posição"></div>
      <div class="palette" id="ed-palette">${palette}</div>
      <div class="ed-tools" id="ed-selection">${mini('erase', 'Borracha')}<small id="ed-active"></small></div>
      <div class="ed-tools">${mini('record', 'Gravar lances')}${mini('undo', 'Desfazer')}${mini('end', 'Terminar linha')}</div>
      <label id="ed-promo">Promoção<select id="ed-promote"><option value="q">Dama</option><option value="r">Torre</option><option value="n">Cavalo</option><option value="b">Bispo</option></select></label>
      <small id="ed-tip"></small>
    </div>
    <div class="ed-fields">
      <small>Livro · ${escape(book.title)}</small>
      <div class="import-options">
      <label>Salvar como<select id="ed-type" ${existing ? 'disabled' : ''}><option value="chapter">Capítulo</option><option value="game" ${gameMode ? 'selected' : ''}>Partida</option><option value="exercise" ${exercise ? 'selected' : ''}>Exercício</option></select></label>
      <label>Lado a jogar<select id="ed-turn"><option value="w">Brancas</option><option value="b">Pretas</option></select></label>
      </div>
      ${field('title', 'Título', existing?.title, true)}
      <div id="ed-game">
        <div class="import-options">${field('white', 'Brancas')}${field('black', 'Pretas')}</div>
        <label>Resultado<select id="ed-result"><option value="*">Em aberto</option><option value="1-0">1–0 · Brancas</option><option value="0-1">0–1 · Pretas</option><option value="1/2-1/2">½–½ · Empate</option></select></label>
        ${field('opening', 'Abertura (opcional)')}
      </div>
      <div id="ed-chapter"><label id="ed-phase">Fase<select id="ed-category">${categories.map((c) => '<option>' + c + '</option>').join('')}</select></label>
      <label>Comentário inicial<textarea id="ed-comment" rows="2"></textarea></label></div>
      <div id="ed-exercise">
      ${field('prompt', 'Enunciado', existing?.prompt || 'Encontre a melhor continuação.')}
      ${field('theme', 'Tema tático', existing?.theme)}
      ${field('hint', 'Dica', existing?.hint)}
      ${field('explanation', 'Explicação', existing?.explanation)}</div>
      <label><span id="ed-seq-label"></span><textarea id="ed-sequence" placeholder="Nh6+ Kh8 Qg8+ Rxg8 Nf7#" rows="2" autocapitalize="off" spellcheck="false">${existing ? escape(allLines(existing.root)) : ''}</textarea></label>
      <small>Grave no tabuleiro ou digite em SAN ou UCI. Uma linha completa por alternativa.</small>
      <details id="ed-details"><summary>FEN, roques e contadores</summary>
        <div class="rights">${['K', 'Q', 'k', 'q'].map((c) => `<label><input type="checkbox" data-right="${c}">${c}</label>`).join('')}</div>
        <small>K e Q permitem roque curto e longo das brancas. k e q valem para as pretas.</small>
        <div class="clocks"><label>En passant<input id="ed-ep" placeholder="-"></label><label>Contador<input type="number" id="ed-half" min="0" required></label><label>Lance<input type="number" id="ed-full" min="1" required></label></div>
        <label>FEN inicial<input id="ed-fen" spellcheck="false" autocapitalize="off"></label>
        <div class="ed-tools">${mini('paste', 'Carregar FEN')}${mini('copy', 'Copiar FEN')}</div>
      </details>
    </div></div>
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions">${button('close', 'Cancelar', null, 'secondary')}<button class="button primary" type="submit">${existing ? 'Salvar alterações' : 'Salvar no livro'}</button></div>
  </form>`,
  )
  const form = document.getElementById('position-form')
  const rights = Array.from(form.querySelectorAll('[data-right]'))
  const error = form.querySelector('.form-error')
  const value = (id) => $(id).value.trim()
  const action = (name) => form.querySelector('[data-edit="' + name + '"]')
  const raw = () =>
    [
      placement(cells),
      value('turn'),
      rights
        .filter((r) => r.checked)
        .map((r) => r.dataset.right)
        .join('') || '-',
      value('ep') || '-',
      value('half'),
      value('full'),
    ].join(' ')
  function read(fen) {
    const [, turn, castle, ep, half, full] = fen.split(' ')
    cells = decode(fen)
    $('turn').value = turn
    for (const r of rights) r.checked = castle.includes(r.dataset.right)
    $('ep').value = ep
    $('half').value = half
    $('full').value = full
    redraw()
  }
  function refreshMode() {
    const puzzle = value('type') === 'exercise'
    const match = value('type') === 'game'
    $('game').hidden = !match
    $('phase').hidden = match
    $('title').required = !match
    $('title').placeholder = match ? 'Opcional se informar os dois jogadores' : ''
    $('chapter').hidden = puzzle
    $('exercise').hidden = !puzzle
    $('seq-label').textContent = puzzle
      ? 'Solução com respostas dos dois lados'
      : match
        ? 'Lances da partida e variantes'
        : 'Linhas iniciais (opcional)'
  }
  function redraw() {
    const shown = game ? decode(game.fen()) : cells
    const order = flip ? [...squares].reverse() : squares
    const targets = origin ? game.moves({ square: origin, verbose: true }).map((m) => m.to) : []
    $('board').innerHTML = order
      .map(
        (sq, i) =>
          `<button type="button" data-cell="${sq}" aria-label="${sq} ${shown[sq] ? name(shown[sq]) : 'vazia'}" class="${(i + Math.floor(i / 8)) % 2 ? 'dark' : ''} ${origin === sq ? 'selected' : ''} ${targets.includes(sq) ? 'legal' : ''}">${svg(shown[sq])}${i % 8 === 0 ? '<i>' + sq[1] + '</i>' : ''}${i >= 56 ? '<em>' + sq[0] + '</em>' : ''}</button>`,
      )
      .join('')
    for (const b of form.querySelectorAll('[data-piece-code]'))
      b.setAttribute('aria-pressed', b.dataset.pieceCode === chosen)
    $('active').textContent = chosen ? name(chosen) + ' · toque para colocar' : 'Toque para apagar'
    $('selection').hidden = $('palette').hidden = !!game
    $('promo').hidden = action('undo').hidden = action('end').hidden = !game
    action('record').hidden = !!game
    for (const key of ['reset', 'current', 'clear', 'paste']) action(key).disabled = !!game
    for (const x of [$('turn'), $('sequence'), ...form.querySelectorAll('#ed-details input')])
      x.disabled = !!game
    $('fen').value = raw()
    $('tip').textContent = game
      ? (game.turn() === 'w' ? 'Brancas' : 'Pretas') + ' jogam. Selecione a peça e o destino.'
      : 'Escolha uma peça e toque numa casa. Toque novamente com a mesma peça para removê-la.'
  }
  function readPosition() {
    if (value('fen') !== raw()) throw Error('Clique em Carregar FEN antes de continuar.')
    return validatePosition(raw())
  }
  function onCell(sq) {
    if (!game) {
      if (!chosen || cells[sq] === chosen) delete cells[sq]
      else {
        if (chosen.toLowerCase() === 'k')
          for (const cell in cells) if (cells[cell] === chosen) delete cells[cell]
        cells[sq] = chosen
      }
      const homes = { K: 'h1', Q: 'a1', k: 'h8', q: 'a8' }
      for (const r of rights) {
        const home = homes[r.dataset.right],
          white = home[1] === '1'
        if (cells[home] !== (white ? 'R' : 'r') || cells['e' + home[1]] !== (white ? 'K' : 'k'))
          r.checked = false
      }
      $('ep').value = '-'
      return
    }
    if (game.get(sq)?.color === game.turn()) {
      origin = origin === sq ? '' : sq
      return
    }
    if (!origin) throw Error('Selecione uma peça da cor que joga.')
    if (!applyMove(game, { from: origin, to: sq, promotion: value('promote') }))
      throw Error('Lance ilegal na gravação.')
    origin = ''
    commitLine()
  }
  function commitLine() {
    $('sequence').value = [previous, game.history().join(' ')].filter(Boolean).join('\n')
  }
  form.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-cell],[data-piece-code],[data-edit]')
    if (!target) return
    error.hidden = true
    try {
      const { cell, pieceCode, edit } = target.dataset
      if (cell) onCell(cell)
      if (pieceCode) chosen = pieceCode
      if (edit === 'flip') flip = !flip
      if (edit === 'clear') read('8/8/8/8/8/8/8/8 w - - 0 1')
      if (edit === 'reset') read(DEFAULT_FEN)
      if (edit === 'current') read(current)
      if (edit === 'erase') chosen = ''
      if (edit === 'paste') {
        const fen = value('fen').replace(/\s+/g, ' ')
        validatePosition(fen)
        read(fen)
      }
      if (edit === 'copy') {
        readPosition()
        try {
          await navigator.clipboard.writeText(raw())
          action('copy').textContent = 'Copiado'
        } catch {
          $('fen').select()
        }
        return
      }
      if (edit === 'record') {
        game = new Chess(readPosition())
        previous = value('sequence')
        origin = ''
      }
      if (edit === 'undo' && game) {
        game.undo()
        origin = ''
        commitLine()
      }
      if (edit === 'end') {
        origin = ''
        game = null
      }
      redraw()
    } catch (err) {
      error.hidden = false
      error.textContent = err.message
      error.scrollIntoView({ block: 'nearest' })
    }
  })
  $('type').onchange = refreshMode
  for (const control of [$('turn'), $('ep'), $('half'), $('full'), ...rights])
    control.oninput = () => {
      $('fen').value = raw()
    }
  read(fen)
  refreshMode()
  api.handleForm('#position-form', async () => {
    const fen = readPosition()
    const puzzle = value('type') === 'exercise'
    const tree = parseLines(fen, value('sequence'), puzzle)
    const data = { id: existing?.id ?? crypto.randomUUID(), title: value('title'), fen }
    const key = puzzle ? 'exercises' : 'chapters'
    if (puzzle)
      Object.assign(data, {
        prompt: value('prompt'),
        theme: value('theme'),
        hint: value('hint'),
        explanation: value('explanation'),
        solution: tree,
      })
    else if (value('type') === 'game') {
      const White = value('white'),
        Black = value('black'),
        Opening = value('opening')
      if (!data.title && (!White || !Black)) throw Error('Informe o título ou os nomes dos dois jogadores.')
      data.title ||= White + ' × ' + Black
      Object.assign(data, {
        category: 'Partidas',
        description: Opening,
        comment: value('comment'),
        moves: tree,
        result: value('result'),
        tags: { White: White || '?', Black: Black || '?', Opening },
      })
    } else Object.assign(data, { category: value('category'), comment: value('comment'), moves: tree })
    const item = readBook({ format: 'gambito-book', version: 1, title: book.title, [key]: [data] })[key][0]
    if (existing && existing.root.fen === item.root.fen && snapshot === value('sequence'))
      item.root = existing.root
    await api.save((latest) => {
      const dest = latest.books.find((b) => b.id === book.id)
      if (!dest) throw Error('Livro não encontrado.')
      if (existing) {
        const index = dest[key].findIndex((i) => i.id === data.id)
        const current = dest[key][index]
        if (index < 0) throw Error('Exercício removido.')
        Object.assign(item, { stats: current.stats, tracking: current.tracking, note: current.note })
        dest[key][index] = item
      } else dest[key].push(item)
      latest.preferences.bookId = dest.id
    })
    api.open(key, item.id)
    api.notify(existing ? 'Exercício atualizado.' : 'Conteúdo salvo no livro.')
  })
  snapshot = value('sequence')
}
