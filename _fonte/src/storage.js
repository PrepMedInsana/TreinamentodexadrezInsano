import demo from '../examples/Primeiros-Lances.json' with { type: 'json' }
import { readBook } from './chess-data.js'

const KEY = 'library'
const DB_NAME = 'gambito-pwa'
const listeners = new Set()
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(DB_NAME) : null
channel?.addEventListener('message', () => listeners.forEach((listener) => listener()))

const open = new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1)
  request.onupgradeneeded = () => request.result.createObjectStore('state')
  request.onsuccess = () => {
    const db = request.result
    db.onversionchange = () => db.close()
    resolve(db)
  }
  request.onerror = () => reject(request.error)
  request.onblocked = () => reject(new Error('Feche as outras janelas do Gambito e recarregue.'))
})

function initialState() {
  const book = readBook(demo, { keepId: true })
  return { books: [book], preferences: { bookId: book.id, theme: 'dark' } }
}

function localState() {
  const saved = localStorage.getItem(DB_NAME)
  return saved ? JSON.parse(saved) : initialState()
}

export async function readState() {
  const db = await open.catch(() => null)
  if (!db) return localState()
  return new Promise((resolve, reject) => {
    const request = db.transaction('state').objectStore('state').get(KEY)
    request.onsuccess = () => resolve(request.result ?? initialState())
    request.onerror = () => reject(request.error)
  })
}

export async function changeState(mutate) {
  const db = await open.catch(() => null)
  if (!db) {
    const current = localState()
    const updated = mutate(current) ?? current
    localStorage.setItem(DB_NAME, JSON.stringify(updated))
    channel?.postMessage('state')
    return updated
  }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('state', 'readwrite')
    const table = transaction.objectStore('state')
    const request = table.get(KEY)
    let updated
    let mutationError
    request.onsuccess = () => {
      try {
        const current = request.result ?? initialState()
        updated = mutate(current) ?? current
        table.put(updated, KEY)
      } catch (error) {
        mutationError = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => {
      channel?.postMessage('state')
      resolve(updated)
    }
    transaction.onabort = () =>
      reject(mutationError ?? transaction.error ?? new Error('O navegador interrompeu a gravação.'))
  })
}

export function observeState(listener) {
  listeners.add(listener)
}
