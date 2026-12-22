import { createClient } from '@supabase/supabase-js'
import { endpoint, publishable } from './cloud-config.js'
import { AUTH_KEY } from './storage.js'

const client = createClient(endpoint, publishable, {
  auth: { storageKey: AUTH_KEY, detectSessionInUrl: false, persistSession: true, autoRefreshToken: true },
  global: {
    fetch: (input, init = {}) => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 18000)
      const abort = () => controller.abort()
      if (init.signal?.aborted) abort()
      init.signal?.addEventListener('abort', abort, { once: true })
      return fetch(input, {
        ...init,
        signal: controller.signal,
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
      }).finally(() => {
        clearTimeout(timeout)
        init.signal?.removeEventListener('abort', abort)
      })
    },
  },
})

export async function login(email, password) {
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'invalid_credentials')
      throw Error(
        'E-mail ou senha incorretos. Se for seu primeiro acesso, crie o usuário do app no Supabase.',
      )
    if (error.code === 'email_not_confirmed') throw Error('Confirme o e-mail de acesso antes de entrar.')
    if (error.status === 429) throw Error('Muitas tentativas. Aguarde antes de tentar novamente.')
    throw Error('Não foi possível entrar. Confira a conexão e se o projeto do Supabase está ativo.')
  }
  if (!data.session || data.user?.is_anonymous) throw Error('Use o e-mail e a senha da sua conta.')
  return data.user
}
export async function logout() {
  const { error } = await client.auth.signOut({ scope: 'local' })
  return !error
}
export async function rpc(name, args) {
  const { data: session, error: authError } = await client.auth.getSession()
  if (authError || session.session?.user?.id !== args.account) {
    throw Object.assign(Error('Sessão expirada. Entre novamente para sincronizar.'), { reauth: true })
  }
  const { data, error, status } = await client.rpc('gambito_' + name + '_v1', args)
  if (error) {
    if (status === 401 || error.code === '42501')
      throw Object.assign(Error('Confira sua conta e entre de novo.'), { reauth: true })
    if (status === 413) throw Error('Lote grande demais. Exporte um backup antes de dividir o conteúdo.')
    if (error.code === '22023')
      throw Error('Versão incompatível. Exporte uma cópia dos seus dados antes de continuar.')
    throw Error('Sem resposta do Supabase. Seus dados estão no aparelho. Tentaremos novamente.')
  }
  if (!Number.isSafeInteger(data?.revision) || data.revision < 0)
    throw Error('Resposta inválida. Sua biblioteca local foi preservada.')
  return data
}
