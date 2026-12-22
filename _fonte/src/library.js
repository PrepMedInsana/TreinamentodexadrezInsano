import { button, iconButton, escape } from './views.js'
import { categories, DEFAULT_FEN, getNode } from './chess-data.js'
import { positionDialog } from './editor.js'

export const newBook = (title, author = '') => ({
  id: crypto.randomUUID(),
  title,
  author,
  description: '',
  chapters: [],
  exercises: [],
})
export function appendContent(book, imported) {
  for (const key of ['chapters', 'exercises']) {
    for (const item of imported[key]) {
      item.id = crypto.randomUUID()
      book[key].push(item)
    }
  }
}

const field = (label, name, value = '', required = false) =>
  `<label>${label}<input name="${name}" value="${escape(value)}" ${required ? 'required' : ''}></label>`
const buttons = `<p class="form-error" role="alert" hidden></p><div class="dialog-actions">${button('close', 'Cancelar', null, 'secondary')}<button type="submit" class="button primary">Salvar</button></div>`
export function libraryActions(api, trigger) {
  const { book, books, save, showDialog, handleForm, confirmDialog, render, notify } = api
  const { kind, id } = trigger.dataset
  const current = book()
  const list = (state, group) =>
    group === 'books' ? state.books : state.books.find((b) => b.id === current.id)?.[group]
  function submit(fn) {
    handleForm('#manage-form', async () => {
      const data = Object.fromEntries(new FormData(document.getElementById('manage-form')))
      for (const name in data) data[name] = data[name].trim()
      if ('title' in data && !data.title) throw Error('Informe o título.')
      await fn(data)
    })
  }
  function manage(group = 'books') {
    const tabs = [
      ['books', 'Livros'],
      ['chapters', 'Capítulos'],
      ['exercises', 'Exercícios'],
    ]
    const items = group === 'books' ? books() : book()[group]
    showDialog(
      'Organizar biblioteca',
      `<p class="muted">Livro aberto · ${escape(book().title)}</p>
      <div class="toggle-row">${tabs.map(([key, label]) => button('manage', label, null, key === group ? 'active' : '', 'data-kind="' + key + '"')).join('')}</div>
      <div class="managed-list">${
        items
          .map((item, i) => {
            const attr = `data-kind="${group}" data-id="${escape(item.id)}"`
            return `<div class="managed">
          <button class="managed-name" data-action="${group === 'books' ? 'choose-book' : 'manage-open'}" ${attr}>${escape(item.title)}<small>${group === 'books' ? item.chapters.length + ' capítulos · ' + item.exercises.length + ' exercícios' : escape(item.category || item.theme || 'Exercício')}</small></button>
          <div>${iconButton('move-up', 'Subir', 'ChevronLeft', attr + (i ? '' : ' disabled'))}
          ${iconButton('move-down', 'Descer', 'ChevronRight', attr + (i === items.length - 1 ? ' disabled' : ''))}
          ${iconButton('manage-edit', 'Editar', 'Pencil', attr)}
          ${iconButton('manage-delete', 'Excluir', 'Trash2', attr)}</div></div>`
          })
          .join('') || '<p class="muted">Lista vazia.</p>'
      }</div>
      <div class="dialog-actions">${button('browse', 'Biblioteca', 'ArrowLeft', 'secondary')}${button(group === 'books' ? 'new-book' : group === 'chapters' ? 'new-chapter' : 'new-exercise', group === 'books' ? 'Novo livro' : group === 'chapters' ? 'Novo capítulo' : 'Novo exercício', 'Plus', 'primary')}</div>`,
    )
  }
  function editBook(item) {
    showDialog(
      item ? 'Editar livro' : 'Novo livro',
      `<form id="manage-form">${field('Título', 'title', item?.title, true)}${field('Autor', 'author', item?.author)}
    <label>Descrição<textarea name="description">${escape(item?.description)}</textarea></label>${buttons}</form>`,
    )
    submit(async (data) => {
      await save((state) => {
        if (item)
          Object.assign(
            state.books.find((b) => b.id === item.id),
            data,
          )
        else {
          const created = { ...newBook(data.title), ...data }
          state.books.push(created)
          state.preferences.bookId = created.id
        }
      })
      if (item) {
        render()
        manage()
      } else {
        api.reset()
        api.browse()
      }
    })
  }
  function editChapter(item) {
    const selected = api.chapterId() === item.id ? api.cursor() : ''
    const node = getNode(item.root, selected)
    const game = item.category === 'Partidas'
    showDialog(
      game ? 'Editar partida' : 'Editar capítulo',
      `<form id="manage-form">${field('Título', 'title', item.title, true)}
      <label>Fase<select name="category">${categories.map((c) => '<option ' + (item.category === c ? 'selected' : '') + '>' + c + '</option>').join('')}</select></label>
      ${
        game
          ? `${field('Brancas', 'white', item.tags.White)}${field('Pretas', 'black', item.tags.Black)}
      <label>Resultado<select name="result">${[
        ['*', 'Em aberto'],
        ['1-0', '1–0'],
        ['0-1', '0–1'],
        ['1/2-1/2', '½–½'],
      ]
        .map(
          ([value, label]) =>
            `<option value="${value}" ${item.result === value ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}</select></label>`
          : ''
      }
      <label>Descrição<textarea name="description">${escape(item.description)}</textarea></label>
      <label>Comentário do livro · ${escape(node.move || 'Posição inicial')}<textarea name="comment">${escape(node.comment)}</textarea></label>
      <label>Meios-lances ao abrir<input type="number" min="0" max="600" name="startPly" value="${item.startPly}" required></label>${buttons}</form>`,
    )
    submit(async (data) => {
      await save((state) => {
        const target = list(state, 'chapters').find((ch) => ch.id === item.id)
        getNode(target.root, selected).comment = data.comment
        Object.assign(target, {
          title: data.title,
          category: data.category,
          description: data.description,
          startPly: Number(data.startPly),
        })
        if (game) {
          Object.assign(target.tags, {
            White: data.white || '?',
            Black: data.black || '?',
            Result: data.result,
          })
          if (target.tags.Opening === item.description) target.tags.Opening = data.description
          target.result = data.result
        } else target.tags.Event = data.title
      })
      render()
      manage('chapters')
    })
  }
  function find() {
    const row = (kind === 'books' ? books() : current[kind]).find((i) => i.id === id)
    if (!row) throw Error('O item não está mais na biblioteca.')
    return row
  }
  function remove() {
    const item = find()
    const prompt =
      kind === 'books'
        ? 'Este livro, seus capítulos, exercícios, notas e histórico serão removidos.'
        : 'O conteúdo, as notas e o progresso deste item serão removidos.'
    confirmDialog(
      'Excluir ' + escape(item.title) + '?',
      prompt +
        (api.member ? ' A exclusão será sincronizada entre os aparelhos desta conta.' : '') +
        ' Exporte um backup se precisar de uma cópia.',
      'Confirmar exclusão',
      async () => {
        await save((state) => {
          const items = list(state, kind)
          const index = items.findIndex((i) => i.id === id)
          if (index < 0) throw Error('Item não encontrado.')
          items.splice(index, 1)
          if (!state.books.length) state.books.push(newBook('Meus estudos'))
          if (!state.books.some((b) => b.id === state.preferences.bookId))
            state.preferences.bookId = state.books[0].id
        })
        api.reset()
        notify('Exclusão concluída.')
      },
    )
  }
  async function move(step) {
    await save((state) => {
      const items = list(state, kind)
      const index = items.findIndex((i) => i.id === id)
      if (index < 0 || !items[index + step]) return
      const row = items.splice(index, 1)[0]
      items.splice(index + step, 0, row)
    })
    render()
    manage(kind)
  }
  return {
    'new-book': () => editBook(),
    editor: () => positionDialog(api, { fen: api.currentFen() }),
    'new-game': () => positionDialog(api, { gameMode: true, fen: DEFAULT_FEN }),
    'new-chapter': () => positionDialog(api, { fen: DEFAULT_FEN }),
    'new-exercise': () => positionDialog(api, { exercise: true, fen: api.currentFen() }),
    manage: () => manage(kind || (api.mode() === 'study' ? 'chapters' : 'exercises')),
    'manage-open': () => api.open(kind, id),
    'manage-edit': () =>
      kind === 'books'
        ? editBook(find())
        : kind === 'chapters'
          ? editChapter(find())
          : positionDialog(api, { exercise: true, fen: find().root.fen, existing: find() }),
    'manage-delete': remove,
    'move-up': () => move(-1),
    'move-down': () => move(1),
  }
}
