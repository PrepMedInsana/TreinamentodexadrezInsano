import { Chess } from 'chess.js'
import { applyMove, createChild } from './chess-data.js'

export function lineInfo(fen, text) {
  if (!text.startsWith('info depth ') || !text.includes(' pv ')) return
  const depth = Number(text.match(/\bdepth (\d+)/)?.[1])
  const rank = Number(text.match(/\bmultipv (\d+)/)?.[1] ?? 1)
  const score = text.match(/\bscore (cp|mate) (-?\d+)/)
  if (!score || !depth || /upperbound|lowerbound/.test(text)) return
  const game = new Chess(fen),
    moves = [],
    san = []
  const value = (game.turn() === 'w' ? 1 : -1) * Number(score[2])
  const mate = score[1] === 'mate'
  for (const uci of text.split(' pv ')[1].trim().split(/\s+/).slice(0, 32)) {
    const move = applyMove(game, uci)
    if (!move) break
    moves.push(move.lan)
    san.push(move.san)
  }
  if (!moves.length) return
  return {
    rank,
    depth,
    moves,
    san,
    cp: mate ? Math.sign(value) * (100000 - Math.abs(value)) : value,
    label: mate
      ? (value < 0 ? '−M' : 'M') + Math.abs(value)
      : (value > 0 ? '+' : '') + (value / 100).toFixed(2),
  }
}
export function judgement(before, after, turn, lan) {
  if (!before || !after) return ''
  if (before.moves[0] === lan) return 'Melhor lance'
  const difference = (before.cp - after.cp) * (turn === 'w' ? 1 : -1)
  if (Math.abs(before.cp) > 90000 || Math.abs(after.cp) > 90000) {
    if (difference > 50000) return 'Erro grave · mudança de mate'
    return 'Linha de mate'
  }
  const delta = Math.max(0, difference)
  const verdict =
    delta >= 200 ? 'Erro grave' : delta >= 100 ? 'Erro' : delta >= 50 ? 'Imprecisão' : 'Bom lance'
  return verdict + ' · perda estimada de ' + (delta / 100).toFixed(2)
}
export function addVariation(root, moves) {
  const game = new Chess(root.fen)
  let current = root
  for (const uci of moves) {
    if (current.ply >= 600) throw Error('Limite de 600 meios-lances atingido.')
    const move = applyMove(game, uci)
    if (!move) throw Error('Linha incompatível com esta posição.')
    const child = createChild(game, current, move, { personal: true })
    let next = current.children.find((node) => node.path === child.path)
    if (!next) {
      current.children.push(child)
      next = child
    }
    current = next
  }
  return current.path
}

// Each session owns its worker. A position change discards all late messages from the old search.
export function search(
  fen,
  { depth = 12, lines = 3, skill = 20, progress, complete, fail, millis = 14000 },
) {
  let stopped = false,
    worker,
    watch,
    go = false
  const results = []
  function close() {
    stopped = true
    clearTimeout(watch)
    worker?.terminate()
  }
  function finish(move, limited = false) {
    if (stopped) return
    close()
    const pv = results.filter(Boolean)
    if (!pv.length && !move) return fail('Não houve resposta. Reduza a profundidade e tente de novo.')
    complete(pv, move || pv[0].moves[0], limited)
  }
  function error() {
    if (!stopped) {
      close()
      fail('Stockfish indisponível. Confira a instalação offline e o suporte a WebAssembly.')
    }
  }
  try {
    const source = new URL('./stockfish/stockfish-19-lite-single.js', document.baseURI)
    worker = new Worker(source.href)
    worker.onerror = error
    const send = (command) => worker.postMessage(command)
    worker.onmessage = ({ data }) => {
      if (stopped) return
      const text = String(data).trim()
      if (text === 'uciok') {
        send('setoption name Hash value 16')
        send('setoption name MultiPV value ' + lines)
        send('setoption name Skill Level value ' + skill)
        send('isready')
      } else if (text === 'readyok' && !go) {
        go = true
        send('position fen ' + fen)
        send('go depth ' + depth + ' movetime ' + millis)
      } else if (text.startsWith('bestmove ')) {
        finish(text.split(' ')[1])
      } else if (text.includes(' pv ')) {
        const line = lineInfo(fen, text)
        if (line && line.rank <= lines) {
          results[line.rank - 1] = line
          if (line.rank === lines || line.rank === 1) progress?.(results.filter(Boolean))
        }
      }
    }
    watch = setTimeout(() => finish(null, true), millis + 7000)
    send('uci')
  } catch {
    queueMicrotask(error)
  }
  return close
}
