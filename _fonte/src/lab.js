import { Chess } from 'chess.js'
import { getNode, pathNodes, applyMove } from './chess-data.js'
import { button, icon, escape } from './views.js'
import { search, addVariation, judgement } from './engine.js'
import { isOpening, trainable, scheduleRound, reply } from './repertoire.js'
import { dayKey, study } from './progress.js'

const el = (id) => document.getElementById(id)
const sideName = (c) => (c === 'w' ? 'Brancas' : 'Pretas')
const when = (x) => (x <= dayKey() ? 'hoje' : x.split('-').reverse().join('/'))
const small = (name, label, glyph, attr = '') => button(name, label, glyph, 'mini', attr)
const result = (game) =>
  game.isCheckmate()
    ? 'Xeque-mate. ' + (game.turn() === 'w' ? 'Pretas' : 'Brancas') + ' vencem.'
    : game.isStalemate()
      ? 'Empate por afogamento.'
      : game.isDraw()
        ? 'Empate.'
        : ''
function arrows(rows, flipped) {
  const coords = (sq) => {
    const x = sq.charCodeAt(0) - 97 + 0.5,
      y = 8.5 - Number(sq[1])
    return flipped ? [8 - x, 8 - y] : [x, y]
  }
  return rows
    .slice()
    .reverse()
    .map((row) => {
      const move = row.moves[0]
      const [x, y] = coords(move.slice(0, 2)),
        [a, b] = coords(move.slice(2, 4))
      const angle = (Math.atan2(b - y, a - x) * 180) / Math.PI
      const n = Math.hypot(a - x, b - y)
      return `<g transform="translate(${x} ${y}) rotate(${angle})" opacity="${row.rank === 1 ? 0.85 : 0.6}" fill="${['', '#78bc31', '#2e9ee7', '#f5ab33'][row.rank]}">
    <path d="M0 -.066H${n - 0.33}V-.19L${n} 0L${n - 0.33} .19V.066H0Z"/></g>`
    })
    .join('')
}

export class Lab {
  constructor(api) {
    this.api = api
    this.depth = 12
    this.arrows = true
    this.cache = new Map()
    this.stop()
    document.addEventListener('change', (e) => {
      if (e.target.id === 'fish-depth') {
        this.depth = Number(e.target.value)
        this.key = ''
        api.render()
      }
    })
  }
  stop() {
    this.stopSearch()
    clearTimeout(this.timer)
    this.session = null
    this.on = false
    this.key = ''
    this.rows = []
    el('lab').replaceChildren()
    this.overlay()
  }
  stopSearch() {
    this.cancel?.()
    this.cancel = null
  }
  overlay() {
    const rows = this.on ? this.rows : []
    const value = rows[0]?.cp
    el('evaluation').hidden = value == null
    el('evaluation').classList.toggle('reverse', !!this.ctx?.flipped)
    el('eval-fill').style.height = 50 + 48 * Math.tanh((value ?? 0) / 450) + '%'
    el('evaluation').title = rows[0]?.label ?? ''
    el('analysis-arrows').innerHTML = this.arrows && rows.length ? arrows(rows, this.ctx.flipped) : ''
  }
  view() {
    const s = this.session
    if (!s) return
    if (s.kind === 'train') {
      const node = getNode(s.chapter.root, s.path)
      return { node, canInput: !s.finished && node.fen.split(' ')[1] === s.color && !s.waiting }
    }
    const game = s.game
    const last = game.history({ verbose: true }).at(-1)
    return {
      node: { fen: game.fen(), from: last?.from, to: last?.to, move: last?.san },
      canInput: !game.isGameOver() && (s.kind === 'free' || game.turn() === s.color),
    }
  }
  render(ctx) {
    this.ctx = ctx
    const { item, mode, node, finished } = ctx
    const s = this.session
    let panel = ''
    if (s) {
      el('analysis').replaceChildren()
      const moves =
        s.kind === 'train' ? pathNodes(s.chapter.root, s.path).map((n) => n.move) : s.game.history()
      const color = s.color ? sideName(s.color) : ''
      const heading =
        s.kind === 'train'
          ? 'Treino de abertura'
          : s.kind === 'bot'
            ? 'Partida contra Stockfish'
            : 'Análise livre'
      const message =
        s.kind === 'train'
          ? s.message
          : s.error ||
            result(s.game) ||
            (s.kind === 'free'
              ? 'Explore lances sem alterar o gabarito.'
              : s.game.turn() === s.color
                ? 'Sua vez.'
                : 'Stockfish está calculando…')
      panel = `<div class="session"><h2>${icon(s.kind === 'train' ? 'BookOpen' : 'Swords')} ${heading}</h2>
        <p>${escape(item.title)} ${color ? ' · ' + color : ''}</p>
        <div class="feedback ${s.tone || ''}" role="status">${escape(message)}</div>
        ${moves.length ? ' <p class="session-moves">' + escape(moves.join('  ')) + '</p>' : ''}
        <div class="lab-tools">
        ${
          s.kind === 'train'
            ? s.finished
              ? s.saved
                ? button('training-again', 'Repetir', 'RotateCcw', 'primary')
                : ''
              : small('training-hint', 'Mostrar lance', 'Lightbulb', s.waiting ? 'disabled' : '')
            : small(
                'free-back',
                'Desfazer',
                'RotateCcw',
                moves.length && (s.kind === 'free' || moves.length > Number(s.startColor !== s.color))
                  ? ''
                  : 'disabled',
              )
        }
        ${s.kind === 'free' ? small('free-root', 'Posição inicial', 'SkipBack') : ''}
        ${s.error && s.kind === 'bot' ? small('bot-retry', 'Tentar de novo', 'RotateCcw') : ''}
        </div>
      </div>`
    }
    if (!s && (mode === 'study' || finished)) {
      panel += `<div class="lab-tools">
      ${small('stockfish', mode === 'study' ? 'Stockfish' : 'Analisar com Stockfish', 'Zap', 'aria-pressed="' + this.on + '"')}
      ${small('bot', 'Jogar daqui', 'Swords')}
      ${isOpening(item) && item.root.children.length ? small('train', 'Treinar', 'Crosshair') : ''}
      </div>`
    }
    if (this.on) {
      panel += `<div class="fish"><div class="fish-head"><strong>Stockfish 19</strong>
        <label>Prof. <select id="fish-depth" aria-label="Profundidade da análise">${[8, 10, 12, 14, 16, 18, 20].map((n) => '<option ' + (n === this.depth ? 'selected' : '') + '>' + n + '</option>').join('')}</select></label>
        ${small('fish-arrows', 'Setas', 'ArrowUpRight', 'aria-pressed="' + this.arrows + '"')}
        </div><div id="fish-result"></div>
        <details class="fish-info"><summary>Sobre a análise</summary>
        <p>Positivo favorece as brancas. M indica mate. As perdas estimadas comparam avaliações em profundidade limitada. Entre 0,50 e 0,99 há imprecisão. A partir de 1,00 há erro e de 2,00 há erro grave.</p>
        <a href="./stockfish/COPYING.txt" target="_blank">GPL v3</a> · <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2" target="_blank" rel="noopener">Código-fonte</a></details></div>`
    }
    el('lab').innerHTML = panel
    if (this.on) {
      let before, move
      if (s?.kind === 'free') {
        const last = s.game.history({ verbose: true }).at(-1)
        if (last) {
          before = last.before
          move = last.lan
        }
      } else if (node.path) {
        const parts = node.path.split('/')
        move = parts.pop()
        before = getNode(item.root, parts.join('/'))?.fen
      }
      this.analyze(node.fen, before, move)
    } else this.overlay()
  }
  draw() {
    const body = el('fish-result')
    if (!body) return
    const message = this.error || this.status
    const depth = this.rows[0]?.depth
    body.innerHTML = `<div class="fish-status">${escape(message)} ${depth ? ' · profundidade ' + depth : ''}</div>
    ${this.rows
      .map(
        (row) => `<div class="pv"><b>${row.label}</b>
      <span title="${escape(row.san.join(' '))}">${escape(row.san.join(' '))}</span>
      ${this.session ? '' : small('insert-pv', '', 'Plus', 'aria-label="Inserir linha ' + row.rank + '" title="Salvar como variante" data-rank="' + row.rank + '"')}</div>`,
      )
      .join('')}
    ${this.verdict ? '<p class="verdict">' + escape(this.verdict) + '</p>' : ''}
    ${this.error ? small('retry-search', 'Repetir análise', 'RotateCcw') : ''}`
    this.overlay()
  }
  analyze(fen, before, move) {
    const key = fen + '|' + this.depth + '|' + move
    if (this.key === key) {
      this.draw()
      return
    }
    this.stopSearch()
    this.key = key
    this.rows = []
    this.error = ''
    this.verdict = ''
    this.status = 'Calculando…'
    this.draw()
    const run = (position, lines, depth, cb) => {
      const id = position + '|' + depth + '|' + lines
      if (this.cache.has(id)) {
        cb(this.cache.get(id))
        return
      }
      this.cancel = search(position, {
        depth,
        lines,
        progress: (rows) => {
          if (position === fen) {
            this.rows = rows
            this.draw()
          }
        },
        complete: (rows) => {
          if (this.cache.size > 75) this.cache.delete(this.cache.keys().next().value)
          this.cache.set(id, rows)
          cb(rows)
        },
        fail: (message) => {
          this.error = message
          this.draw()
        },
      })
    }
    const game = new Chess(fen)
    if (game.isGameOver()) {
      this.status = result(game)
      this.draw()
      return
    }
    run(fen, 3, this.depth, (rows) => {
      this.rows = rows
      this.status = rows[0]?.depth < this.depth ? 'Análise parcial' : 'Análise concluída'
      this.draw()
      if (!before || !rows[0]) return
      const compare = (previous) => {
        this.verdict = judgement(previous[0], rows[0], before.split(' ')[1], move)
        this.draw()
      }
      const old = this.cache.get(before + '|' + this.depth + '|3')
      if (old) compare(old)
      else run(before, 1, Math.min(rows[0].depth, this.depth), compare)
    })
  }
  setup(train) {
    const { item, node } = this.ctx
    const fen = train ? item.root.fen : node.fen
    if (!train && new Chess(fen).isGameOver())
      return this.api.notify('Posição encerrada. Volte um lance para jogar.', 'error')
    const colors = ['w', 'b'].filter((c) => !train || trainable(item, c))
    this.api.showDialog(
      train ? 'Treinar abertura' : 'Jogar contra Stockfish',
      `<div class="start-lab">
      <p>${escape(item.title)}</p>
      <p class="muted">${train ? 'O treino começa na posição inicial do capítulo. Jogue uma das continuações cadastradas. O adversário alterna as respostas a cada rodada.' : 'A partida começa na posição atual. Os lances desta partida são temporários.'}</p>
      ${train ? '' : '<label>Nível da engine<select id="bot-level"><option value="0">Iniciante</option><option value="6" selected>Intermediário</option><option value="13">Avançado</option><option value="20">Máximo</option></select></label>'}
      <h3>Escolha sua cor</h3>
      ${colors
        .map((c) => {
          const schedule = train && item.repertoire?.[c]
          return `<button class="dialog-option" data-action="lab-start" data-kind="${train ? 'train' : 'bot'}" data-color="${c}">
          <span class="avatar ${c}"><svg viewBox="0 0 40 40"><use href="#${c}p"/></svg></span>
          <span><strong>${sideName(c)}</strong><small>${train ? (schedule ? 'Revisão para ' + when(schedule.due) + ' · ' + schedule.hits + ' de ' + schedule.rounds + ' sem ajuda' : 'Primeiro treino') : fen.split(' ')[1] === c ? 'Você começa' : 'A engine começa'}</small></span>${icon('ChevronRight')}</button>`
        })
        .join('')}
      ${train ? '<small>Revisões por cor em 1, 3, 7, 14, 30 e 60 dias. Erro ou ajuda traz a revisão para hoje.</small>' : ''}
      </div>`,
    )
  }
  start(kind, color) {
    const { item, node } = this.ctx
    const level = Number(el('bot-level')?.value ?? 6)
    el('dialog').close()
    this.stop()
    const s = (this.session = {
      kind,
      color,
      path: '',
      chapter: item,
      choices: { ...item.repertoire?.[color]?.choices },
      clean: true,
      level,
      game: new Chess(node.fen),
      startColor: node.fen.split(' ')[1],
    })
    this.api.flip(color === 'b')
    if (kind === 'train') this.advance()
    else this.bot()
  }
  advance() {
    const s = this.session
    const node = getNode(s.chapter.root, s.path)
    if (!node.children.length) {
      s.finished = true
      s.message = 'Salvando treino…'
      this.api.render()
      let scheduled
      this.api
        .updateItem((chapter) => {
          scheduled = scheduleRound(chapter, s.color, s.clean, s.choices)
          study(chapter, getNode(chapter.root, s.path), false)
        })
        .then(
          () => {
            if (this.session !== s) return
            s.saved = true
            s.message = s.clean
              ? 'Linha concluída sem ajuda. Próxima revisão para ' + when(scheduled.due) + '.'
              : 'Linha concluída com ajuda ou erro. Repita hoje.'
            s.tone = s.clean ? 'success' : ''
            this.api.render()
          },
          (err) => {
            s.message = err.message
            this.api.render()
          },
        )
      return
    }
    s.waiting = node.fen.split(' ')[1] !== s.color
    s.message = s.waiting
      ? 'Adversário joga…'
      : (node.move ? 'Após ' + node.move + ', ' : '') + 'sua vez. Encontre um lance do repertório.'
    s.tone = ''
    this.api.render()
    if (s.waiting)
      this.timer = setTimeout(() => {
        if (this.session !== s) return
        reply(s.chapter, s)
        this.advance()
      }, 440)
  }
  bot() {
    const s = this.session
    s.error = ''
    this.api.render()
    if (s.game.isGameOver() || s.game.turn() === s.color) return
    this.cancel = search(s.game.fen(), {
      skill: s.level,
      depth: [5, 8, 12, 17][[0, 6, 13, 20].indexOf(s.level)],
      lines: 1,
      millis: 2200,
      complete: (_, best) => {
        if (this.session !== s) return
        if (!applyMove(s.game, best)) s.error = 'A engine não encontrou uma resposta.'
        this.api.render()
      },
      fail: (err) => {
        s.error = err
        this.api.render()
      },
    })
  }
  play(move) {
    const s = this.session
    if (s.kind === 'train') {
      const node = getNode(s.chapter.root, s.path)
      const next = node.children.find((n) => n.path.split('/').at(-1) === move.lan)
      if (!next) {
        s.clean = false
        s.tone = 'error'
        s.message = move.san + ' está fora do repertório. Tente novamente.'
        this.api.render()
        return
      }
      s.path = next.path
      this.advance()
    } else {
      s.game.move(move.lan)
      if (s.kind === 'bot') this.bot()
      else this.api.render()
    }
  }
  actions(trigger) {
    const api = this.api
    return {
      stockfish: () => {
        if (this.on) this.stop()
        else {
          this.on = true
          if (this.ctx.mode === 'exercise') {
            const game = new Chess(this.ctx.node.fen)
            if (game.isGameOver()) game.load(this.ctx.item.root.fen)
            this.session = { kind: 'free', game }
          }
        }
        api.render()
      },
      'fish-arrows': () => {
        this.arrows = !this.arrows
        api.render()
      },
      'retry-search': () => {
        this.key = ''
        api.render()
      },
      'insert-pv': async () => {
        const row = this.rows.find((row) => row.rank === Number(trigger.dataset.rank))
        if (!row || this.session) return
        const path = this.ctx.node.path
        const pv = row.moves.slice()
        await api.updateItem((item) => {
          addVariation(getNode(item.root, path), pv)
        })
        api.render()
        api.notify('Linha adicionada ao capítulo.')
      },
      bot: () => this.setup(false),
      train: () => this.setup(true),
      'lab-start': () => this.start(trigger.dataset.kind, trigger.dataset.color),
      'training-again': () => this.start('train', this.session.color),
      'training-hint': () => {
        const s = this.session
        s.clean = false
        s.message = 'Jogue ' + getNode(s.chapter.root, s.path).children[0].move + ' e continue.'
        s.tone = ''
        api.render()
      },
      'lab-exit': () => {
        this.stop()
        api.restoreFlip()
        api.render()
      },
      'bot-retry': () => this.bot(),
      'free-root': () => {
        this.session.game = new Chess(this.ctx.item.root.fen)
        api.render()
      },
      'free-back': () => {
        this.stopSearch()
        const s = this.session
        s.game.undo()
        if (s.kind === 'bot' && s.game.turn() !== s.color) s.game.undo()
        s.error = ''
        api.render()
      },
    }
  }
}
