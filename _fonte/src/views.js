import { queue } from './repertoire.js'
import { illustration as art } from './art.js'
import { categories } from './chess-data.js'
import { dateLabel, tracking, status, lines, pending, summary, dayKey } from './progress.js'
import {
  Cloud,
  RefreshCw,
  LogOut,
  ChartNoAxesCombined,
  Clock,
  List,
  Ellipsis,
  CircleCheck,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  Clipboard,
  CloudOff,
  Crosshair,
  Download,
  Flag,
  GitBranch,
  HardDrive,
  Keyboard,
  Lightbulb,
  LibraryBig,
  ListTree,
  Moon,
  NotebookPen,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Sun,
  Swords,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide'
import { mainLine, moveNumber, resolveLine, pathNodes } from './chess-data.js'

const icons = {
  Cloud,
  RefreshCw,
  LogOut,
  ChartNoAxesCombined,
  Clock,
  List,
  Ellipsis,
  CircleCheck,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  Clipboard,
  CloudOff,
  Crosshair,
  Download,
  Flag,
  GitBranch,
  HardDrive,
  Keyboard,
  Lightbulb,
  LibraryBig,
  ListTree,
  Moon,
  NotebookPen,
  Pencil,
  Plus,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Sun,
  Swords,
  Trash2,
  Upload,
  X,
  Zap,
}

export const escape = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  )

export function icon(name, classes = '') {
  const paths = icons[name]
    .map(
      ([tag, properties]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(properties)
          .map(([key, value]) => key + '="' + escape(value) + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return (
    '<svg class="icon ' +
    classes +
    '" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths +
    '</svg>'
  )
}

function button(action, label, glyph, classes = '', attributes = '') {
  return (
    '<button type="button" class="button ' +
    classes +
    '" data-action="' +
    action +
    '" ' +
    attributes +
    '>' +
    (glyph ? icon(glyph) : '') +
    '<span>' +
    label +
    '</span></button>'
  )
}

export function iconButton(action, label, glyph, attributes = '') {
  return (
    '<button type="button" class="icon-button" data-action="' +
    action +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '" ' +
    attributes +
    '>' +
    icon(glyph) +
    '</button>'
  )
}

export function shell() {
  return `<aside class="sidebar">
    <button class="brand" data-action="study" aria-label="Gambito, estudo">${art('pawn')}Gambito</button>
    <nav id="mode-navigation" aria-label="Treinamento"></nav>
    <button class="nav-link nav-account" data-action="account" aria-label="Conta e sincronização">${art('account')}<span>Conta<small data-cloud-state>Somente neste aparelho</small></span></button>
    <footer class="side-foot">
      <button class="install-link" data-action="install">${icon('Download')}Instalar app</button>
      <div><div id="offline-status"></div><div id="theme-action"></div></div>
    </footer>
  </aside>
  <main class="workspace">
    <div class="play-grid" id="play-grid">
      <section class="board-column" aria-label="Tabuleiro">
        <div id="board-status" class="player-strip"></div>
        <div class="board-stage">
          <div id="evaluation" hidden><div id="eval-fill"></div></div>
          <div id="board" class="board" role="group" aria-label="Tabuleiro de xadrez"></div>
          <svg id="analysis-arrows" viewBox="0 0 8 8" aria-hidden="true"></svg>
        </div>
        <div id="board-controls" class="player-strip"></div>
      </section>
      <aside class="analysis" aria-label="Painel de análise">
        <div id="chapter-header"></div>
        <div id="lab"></div><div id="analysis"></div>
      </aside>
    </div>
    <div id="empty-content" hidden></div>
    <div id="dashboard" hidden></div>
  </main>
  <dialog id="dialog"></dialog>
  <div class="toast" id="toast" role="status" hidden></div>`
}

export function topNav(mode, errorCount) {
  const names = {
    study: 'Estudo',
    exercise: 'Exercícios',
    progress: 'Progresso',
    browse: 'Biblioteca',
    editor: 'Editor',
    import: 'Importar',
    settings: 'Backup',
  }
  return (
    Object.entries(names)
      .map(
        ([action, name]) => `<button data-action="${action}" class="nav-link nav-${action}"
    aria-current="${mode === action ? 'page' : 'false'}" ${action === 'settings' ? 'aria-label="Backup e instalação"' : ''}>
    ${art(action)}<span>${name}</span>${action === 'exercise' && errorCount ? '<b class="counter" aria-hidden="true">' + errorCount + '</b>' : ''}
  </button>`,
      )
      .join('') +
    `<button data-action="more" class="nav-link nav-more">${icon('Ellipsis')}Mais<i data-cloud-dot></i></button>`
  )
}

export function themeButton(theme) {
  return iconButton(
    'theme',
    theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro',
    theme === 'dark' ? 'Sun' : 'Moon',
  )
}

function bookPicker(book) {
  return `<button class="dialog-option book-select" data-action="books">
    ${art('browse')}<span><strong>${escape(book.title)}</strong><small>${escape(book.author || 'Trocar livro')}</small></span>${icon('ChevronsUpDown')}</button>`
}

function meta(item) {
  const t = tracking(item)
  return `${t.visits} ${t.visits === 1 ? 'acesso' : 'acessos'} · ${t.last ? 'Revisão em ' + dateLabel(t.last) : 'Sem revisão'}`
}

function labelFor(item) {
  return item.stats
    ? pending(item)
      ? 'Revisar'
      : item.stats.solved
        ? 'Resolvido'
        : 'A resolver'
    : status(item)
}

function reviewFilter(checked, book) {
  return `<label class="filter"><input type="checkbox" data-filter ${checked ? 'checked' : ''}/>Erros para revisar <b>${book.exercises.filter(pending).length}</b></label>`
}

export function librarySearch(placeholder) {
  return `<input type="search" id="library-search" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off"><p id="no-match" class="muted" role="status" hidden>Nenhum resultado.</p>`
}

export function sidebar(book, mode, activeId, filter, edition, books = [book]) {
  const last = books
    .flatMap((b) => b.chapters.filter((ch) => ch.bookmark?.path).map((ch) => ({ book: b, item: ch })))
    .sort((a, b) => b.item.bookmark.at.localeCompare(a.item.bookmark.at))[0]
  const resume = last
    ? `<button type="button" class="resume-study" data-resume="1" data-action="jump" data-mode="study" data-book="${escape(last.book.id)}" data-id="${escape(last.item.id)}">${icon('BookOpen')}<span><strong>Continuar de onde parei</strong><small>${escape(last.book.title)} · ${escape(last.item.title)}</small></span>${icon('ChevronRight')}</button>`
    : ''
  const round = book.id === edition?.id
  const exercises = mode === 'exercise'
  const options = (items) =>
    items
      .map(
        (
          item,
        ) => `<button type="button" class="entry" data-index-terms="${escape([item.category, item.theme, item.description].filter(Boolean).join(' '))}" data-action="item" data-id="${escape(item.id)}" aria-current="${item.id === activeId}">
      <span><strong>${item.tags?.GambitoGame ? escape(item.tags.GambitoGame) + '. ' : ''}${escape(item.title)}</strong>${item.category === 'Partidas' ? `<small class="game-result">${item.result === '*' ? 'Em aberto' : gameLabel(item.result)}${item.description ? ' · ' + escape(item.description) : ''}</small>` : ''}<small>${meta(item)}</small></span>
      <span class="state-text">${labelFor(item)}</span>
    </button>`,
      )
      .join('')
  const groups = categories
    .map((cat) => {
      const chapters = book.chapters.filter((item) => (item.category ?? 'Aberturas') === cat)
      if (round && cat === 'Partidas') {
        const games = chapters.filter((ch) => ch.tags?.GambitoBook === 'zurique-1953')
        const extra = chapters.filter((ch) => ch.tags?.GambitoBook !== 'zurique-1953')
        return (
          (games.length ? `<h3>1ª rodada · ${games.length} partidas</h3>${options(games)}` : '') +
          (extra.length ? `<h3>Minhas partidas</h3>${options(extra)}` : '')
        )
      }
      return chapters.length ? `<h3>${cat}</h3>${options(chapters)}` : ''
    })
    .join('')
  const list = exercises ? options(book.exercises.filter((item) => !filter || pending(item))) : groups
  return `<div class="library-drawer" id="sidebar">
    ${bookPicker(book)}
    ${!exercises ? resume : ''}
    ${edition && !round ? `<button type="button" class="shelf-link" data-action="choose-book" data-id="${escape(edition.id)}">${icon('BookOpen')} <span>${escape(edition.title)} · 1ª rodada</span> ${icon('ChevronRight')}</button>` : ''}
    ${round && !exercises ? `<p class="round-meta">${escape(book.description)}</p>` : ''}
    <div class="manager-bar create-grid">
    ${button('new-game', 'Partida', 'Plus', 'mini')}
    ${button('new-exercise', 'Exercício', 'Plus', 'mini')}
    ${button('append-pgn', 'PGN', 'Upload', 'mini')}
    ${button('new-book', 'Novo livro', 'Plus', 'mini')}
    ${button('new-chapter', 'Capítulo', 'Plus', 'mini')}
    ${button('manage', 'Organizar', 'Settings2', 'mini')}</div>
    <div class="toggle-row">
      ${button('list-study', 'Capítulos', 'BookOpen', !exercises ? 'active' : '')}
      ${button('list-exercise', 'Exercícios', 'Crosshair', exercises ? 'active' : '')}
    </div>
    ${exercises ? reviewFilter(filter, book) : ''}
    ${list && (exercises ? book.exercises : book.chapters).length > 1 ? librarySearch(exercises ? 'Buscar exercício ou tema' : 'Buscar capítulo ou fase') : ''}
    <div class="entries">${list || '<p class="muted">' + (filter ? 'Nenhum erro pendente.' : 'Este livro ainda não tem itens neste modo.') + '</p>'}</div>
    <div class="dialog-actions">${book.chapters.length ? button('pgn-all', 'PGN do livro', 'Download', 'secondary') : ''}${button('import', 'Importar', 'Plus', 'primary')}</div>
  </div>`
}

export function chapterHeader(book, mode, item, filter) {
  const study = mode === 'study'
  const game = study && (item.category === 'Partidas' || item.tags?.GambitoGame)
  const list = !study
    ? book.exercises
    : game
      ? book.chapters.filter((c) => c.category === 'Partidas' || c.tags?.GambitoGame)
      : book.chapters
  const number = list.indexOf(item) + 1
  const hint = study ? (game ? 'Partida' : 'Capítulo') : 'Exercício'
  const sibling = (offset, name, glyph) => {
    const target = list[number - 1 + offset]
    return iconButton('item', name, glyph, target ? 'data-id="' + escape(target.id) + '"' : 'disabled')
  }
  return `<button class="crumb" data-action="browse" title="Escolher livro ou ${hint.toLowerCase()}">
    <span>${escape(book.title)}</span> ${icon('ChevronRight')} ${hint} ${number} de ${list.length} ${icon('ChevronDown')}
    </button>
    ${
      game
        ? `<div class="title match-title">${sibling(-1, 'Partida anterior', 'ChevronLeft')}<h1>${escape(item.title)}</h1>${sibling(1, 'Próxima partida', 'ChevronRight')}</div>
    <div class="match-info">${escape(item.description || item.tags?.Opening || 'Partida')} · <strong>${item.result === '*' ? 'Em aberto' : gameLabel(item.result)}</strong></div>`
        : `<div class="title">${art(mode)}<h1>${escape(item.title)}</h1></div>`
    }
    <div class="subtitle">${study ? `<button class="category" data-action="category">${escape(item.category ?? 'Aberturas')} ${icon('ChevronDown')}</button><span>·</span><span class="state-text">${status(item)}</span>` : escape(item.theme || 'Treino de cálculo')}</div>
    ${study ? '' : reviewFilter(filter, book)}`
}

function player(color, turn) {
  const name = color === 'w' ? 'Brancas' : 'Pretas'
  return `<span class="player ${color === turn ? 'playing' : ''}">
    <span class="avatar ${color}"><svg viewBox="0 0 40 40"><use href="#${color}p"/></svg></span>
    <span>${name}</span>${color === turn ? '<i title="' + name + ' jogam"></i>' : ''}
  </span>`
}

export function boardStatus(turn, mode, flipped) {
  return `${player(flipped ? 'w' : 'b', turn)}<div class="board-tools">
    ${button('fen', 'Copiar FEN', 'Clipboard', 'tool-button')}
    ${mode === 'study' ? button('pgn', 'Exportar PGN', 'Download', 'tool-button') : ''}
    ${iconButton('keyboard', 'Digitar lance', 'Keyboard')}
    ${iconButton('flip', 'Virar tabuleiro', 'ArrowDownUp', 'aria-pressed="' + flipped + '"')}
  </div>`
}

export function boardControls(hasBack, hasNext, flipped, turn, mode, done) {
  const back = hasBack ? '' : 'disabled'
  const next = hasNext ? '' : 'disabled'
  return `${player(flipped ? 'b' : 'w', turn)}
    <div class="board-nav" role="group" aria-label="Navegar pelos lances">
    ${mode === 'exercise' && !done ? button('hint', 'Dica', 'Lightbulb', 'quick-help') + button('solution', 'Ver solução', 'Flag', 'quick-help') : ''}
    ${iconButton('first', 'Posição inicial', 'SkipBack', back)}
    ${iconButton('previous', 'Voltar um lance', 'ChevronLeft', back)}
    ${iconButton('next', 'Avançar um lance', 'ChevronRight', next)}
    ${iconButton('last', 'Fim da linha', 'SkipForward', next)}
    </div>`
}

function moveButton(node, selected) {
  const glyphs = { $1: '!', $2: '?', $3: '‼', $4: '⁇', $5: '⁉', $6: '⁈' }
  const flags = node.nags.map((nag) => glyphs[nag] ?? nag).join('')
  return (
    '<button type="button" class="notation-move" data-action="move" data-path="' +
    escape(node.path) +
    '" aria-current="' +
    (node.path === selected) +
    '">' +
    escape(node.move) +
    (flags ? '<span class="nag">' + escape(flags) + '</span>' : '') +
    (node.source || node.comment ? '<span class="book-dot" title="Comentário do livro"></span>' : '') +
    (node.personal ? icon('GitBranch', 'personal-move-icon') : '') +
    (node.note ? '<span class="move-note-dot" title="Tem uma nota pessoal"></span>' : '') +
    '</button>'
  )
}

function variationLines(root, selected) {
  const rows = []
  function collect(parent, level) {
    if (!parent.children.length) return
    for (const side of parent.children.slice(parent.gameEnd ? 0 : 1)) draw(parent, side, level)
    if (!parent.gameEnd) collect(parent.children[0], level)
  }
  function draw(parent, first, level) {
    const series = [first, ...mainLine(first)]
    let previous = parent
    const html = series
      .map((node) => {
        const number = moveNumber(previous)
        const showNumber = node === first || number.endsWith('.')
        previous = node
        return (
          (showNumber ? '<span class="move-num">' + number + '</span>' : '') + moveButton(node, selected)
        )
      })
      .join('')
    rows.push(`<div class="variant-line ${selected === first.path || selected.startsWith(first.path + '/') ? 'in-branch' : ''}" style="--depth:${Math.min(level, 5)}">
      ${icon('GitBranch', 'variant-icon')}${html}
    </div>`)
    for (const node of series) {
      for (const branch of node.children.slice(1)) draw(node, branch, level + 1)
    }
  }
  collect(root, 0)
  return rows
}

function notation(chapter, selected) {
  const line = mainLine(chapter.root)
  const rows = new Map()
  let previous = chapter.root
  for (const node of line) {
    const number = moveNumber(previous)
    const key = number.slice(0, -1)
    if (!rows.has(key)) rows.set(key, ['', ''])
    rows.get(key)[number.endsWith('.') ? 0 : 1] = moveButton(node, selected)
    previous = node
  }
  const html = [...rows]
    .map(
      ([num, [white, black]]) =>
        `<div class="notation-row"><span class="notation-num">${num}</span><span>${white}</span><span>${black}</span></div>`,
    )
    .join('')
  const variants = variationLines(chapter.root, selected)
  const diagrams = (chapter.tags?.GambitoDiagrams || '')
    .split(',')
    .slice(0, 32)
    .map((pair) => {
      if (!/^\d{1,3}:\d{1,4}$/.test(pair)) return ''
      const [ply, page] = pair.split(':').map(Number)
      const position = line[ply - 1]
      if (!position) return ''
      const name = moveNumber(line[ply - 2] ?? chapter.root) + position.move
      return `<button type="button" data-action="move" data-go="diagram" data-path="${position.path}" aria-current="${position.path === selected}" title="Diagrama da página ${page}" aria-label="Diagrama da página ${page}, ${escape(name)}">${escape(name)}</button>`
    })
    .join('')
  return `<section class="panel notation-panel" aria-label="Árvore de variantes">
    <header class="panel-heading"><h2>${icon('ListTree')} Notação</h2>${button('first', 'Início', 'SkipBack', 'inline start-button', 'aria-current="' + !selected + '"')}</header>
    ${diagrams ? `<div class="diagram-links"><span>Diagramas</span>${diagrams}</div>` : ''}
    ${
      line.length
        ? `<div class="notation-list"><div class="notation-head"><span>#</span><span>Brancas</span><span>Pretas</span></div>${html}</div>`
        : '<p class="panel-empty">Faça um lance no tabuleiro para iniciar a linha.</p>'
    }
    ${variants.length ? `<div class="variations"><div class="variant-heading"><span>Variantes</span><span>${variants.length}</span></div>${variants.join('')}</div>` : ''}
  </section>`
}

function bookComment(title, text, notAvailable = '') {
  return `<section class="panel comment-panel">
    <header class="panel-heading"><h2>${icon('BookOpen')} ${title}</h2></header>
    <div class="comment-body"><p class="${text ? 'comment-text' : 'muted'}">${escape(text || notAvailable)}</p></div>
  </section>`
}

function privateComment(note) {
  return `<section class="panel personal-panel">
    <header class="panel-heading"><h2>${icon('NotebookPen')} Minha nota</h2>
      ${note ? `<span class="note-actions">${iconButton('edit-note', 'Editar minha nota', 'Pencil')}${iconButton('delete-note', 'Excluir minha nota', 'Trash2')}</span>` : ''}
    </header>
    <div class="comment-body">
      ${
        note
          ? `<p class="comment-text">${escape(note)}</p>`
          : `${button('edit-note', 'Adicionar nota', 'Plus', 'inline note-add')}`
      }
    </div>
  </section>`
}

const gameLabel = (result) => ({ '1/2-1/2': '½–½', '0-1': '0–1', '1-0': '1–0' })[result] || '∗'

function editionReader(chapter, current, language) {
  const line = [chapter.root, ...mainLine(chapter.root)]
  const annotated = line.filter((n) => n.comment || n.source)
  const isMain = line[current.ply]?.path === current.path
  const label = (n) => (n.ply ? moveNumber(line[n.ply - 1]) + n.move : 'Introdução')
  const contains = (path, child) => path === child || path.startsWith(child + '/')
  const alternatives = (node) =>
    (node.source?.lines || [])
      .map((ref) => ({
        parent: line[ref.from],
        steps: resolveLine(line, ref),
      }))
      .filter((row) => row.steps.length)
  const origin =
    !isMain &&
    annotated.find((n) => alternatives(n).some((row) => contains(current.path, row.steps[0].path)))
  const anchor = origin || current
  const index = annotated.indexOf(anchor)
  const prev = annotated.findLast((n) => n.ply < anchor.ply)
  const next = annotated.find((n) => n.ply > anchor.ply)
  const source = anchor.source
  const spanish = language === 'es' && source
  const comment = spanish ? source.es : anchor.comment
  const groups = alternatives(anchor)
  const page = source && (source.page.includes('–') ? 'pp. ' : 'p. ') + source.page
  const step = (target, direction, glyph) => {
    const name = direction === 'prev' ? 'Comentário anterior' : 'Próximo comentário'
    const hint = target ? name + ' · ' + escape(label(target)) : name
    return `<button type="button" data-action="move" data-go="${direction}" data-path="${target?.path || ''}" title="${hint}" aria-label="${hint}" ${target ? '' : 'disabled'}>${icon(glyph)}</button>`
  }
  const goBack = origin ? anchor : !isMain && line.findLast((n) => !n.ply || contains(current.path, n.path))
  const jump =
    goBack &&
    `<button type="button" data-action="move" data-go="return" data-path="${goBack.path}" class="return-comment">${icon('ArrowLeft')}Voltar ${origin ? 'ao comentário' : 'à partida'} · ${escape(label(goBack))}</button>`
  const branch = ({ parent, steps }) =>
    steps
      .map((move, i) => {
        const number = moveNumber(i ? steps[i - 1] : parent)
        const san = (i === 0 || number.endsWith('.') ? number : '') + move.move
        return `<button type="button" data-action="move" data-path="${move.path}" data-end="${steps.at(-1).path}" aria-current="${current === move}">${escape(san)}</button>`
      })
      .join('')
  const key = [chapter.id, anchor.path, language || 'pt'].join(':')
  return `<section class="panel comment-panel edition-reader" data-key="${escape(key)}" aria-label="Comentários da partida">
    <header class="panel-heading">
      <h2>${icon('BookOpen')}${escape(chapter.tags.Annotator || 'Comentário do livro')}</h2>
      ${
        source
          ? `<div class="edition-lang" role="group" aria-label="Idioma do comentário">
        <button type="button" data-action="book-locale" data-lang="pt" aria-pressed="${!spanish}" title="Tradução em português" aria-label="Tradução em português">PT</button>
        <button type="button" data-action="book-locale" data-lang="es" aria-pressed="${Boolean(spanish)}" title="Original em espanhol" aria-label="Original em espanhol">ES</button>
      </div>`
          : ''
      }
    </header>
    <div class="edition-nav">
      ${step(prev, 'prev', 'ChevronLeft')}
      <div><strong>${anchor.gameEnd ? 'Fim · ' : ''}${index < 0 ? (!current.ply ? 'Posição inicial' : isMain ? escape(label(current)) : 'Variante') : escape(label(anchor))}</strong>
      ${index < 0 ? '' : ` · ${index + 1}/${annotated.length}`}${page ? ' · ' + escape(page) : ''}</div>
      ${step(next, 'next', 'ChevronRight')}
    </div>
    ${jump || ''}
    ${
      comment
        ? `<div class="edition-body" tabindex="0"><p class="comment-text" lang="${spanish ? 'es' : 'pt-BR'}">${escape(comment)}</p>
      ${source?.editor ? `<aside class="edition-note"><strong>Nota da edição do app</strong>${escape(source.editor)}</aside>` : ''}</div>
      <button type="button" data-action="read-full" class="read-full" hidden>${icon('BookOpen')} Ler comentário completo</button>`
        : next
          ? `<button type="button" class="edition-ahead" data-action="move" data-go="jump" data-path="${next.path}">Próximo comentário · ${escape(label(next))}${icon('ArrowRight')}</button>`
          : '<small>Sem comentário neste lance.</small>'
    }
    ${
      groups.length
        ? `<details class="edition-lines" ${origin ? 'open' : ''}>
      <summary>Variantes deste comentário (${groups.length})</summary>
      ${groups.map((row) => '<div>' + branch(row) + '</div>').join('')}
    </details>`
        : ''
    }
  </section>`
}

// A guide follows the printed reading order, which can leave and rejoin a variation.
// Only paths that still resolve to moves in this chapter are offered for navigation.
function guidedReader(chapter, current, language) {
  if (!chapter.tags?.GambitoGuide) return ''
  let entries
  try {
    entries = JSON.parse(chapter.tags.GambitoGuide)
  } catch {
    return ''
  }
  if (!Array.isArray(entries)) return ''
  const name = (parent, move) => moveNumber(parent) + move.move
  const stops = []
  for (const row of entries.slice(0, 2500)) {
    if (!Array.isArray(row)) continue
    const [path, page, title, diagram] = row
    if (typeof path !== 'string' || !path || path.length > 3600 ||
        typeof page !== 'string' || typeof title !== 'string') continue
    const steps = pathNodes(chapter.root, path)
    const move = steps.at(-1)
    if (!move || move.path !== path) continue
    const san = name(steps.at(-2) || chapter.root, move)
    stops.push({ path, page, title, diagram, san })
  }
  if (!stops.length) return ''
  const index = stops.findIndex((s) => s.path === current.path)
  const here = stops[index]
  let previous = stops[index - 1]
  let next = stops[index + 1]
  if (!here) {
    previous = next = undefined
    for (const stop of stops) {
      if (current.path.startsWith(stop.path + '/') && (!previous || previous.path.length < stop.path.length))
        previous = stop
      if ((!current.path || stop.path.startsWith(current.path + '/')) && (!next || next.path.length > stop.path.length))
        next = stop
    }
    if (!next && previous) next = stops[stops.indexOf(previous) + 1]
  }
  const buttonTo = (stop, direction, glyph) =>
    `<button type="button" data-action="move" data-go="jump" ${stop ? 'data-path="' + escape(stop.path) + '"' : 'disabled'}
      aria-label="${direction} na leitura"${stop ? ' title="' + escape(stop.title || stop.san) + '"' : ''}>${icon(glyph)}</button>`
  const picker = (items, label, diagrams) => items.length
    ? `<select data-guide-select aria-label="${label}"><option value="">${label} (${items.length})</option>
      ${items.map((s) => `<option value="${escape(s.path)}">${s === here ? '✓ ' : ''}p. ${escape(s.page)} · ${escape(diagrams ? s.san : s.title)}</option>`).join('')}</select>`
    : ''
  const [translated, original] = (current.comment || '').split('\n\nOriginal em inglês\n')
  const english = Boolean(original && language === 'en')
  const comment = english ? original : translated
  const parent = pathNodes(chapter.root, current.path).at(-2) || chapter.root
  const label = current.ply ? name(parent, current) : 'Posição inicial'
  const key = [chapter.id, current.path, language || 'pt'].join(':')
  const continuations = current.children.filter((n) => !n.personal)
  return `<section class="panel comment-panel edition-reader" data-key="${escape(key)}" aria-label="Leitura guiada">
    <header class="panel-heading">
      <h2>${icon('BookOpen')}${escape(chapter.tags.Annotator || 'Comentário do livro')}</h2>
      ${original ? `<div class="edition-lang" role="group" aria-label="Idioma do comentário">
        <button type="button" data-action="book-locale" data-lang="pt" aria-pressed="${!english}" aria-label="Tradução em português">PT</button>
        <button type="button" data-action="book-locale" data-lang="en" aria-pressed="${english}" aria-label="Original em inglês">EN</button>
      </div>` : ''}
    </header>
    <div class="guide-pickers">
      ${picker(stops.filter((s) => s.title), 'Índice', false)}
      ${picker(stops.filter((s) => s.diagram), 'Diagramas', true)}
    </div>
    <div class="edition-nav">
      ${buttonTo(previous, 'Voltar', 'ChevronLeft')}
      <div><strong>${escape(label)}</strong>${here ? ' · ' + (index + 1) + '/' + stops.length + ' · p. ' + escape(here.page) : ''}</div>
      ${buttonTo(next, 'Avançar', 'ChevronRight')}
    </div>
    ${here?.title ? '<div class="guide-title">' + escape(here.title) + '</div>' : ''}
    ${comment
      ? `<div class="edition-body" tabindex="0"><p class="comment-text" lang="${english ? 'en' : 'pt-BR'}">${escape(comment)}</p></div>
        <button type="button" data-action="read-full" class="read-full" hidden>${icon('BookOpen')} Ler comentário completo</button>`
      : next
        ? `<button type="button" class="edition-ahead" data-action="move" data-go="jump" data-path="${escape(next.path)}">Continuar leitura · ${escape(next.san)}${icon('ArrowRight')}</button>`
        : '<small>Sem comentário neste lance.</small>'}
    ${continuations.length > 1 ? `<div class="guide-branches" role="group" aria-label="Continuações do livro">
      ${icon('GitBranch')}${continuations.map((n) => moveButton(n, current.path)).join('')}
    </div>` : ''}
  </section>`
}


export function studyPanel(chapter, node, language) {
  const guide = guidedReader(chapter, node, language)
  const edition =
    chapter.tags?.GambitoBook === 'zurique-1953' &&
    [chapter.root, ...mainLine(chapter.root)].some((n) => n.source)
  const progress = lines(chapter)
  return `${guide || (edition ? editionReader(chapter, node, language) : '')}
    ${notation(chapter, node.path)}
    <div class="comment-stack">
      ${guide || edition ? '' : bookComment('Comentário do livro', node.comment || (!node.ply && chapter.description), 'Sem comentário neste lance.')}
      ${privateComment(node.note)}
    </div>
    <div class="study-action">
      <div class="study-meta"><span>${progress.done} de ${progress.total} linhas</span><span>${meta(chapter)}</span></div>
      ${button(
        'studied',
        chapter.studied ? 'Concluído' : 'Concluir capítulo',
        'Check',
        chapter.studied ? 'completed' : 'primary',
        'aria-pressed="' + chapter.studied + '"',
      )}
    </div>`
}

export function exercisePanel(exercise, attempt, sequence, index, book, filter) {
  const done = ['solved', 'revealed'].includes(attempt.phase)
  const frozen = attempt.phase === 'defending'
  const tone = attempt.tone
  const stats = [
    ['Acertos', exercise.stats.solved],
    ['Erros', exercise.stats.errors],
    ['Soluções vistas', exercise.stats.revealed],
  ]
  const total = book.exercises.length
  const solved = book.exercises.filter((e) => e.stats.solved).length
  const white = exercise.root.fen.split(' ')[1] === 'w'
  const prompt = exercise.prompt.replace(/^(Brancas|Pretas) jogam e (dão|ganham)/i, (_, side, verb) =>
    verb === 'dão' ? 'Dê' : 'Ganhe',
  )
  const another = book.exercises.some((e) => e.id !== exercise.id && (!filter || pending(e)))
  return `<section class="drill-panel">
    <div class="coach">${art('coach')}<div class="speech">
      <strong><span class="token ${white ? 'white' : 'black'}"></span>${white ? 'Brancas' : 'Pretas'} jogam</strong>
      <p>${escape(prompt)}</p>
    </div></div>
    <div class="score"><strong>${solved} / ${total}</strong> resolvidos
      ${pending(exercise) ? '<span class="review-tag">Revisar</span>' : ''}</div>
    <progress value="${solved}" max="${total}"></progress>
    ${attempt.feedback ? `<div class="feedback ${tone}" role="status">${icon(tone === 'error' ? 'X' : tone === 'success' ? 'Check' : 'Flag')}${escape(attempt.feedback)}</div>` : ''}
    ${attempt.hint && !done ? `<p class="hint-text">${icon('Lightbulb')} ${escape(attempt.hint)}</p>` : ''}
    ${
      sequence.length
        ? `<div class="solution-line">
      ${done ? button('first', 'Início', null, 'inline', 'aria-current="' + (index === 0) + '"') : ''}
      ${sequence
        .map((node, i) => {
          const san = moveNumber(sequence[i - 1] ?? exercise.root) + ' ' + node.move
          return done
            ? `<button class="notation-move" data-action="review" data-index="${i + 1}" aria-current="${i + 1 === index}">${escape(san)}</button>`
            : `<span>${escape(san)}</span>`
        })
        .join('')}</div>`
        : ''
    }
    ${done ? `<div class="comment-stack">${bookComment('Explicação do livro', exercise.explanation, 'Percorra a solução com as setas.')}${privateComment(exercise.note)}</div>` : ''}
    <div class="stats-panel">${stats.map(([label, value]) => `<div><strong>${value}</strong><small>${label}</small></div>`).join('')}</div>
    <div class="drill-actions ${done ? 'finished' : ''}">
      ${done ? button('retry', 'Tentar novamente', 'RotateCcw', 'secondary') : button('hint', 'Dica', 'Lightbulb', 'secondary', frozen ? 'disabled' : '') + button('solution', 'Ver solução', 'Flag', 'secondary', frozen ? 'disabled' : '')}
      ${another ? button('next-exercise', 'Próximo exercício', 'ArrowRight', done ? 'primary' : 'inline') : filter && !pending(exercise) ? button('clear-filter', 'Ver todos', 'List', 'primary') : ''}
    </div>
  </section>`
}

const jump = (
  { book, item, mode },
  detail,
) => `<button class="entry jump" data-action="jump" data-mode="${mode}" data-book="${escape(book.id)}" data-id="${escape(item.id)}">
  <span>${escape(item.title)}<small>${escape(detail)}</small></span><span class="state-text">${labelFor(item)}</span>${icon('ChevronRight')}</button>`

export function dashboard(books) {
  const data = summary(books)
  const agenda = queue(books)
  const { done, total, solved, exercises, accuracy, days, errors, history } = data
  const metrics = [
    ['study', 'Linhas concluídas', done, 'de ' + total + ' linhas'],
    ['exercise', 'Exercícios resolvidos', solved, 'de ' + exercises + ' exercícios'],
    ['progress', 'Acerto de primeira', accuracy, data.clean + ' de ' + data.attempts + ' tentativas'],
    ['flame', 'Dias ativos', days.size, 'desde o início'],
  ]
  const activity = Array.from({ length: 28 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 27 + i)
    return `<span class="day ${days.has(dayKey(d)) ? 'active' : ''}" title="${dateLabel(d)}"></span>`
  })
  const outcomes = {
    open: 'Incompleta',
    revealed: 'Solução vista',
    clean: 'De primeira',
    assisted: 'Com ajuda ou erro',
  }
  return `<div class="dash-title">${art('progress')}<h1>Progresso e evolução</h1></div>
    <div class="metrics">${metrics
      .map(
        ([name, title, value, footer]) => `<div class="metric">
      ${art(name)}<div><span>${title}</span><strong>${value}</strong><small>${footer}</small></div></div>`,
      )
      .join('')}</div>
    <div class="activity"><strong>Últimos 28 dias</strong><div>${activity.join('')}</div><span>Hoje</span></div>
    <div class="dashboard-grid">
      <div>
        <section><h2>${icon('BookOpen')} Por livro e capítulo</h2>
          ${books
            .map((book) => {
              const s = summary([book])
              const completed = book.chapters.filter((ch) => ch.studied).length
              return `<div class="book-summary">
              <h3>${escape(book.title)}</h3>
              <small>${completed}/${book.chapters.length} capítulos · ${s.done}/${s.total} linhas · ${s.solved}/${s.exercises} exercícios</small>
              <progress value="${completed + s.solved}" max="${Math.max(book.chapters.length + s.exercises, 1)}"></progress>
              ${book.chapters
                .map((item) => {
                  const info = lines(item)
                  return jump(
                    { book, item, mode: 'study' },
                    (item.category ?? 'Aberturas') +
                      ' · ' +
                      info.done +
                      '/' +
                      info.total +
                      ' linhas · ' +
                      meta(item),
                  )
                })
                .join('')}
              ${book.exercises.length ? `<details><summary>Exercícios (${book.exercises.length})</summary>${book.exercises.map((item) => jump({ book, item, mode: 'exercise' }, meta(item))).join('')}</details>` : ''}
            </div>`
            })
            .join('')}
        </section>
        <section><h2>${icon('Clock')} Histórico de respostas</h2>
          <div class="history">${
            history
              .map(
                ({ item, book, row }) => `<details>
            <summary>${escape(item.title)} · ${outcomes[row.result]} <small>${new Date(row.at).toLocaleString('pt-BR')}</small></summary>
            <p>${escape(book.title)} · ${row.hint ? 'Com dica' : 'Sem dica'}</p>
            <p>Linha jogada — ${escape(row.moves.join(' ') || 'nenhum lance da solução')}</p>
            ${row.mistakes.map((err) => '<p>Erro no meio-lance ' + (err.ply + 1) + ' — ' + escape(err.san) + '</p>').join('')}</details>`,
              )
              .join('') || '<p class="muted">Resolva um exercício para ver suas respostas.</p>'
          }</div>
        </section>
      </div>
      <section><h2>${icon('RotateCcw')} Fila de revisão</h2>
        <h3>Erros para revisar (${errors.length})</h3>
        ${errors.map((entry) => jump(entry, entry.book.title)).join('') || '<p class="muted">Nenhum erro pendente.</p>'}
        <h3>Aberturas · ${agenda.filter((e) => e.ready).length} para hoje</h3>
        ${
          agenda
            .map(
              ({
                chapter,
                book,
                color,
                schedule,
                ready,
              }) => `<button class="entry" data-action="due" data-book="${escape(book.id)}" data-id="${escape(chapter.id)}" data-color="${color}">
          <span>${escape(chapter.title)}<small>${escape(book.title)} · ${color === 'w' ? 'Brancas' : 'Pretas'} · ${schedule.hits}/${schedule.rounds} sem ajuda</small></span>
          <span class="state-text">${ready ? 'Treinar hoje' : schedule.due.split('-').reverse().join('/')}</span>${icon('ChevronRight')}</button>`,
            )
            .join('') ||
          '<p class="muted">Abra um capítulo de aberturas e toque em Treinar para iniciar a agenda.</p>'
        }
        <details><summary>Como o progresso é calculado?</summary>
          <p>Chegue à última posição de cada linha para contá-la. A conclusão do capítulo é manual.</p>
          <p>Uma resolução de primeira exige uma tentativa sem erros ou dicas. A taxa inclui tentativas resolvidas, com erro ou com a solução revelada.</p>
          <p>Só as aberturas têm revisão espaçada. Cada cor tem agenda própria. Uma rodada limpa avança para 1, 3, 7, 14, 30 ou 60 dias. Treinar antes da data não antecipa o próximo intervalo.</p>
          <p>Para retirar um erro da fila, tente o exercício novamente e acerte de primeira.</p>
        </details>
      </section>
    </div>`
}

export function emptyPanel(mode, filtered) {
  return `<div class="empty-panel panel">
    <span class="empty-symbol">${icon(mode === 'study' ? 'BookOpen' : 'Crosshair')}</span>
    <h2>${filtered ? 'Nenhum exercício para revisar' : mode === 'study' ? 'Nenhum capítulo neste livro' : 'Nenhum exercício neste livro'}</h2>
    ${filtered ? button('clear-filter', 'Ver todos os exercícios', 'ArrowRight', 'primary') : button('browse', 'Biblioteca', 'LibraryBig', 'primary')}
  </div>`
}

export function dialogContent(title, body, description = '') {
  return `<header class="dialog-heading"><h2 id="dialog-title">${title}</h2>${iconButton('close', 'Fechar', 'X')}</header>
  ${description ? '<p class="dialog-description">' + description + '</p>' : ''}${body}`
}

export { button }
