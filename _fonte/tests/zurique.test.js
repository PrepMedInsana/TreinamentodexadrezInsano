import test from 'node:test'
import assert from 'node:assert/strict'
import raw from '../public/livros/zurique-1953.json' with { type: 'json' }
import { backupToJson, readBackup, exportRepertoire, importPgn, readBook, mainLine, resolveLine } from '../src/chess-data.js'
import { isOpening } from '../src/repertoire.js'
import { study, lines } from '../src/progress.js'

const lengths = [118,48,82,64,84,77,96]
const ends = ['b3','Nb6','Rc8','Nd4','Rf2','Rc6','Nc5']
const counts = [12,10,8,7,18,8,17]
const book = readBook(raw, { keepId: true })

test('Zurique preserva os lances efetivamente jogados, os diagramas e os dois idiomas', () => {
  assert.equal(book.chapters.length, 7)
  let diagrams = 0, paragraphs = 0, references = 0, editor = 0
  for (const [i, chapter] of book.chapters.entries()) {
    assert.equal(isOpening(chapter), false)
    const line = [chapter.root, ...mainLine(chapter.root)]
    assert.equal(line.length - 1, lengths[i])
    assert.equal(line.at(-1).move, ends[i])
    assert.ok(line.at(-1).gameEnd)
    assert.equal(line.filter(n => n.comment).length, counts[i])
    for (const entry of chapter.tags.GambitoDiagrams.split(',')) {
      const [ply, page] = entry.split(':').map(Number)
      assert.ok(line[ply] && page >= 24 && page <= 40)
      diagrams++
    }
    for (const node of line.filter(n => n.comment)) {
      const count = node.comment.split('\n\n').length
      paragraphs += count
      assert.equal(node.source.es.split('\n\n').length, count)
      if (node.source.editor) editor++
      for (const ref of node.source.lines || []) {
        references++
        const moves = resolveLine(line,ref)
        assert.deepEqual(moves.map(m=>m.move),ref.san)
        assert.notEqual(moves[0],line[ref.from+1])
      }
    }
  }
  assert.deepEqual([diagrams,paragraphs,references,editor],[16,103,59,3])
})

test('A análise depois do empate continua explorável e não estende a partida no PGN', () => {
  const pgn = exportRepertoire(book)
  const imported = importPgn(pgn)
  function paths(node) {
    return [node.path,...node.children.flatMap(paths)]
  }
  for (const [i, chapter] of imported.chapters.entries()) {
    const line = mainLine(chapter.root)
    assert.equal(line.length, lengths[i])
    assert.equal(line.at(-1).move, ends[i])
    assert.equal(chapter.result, book.chapters[i].result)
    assert.deepEqual(paths(chapter.root),paths(book.chapters[i].root))
    assert.equal([chapter.root,...line].filter(n=>n.comment).length,counts[i])
    if (i === 1 || i === 6) {
      assert.equal(line.at(-1).children[0].move, i === 1 ? 'Ng4' : 'h4')
      study(chapter,line.at(-1),true)
      assert.equal(lines(chapter).done,1)
    }
  }
})

test('O backup mantém textos, navegação, variantes e preferências de Zurique', () => {
  const state = {books:[book],preferences:{theme:'dark',bookId:book.id,zurichInstalled:true,bookLanguage:'es'}}
  const restored = readBackup(JSON.parse(backupToJson(state)))
  assert.deepEqual(restored,state)
})

