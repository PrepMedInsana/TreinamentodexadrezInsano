import demo from '../examples/Primeiros-Lances.json' with { type: 'json' }
import { readBook } from './chess-data.js'

const KEY = 'library'
const DB_NAME = 'gambito-pwa'
const PERSON = 'gambito:profile:v1'
export const AUTH_KEY = 'gambito:auth:v1'
const valid = (id) => typeof id === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)
function savedProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem(PERSON))
    if (valid(profile?.id) && typeof profile.email === 'string' && localStorage.getItem(AUTH_KEY))
      return profile
  } catch {}
  return null
}
// Keep the original guest library under its old key. No guest credentials or
// private account data go in the other profile or in an exported JSON file.
export const profile = savedProfile()
const active = profile ? KEY + ':' + profile.id : KEY
const listeners = new Set()
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(DB_NAME) : null
channel?.addEventListener('message', (event) => {
  if (event.data === active || (event.data === 'state' && !profile))
    listeners.forEach((listener) => listener())
})
window.addEventListener('storage', (event) => {
  if (event.key === PERSON && profile?.id !== savedProfile()?.id) location.reload()
})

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
export function initialState() {
  const book = readBook(demo, { keepId: true })
  return { books: [book], preferences: { bookId: book.id, theme: 'dark' } }
}
function initialMember(seed) {
  const s = seed ?? initialState()
  return {
    books: s.books,
    preferences: s.preferences,
    cloud: { base: {}, revision: 0, dirty: true, bytes: 0, stamp: crypto.randomUUID() },
  }
}
const fallbackKey = (key) => (key === KEY ? DB_NAME : DB_NAME + ':' + key)
function localState(key) {
  const saved = localStorage.getItem(fallbackKey(key))
  return saved ? JSON.parse(saved) : undefined
}

export async function readState() {
  const db = await open.catch(() => null)
  const saved = db
    ? await new Promise((resolve, reject) => {
        const request = db.transaction('state').objectStore('state').get(active)
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    : localState(active)
  return saved ?? (profile ? initialMember() : initialState())
}

async function transact(key, mutate, announce = true) {
  const db = await open.catch(() => null)
  if (!db) {
    const updated = mutate(localState(key))
    localStorage.setItem(fallbackKey(key), JSON.stringify(updated))
    if (announce) channel?.postMessage(key)
    return updated
  }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('state', 'readwrite')
    const table = transaction.objectStore('state')
    const request = table.get(key)
    let updated
    let mutationError
    request.onsuccess = () => {
      try {
        updated = mutate(request.result)
        table.put(updated, key)
      } catch (error) {
        mutationError = error
        transaction.abort()
      }
    }
    transaction.oncomplete = () => {
      if (announce) channel?.postMessage(key)
      resolve(updated)
    }
    transaction.onabort = () =>
      reject(mutationError ?? transaction.error ?? new Error('O navegador interrompeu a gravação.'))
  })
}

export function changeState(mutate, { system = false, announce = true } = {}) {
  return transact(
    active,
    (saved) => {
      const current = saved ?? (profile ? initialMember() : initialState())
      const updated = mutate(current) ?? current
      if (profile && !system) updated.cloud = { ...current.cloud, dirty: true, stamp: crypto.randomUUID() }
      return updated
    },
    announce,
  )
}
export async function enterProfile(user, include) {
  if (!valid(user?.id) || !user.email) throw Error('Usuário inválido.')
  const seed = include ? await readState() : null
  await transact(KEY + ':' + user.id, (existing) => existing ?? initialMember(seed), false)
  localStorage.setItem(PERSON, JSON.stringify({ id: user.id, email: user.email }))
}
export function leaveProfile() {
  localStorage.removeItem(PERSON)
  localStorage.removeItem(AUTH_KEY)
}
export function observeState(listener) {
  listeners.add(listener)
}
