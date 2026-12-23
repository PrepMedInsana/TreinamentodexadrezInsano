import { findEdition, prepareEdition } from './edition.js'
import { Lab } from './lab.js'
import { libraryActions, appendContent } from './library.js'
import { DEFAULT_FEN } from './chess-data.js'
import { Chess } from 'chess.js'
import '@fontsource-variable/archivo'
import '@fontsource-variable/manrope'
import '@fontsource/dm-mono/latin-400.css'
import './styles.css'
import './modules.css'
import {
  MAX_BYTES,
  categories,
  exportRepertoire,
  fromFen,
  applyMove,
  backupToJson,
  createChild,
  exportPgn,
  getNode,
  importPgn,
  mainLine,
  pathNodes,
  readBackup,
  readBook,
} from './chess-data.js'
import { accountControls } from './account.js'
import { changeState, observeState, readState, profile } from './storage.js'
import { pending, study, touch, record } from './progress.js'
import { makeBoard } from './board.js'
import {
  boardControls,
  boardStatus,
  dashboard,
  button,
  chapterHeader,
  dialogContent,
  emptyPanel,
  escape,
  exercisePanel,
  icon,
  shell,
  sidebar,
  librarySearch,
  studyPanel,
  themeButton,
  topNav,
} from './views.js'
import exampleUrl from '../examples/Primeiros-Lances.json?url'
import schemaUrl from '../examples/Gambito-Livro.schema.json?url'

const app = document.querySelector('#app')
app.innerHTML = shell()
const $ = (selector) => document.querySelector(selector)
const dialog = $('#dialog')
dialog.setAttribute('aria-labelledby', 'dialog-title')
const board = makeBoard($('#board'), handleMove)

let state
let mode = 'study'
let showProgress = false
let visitPending = true
let chapterId
let exerciseId
let cursor = ''
let forward = ''
let attempt
let filter = false
let flipped = false
let animate = false
let toastTimer
let installPrompt
let serial = Promise.resolve()
let offlineReady = false

const book = () => state.books.find((item) => item.id === state.preferences.bookId) ?? state.books[0]
const chapter = () => book().chapters.find((item) => item.id === chapterId)
const exercise = () => book().exercises.find((item) => item.id === exerciseId)
const content = () => (mode === 'study' ? chapter() : exercise())
const done = () => attempt?.phase === 'solved' || attempt?.phase === 'revealed'
const side = (node) => node.fen.split(' ')[1]
const parentPath = (path) => path.split('/').slice(0, -1).join('/')

const api = {
  member: Boolean(profile),
  book,
  books: () => state.books,
  mode: () => mode,
  chapterId: () => chapterId,
  cursor: () => cursor,
  save,
  render,
  handleForm,
  confirmDialog,
  showDialog,
  notify,
  updateItem,
  currentFen: () => (content() ? viewState(content()).node.fen : DEFAULT_FEN),
  flip: (value) => {
    flipped = value
  },
  restoreFlip: () => {
    flipped = mode === 'exercise' && side(exercise().root) === 'b'
  },
  browse: browseDialog,
  reset: () => {
    showProgress = filter = false
    mode = book().chapters.length || !book().exercises.length ? 'study' : 'exercise'
    selectBookContent()
    render()
  },
  open: (kind, id) => {
    filter = showProgress = false
    mode = kind === 'chapters' ? 'study' : 'exercise'
    if (!chapter()) chapterId = book().chapters[0]?.id
    if (!exercise()) exerciseId = book().exercises[0]?.id
    selectItem(id)
  },
}
const lab = new Lab(api)
const cloud = accountControls({
  ...api,
  state: () => state,
  flush: () => serial,
  commit: save,
  canApply: () =>
    !lab.session &&
    !(dialog.open && dialog.querySelector('form')) &&
    !(mode === 'exercise' && attempt?.phase === 'defending'),
  onMerge: () => {
    if (
      !content() ||
      (mode === 'study' && !getNode(chapter().root, cursor)) ||
      (mode === 'exercise' && (!attempt || !getNode(exercise().root, attempt.path)))
    ) {
      filter = false
      mode = book().chapters.length || !book().exercises.length ? 'study' : 'exercise'
      selectBookContent()
    }
    render()
    if (dialog.open && $('#sidebar') && !$('#library-search')?.value) browseDialog()
    else if (dialog.open && $('#book-list') && !$('#library-search')?.value) booksDialog()
  },
})

function startExercise(current) {
  lab.stop()
  attempt = current && {
    id: crypto.randomUUID(),
    path: '',
    phase: 'active',
    feedback: '',
    tone: '',
    hint: '',
    hints: [],
    review: 0,
  }
  flipped = current ? side(current.root) === 'b' : false
}

function startChapter(current, resume = Boolean(profile)) {
  lab.stop()
  visitPending = true
  cursor = current
    ? ((resume ? current.bookmark?.path : undefined) ??
      mainLine(current.root, current.startPly).at(-1)?.path ??
      '')
    : ''
  forward = cursor
  flipped = false
}

function selectBookContent() {
  chapterId = book().chapters[0]?.id
  exerciseId = book().exercises[0]?.id
  startChapter(chapter())
  if (mode === 'exercise') startExercise(exercise())
}

function getStudyNext(current, node) {
  const preferred = pathNodes(current.root, forward)[node.ply]
  return preferred?.path.startsWith(node.path ? node.path + '/' : '')
    ? preferred
    : node.gameEnd
      ? undefined
      : node.children[0]
}

function solvedSequence(current) {
  const played = pathNodes(current.root, attempt.path)
  if (attempt.phase !== 'revealed') return played
  return [...played, ...mainLine(played.at(-1) ?? current.root)]
}

function viewState(current) {
  if (lab.session) return lab.view()
  if (mode === 'study') {
    const node = getNode(current.root, cursor) ?? current.root
    return { node, hasBack: node.ply > 0, hasNext: Boolean(getStudyNext(current, node)), canInput: true }
  }
  const sequence = solvedSequence(current)
  const index = done() ? attempt.review : sequence.length
  const node = sequence[index - 1] ?? current.root
  return {
    node,
    sequence,
    index,
    hasBack: done() && index > 0,
    hasNext: done() && index < sequence.length,
    canInput: attempt.phase === 'active',
  }
}

function focusAfterRender(previous) {
  if (!previous?.dataset.action || previous.isConnected || dialog.open) return
  const next = [...app.querySelectorAll('[data-action]')].find(
    (button) =>
      !button.disabled &&
      button.dataset.action === previous.dataset.action &&
      button.dataset.id === previous.dataset.id &&
      button.dataset.path === previous.dataset.path &&
      button.dataset.index === previous.dataset.index &&
      button.dataset.lang === previous.dataset.lang &&
      button.dataset.go === previous.dataset.go,
  )
  next?.focus({ preventScroll: true })
}

function keepSelectedVisible(list, selected) {
  if (!list || !selected) return
  const region = list.getBoundingClientRect()
  const item = selected.getBoundingClientRect()
  if (item.bottom > region.bottom) list.scrollTop += item.bottom - region.bottom + 8
  if (item.top < region.top) list.scrollTop -= region.top - item.top + 8
}

function render() {
  if (!state) return
  const previous = document.activeElement
  const previousReader = $('.edition-reader')
  const previousBody = $('.edition-body')
  const bodyScroll = previousBody?.scrollTop || 0
  const previousLines = $('.edition-lines')
  const notationScroll = $('.notation-list')?.scrollTop ?? 0
  const variantsScroll = $('.variations')?.scrollTop ?? 0
  const library = book()
  const current = content()
  document.documentElement.dataset.theme = state.preferences.theme
  $('meta[name="theme-color"]').content = state.preferences.theme === 'dark' ? '#221c17' : '#f6ecdf'
  $('#mode-navigation').innerHTML = topNav(
    showProgress ? 'progress' : mode,
    library.exercises.filter(pending).length,
  )
  cloud.paint()
  $('#theme-action').innerHTML = themeButton(state.preferences.theme)
  $('#play-grid').hidden = showProgress || !current
  $('#dashboard').hidden = !showProgress
  $('#empty-content').hidden = showProgress || Boolean(current)
  if (showProgress || !current) {
    if (lab.session && current) api.restoreFlip()
    lab.stop()
  }
  const panel = $('.analysis')
  const viewId = [library.id, mode, current?.id, lab.session?.kind, showProgress].join(':')
  if (panel.dataset.view !== viewId) {
    panel.scrollTop = 0
    panel.dataset.view = viewId
  }
  if (showProgress) {
    $('#dashboard').innerHTML = dashboard(state.books)
    focusAfterRender(previous)
    return
  }
  $('#dashboard').replaceChildren()
  if (!current) {
    $('#chapter-header').replaceChildren()
    $('#analysis').replaceChildren()
    $('#empty-content').innerHTML = emptyPanel(mode, filter)
    focusAfterRender(previous)
    return
  }
  $('#empty-content').replaceChildren()
  $('#chapter-header').hidden = Boolean(lab.session)
  $('#chapter-header').innerHTML = lab.session ? '' : chapterHeader(library, mode, current, filter)
  $('#play-grid').dataset.mode = mode
  const { node, sequence, index, hasBack, hasNext, canInput } = viewState(current)
  board.update({
    ...node,
    flipped,
    locked: !canInput,
    hints: mode === 'exercise' ? attempt.hints : [],
    animate,
  })
  animate = false
  $('#board-status').innerHTML = boardStatus(side(node), lab.session ? 'session' : mode, flipped)
  $('#board-controls').innerHTML = boardControls(hasBack, hasNext, flipped, side(node), mode, done())
  if (lab.session) $('.board-nav').innerHTML = button('lab-exit', 'Voltar', 'ArrowLeft', 'secondary')
  document.querySelectorAll('#board-controls .quick-help').forEach((btn) => {
    btn.disabled = !canInput
  })
  const keyboard = $('#board-status [data-action="keyboard"]')
  keyboard.disabled = !canInput
  $('#analysis').innerHTML = lab.session
    ? ''
    : mode === 'study'
      ? studyPanel(current, node, state.preferences.bookLanguage)
      : exercisePanel(current, attempt, sequence, index, library, filter)
  lab.render({ item: current, mode, node, finished: done(), flipped })
  if (mode === 'study' && !lab.session) {
    const reader = $('.edition-reader')
    if (reader && reader.dataset.key === previousReader?.dataset.key) {
      if (previousBody && $('.edition-body')) $('.edition-body').scrollTop = bodyScroll
      if (previousLines && $('.edition-lines')) $('.edition-lines').open = previousLines.open
    }
    const body = $('.edition-body')
    if (body) $('.read-full').hidden = body.scrollHeight <= body.clientHeight + 1
    const notation = $('.notation-list')
    const variations = $('.variations')
    if (notation) notation.scrollTop = notationScroll
    if (variations) variations.scrollTop = variantsScroll
    const selected = $('#analysis .notation-move[aria-current="true"]')
    keepSelectedVisible(selected?.closest('.notation-list, .variations'), selected)
  }
  focusAfterRender(previous)
}

function notify(message, tone = '') {
  const element = $('#toast')
  element.className = 'toast ' + tone
  element.innerHTML =
    icon(tone === 'error' ? 'CircleHelp' : 'Check') + '<span>' + escape(message) + '</span>'
  element.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(
    () => {
      element.hidden = true
    },
    tone === 'error' ? 5500 : 2600,
  )
}

function save(mutate, options) {
  const task = serial.then(async () => {
    state = await changeState(mutate, options)
    if (!options?.system) cloud.changed()
    return state
  })
  serial = task.catch(() => {})
  return task
}

function handleError(error) {
  notify(error?.message || 'Não foi possível concluir a ação.', 'error')
}

function updateItem(mutate) {
  const bookId = book().id
  const itemId = content().id
  const key = mode === 'study' ? 'chapters' : 'exercises'
  return save((latest) => {
    const item = latest.books.find((item) => item.id === bookId)?.[key].find((item) => item.id === itemId)
    if (!item) throw new Error('O item não está mais na biblioteca.')
    mutate(item)
  })
}

function trackStudy() {
  if (!chapter() || mode !== 'study') return
  const path = cursor
  const visit = visitPending
  visitPending = false
  void updateItem((item) => {
    const node = getNode(item.root, path)
    if (!node) return
    study(item, node, visit)
    item.bookmark = { path, at: item.tracking.last }
  }).then(() => render(), handleError)
}

function trackOpening() {
  if (!content()) return
  if (mode === 'study') trackStudy()
  else
    void updateItem((item) => {
      touch(item, true)
    }).then(() => render(), handleError)
}

function modeTo(target) {
  if (lab.session) api.restoreFlip()
  lab.stop()
  const switched = target !== mode
  showProgress = false
  if (switched) {
    mode = target
    filter = false
    if (target === 'exercise') {
      exerciseId ??= book().exercises[0]?.id
      startExercise(exercise())
    } else {
      flipped = false
      visitPending = true
    }
  }
  if (dialog.open) dialog.close()
  window.scrollTo(0, 0)
  render()
  if (switched || (mode === 'study' && visitPending)) trackOpening()
}

function selectItem(id, resume) {
  showProgress = false
  if (mode === 'study') {
    chapterId = id
    startChapter(chapter(), resume)
  } else {
    exerciseId = id
    startExercise(exercise())
  }
  if (dialog.open) dialog.close()
  window.scrollTo(0, 0)
  render()
  trackOpening()
}

function applyFilter(value) {
  filter = value
  let changed = false
  if (filter && (!exercise() || !pending(exercise()))) {
    exerciseId = book().exercises.find(pending)?.id
    changed = true
  } else if (!filter && !exercise()) {
    exerciseId = book().exercises[0]?.id
    changed = true
  }
  if (changed) startExercise(exercise())
  render()
  if (changed) trackOpening()
  if (dialog.open) browseDialog()
}

function nextExercise() {
  const list = book().exercises
  const idx = list.indexOf(exercise())
  const next = [...list.slice(idx + 1), ...list.slice(0, idx)].find((e) => !filter || pending(e))
  if (next) selectItem(next.id)
}

function showStudyMove(path, end, go) {
  if (mode !== 'study' || !chapter() || !getNode(chapter().root, path)) return
  cursor = path
  forward = end ?? cursor
  render()
  if (go === 'diagram' || go === 'jump') {
    const panel = $('.analysis')
    if (panel.scrollHeight > panel.clientHeight) panel.scrollTop = 0
    if ($('#board').getBoundingClientRect().top < 0) window.scrollTo(0, 0)
  }
  trackStudy()
}

function navigate(action) {
  if (lab.session) return
  const current = content()
  if (!current) return
  const view = viewState(current)
  if (mode === 'exercise') {
    if (!done()) return
    const targets = {
      first: 0,
      previous: Math.max(0, view.index - 1),
      next: Math.min(view.index + 1, view.sequence.length),
      last: view.sequence.length,
    }
    attempt.review = targets[action]
  } else {
    const node = view.node
    if (action === 'first') cursor = ''
    if (action === 'previous') cursor = parentPath(node.path)
    if (action === 'next') cursor = getStudyNext(current, node)?.path ?? cursor
    if (action === 'last') {
      const continuation = getStudyNext(current, node)
      const preferred = pathNodes(current.root, forward).at(-1)
      const last = continuation && preferred?.path.startsWith(continuation.path) ? preferred : continuation
      if (last) cursor = (mainLine(last).at(-1) ?? last).path
    }
    if (cursor && !forward.startsWith(cursor + '/') && forward !== cursor) forward = cursor
  }
  animate = action === 'previous' || action === 'next'
  render()
  if (mode === 'study') trackStudy()
}

async function playStudy(game, move) {
  const current = chapter()
  const bookId = book().id
  const node = getNode(current.root, cursor)
  if (!node || node.ply >= 600) throw new Error('Esta linha atingiu o limite de 600 meios-lances.')
  const child = createChild(game, node, move, { personal: true })
  const existing = node.children.find((item) => item.path === child.path)
  if (!existing) {
    await updateItem((item) => {
      const parent = getNode(item.root, node.path)
      if (!parent) throw new Error('A posição mudou. Abra o capítulo e tente novamente.')
      if (!parent.children.some((item) => item.path === child.path)) parent.children.push(child)
    })
    notify(node.children.length ? 'Variante adicionada ao capítulo.' : 'Lance salvo no capítulo.')
  }
  if (mode === 'study' && book().id === bookId && chapterId === current.id && cursor === node.path) {
    cursor = child.path
    if (!forward.startsWith(cursor + '/')) forward = cursor
    animate = true
    trackStudy()
  }
  render()
}

function finishExercise(active, revealed = false) {
  active.phase = revealed ? 'revealed' : 'solved'
  active.tone = revealed ? 'neutral' : 'success'
  active.feedback = revealed ? 'Solução exibida. Percorra a linha no tabuleiro.' : 'Exercício resolvido!'
  active.hint = ''
  active.hints = []
  active.review = revealed ? 0 : pathNodes(exercise().root, active.path).length
  const stat = revealed ? 'revealed' : 'solved'
  saveExerciseStat(stat)
}

function saveExerciseStat(type, san) {
  const event = { id: attempt.id, path: attempt.path, type, san }
  void updateItem((item) => {
    record(item, event)
  }).then(() => render(), handleError)
}

function playExercise(move) {
  const active = attempt
  const current = exercise()
  const node = getNode(current.root, active.path)
  const next = node.children.find((item) => item.path.split('/').at(-1) === move.lan)
  if (!next) {
    active.feedback = 'Esse lance não faz parte da solução. Tente outro.'
    active.tone = 'error'
    saveExerciseStat('errors', move.san)
    render()
    return
  }
  active.path = next.path
  active.hint = ''
  active.hints = []
  active.feedback = 'Lance correto.'
  active.tone = 'success'
  animate = true
  if (!next.children.length) {
    finishExercise(active)
  } else {
    saveExerciseStat('move')
    active.phase = 'defending'
    setTimeout(() => {
      if (mode !== 'exercise' || attempt !== active) return
      const defense = next.children[0]
      active.path = defense.path
      animate = true
      if (defense.children.length) {
        active.phase = 'active'
        saveExerciseStat('move')
        active.feedback = 'Defesa: ' + defense.move + '. Encontre a continuação.'
      } else {
        finishExercise(active)
      }
      render()
    }, 480)
  }
  render()
}

function hint() {
  if (attempt.phase !== 'active') return
  const current = exercise()
  const node = getNode(current.root, attempt.path)
  saveExerciseStat('hint')
  attempt.hints = [...new Set(node.children.map((item) => item.from))]
  const squares = attempt.hints.join(', ')
  attempt.hint =
    node.ply === 0 && current.hint
      ? current.hint + ' Origem: ' + squares + '.'
      : 'Casa de origem: ' +
        squares +
        '.' +
        (node.ply === 0 && current.theme ? ' Tema: ' + current.theme + '.' : '')
  render()
}

async function playInput(raw, promotionCallback) {
  const current = content()
  if (showProgress || !current || !viewState(current).canInput) return
  const { node } = viewState(current)
  const game = new Chess(node.fen)
  if (typeof raw === 'object' && !raw.promotion) {
    const promotions = game
      .moves({ square: raw.from, verbose: true })
      .filter((move) => move.to === raw.to && move.promotion)
    if (promotions.length) {
      promotionCallback(raw, promotions, game.turn())
      return
    }
  }
  const move = applyMove(game, raw)
  if (!move) throw new Error('Lance ilegal nesta posição.')
  if (lab.session) lab.play(move)
  else if (mode === 'study') await playStudy(game, move)
  else playExercise(move)
}

function handleMove(raw) {
  void playInput(raw, promotionDialog).catch((error) => {
    if (mode === 'exercise' && attempt?.phase === 'active') {
      attempt.feedback = error.message
      attempt.tone = 'error'
      render()
    } else handleError(error)
  })
}

function promotionDialog(raw, moves, turn) {
  const names = {
    q: ['Dama', '♕', '♛'],
    r: ['Torre', '♖', '♜'],
    b: ['Bispo', '♗', '♝'],
    n: ['Cavalo', '♘', '♞'],
  }
  const origin = content()?.id
  const fen = viewState(content()).node.fen
  showDialog(
    'Promover peão',
    '<div class="promotion-options">' +
      moves
        .map((move) => {
          const [name, white, black] = names[move.promotion]
          return (
            '<button type="button" class="dialog-option" data-promotion="' +
            move.promotion +
            '"><span class="promotion-piece">' +
            (turn === 'w' ? white : black) +
            '</span>' +
            name +
            '</button>'
          )
        })
        .join('') +
      '</div>',
  )
  dialog.querySelectorAll('[data-promotion]').forEach((button) => {
    button.addEventListener('click', () => {
      dialog.close()
      if (content()?.id !== origin || viewState(content()).node.fen !== fen) return
      handleMove({ ...raw, promotion: button.dataset.promotion })
    })
  })
}

function currentNote() {
  const item = content()
  return mode === 'study' ? getNode(item.root, cursor)?.note : item.note
}

function editNote(remove = false) {
  const item = content()
  const path = cursor
  const note = currentNote() || ''
  if (remove) {
    const study = mode === 'study'
    confirmDialog(
      'Excluir minha nota?',
      'A nota pessoal deste lance ou exercício será apagada.',
      'Excluir nota',
      async () => {
        await updateItem((target) => {
          ;(study ? getNode(target.root, path) : target).note = ''
        })
        render()
        notify('Nota excluída.')
      },
    )
    return
  }
  const position = mode === 'study' ? getNode(item.root, path)?.move || 'Posição inicial' : item.title
  showDialog(
    note ? 'Editar minha nota' : 'Adicionar minha nota',
    `<form id="note-form"><label for="note-input">${escape(position)}</label>
      <textarea id="note-input" rows="6" required placeholder="O que você quer lembrar nesta posição?">${escape(note)}</textarea>
      <p class="form-error" role="alert" hidden></p>
      <div class="dialog-actions">${button('close', 'Cancelar', null, 'secondary')}<button class="button primary" type="submit">Salvar nota</button></div>
    </form>`,
  )
  handleForm('#note-form', async () => {
    const value = $('#note-input').value.trim()
    if (!value) throw new Error('Escreva uma nota antes de salvar.')
    const study = mode === 'study'
    await updateItem((target) => {
      ;(study ? getNode(target.root, path) : target).note = value
    })
    dialog.close()
    render()
    if (study) trackStudy()
    notify('Nota salva.')
  })
  $('#note-input').focus()
}

function showDialog(title, body, description) {
  dialog.innerHTML = dialogContent(title, body, description)
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
}

function handleForm(selector, submit) {
  const form = dialog.querySelector(selector)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const submitButton = form.querySelector('[type="submit"]')
    const errorBox = form.querySelector('.form-error')
    if (submitButton.disabled) return
    submitButton.disabled = true
    errorBox.hidden = true
    try {
      await submit()
    } catch (error) {
      errorBox.textContent = error.message
      errorBox.hidden = false
      errorBox.scrollIntoView({ block: 'nearest' })
    } finally {
      submitButton.disabled = false
    }
  })
}

function confirmDialog(title, description, label, callback) {
  showDialog(
    title,
    `<form id="confirm-form"><p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions">${button('close', 'Cancelar', null, 'secondary')}<button class="button primary" type="submit">${label}</button></div></form>`,
    description,
  )
  handleForm('#confirm-form', async () => {
    await callback()
    dialog.close()
  })
}

function browseDialog() {
  showDialog('Biblioteca', sidebar(book(), mode, content()?.id, filter, findEdition(state), state.books))
}

function categoryDialog() {
  showDialog(
    'Fase da partida',
    '<div class="dialog-options">' +
      categories
        .map((label, i) =>
          button(
            'set-category',
            label,
            (chapter().category ?? categories[0]) === label ? 'Check' : null,
            'secondary',
            'data-index="' + i + '"',
          ),
        )
        .join('') +
      '</div>',
  )
}

function moreDialog() {
  showDialog(
    'Mais opções',
    '<div class="dialog-options">' +
      cloud.menu() +
      button('editor', 'Editor de posições', 'Pencil', 'secondary') +
      button('import', 'Importar', 'Upload', 'secondary') +
      button('settings', 'Backup e instalação', 'HardDrive', 'secondary') +
      button(
        'theme',
        state.preferences.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro',
        'Sun',
        'secondary',
      ) +
      button('install', 'Instalar app', 'Download', 'secondary') +
      '</div>',
  )
}

function booksDialog() {
  showDialog(
    'Livros e repertórios',
    '<span id="book-list" hidden></span>' +
      (state.books.length > 1 ? librarySearch('Buscar livro ou autor') : '') +
      '<div class="dialog-options">' +
      state.books
        .map(
          (item) => `
    <button type="button" class="dialog-option" data-index-terms="${escape(item.author)}" data-action="choose-book" data-id="${escape(item.id)}">
      <span class="option-glyph">${icon('BookOpen')}</span>
      <span><strong>${escape(item.title)}</strong><small>${item.author ? escape(item.author) + ' · ' : ''}${item.chapters.length} capítulos · ${item.exercises.length} exercícios</small></span>
      ${item.id === book().id ? icon('Check') : icon('ChevronRight')}
    </button>`,
        )
        .join('') +
      '</div><div class="dialog-actions">' +
      button('new-book', 'Novo livro', 'Plus', 'secondary') +
      button('import', 'Importar livro', 'Upload', 'primary') +
      '</div>',
  )
}

function checkSize(text) {
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new Error('O limite por arquivo é de 12 MB.')
}

async function readFile(file, limit = MAX_BYTES) {
  if (!file) return ''
  if (file.size > limit) throw new Error('O limite por arquivo é de 12 MB.')
  return file.text()
}

function importDialog(appendGames = false) {
  showDialog(
    'Importar livro',
    `<form id="import-form">
    <label>Destino<select id="import-target"><option value="new">Criar outro livro</option><option value="append">Acrescentar a ${escape(book().title)}</option>${state.books
      .filter((b) => b.id !== book().id)
      .map(
        (b) => '<option value="book-' + escape(b.id) + '">Acrescentar a ' + escape(b.title) + '</option>',
      )
      .join('')}</select></label>
    <label for="import-file">Arquivo JSON, PGN ou FEN</label><input type="file" id="import-file" accept=".json,.pgn,.fen,application/json,application/x-chess-pgn,text/plain" />
    <label for="import-text">Ou cole o conteúdo</label><textarea id="import-text" rows="7" placeholder='{"format":"gambito-book","version":1,…} ou 1. e4 c5 … ou uma FEN completa'></textarea>
    <div class="import-options">
      <label>Formato<select id="import-format"><option value="auto">Detectar automaticamente</option><option value="book">Livro JSON</option><option value="pgn">Partidas PGN</option><option value="fen">Posição FEN</option></select></label>
      <label>Título opcional<input id="pgn-title" type="text" placeholder="Meu repertório" /></label>
    </div>
    <label>Fase da partida para PGN ou FEN<select id="import-group">${categories.map((c) => '<option>' + c + '</option>').join('')}</select></label>
    <div class="dialog-links"><a href="${exampleUrl}" download="Primeiros-Lances.json">Livro de exemplo</a><a href="${schemaUrl}" download="Gambito-Livro.schema.json">Schema JSON</a></div>
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions"><button class="button primary" type="submit">${icon('Upload')} Importar</button></div>
  </form>`,
    'Cada partida PGN vira um capítulo, com lances, comentários e variantes.',
  )
  if (appendGames) {
    $('#import-target').value = 'append'
    $('#import-format').value = 'pgn'
    $('#import-group').value = 'Partidas'
    $('#dialog-title').textContent = 'Adicionar partidas PGN'
  }
  handleForm('#import-form', async () => {
    const file = $('#import-file').files[0]
    const pasted = $('#import-text').value.trim()
    const raw = (pasted || (await readFile(file))).trim()
    if (!raw) throw new Error('Escolha um arquivo ou cole o conteúdo.')
    checkSize(raw)
    const format = $('#import-format').value
    const title =
      $('#pgn-title').value.trim() || (file && !pasted ? file.name.replace(/\.(pgn|fen)$/i, '') : '')
    const group = $('#import-group').value
    let imported
    if (format === 'fen' || (format === 'auto' && /^[prnbqk1-8]+\//i.test(raw))) {
      imported = fromFen(raw, title, group)
    } else if (
      format === 'book' ||
      (format === 'auto' &&
        ((!pasted && file?.name.toLowerCase().endsWith('.json')) || /^\{\s*(?:"|\})/.test(raw)))
    ) {
      const data = parseJson(raw)
      if (data?.format === 'gambito-backup')
        throw new Error('Para restaurar um backup, abra Backup e instalação.')
      imported = readBook(data)
    } else {
      imported = importPgn(raw, title, group)
    }
    const target = $('#import-target').value
    const append = target !== 'new'
    const bookId = target.startsWith('book-') ? target.slice(5) : book().id
    await save((latest) => {
      if (append) {
        const dest = latest.books.find((b) => b.id === bookId)
        if (!dest) throw Error('Livro não encontrado.')
        appendContent(dest, imported)
        latest.preferences.bookId = dest.id
      } else {
        latest.books.push(imported)
        latest.preferences.bookId = imported.id
      }
    })
    dialog.close()
    filter = false
    showProgress = false
    mode = imported.chapters.length ? 'study' : 'exercise'
    selectBookContent()
    render()
    if (append) {
      const key = imported.chapters.length ? 'chapters' : 'exercises'
      api.open(key, imported[key][0].id)
    }
    notify(append ? 'Conteúdo adicionado ao livro.' : 'Livro importado.')
  })
}

function parseJson(raw) {
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('JSON inválido. Confira vírgulas, aspas e chaves do arquivo.')
  }
}

function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const anchor = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function settingsDialog() {
  const offline = offlineReady
    ? 'Pronto offline neste navegador.'
    : 'Aguarde o carregamento da versão publicada em HTTPS.'
  showDialog(
    'Backup e instalação',
    `<div class="dialog-options">
    ${cloud.menu()}
    <button class="dialog-option" data-action="export-backup" type="button">${icon('Download')}<span><strong>Exportar backup (.json)</strong><small>Livros, variantes, notas e desempenho</small></span>${icon('ChevronRight')}</button>
    <button class="dialog-option" data-action="restore" type="button">${icon('Upload')}<span><strong>Importar backup (.json)</strong><small>${profile ? 'Substitui a biblioteca da conta em todos os aparelhos' : 'Substitui os dados deste dispositivo'}</small></span>${icon('ChevronRight')}</button>
    <button class="dialog-option" data-action="install" type="button">${icon('Plus')}<span><strong>Instalar aplicativo</strong><small>${offline}</small></span>${icon('ChevronRight')}</button>
  </div>`,
    'Use a mesma conta nos seus aparelhos. O backup manual continua disponível com ou sem login.',
  )
}

function restoreDialog() {
  showDialog(
    'Restaurar backup',
    `<form id="restore-form">
    <label for="backup-file">Arquivo de backup JSON</label><input type="file" id="backup-file" accept=".json,application/json" required />
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions"><button type="submit" class="button primary">Validar backup</button></div>
  </form>`,
    'Os livros e o progresso existentes serão substituídos após a confirmação.',
  )
  handleForm('#restore-form', async () => {
    const raw = await readFile($('#backup-file').files[0], Infinity)
    const restored = readBackup(parseJson(raw))
    confirmDialog(
      profile ? 'Substituir a biblioteca da conta?' : 'Substituir a biblioteca local?',
      'O backup contém ' +
        restored.books.length +
        ' livro(s). Os dados atuais deste dispositivo serão substituídos.' +
        (profile
          ? ' A substituição será sincronizada com os outros aparelhos desta conta. Exporte o backup atual antes de continuar.'
          : ''),
      'Restaurar agora',
      async () => {
        const install = await prepareEdition(restored).catch(handleError)
        if (install) install(restored)
        await save(() => restored)
        filter = false
        showProgress = false
        mode = book().chapters.length || !book().exercises.length ? 'study' : 'exercise'
        selectBookContent()
        render()
        notify('Backup restaurado.')
      },
    )
  })
}

function moveDialog() {
  showDialog(
    'Digitar lance',
    `<form id="move-form">
    <label for="move-input">Lance em SAN ou UCI</label>
    <input id="move-input" type="text" placeholder="Nf3 ou g1f3" required autocapitalize="off" autocomplete="off" spellcheck="false" />
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions"><button type="submit" class="button primary">Jogar lance</button></div>
  </form>`,
    'Use as letras da notação internacional, como N para cavalo e Q para dama.',
  )
  handleForm('#move-form', async () => {
    await playInput($('#move-input').value.trim(), promotionDialog)
    dialog.close()
  })
  $('#move-input').focus()
}

function installDialog() {
  showDialog(
    'Instalar Gambito',
    '<ul class="install-list">' +
      '<li><strong>Android</strong> No Chrome, toque em ⋮ → Instalar e criar atalho → Instalar. Em algumas versões, o menu mostra Adicionar à tela inicial.</li>' +
      '<li><strong>iPhone e iPad</strong> Abra no Safari, toque em Compartilhar → Adicionar à Tela de Início. Se aparecer, ative Abrir como App da Web e toque em Adicionar.</li>' +
      '<li><strong>Windows, macOS e Linux</strong> No Chrome, use o ícone de instalação na barra de endereço ou ⋮ → Transmitir, salvar e compartilhar → Instalar esta página como um app.</li>' +
      '<li><strong>Safari no Mac com macOS Sonoma 14 ou posterior</strong> Use Arquivo → Adicionar ao Dock.</li></ul>',
    'Abra o endereço HTTPS no navegador. Para usar offline, aguarde a primeira abertura com conexão.',
  )
}

async function copyFen() {
  const fen = viewState(content()).node.fen
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(fen)
      notify('FEN copiado.')
      return
    } catch {
      // A selectable field remains available when clipboard permissions are denied.
    }
  }
  showDialog(
    'Copiar FEN',
    '<label for="fen-value">Posição atual</label><input id="fen-value" readonly value="' +
      escape(fen) +
      '" />',
  )
  $('#fen-value').select()
}

function requireDialogAction(action, trigger) {
  if (action === 'close') {
    dialog.close()
    return
  }
  const actions = {
    ...libraryActions(api, trigger),
    ...lab.actions(trigger),
    ...cloud.actions,
    'append-pgn': () => importDialog(true),
    due: async () => {
      const row = trigger.dataset
      if (book().id !== row.book) {
        await save((latest) => {
          latest.preferences.bookId = row.book
        })
        selectBookContent()
      }
      api.open('chapters', row.id)
      lab.start('train', row.color)
    },
    study: () => modeTo('study'),
    progress: () => {
      showProgress = true
      window.scrollTo(0, 0)
      render()
    },
    more: moreDialog,
    category: categoryDialog,
    'set-category': async () => {
      await updateItem((item) => {
        item.category = categories[Number(trigger.dataset.index)]
      })
      dialog.close()
      render()
    },
    'next-exercise': nextExercise,
    'list-study': () => {
      modeTo('study')
      browseDialog()
    },
    'list-exercise': () => {
      modeTo('exercise')
      browseDialog()
    },
    jump: async () => {
      const target = trigger.dataset
      filter = false
      mode = target.mode
      if (target.book !== book().id) {
        await save((latest) => {
          latest.preferences.bookId = target.book
        })
        selectBookContent()
      }
      selectItem(target.id, target.resume ? true : undefined)
    },
    exercise: () => modeTo('exercise'),
    item: () => selectItem(trigger.dataset.id),
    browse: browseDialog,
    books: booksDialog,
    'choose-book': async () => {
      if (trigger.dataset.id !== book().id) {
        await save((latest) => {
          latest.preferences.bookId = trigger.dataset.id
        })
        filter = false
        showProgress = false
        if (!book().chapters.length) mode = 'exercise'
        if (!book().exercises.length) mode = 'study'
        selectBookContent()
        render()
      }
      dialog.close()
      browseDialog()
    },
    theme: async () => {
      if (dialog.open) dialog.close()
      await save((latest) => {
        latest.preferences.theme = latest.preferences.theme === 'dark' ? 'light' : 'dark'
      })
      render()
    },
    settings: settingsDialog,
    import: importDialog,
    restore: restoreDialog,
    'export-backup': async () => {
      await serial
      const date = new Date().toLocaleDateString('sv-SE')
      download('Gambito-Backup-' + date + '.json', backupToJson(state), 'application/json')
      notify('Backup exportado.')
    },
    install: async () => {
      if (!installPrompt) return installDialog()
      const prompt = installPrompt
      installPrompt = null
      dialog.close()
      await prompt.prompt()
    },
    studied: async () => {
      const visit = visitPending
      visitPending = false
      await updateItem((item) => {
        item.studied = !item.studied
        touch(item, visit)
      })
      render()
    },
    flip: () => {
      flipped = !flipped
      render()
    },
    first: () => navigate('first'),
    previous: () => navigate('previous'),
    next: () => navigate('next'),
    last: () => navigate('last'),
    'read-full': () => {
      const reader = $('.edition-reader')
      const subtitle = chapter().title + ' · ' + reader.querySelector('.edition-nav div').textContent.trim()
      showDialog(
        'Comentário do livro',
        '<div class="reading-view">' +
          reader.querySelector('.edition-body').innerHTML +
          '</div>' +
          '<div class="dialog-actions">' +
          button('close', 'Voltar ao tabuleiro', 'ArrowLeft', 'primary') +
          '</div>',
        escape(subtitle),
      )
    },
    'book-locale': async () => {
      await save((latest) => {
        latest.preferences.bookLanguage = ['es', 'en'].includes(trigger.dataset.lang) ? trigger.dataset.lang : 'pt'
      })
      render()
    },
    move: () => showStudyMove(trigger.dataset.path, trigger.dataset.end, trigger.dataset.go),
    review: () => {
      attempt.review = Number(trigger.dataset.index)
      render()
    },
    fen: copyFen,
    'pgn-all': async () => {
      await serial
      download('Gambito-Repertorio.pgn', exportRepertoire(book()), 'application/x-chess-pgn;charset=utf-8')
      dialog.close()
      notify('Repertório exportado com variantes e notas.')
    },
    pgn: async () => {
      await serial
      const current = chapter()
      download(
        current.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') + '.pgn',
        exportPgn(current),
        'application/x-chess-pgn;charset=utf-8',
      )
      notify('PGN exportado com suas variantes e notas.')
    },
    keyboard: moveDialog,
    'edit-note': () => editNote(),
    'delete-note': () => editNote(true),
    'clear-filter': () => applyFilter(false),
    hint,
    solution: () => {
      finishExercise(attempt, true)
      render()
    },
    retry: () => selectItem(exerciseId),
  }
  return actions[action]?.()
}

app.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]')
  if (!trigger || !state || trigger.disabled) return
  Promise.resolve()
    .then(() => requireDialogAction(trigger.dataset.action, trigger))
    .catch(handleError)
})

app.addEventListener('change', (event) => {
  if (event.target.matches('[data-filter]')) applyFilter(event.target.checked)
  if (event.target.matches('[data-guide-select]') && event.target.value)
    showStudyMove(event.target.value, undefined, 'jump')
})

dialog.addEventListener('input', (event) => {
  if (event.target.id !== 'library-search') return
  const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const terms = normalize(event.target.value.trim()).split(/\s+/)
  let matches = 0,
    heading
  for (const row of dialog.querySelectorAll('.entries h3,[data-index-terms]')) {
    if (row.tagName === 'H3') {
      row.hidden = true
      heading = row
      continue
    }
    const source = normalize(row.querySelector('strong').textContent + ' ' + row.dataset.indexTerms)
    row.hidden = !terms.every((term) => source.includes(term))
    if (!row.hidden) {
      matches++
      if (heading) heading.hidden = false
    }
  }
  $('#no-match').hidden = Boolean(matches)
})

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close()
})

document.addEventListener('keydown', (event) => {
  if (
    !state ||
    showProgress ||
    dialog.open ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.target.closest('textarea, input, select, [contenteditable]')
  )
    return
  const action = { ArrowLeft: 'previous', ArrowRight: 'next' }[event.key]
  if (action && content() && (mode === 'study' || done())) {
    event.preventDefault()
    navigate(action)
  }
})

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  installPrompt = event
})
function offlineStatus() {
  $('#offline-status').innerHTML =
    icon(offlineReady ? 'CircleCheck' : 'HardDrive') + (offlineReady ? 'Pronto offline' : 'Dados locais')
}
offlineStatus()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(new URL('sw.js', document.baseURI))
    .then((registration) => {
      const inform = () => notify('Atualização pronta. Feche todas as janelas do Gambito e abra de novo.')
      if (registration.waiting) inform()
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) inform()
        })
      })
      return navigator.serviceWorker.ready
    })
    .then(() => {
      offlineReady = true
      offlineStatus()
    })
    .catch(() => {})
}

observeState(() => {
  serial = serial
    .then(async () => {
      if (!state) return
      const previousId = book().id
      state = await readState()
      if (profile && state.cloud.dirty) cloud.changed()
      if (lab.session) lab.stop()
      if (
        book().id !== previousId ||
        (!content() && !filter) ||
        (mode === 'study' && chapter() && !getNode(chapter().root, cursor)) ||
        (mode === 'exercise' && exercise() && !getNode(exercise().root, attempt.path))
      ) {
        filter = false
        selectBookContent()
      }
      render()
    })
    .catch(handleError)
})

async function loadShelf() {
  const link = /^#zurique-1953(?:\/([1-7]))?$/.exec(location.hash)
  const install = await prepareEdition(state, Boolean(link)).catch(handleError)
  if (install || (link && findEdition(state) && findEdition(state) !== book())) {
    await save((latest) => {
      install?.(latest)
      const target = findEdition(latest)
      if (target && link) latest.preferences.bookId = target.id
    })
  }
  if (link && findEdition(state) === book()) {
    if (dialog.open) dialog.close()
    filter = showProgress = false
    mode = 'study'
    selectBookContent()
    const id = 'zurique-1953-r1-p' + (link[1] || 1)
    if (book().chapters.some((c) => c.id === id)) {
      chapterId = id
      startChapter(chapter())
    }
    // Consume the shortcut so a later reload respects a different book chosen by the reader.
    history.replaceState(null, '', location.pathname + location.search)
  } else {
    mode = book().chapters.length || !book().exercises.length ? 'study' : 'exercise'
    selectBookContent()
  }
  render()
}

try {
  state = await readState()
  await loadShelf()
  cloud.start()
  if (location.hash === '#conta') {
    history.replaceState(null, '', location.pathname + location.search)
    cloud.actions.account()
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#conta') {
      history.replaceState(null, '', location.pathname + location.search)
      cloud.actions.account()
    }
    if (location.hash.startsWith('#zurique-1953')) loadShelf().catch(handleError)
  })
} catch (error) {
  $('#play-grid').hidden = true
  $('#empty-content').hidden = false
  $('#empty-content').innerHTML =
    '<h1>Não foi possível acessar o armazenamento</h1><p>' + escape(error.message) + '</p>'
}
