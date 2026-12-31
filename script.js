import { Chess } from './vendor/chess.js';

const boardElement = document.querySelector('#chessboard');
const turnText = document.querySelector('#turn-text');
const turnMark = document.querySelector('#turn-mark');
const turnCard = document.querySelector('#turn-card');
const moveList = document.querySelector('#move-list');
const moveCount = document.querySelector('#move-count');
const undoButton = document.querySelector('#undo-button');
const promotionDialog = document.querySelector('#promotion-dialog');
const toastElement = document.querySelector('#toast');
const pieceSymbols = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};
const pieceNames = { k: 'raja', q: 'menteri', r: 'benteng', b: 'gajah', n: 'kuda', p: 'pion' };

let game = new Chess();
let selectedSquare = null;
let legalMoves = [];
let pendingPromotion = null;
let toastTimer;
let installPrompt = null;

function squareName(row, col) {
  return `${'abcdefgh'[col]}${8 - row}`;
}

function renderBoard() {
  const board = game.board();
  const lastMove = game.history({ verbose: true }).at(-1);
  const checkedKing = game.isCheck()
    ? board.flatMap((rank, row) => rank.map((piece, col) => piece?.type === 'k' && piece.color === game.turn()
      ? squareName(row, col) : null)).find(Boolean)
    : null;
  boardElement.replaceChildren();

  board.forEach((rank, row) => rank.forEach((piece, col) => {
    const square = squareName(row, col);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
    button.dataset.square = square;
    button.setAttribute('role', 'gridcell');
    button.setAttribute('aria-label', `${piece ? `${piece.color === 'w' ? 'Putih' : 'Hitam'} ${pieceNames[piece.type]}` : 'Kosong'}, ${square}`);
    if (lastMove && (square === lastMove.from || square === lastMove.to)) button.classList.add('last-move');
    if (square === selectedSquare) button.classList.add('selected');
    if (square === checkedKing) button.classList.add('in-check');
    if (piece) {
      const symbol = document.createElement('span');
      symbol.className = `piece ${piece.color === 'w' ? 'white' : 'black'}`;
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = pieceSymbols[`${piece.color}${piece.type}`];
      button.append(symbol);
    }
    const targetMoves = legalMoves.filter(move => move.to === square);
    if (targetMoves.length) {
      if (piece) button.classList.add('capture-target');
      else {
        const dot = document.createElement('span');
        dot.className = 'legal-dot';
        dot.setAttribute('aria-hidden', 'true');
        button.append(dot);
      }
    }
    button.addEventListener('click', () => handleSquareClick(square));
    boardElement.append(button);
  }));
}

function setMessage(message, mark = '♙', state = '') {
  turnText.textContent = message;
  turnMark.textContent = mark;
  turnCard.classList.toggle('black-turn', state === 'black');
  turnCard.classList.toggle('game-over', state === 'over');
}

function renderStatus() {
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? 'Hitam' : 'Putih';
    setMessage(`Skakmat — ${winner} menang`, '♕', 'over');
  } else if (game.isDraw()) {
    setMessage(game.isStalemate() ? 'Remis — stalemate' : 'Permainan berakhir remis', '½', 'over');
  } else if (game.isCheck()) {
    const player = game.turn() === 'w' ? 'Putih' : 'Hitam';
    setMessage(`Skak — giliran ${player}`, game.turn() === 'w' ? '♙' : '♟', game.turn() === 'b' ? 'black' : '');
  } else {
    const player = game.turn() === 'w' ? 'Putih' : 'Hitam';
    setMessage(`${player} yang melangkah`, game.turn() === 'w' ? '♙' : '♟', game.turn() === 'b' ? 'black' : '');
  }

  const history = game.history({ verbose: true });
  moveCount.textContent = `${history.length} langkah`;
  undoButton.disabled = history.length === 0;
  renderHistory(history);
  renderCapturedPieces(history);
}

function renderHistory(history) {
  moveList.replaceChildren();
  if (!history.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-history';
    const icon = document.createElement('span');
    icon.textContent = '♘';
    const message = document.createElement('p');
    message.textContent = 'Langkah pertama akan muncul di sini.';
    empty.append(icon, message);
    moveList.append(empty);
    return;
  }

  for (let index = 0; index < history.length; index += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    const number = document.createElement('span');
    number.className = 'move-number';
    number.textContent = `${Math.floor(index / 2) + 1}.`;
    row.append(number);
    for (const move of history.slice(index, index + 2)) {
      const notation = document.createElement('span');
      notation.className = 'move-san';
      notation.textContent = move.san;
      if (move === history.at(-1)) notation.classList.add('latest');
      row.append(notation);
    }
    moveList.append(row);
  }
  moveList.scrollTop = moveList.scrollHeight;
}

function renderCapturedPieces(history) {
  const captured = { w: [], b: [] };
  for (const move of history) {
    if (move.captured) captured[move.color].push(pieceSymbols[`${move.color === 'w' ? 'b' : 'w'}${move.captured}`]);
  }
  document.querySelector('#white-captured').textContent = captured.w.join('');
  document.querySelector('#black-captured').textContent = captured.b.join('');
}

function handleSquareClick(square) {
  if (game.isGameOver() || promotionDialog.open) return;
  const piece = game.get(square);
  if (selectedSquare && legalMoves.some(move => move.to === square)) {
    const candidates = legalMoves.filter(move => move.to === square);
    if (candidates.some(move => move.promotion)) {
      pendingPromotion = { from: selectedSquare, to: square };
      promotionDialog.showModal();
      return;
    }
    makeMove({ from: selectedSquare, to: square });
    return;
  }
  if (piece && piece.color === game.turn()) {
    selectedSquare = square;
    legalMoves = game.moves({ square, verbose: true });
  } else {
    selectedSquare = null;
    legalMoves = [];
  }
  renderBoard();
}

function makeMove(move) {
  game.move(move);
  selectedSquare = null;
  legalMoves = [];
  renderBoard();
  renderStatus();
}

promotionDialog.querySelectorAll('[data-promotion]').forEach(button => {
  button.addEventListener('click', () => {
    if (!pendingPromotion) return;
    makeMove({ ...pendingPromotion, promotion: button.dataset.promotion });
    pendingPromotion = null;
    promotionDialog.close();
  });
});
promotionDialog.addEventListener('close', () => { pendingPromotion = null; });

undoButton.addEventListener('click', () => {
  if (!game.undo()) return;
  selectedSquare = null;
  legalMoves = [];
  renderBoard();
  renderStatus();
});

document.querySelector('#restart-button').addEventListener('click', () => {
  game = new Chess();
  selectedSquare = null;
  legalMoves = [];
  renderBoard();
  renderStatus();
  showToast('Pertandingan baru dimulai.');
});

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastElement.classList.remove('visible'), 2600);
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  document.querySelector('.install-button').hidden = false;
});
document.querySelector('.install-button').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  document.querySelector('.install-button').hidden = true;
});
window.addEventListener('appinstalled', () => showToast('ROYAL CHESS berhasil dipasang.'));

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(error => {
      console.error('Service worker gagal didaftarkan:', error);
    });
  });
}

renderBoard();
renderStatus();
