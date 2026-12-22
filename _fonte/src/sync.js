import { bytes, documents, difference, reconcile } from './sync-model.js'
import { initialState, profile, readState } from './storage.js'
import { originalEdition } from './edition.js'

const retry = () => Object.assign(Error('Atualizando a partir de uma nova versão.'), { retry: true })
const busy = () =>
  Object.assign(Error('Aguardando você terminar a edição ou o treino.'), { deferred: true })

// Keep network I/O outside IDB transactions. The revision protects against
// competing devices. The stamp protects changes made locally during a request.
export function syncController({ commit, canApply, renderStatus, onMerge }) {
  let current,
    timer,
    queued = false,
    stopped = false,
    failures = 0
  function online() {
    return navigator.onLine !== false
  }
  function plan(ms) {
    if (stopped || !profile) return
    clearTimeout(timer)
    timer = setTimeout(() => run(), ms)
  }
  async function round() {
    const { rpc } = await import('./cloud-client.js')
    let s = await readState()
    const since = s.cloud.revision
    const account = profile.id
    const result = await rpc('pull', { account, since })
    if (stopped) return
    if (result.revision < since || !result.changes || typeof result.changes !== 'object')
      throw Error('A nuvem retornou dados incompatíveis.')
    if (result.revision !== since) {
      const defaults = since === 0 ? [...initialState().books, await originalEdition()] : []
      s = await commit(
        (latest) => {
          if (latest.cloud.revision !== since) throw retry()
          if (!canApply()) throw busy()
          return reconcile(latest, result, defaults)
        },
        { system: true },
      )
      onMerge()
    } else {
      s = await readState()
    }
    if (stopped) return
    const { revision, stamp, base, dirty } = s.cloud
    if (revision !== result.revision) throw retry()
    if (!dirty) return
    const target = documents(s.books)
    const changes = difference(base, target)
    let next = revision
    if (Object.keys(changes).length) {
      const response = await rpc('push', { account, expected: revision, changes })
      if (response.retry) throw retry()
      if (response.revision !== revision + 1)
        throw Error('Confirmação inesperada. Verificando com a nuvem.')
      next = response.revision
    }
    if (stopped) return
    const saved = await commit(
      (latest) => {
        if (latest.cloud.revision !== revision) throw retry()
        latest.cloud = {
          ...latest.cloud,
          base: target,
          revision: next,
          dirty: stamp !== latest.cloud.stamp,
          bytes: bytes(target),
          last: new Date().toISOString(),
        }
      },
      { system: true, announce: false },
    )
    if (saved.cloud.dirty) queued = true
  }
  async function task() {
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        await round()
        return
      } catch (error) {
        if (!error.retry || attempt === 3) throw error
      }
    }
  }
  function run() {
    if (!profile || stopped) return
    clearTimeout(timer)
    if (!online()) {
      renderStatus('offline')
      return
    }
    if (current) {
      queued = true
      return current
    }
    renderStatus('working')
    let backoff = 30000
    current = (async () => {
      try {
        if (navigator.locks?.request) await navigator.locks.request('gambito-sync-' + profile.id, task)
        else await task()
        failures = 0
        if (!stopped) renderStatus(online() ? 'ok' : 'offline')
      } catch (error) {
        if (error.deferred) backoff = 5000
        else backoff = Math.min(120000, 5000 * 2 ** Math.min(5, failures++))
        if (!stopped)
          renderStatus(
            !online() ? 'offline' : error.reauth ? 'expired' : error.deferred ? 'waiting' : 'error',
            error.message,
          )
      } finally {
        current = null
        if (!stopped && online() && (!document.hidden || queued)) plan(queued ? 900 : backoff)
        queued = false
      }
    })()
    return current
  }
  function changed() {
    if (!profile || stopped) return
    renderStatus(online() ? 'pending' : 'offline')
    if (current) queued = true
    else if (online()) plan(1400)
  }
  function start() {
    if (!profile) {
      renderStatus('guest')
      return
    }
    window.addEventListener('online', run)
    window.addEventListener('offline', () => {
      clearTimeout(timer)
      renderStatus('offline')
    })
    window.addEventListener('focus', () => plan(300))
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearTimeout(timer)
        if (!current) run()
      } else run()
    })
    run()
  }
  return {
    start,
    run,
    changed,
    stop: () => {
      clearTimeout(timer)
      stopped = true
    },
  }
}
