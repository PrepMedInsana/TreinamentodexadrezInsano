import { Chess } from 'chess.js'
import { Chessboard, BORDER_TYPE, INPUT_EVENT_TYPE } from 'cm-chessboard'
import { Markers, MARKER_TYPE } from 'cm-chessboard/src/extensions/markers/Markers.js'
import 'cm-chessboard/assets/chessboard.css'
import 'cm-chessboard/assets/extensions/markers/markers.css'
import pieces from './assets/pecas.svg?url'
import markers from 'cm-chessboard/assets/extensions/markers/markers.svg?url'
import { DEFAULT_FEN } from './chess-data.js'

export function makeBoard(element, onMove) {
  let current = { fen: DEFAULT_FEN, locked: true, flipped: false }
  const base = new URL('.', document.baseURI)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const board = new Chessboard(element, {
    position: DEFAULT_FEN,
    assetsUrl: base.href,
    style: {
      cssClass: 'gambito',
      borderType: BORDER_TYPE.none,
      animationDuration: reducedMotion ? 0 : 145,
      pieces: { file: new URL(pieces, base).href },
    },
    extensions: [
      {
        class: Markers,
        props: { autoMarkers: null, sprite: new URL(markers, base).href },
      },
    ],
  })
  const lastMove = { ...MARKER_TYPE.square, class: 'last-move' }
  const hintMove = { ...MARKER_TYPE.circlePrimary, class: 'hint-move' }
  const selection = { ...MARKER_TYPE.framePrimary, class: 'selection-marker' }
  let game = new Chess(current.fen)
  let frameKey = ''
  let orienting = Promise.resolve()

  board.enableMoveInput((event) => {
    if (event.type === INPUT_EVENT_TYPE.moveInputStarted) {
      if (current.locked) return false
      const piece = game.get(event.squareFrom)
      if (piece?.color !== game.turn()) return false
      const moves = game.moves({ square: event.squareFrom, verbose: true })
      if (!moves.length) return false
      board.addMarker(selection, event.squareFrom)
      board.addLegalMovesMarkers(moves)
      return true
    }
    if (event.type === INPUT_EVENT_TYPE.validateMoveInput) {
      const input = { from: event.squareFrom, to: event.squareTo }
      const fen = current.fen
      if (!current.locked)
        queueMicrotask(() => {
          if (!current.locked && current.fen === fen) onMove(input)
        })
      return false
    }
    if (
      event.type === INPUT_EVENT_TYPE.moveInputFinished ||
      event.type === INPUT_EVENT_TYPE.moveInputCanceled
    ) {
      board.removeLegalMovesMarkers()
      board.removeMarkers(selection)
    }
    return true
  })

  return {
    update(next) {
      const positionChanged = next.fen !== current.fen
      const flipChanged = next.flipped !== current.flipped
      const newFrame = [next.fen, next.from, next.to, ...(next.hints ?? []), next.locked].join('|')
      current = next
      if (positionChanged || flipChanged || next.locked) board.cancelMoveInput()
      if (positionChanged) {
        game = new Chess(next.fen)
        void board.setPosition(next.fen, next.animate)
      }
      if (flipChanged) {
        orienting = orienting.then(() => {
          const color = current.flipped ? 'b' : 'w'
          return color === board.getOrientation() ? undefined : board.setOrientation(color)
        })
      }
      if (frameKey === newFrame) return
      frameKey = newFrame
      board.removeMarkers(lastMove)
      board.removeMarkers(hintMove)
      if (next.from && next.to) {
        board.addMarker(lastMove, next.from)
        board.addMarker(lastMove, next.to)
      }
      for (const square of next.hints ?? []) board.addMarker(hintMove, square)
    },
  }
}
