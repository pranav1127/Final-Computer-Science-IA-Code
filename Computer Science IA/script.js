// ===============================================
//  TIC TAC TOE – FINAL CLASS-BASED VERSION (2025)
//  Fully functional • No errors • Best streak + Confetti
// ===============================================

class Board {
    constructor(container) {
        this.container = container;
        this.cells = null;
    }

    render(boardState) {
        this.container.innerHTML = '';
        for (let i = 0; i < 9; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = i;
            if (boardState[i]) {
                cell.textContent = boardState[i];
                cell.classList.add(boardState[i].toLowerCase());
            }
            this.container.appendChild(cell);
        }
        this.cells = this.container.querySelectorAll('.cell');
    }

    highlightWinningLine(line) {
        if (!line) return;
        line.forEach(idx => this.cells[idx].classList.add('win'));
    }

    clearHighlight() {
        this.cells?.forEach(cell => cell.classList.remove('win'));
    }
}

class Stats {
    constructor() {
        this.wins = 0;
        this.losses = 0;
        this.draws = 0;
        this.streak = 0;
        this.bestStreak = 0;
        this.total = 0;
        this.load();
        this.updateUI();
    }

    load() {
        const data = localStorage.getItem('tictactoe_stats');
        if (data) Object.assign(this, JSON.parse(data));
    }

    save() {
        localStorage.setItem('tictactoe_stats', JSON.stringify(this));
    }

    record(result) { // 'win' | 'loss' | 'draw'
        this.total++;
        if (result === 'win') {
            this.wins++;
            this.streak++;
            if (this.streak > this.bestStreak) {
                this.bestStreak = this.streak;
            }
        } else {
            this.streak = 0;
            if (result === 'loss') this.losses++;
            else this.draws++;
        }
        this.save();
        this.updateUI();
    }

    updateUI() {
        document.getElementById('wins').textContent = this.wins;
        document.getElementById('losses').textContent = this.losses;
        document.getElementById('draws').textContent = this.draws;
        document.getElementById('streak').textContent = this.streak;
        document.getElementById('bestStreak').textContent = this.bestStreak;
        document.getElementById('total').textContent = this.total;
    }

    reset() {
        if (confirm('Reset all stats permanently?')) {
            this.wins = this.losses = this.draws = this.streak = this.bestStreak = this.total = 0;
            this.save();
            this.updateUI();
        }
    }
}

class AIDifficulty {
    constructor() {
        this.level = 7;
        this.load();
    }

    load() {
        const saved = localStorage.getItem('tictactoe_ai_difficulty');
        if (saved) this.level = Math.max(7, JSON.parse(saved));
    }

    save() {
        localStorage.setItem('tictactoe_ai_difficulty', JSON.stringify(this.level));
    }

    increase() {
        if (this.level < 10) {
            this.level++;
            this.save();
        }
    }

    get optimalChance() {
        return this.level / 10;
    }
}

class Game {
    constructor(mode) {
        this.mode = mode;
        this.boardState = Array(9).fill('');
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.board = new Board(document.getElementById('gameBoard'));
        this.statusDisplay = document.getElementById('status');
    }

    winningCombos = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
    ];

    init() {
        this.boardState = Array(9).fill('');
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.board.clearHighlight();
        this.board.render(this.boardState);
        this.statusDisplay.textContent = "Player X's Turn";
        this.attachCellListeners();
    }

    attachCellListeners() {
        this.board.container.addEventListener('click', (e) => {
            if (e.target.classList.contains('cell')) {
                this.handleCellClick(e.target);
            }
        });
    }

    checkWinner(board = this.boardState) {
        for (const [a,b,c] of this.winningCombos) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                return { winner: board[a], line: [a,b,c] };
            }
        }
        return board.includes('') ? null : { winner: null }; // draw
    }

    handleCellClick(cellEl) {
        const idx = +cellEl.dataset.index;
        if (this.boardState[idx] || !this.gameActive) return;

        this.makeMove(idx, this.currentPlayer);
    }

    makeMove(index, player) {
        this.boardState[index] = player;
        this.board.render(this.boardState);

        const result = this.checkWinner();
        const isDraw = !this.boardState.includes('');

        if (result || isDraw) {
            this.gameActive = false;
            setTimeout(() => {
                if (result?.line) this.board.highlightWinningLine(result.line);
                Main.endGame(result ? result.winner : null);
            }, 300);
        } else {
            this.switchPlayer();
        }
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        this.statusDisplay.textContent =
            this.mode === 'single-player' && this.currentPlayer === 'O'
                ? "AI is thinking..."
                : `Player ${this.currentPlayer}'s Turn`;
    }
}

class OnePlayer extends Game {
    constructor() {
        super('single-player');
        this.aiDifficulty = new AIDifficulty();
    }

    switchPlayer() {
        super.switchPlayer();
        if (this.currentPlayer === 'O' && this.gameActive) {
            const thinkTime = 1100 - this.aiDifficulty.level * 90; // 200–470ms
            setTimeout(() => this.makeAIMove(), thinkTime);
        }
    }

    makeAIMove() {
        if (!this.gameActive) return;

        const move = this.findBestMove();
        if (move !== null) {
            this.makeMove(move, 'O');
        }
    }

    findBestMove() {
        // Imperfect play at lower difficulty
        if (this.aiDifficulty.level < 10 && Math.random() > this.aiDifficulty.optimalChance) {
            const empty = this.boardState
                .map((v, i) => v === '' ? i : null)
                .filter(v => v !== null);
            return empty[Math.floor(Math.random() * empty.length)];
        }

        // 1. Win if possible
        for (let i = 0; i < 9; i++) {
            if (!this.boardState[i]) {
                this.boardState[i] = 'O';
                if (this.checkWinner()?.winner === 'O') {
                    this.boardState[i] = '';
                    return i;
                }
                this.boardState[i] = '';
            }
        }

        // 2. Block player win
        for (let i = 0; i < 9; i++) {
            if (!this.boardState[i]) {
                this.boardState[i] = 'X';
                if (this.checkWinner()?.winner === 'X') {
                    this.boardState[i] = '';
                    return i;
                }
                this.boardState[i] = '';
            }
        }

        // 3. Take center
        if (!this.boardState[4]) return 4;

        // 4. Take corner
        for (const corner of [0, 2, 6, 8]) {
            if (!this.boardState[corner]) return corner;
        }

        // 5. Take any edge
        for (let i = 0; i < 9; i++) {
            if (!this.boardState[i]) return i;
        }

        return null;
    }
}

class TwoPlayer extends Game {
    constructor() {
        super('two-player');
    }
}

// ===============================================
//  MAIN CONTROLLER
// ===============================================

class Main {
    static stats = new Stats();
    static currentGame = null;

    static startGame(mode) {
        // Update player labels
        document.querySelector('#playerXTag span:first-child').textContent =
            mode === 'single-player' ? 'You' : 'Player 1';
        document.querySelector('#playerOTag span:first-child').textContent =
            mode === 'single-player' ? 'AI' : 'Player 2';

        document.getElementById('stats').style.display =
            mode === 'single-player' ? 'grid' : 'none';
        document.getElementById('playerInfo').style.display = 'flex';

        // Create game instance
        this.currentGame = mode === 'single-player' ? new OnePlayer() : new TwoPlayer();
        this.currentGame.init();

        this.showScreen('gameScreen');
    }

    static endGame(winner) {
        const title = document.getElementById('endTitle');
        const msg = document.getElementById('endMessage');

        if (!winner) {
            title.textContent = "It's a Draw!";
            msg.textContent = "Nobody wins this time!";
            if (this.currentGame.mode === 'single-player') this.stats.record('draw');
        } else if (winner === 'X') {
            title.textContent = this.currentGame.mode === 'single-player' ? "You Win!" : "Player X Wins!";
            msg.textContent = "Congratulations!";
            if (this.currentGame.mode === 'single-player') {
                this.stats.record('win');
                if (this.currentGame instanceof OnePlayer) {
                    this.currentGame.aiDifficulty.increase();
                }
                // Confetti on new best streak
                if (this.stats.streak === this.stats.bestStreak && this.stats.bestStreak > 2) {
                    confetti?.({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
                }
            }
        } else {
            title.textContent = this.currentGame.mode === 'single-player' ? "AI Wins!" : "Player O Wins!";
            msg.textContent = this.currentGame.mode === 'single-player' ? "Better luck next time!" : "Congratulations!";
            if (this.currentGame.mode === 'single-player') this.stats.record('loss');
        }

        this.showScreen('endScreen');
    }

    static showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }

    static resetGame() { this.currentGame?.init(); }
    static playAgain() { this.resetGame(); this.showScreen('gameScreen'); }
    static goToMainMenu() { this.showScreen('startScreen'); }
}

// Global onclick functions
function startGame(mode) { Main.startGame(mode); }
function resetGame() { Main.resetGame(); }
function playAgain() { Main.playAgain(); }
function goToMainMenu() { Main.goToMainMenu(); }
function resetStats() { Main.stats.reset(); }

// Boot
document.addEventListener('DOMContentLoaded', () => {
    Main.showScreen('startScreen');
    Main.stats.updateUI();

    // Load confetti (optional celebration)
    if (typeof confetti === 'undefined') {
        const script = document.createElement('script');
        script.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js";
        document.head.appendChild(script);
    }
});