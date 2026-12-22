import { enterProfile, leaveProfile, profile } from './storage.js'
import { setupUrl } from './cloud-config.js'
import { syncController } from './sync.js'
import { button, escape, icon } from './views.js'

const labels = {
  guest: 'Somente neste aparelho',
  ok: 'Sincronizado',
  offline: 'Sem conexão',
  waiting: 'Sincronização em espera',
  expired: 'Entre novamente',
  working: 'Sincronizando…',
  error: 'Verificar conexão',
  pending: 'Alterações pendentes',
}
const $ = (sel) => document.querySelector(sel)
const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const size = (value) =>
  value < 1024
    ? value + ' B'
    : value < 1048576
      ? fmt.format(value / 1024) + ' KB'
      : fmt.format(value / 1048576) + ' MB'

export function accountControls(api) {
  let phase = profile ? 'pending' : 'guest',
    message = ''
  function updateStatus(next = phase, detail = message) {
    phase = next
    message = detail
    const cloud = api.state()?.cloud
    const status = phase === 'ok' && cloud?.dirty ? 'pending' : phase
    const label = labels[status]
    document.querySelectorAll('[data-cloud-state]').forEach((el) => {
      el.textContent = label
      el.dataset.cloudState = status
    })
    for (const el of document.querySelectorAll('[data-cloud-dot]')) {
      el.dataset.cloudDot = status
      el.title = label
    }
    if (!$('#cloud-details') || !cloud) return
    const time = cloud.last
      ? new Date(cloud.last).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
      : 'Aguardando a primeira sincronização'
    const extra =
      detail ||
      (status === 'offline'
        ? 'Você pode continuar estudando. As mudanças serão enviadas quando a conexão voltar.'
        : 'Ao abrir o app, voltar à janela ou salvar, suas alterações serão sincronizadas.')
    $('#cloud-details').innerHTML = `<p>${escape(extra)}</p>
     <dl><div><dt>Último envio ou atualização</dt><dd>${escape(time)}</dd></div>
     <div><dt>Biblioteca na nuvem</dt><dd>${size(cloud.bytes)}</dd></div></dl>
     <small>Tamanho dos dados sincronizados, sem índices nem espaço interno do banco.</small>
     ${cloud.conflicts ? `<p class="cloud-notice">Conflitos preservados · ${cloud.conflicts}. Procure “cópia em conflito” na biblioteca. Itens alterados e excluídos ao mesmo tempo foram recuperados.</p>` : ''}`
    $('#sync-now').disabled = status === 'working' || status === 'offline'
    $('#cloud-reauth').hidden = status !== 'expired'
  }
  const controller = syncController({ ...api, renderStatus: updateStatus })
  function signIn() {
    api.showDialog(
      'Entrar no Gambito',
      `<form id="cloud-login">
    <div class="cloud-intro">${icon('Cloud')}<span><strong>Uma biblioteca nos seus aparelhos</strong><small>Use a mesma conta no celular e no computador. Você também pode estudar sem conexão.</small></span></div>
    <label>E-mail do Gambito<input name="email" autocomplete="username" type="email" required value="${escape(profile?.email)}" ${profile ? 'readonly' : ''} placeholder="seu@email.com" autocapitalize="none" spellcheck="false"></label>
    <label>Senha do Gambito<input name="password" type="password" autocomplete="current-password" required></label>
    ${
      profile
        ? ''
        : `<label class="include-device"><input name="include" type="checkbox" checked>Incluir meus estudos locais no primeiro acesso</label>
    <p class="cloud-help">Os dados locais serão copiados para a conta na primeira vez que você entrar neste navegador. A biblioteca sem login continuará separada.</p>`
    }
    <p class="form-error" role="alert" hidden></p>
    <div class="dialog-actions">${button('close', 'Cancelar', null, 'secondary')}<button type="submit" class="button primary">Entrar e sincronizar</button></div>
    <details class="cloud-guide"><summary>Primeiro acesso</summary>
      <p>Esta biblioteca usa o login do aplicativo. O administrador cria o usuário em <a href="${setupUrl}" target="_blank" rel="noreferrer">Authentication → Users</a> no projeto Gambito.</p>
      <p>Selecione <b>Add user → Create new user</b>, informe e-mail e uma senha exclusiva do app e marque <b>Auto Confirm User</b>. Depois, volte aqui e entre nos dois aparelhos.</p>
    </details>
    <small>Use um aparelho de confiança. O app guarda uma cópia para leitura offline neste navegador.</small>
   </form>`,
    )
    api.handleForm('#cloud-login', async () => {
      if (!navigator.onLine) throw Error('Conecte-se à internet para entrar na conta.')
      const form = $('#cloud-login')
      const submit = form.querySelector('button[type=submit]')
      const data = new FormData(form)
      submit.textContent = 'Entrando…'
      try {
        const client = await import('./cloud-client.js')
        const user = await client.login(data.get('email').trim(), data.get('password'))
        form.elements.password.value = ''
        if (!form.isConnected || !$('dialog').open) {
          await client.logout()
          return
        }
        if (profile && user.id !== profile.id) throw Error('Saia da conta atual para trocar de usuário.')
        await api.flush()
        await enterProfile(user, !profile && data.has('include'))
        location.reload()
      } finally {
        submit.textContent = 'Entrar e sincronizar'
      }
    })
  }
  function account() {
    if (!profile) return signIn()
    api.showDialog(
      'Minha conta',
      `<section class="account-panel">
     <div class="cloud-intro">${icon('Cloud')}<span><strong>${escape(profile.email)}</strong><small data-cloud-state></small></span></div>
     <div id="cloud-details" role="status"></div>
     <div class="dialog-actions">
       <button type="button" data-action="cloud-sync" class="button primary" id="sync-now">${icon('RefreshCw')}Sincronizar agora</button>
       <button type="button" data-action="cloud-reauth" class="button secondary" id="cloud-reauth" hidden>Entrar novamente</button>
     </div>
     <div class="dialog-options">
       ${button('export-backup', 'Exportar backup (.json)', 'Download', 'secondary')}
       ${button('cloud-exit', 'Sair deste aparelho', 'LogOut', 'secondary')}
     </div>
     <small>Ao sair, você volta à biblioteca sem login. Os estudos da conta continuam guardados neste navegador para o próximo acesso.</small>
   </section>`,
    )
    updateStatus()
  }
  function exit() {
    const pending = api.state().cloud.dirty
    api.confirmDialog(
      'Sair deste aparelho?',
      (pending ? 'Há alterações pendentes. Entre de novo nesta conta para enviá-las. ' : '') +
        'O app voltará à biblioteca local. A cópia offline da conta permanecerá neste navegador.',
      'Sair da conta',
      async () => {
        controller.stop()
        await api.flush()
        if (navigator.onLine) await import('./cloud-client.js').then((m) => m.logout()).catch(() => false)
        leaveProfile()
        location.reload()
      },
    )
  }
  return {
    ...controller,
    paint: () => updateStatus(),
    menu: () =>
      `<button type="button" class="dialog-option" data-action="account">${icon('Cloud')}<span><strong>${profile ? 'Minha conta' : 'Entrar e sincronizar'}</strong><small data-cloud-state="${phase}">${labels[phase]}</small></span>${icon('ChevronRight')}</button>`,
    actions: { account, 'cloud-sync': controller.run, 'cloud-reauth': signIn, 'cloud-exit': exit },
  }
}
