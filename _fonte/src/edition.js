import { readBook } from './chess-data.js'

export const editionId = 'zurique-1953'
export function findEdition(state) {
  return state.books.find((book) => book.id === editionId)
}

// Parse outside the transaction. Recheck inside it so that two open tabs cannot add duplicates.
let cached
export async function originalEdition() {
  if (!cached) {
    const response = await fetch(new URL('./livros/zurique-1953.json', document.baseURI))
    if (!response.ok) throw new Error('Não foi possível carregar Zurique 1953. Reabra o app com internet.')
    const book = readBook(await response.json(), { keepId: true })
    if (book.id !== editionId) throw new Error('O identificador do livro não confere.')
    cached = book
  }
  return cached
}

export async function prepareEdition(state, requested = false) {
  if (state.preferences.zurichInstalled && (!requested || findEdition(state))) return
  let edition
  if (!findEdition(state)) {
    edition = await originalEdition()
  }
  return (latest) => {
    if (latest.preferences.zurichInstalled && !requested) return
    if (!findEdition(latest) && edition) latest.books.push(edition)
    latest.preferences.zurichInstalled = true
  }
}
