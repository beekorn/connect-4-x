import React, { useState, useEffect } from 'react';
import { Menu, X, RotateCcw, Info, Trophy, Circle, Bot, User, Settings, BookOpen } from 'lucide-react';

// --- Types ---
type Player = 'Red' | 'Yellow';
type CellValue = Player | null;
type GameState = 'playing' | 'won' | 'draw';
type GameMode = 'pvp' | 'ai';
type Difficulty = 'easy' | 'medium' | 'hard';

// --- Constants ---
const ROWS = 6;
const COLS = 7;
const EMPTY = null;
const PLAYER_PIECE = 'Red';
const AI_PIECE = 'Yellow';

// --- Game Logic Helpers ---

// Check for Win
const checkWin = (board: CellValue[][], player: Player): boolean => {
  // Check Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r][c] === player &&
        board[r][c + 1] === player &&
        board[r][c + 2] === player &&
        board[r][c + 3] === player
      ) return true;
    }
  }

  // Check Vertical
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c < COLS; c++) {
      if (
        board[r][c] === player &&
        board[r + 1][c] === player &&
        board[r + 2][c] === player &&
        board[r + 3][c] === player
      ) return true;
    }
  }

  // Check Diagonal (Bottom-Left to Top-Right)
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r][c] === player &&
        board[r - 1][c + 1] === player &&
        board[r - 2][c + 2] === player &&
        board[r - 3][c + 3] === player
      ) return true;
    }
  }

  // Check Diagonal (Top-Left to Bottom-Right)
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      if (
        board[r][c] === player &&
        board[r + 1][c + 1] === player &&
        board[r + 2][c + 2] === player &&
        board[r + 3][c + 3] === player
      ) return true;
    }
  }

  return false;
};

// --- AI Logic (Minimax) ---

const evaluateWindow = (window: CellValue[], piece: Player): number => {
  let score = 0;
  const oppPiece = piece === 'Red' ? 'Yellow' : 'Red';
  const pieceCount = window.filter(cell => cell === piece).length;
  const emptyCount = window.filter(cell => cell === EMPTY).length;
  const oppCount = window.filter(cell => cell === oppPiece).length;

  if (pieceCount === 4) {
    score += 100;
  } else if (pieceCount === 3 && emptyCount === 1) {
    score += 5;
  } else if (pieceCount === 2 && emptyCount === 2) {
    score += 2;
  }

  if (oppCount === 3 && emptyCount === 1) {
    score -= 4; // Block opponent
  }

  return score;
};

const scorePosition = (board: CellValue[][], piece: Player): number => {
  let score = 0;

  // Score Center Column (Preference)
  const centerArray = board.map(row => row[Math.floor(COLS / 2)]);
  const centerCount = centerArray.filter(cell => cell === piece).length;
  score += centerCount * 3;

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    const rowArray = board[r];
    for (let c = 0; c <= COLS - 4; c++) {
      const window = rowArray.slice(c, c + 4);
      score += evaluateWindow(window, piece);
    }
  }

  // Vertical
  for (let c = 0; c < COLS; c++) {
    const colArray = board.map(row => row[c]);
    for (let r = 0; r <= ROWS - 4; r++) {
      const window = colArray.slice(r, r + 4);
      score += evaluateWindow(window, piece);
    }
  }

  // Diagonal Positive
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const window = [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]];
      score += evaluateWindow(window, piece);
    }
  }

  // Diagonal Negative
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const window = [board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]];
      score += evaluateWindow(window, piece);
    }
  }

  return score;
};

const getValidLocations = (board: CellValue[][]): number[] => {
  const validLocations = [];
  for (let c = 0; c < COLS; c++) {
    if (!board[0][c]) {
      validLocations.push(c);
    }
  }
  return validLocations;
};

const getNextOpenRow = (board: CellValue[][], col: number): number => {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (!board[r][col]) return r;
  }
  return -1;
};

const isTerminalNode = (board: CellValue[][]): boolean => {
  return checkWin(board, PLAYER_PIECE) || checkWin(board, AI_PIECE) || getValidLocations(board).length === 0;
};

// Minimax Algorithm
const minimax = (
  board: CellValue[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean
): { column?: number; score: number } => {
  const validLocations = getValidLocations(board);
  const isTerminal = isTerminalNode(board);

  if (depth === 0 || isTerminal) {
    if (isTerminal) {
      if (checkWin(board, AI_PIECE)) return { score: 1000000000 };
      if (checkWin(board, PLAYER_PIECE)) return { score: -1000000000 };
      return { score: 0 }; // Draw
    } else {
      return { score: scorePosition(board, AI_PIECE) };
    }
  }

  if (maximizingPlayer) {
    let value = -Infinity;
    let column = validLocations[Math.floor(Math.random() * validLocations.length)];
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const bCopy = board.map(r => [...r]);
      bCopy[row][col] = AI_PIECE;
      const newScore = minimax(bCopy, depth - 1, alpha, beta, false).score;
      if (newScore > value) {
        value = newScore;
        column = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return { column, score: value };
  } else {
    let value = Infinity;
    let column = validLocations[Math.floor(Math.random() * validLocations.length)];
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const bCopy = board.map(r => [...r]);
      bCopy[row][col] = PLAYER_PIECE;
      const newScore = minimax(bCopy, depth - 1, alpha, beta, true).score;
      if (newScore < value) {
        value = newScore;
        column = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return { column, score: value };
  }
};

export default function App() {
  // --- State ---
  const [board, setBoard] = useState<CellValue[][]>(() => 
    Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  );
  const [currentPlayer, setCurrentPlayer] = useState<Player>('Red');
  const [gameState, setGameState] = useState<GameState>('playing');
  const [winner, setWinner] = useState<Player | null>(null);
  
  // AI & Settings State
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [isAiThinking, setIsAiThinking] = useState(false);
  
  // Menu State
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showReadme, setShowReadme] = useState(false);

  // --- Game Logic ---
  const resetGame = () => {
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(null)));
    setCurrentPlayer('Red');
    setGameState('playing');
    setWinner(null);
    setIsAiThinking(false);
    setIsMenuOpen(false);
  };

  const handleColumnClick = (colIndex: number) => {
    if (gameState !== 'playing' || isAiThinking) return;
    // If playing vs AI, only allow Red (Player) to click
    if (gameMode === 'ai' && currentPlayer !== PLAYER_PIECE) return;

    makeMove(colIndex);
  };

  const makeMove = (colIndex: number) => {
    // Find the lowest empty row in the clicked column
    let rowIndex = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (!board[r][colIndex]) {
        rowIndex = r;
        break;
      }
    }

    // Column is full
    if (rowIndex === -1) return;

    // Update board
    const newBoard = board.map(row => [...row]);
    newBoard[rowIndex][colIndex] = currentPlayer;
    setBoard(newBoard);

    // Check Win
    if (checkWin(newBoard, currentPlayer)) {
      setGameState('won');
      setWinner(currentPlayer);
      return;
    }

    // Check Draw (Board full)
    if (newBoard.every(row => row.every(cell => cell !== null))) {
      setGameState('draw');
      return;
    }

    // Switch Turn
    setCurrentPlayer(prev => prev === 'Red' ? 'Yellow' : 'Red');
  };

  // --- AI Turn Effect ---
  useEffect(() => {
    if (gameMode === 'ai' && currentPlayer === AI_PIECE && gameState === 'playing') {
      setIsAiThinking(true);
      
      // Small delay for UX
      const timer = setTimeout(() => {
        const depth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 6;
        const { column } = minimax(board, depth, -Infinity, Infinity, true);
        
        if (column !== undefined) {
          makeMove(column);
        }
        setIsAiThinking(false);
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [currentPlayer, gameState, gameMode, board, difficulty]);

  // --- Render Helpers ---
  const getCellColor = (value: CellValue) => {
    if (value === 'Red') return 'bg-red-500 shadow-[inset_0_4px_6px_rgba(0,0,0,0.4)]';
    if (value === 'Yellow') return 'bg-yellow-400 shadow-[inset_0_4px_6px_rgba(0,0,0,0.4)]';
    return 'bg-slate-800 shadow-[inset_0_4px_6px_rgba(0,0,0,0.6)]';
  };

  return (
    <div className="min-h-screen w-full bg-slate-900 flex flex-col items-center justify-center relative font-sans">
      
      {/* --- Top Left Menu --- */}
      <div className="fixed top-4 left-4 z-50">
        <button 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="p-3 bg-slate-800 rounded-full shadow-lg hover:bg-slate-700 transition-colors border border-slate-600"
        >
          {isMenuOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
        </button>

        {isMenuOpen && (
          <div className="absolute top-14 left-0 w-72 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 overflow-hidden animate-in fade-in slide-in-from-top-5 duration-200">
            <div className="p-4 border-b border-slate-700">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5" /> Game Settings
              </h2>
            </div>
            <div className="flex flex-col p-4 gap-4">
              
              {/* Game Mode Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase">Game Mode</label>
                <div className="flex bg-slate-900 p-1 rounded-lg">
                  <button 
                    onClick={() => { setGameMode('pvp'); resetGame(); }}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${gameMode === 'pvp' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    2 Players
                  </button>
                  <button 
                    onClick={() => { setGameMode('ai'); resetGame(); }}
                    className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${gameMode === 'ai' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                  >
                    Vs AI
                  </button>
                </div>
              </div>

              {/* Difficulty Selector (Only for AI) */}
              {gameMode === 'ai' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase">AI Difficulty</label>
                  <div className="flex bg-slate-900 p-1 rounded-lg">
                    {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => { setDifficulty(d); resetGame(); }}
                        className={`flex-1 py-2 text-xs font-medium rounded-md capitalize transition-all ${difficulty === d ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="h-px bg-slate-700 my-1" />

              <button 
                onClick={() => setShowReadme(true)}
                className="flex items-center gap-3 w-full p-2 text-left text-slate-300 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <BookOpen className="w-5 h-5" />
                <span>README / Help</span>
              </button>
              <button 
                onClick={resetGame}
                className="flex items-center gap-3 w-full p-2 text-left text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Restart Game</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* --- Main Game Area --- */}
      <div className="flex flex-col items-center gap-6 w-full max-w-4xl px-4">
        
        {/* Header / Status */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight drop-shadow-lg">
            CONNECT <span className="text-blue-500">4</span>
          </h1>
          
          <div className="flex items-center justify-center gap-3 text-xl font-medium min-h-[48px]">
            {gameState === 'playing' ? (
              <div className="flex items-center gap-4 bg-slate-800 px-6 py-2 rounded-full border border-slate-700">
                {isAiThinking ? (
                  <div className="flex items-center gap-2 text-yellow-400 animate-pulse">
                    <Bot className="w-5 h-5" />
                    <span>AI Thinking...</span>
                  </div>
                ) : (
                  <>
                    <span className="text-slate-400 hidden sm:inline">Current Turn:</span>
                    <div className={`flex items-center gap-2 ${currentPlayer === 'Red' ? 'text-red-500' : 'text-yellow-400'}`}>
                      {gameMode === 'ai' && currentPlayer === 'Red' ? <User className="w-5 h-5" /> : <Circle className="w-4 h-4 fill-current" />}
                      <span className="uppercase font-bold">
                        {gameMode === 'ai' && currentPlayer === 'Yellow' ? 'AI (Yellow)' : currentPlayer}
                      </span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-slate-800 px-6 py-2 rounded-full border border-slate-700 animate-pulse">
                {gameState === 'won' ? (
                  <>
                    <Trophy className="w-6 h-6 text-yellow-500" />
                    <span className="text-white font-bold">
                      <span className={winner === 'Red' ? 'text-red-500' : 'text-yellow-400'}>
                        {gameMode === 'ai' && winner === 'Yellow' ? 'AI' : winner}
                      </span> WINS!
                    </span>
                  </>
                ) : (
                  <span className="text-slate-300 font-bold">IT'S A DRAW!</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Game Board */}
        <div className="relative p-4 bg-blue-600 rounded-xl shadow-2xl border-b-8 border-blue-800 mx-auto">
          {/* The Grid */}
          <div className="grid grid-cols-7 gap-2 md:gap-3">
            {board.map((row, rIndex) => (
              row.map((cell, cIndex) => (
                <div 
                  key={`${rIndex}-${cIndex}`}
                  className={`w-10 h-10 md:w-16 md:h-16 rounded-full ${getCellColor(cell)} transition-all duration-300`}
                >
                  {/* Inner highlight for 3D effect */}
                  {cell && <div className="w-full h-full rounded-full opacity-20 bg-gradient-to-br from-white to-transparent" />}
                </div>
              ))
            ))}
          </div>

          {/* Clickable Column Overlays */}
          <div className="absolute inset-0 flex p-4">
            {Array.from({ length: COLS }).map((_, colIndex) => (
              <div 
                key={`col-${colIndex}`}
                onClick={() => handleColumnClick(colIndex)}
                className={`flex-1 h-full rounded-lg group ${isAiThinking || gameState !== 'playing' ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-white/5'}`}
              >
                {/* Hover Indicator (Ghost Piece) */}
                {gameState === 'playing' && !isAiThinking && (
                  <div className="hidden group-hover:flex justify-center -mt-12 opacity-50">
                    <div className={`w-10 h-10 md:w-16 md:h-16 rounded-full ${currentPlayer === 'Red' ? 'bg-red-500' : 'bg-yellow-400'}`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Restart Button (Visible if game over) */}
        {gameState !== 'playing' && (
          <button 
            onClick={resetGame}
            className="mt-4 px-8 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-full shadow-lg transition-transform active:scale-95 animate-bounce"
          >
            Play Again
          </button>
        )}
      </div>

      {/* --- Readme Modal --- */}
      {showReadme && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-800 max-w-md w-full rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-6 h-6 text-blue-400" /> README / Help
                </h2>
                <button onClick={() => setShowReadme(false)} className="text-slate-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-4 text-slate-300 text-sm leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
                <section>
                  <h3 className="text-white font-bold mb-1">Objective</h3>
                  <p>Be the first player to connect 4 of your colored discs in a row (horizontal, vertical, or diagonal).</p>
                </section>
                
                <section>
                  <h3 className="text-white font-bold mb-1">Controls</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Click/Tap</strong> any column to drop your disc.</li>
                    <li>The disc will fall to the lowest available slot in that column.</li>
                    <li>Use the <strong>Menu (Top Left)</strong> to change settings or restart.</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-white font-bold mb-1">Game Modes</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Vs AI:</strong> Play against the computer. You are Red (First).</li>
                    <li><strong>2 Players:</strong> Play locally with a friend on the same device.</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-white font-bold mb-1">AI Difficulty</h3>
                  <p>The AI uses a Minimax algorithm with Alpha-Beta pruning.</p>
                  <ul className="list-disc pl-5 space-y-1 mt-1">
                    <li><strong>Easy:</strong> Low depth search (Fast, makes mistakes).</li>
                    <li><strong>Medium:</strong> Balanced depth (Challenging).</li>
                    <li><strong>Hard:</strong> High depth search (Very strong, thinks longer).</li>
                  </ul>
                </section>
              </div>

              <button 
                onClick={() => setShowReadme(false)}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors"
              >
                Close README
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}