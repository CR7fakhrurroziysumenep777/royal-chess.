import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../vendor/chess.js';

test('permainan baru dimulai pada posisi standar dan menolak langkah ilegal', () => {
  const game = new Chess();
  assert.equal(game.fen(), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  assert.throws(() => game.move({ from: 'e2', to: 'e5' }));
  assert.equal(game.history().length, 0);
});

test('memvalidasi giliran pemain dan membalik giliran setelah langkah legal', () => {
  const game = new Chess();
  game.move('e4');
  assert.equal(game.turn(), 'b');
  assert.throws(() => game.move('e3'));
  game.move('e5');
  assert.equal(game.turn(), 'w');
  assert.equal(game.history().join(' '), 'e4 e5');
});

test('mendukung rokade legal dan menolak langkah raja saat rokade terhalang', () => {
  const game = new Chess();
  assert.equal(game.moves({ square: 'e1' }).includes('O-O'), false);
  game.load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const move = game.move('O-O');
  assert.equal(move.san, 'O-O');
  assert.equal(game.get('f1').type, 'r');
  assert.equal(game.get('g1').type, 'k');
});

test('mendukung en passant dan mencatat bidak yang tertangkap', () => {
  const game = new Chess();
  for (const move of ['e4', 'a6', 'e5', 'd5']) game.move(move);
  const capture = game.move('exd6');
  assert.equal(capture.flags.includes('e'), true);
  assert.equal(capture.captured, 'p');
  assert.equal(game.get('d5'), undefined);
});

test('mendukung promosi pion ke bidak yang dipilih', () => {
  const game = new Chess('8/P7/8/8/8/8/7k/4K3 w - - 0 1');
  const promotion = game.move({ from: 'a7', to: 'a8', promotion: 'n' });
  assert.equal(promotion.promotion, 'n');
  assert.deepEqual(game.get('a8'), { color: 'w', type: 'n' });
});

test('mendeteksi skak, skakmat, dan stalemate', () => {
  const mate = new Chess();
  for (const move of ['f3', 'e5', 'g4', 'Qh4#']) mate.move(move);
  assert.equal(mate.isCheck(), true);
  assert.equal(mate.isCheckmate(), true);
  assert.equal(mate.isGameOver(), true);

  const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(stalemate.isStalemate(), true);
  assert.equal(stalemate.isDraw(), true);
});

test('undo memulihkan posisi dan giliran', () => {
  const game = new Chess();
  game.move('e4');
  game.undo();
  assert.equal(game.turn(), 'w');
  assert.equal(game.history().length, 0);
  assert.equal(game.get('e2').type, 'p');
});
