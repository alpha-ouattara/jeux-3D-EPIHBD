import { CONTENT } from '../content';

interface Piece {
  symbol: string;
  color: 'w' | 'b';
  name: string;
}

/**
 * Mini-défi d'échecs interactif (Mat du Berger en 1 coup : ♕f3 -> f7#, protégée par ♗c4).
 * 100 % jouable au doigt (mobile) ou au clic (PC).
 */
export function showChessModal(
  root: HTMLElement,
  alreadySolved: boolean,
  onSolved: () => void,
  onClose: () => void
): void {
  const chess = CONTENT.souvenirs.chess;

  // Plateau 8x8 (row 0 = rangée 8, col 0 = colonne a)
  const board: Array<Array<Piece | null>> = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null)
  );

  // Pièces noires (Roi en e8 coincé par ses propres pièces)
  board[0][0] = { symbol: '♜', color: 'b', name: 'Tour' };
  board[0][3] = { symbol: '♛', color: 'b', name: 'Dame' };
  board[0][4] = { symbol: '♚', color: 'b', name: 'Roi' };
  board[0][5] = { symbol: '♝', color: 'b', name: 'Fou' };
  board[0][7] = { symbol: '♜', color: 'b', name: 'Tour' };
  board[1][0] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][1] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][2] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][3] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][4] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][5] = { symbol: '♟', color: 'b', name: 'Pion' }; // f7 : cible du Mat !
  board[1][6] = { symbol: '♟', color: 'b', name: 'Pion' };
  board[1][7] = { symbol: '♟', color: 'b', name: 'Pion' };

  // Pièces blanches (Dame en f3 + Fou en c4 -> Mat en 1 sur f7 !)
  board[4][2] = { symbol: '♗', color: 'w', name: 'Fou' };  // c4
  board[5][5] = { symbol: '♕', color: 'w', name: 'Dame' }; // f3
  board[6][0] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[6][1] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[6][2] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[6][3] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[6][6] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[6][7] = { symbol: '♙', color: 'w', name: 'Pion' };
  board[7][4] = { symbol: '♔', color: 'w', name: 'Roi' };

  let solved = alreadySolved;
  let queenSelected = false;

  if (solved) {
    board[5][5] = null;
    board[1][5] = { symbol: '♕', color: 'w', name: 'Dame' };
  }

  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="glass-card chess-card">
        <div class="eyebrow">SOUVENIR 1 · BANC D'ÉCHECS</div>
        <h2 class="serif-title-sm">${chess.title}</h2>
        <p class="card-subtitle-sm" id="chess-status">${solved ? chess.victoryMessage : chess.instruction}</p>

        <div class="chess-board" id="chess-board" role="grid" aria-label="Échiquier Mat en 1 coup"></div>

        <div id="chess-feedback" class="chess-feedback ${solved ? 'victory' : ''}">
          ${solved ? `👑 ${chess.victoryTitle}` : ''}
        </div>

        <div class="modal-actions split">
          <button id="chess-hint-btn" class="btn-ghost-sm ${solved ? 'hidden' : ''}">💡 Indice</button>
          <button id="chess-close-btn" class="btn-gold">${chess.closeButton}</button>
        </div>
      </div>
    </div>
  `;

  const boardEl = root.querySelector<HTMLElement>('#chess-board')!;
  const statusEl = root.querySelector<HTMLElement>('#chess-status')!;
  const feedbackEl = root.querySelector<HTMLElement>('#chess-feedback')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('#chess-hint-btn')!;
  const closeBtn = root.querySelector<HTMLButtonElement>('#chess-close-btn')!;

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const renderBoard = () => {
    boardEl.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('button');
        sq.type = 'button';
        const isLight = (r + c) % 2 === 0;
        sq.className = `chess-sq ${isLight ? 'light' : 'dark'}`;
        sq.dataset.row = String(r);
        sq.dataset.col = String(c);
        sq.setAttribute('aria-label', `${files[c]}${8 - r}`);

        const piece = board[r][c];
        if (piece) {
          const span = document.createElement('span');
          span.className = `chess-piece ${piece.color}`;
          span.textContent = piece.symbol;
          sq.appendChild(span);
        }

        // Mise en surbrillance de la Dame sélectionnée et de la colonne f
        if (!solved && queenSelected && r === 5 && c === 5) {
          sq.classList.add('selected');
        }
        if (!solved && queenSelected && c === 5 && r >= 1 && r <= 4) {
          sq.classList.add('candidate');
        }
        if (solved && r === 1 && c === 5) {
          sq.classList.add('mate-square');
        }

        // Coordonnées discrètes sur les bords
        if (c === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-rank';
          rankLabel.textContent = String(8 - r);
          sq.appendChild(rankLabel);
        }
        if (r === 7) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-file';
          fileLabel.textContent = files[c];
          sq.appendChild(fileLabel);
        }

        sq.addEventListener('click', () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
  };

  const handleSquareClick = (r: number, c: number) => {
    if (solved) return;

    // Clic sur la Dame blanche (f3 = [5, 5])
    if (r === 5 && c === 5) {
      queenSelected = !queenSelected;
      feedbackEl.textContent = queenSelected ? 'Dame sélectionnée ! Choisis la case du Mat…' : '';
      feedbackEl.className = 'chess-feedback';
      renderBoard();
      return;
    }

    // Si la Dame est sélectionnée et clic sur f7 ([1, 5]) -> ÉCHEC ET MAT !
    if (queenSelected && r === 1 && c === 5) {
      solved = true;
      queenSelected = false;
      board[5][5] = null;
      board[1][5] = { symbol: '♕', color: 'w', name: 'Dame' };
      statusEl.textContent = chess.victoryMessage;
      feedbackEl.textContent = `👑 ${chess.victoryTitle}`;
      feedbackEl.className = 'chess-feedback victory';
      hintBtn.classList.add('hidden');
      renderBoard();
      spawnConfetti();
      onSolved();
      return;
    }

    // Si clic direct sur f7 sans avoir sélectionné la Dame : on l'accepte aussi pour le confort mobile !
    if (!queenSelected && r === 1 && c === 5) {
      solved = true;
      board[5][5] = null;
      board[1][5] = { symbol: '♕', color: 'w', name: 'Dame' };
      statusEl.textContent = chess.victoryMessage;
      feedbackEl.textContent = `👑 ${chess.victoryTitle}`;
      feedbackEl.className = 'chess-feedback victory';
      hintBtn.classList.add('hidden');
      renderBoard();
      spawnConfetti();
      onSolved();
      return;
    }

    // Autre case : retour bienveillant
    feedbackEl.textContent = chess.wrongMoveText;
    feedbackEl.className = 'chess-feedback hint';
  };

  hintBtn.addEventListener('click', () => {
    queenSelected = true;
    feedbackEl.textContent = chess.hintText;
    feedbackEl.className = 'chess-feedback hint';
    renderBoard();
  });

  closeBtn.addEventListener('click', () => {
    root.innerHTML = '';
    onClose();
  });

  renderBoard();
}

export function spawnConfetti(): void {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;

  const colors = ['#f5c77a', '#ff758f', '#7ef2c8', '#c39bff', '#ffffff'];
  for (let i = 0; i < 42; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${1.9 + Math.random() * 1.4}s`;
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    layer.appendChild(piece);
    window.setTimeout(() => piece.remove(), 3600);
  }
}
