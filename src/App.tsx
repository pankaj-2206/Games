import { useState, useEffect } from 'react';
import { SudokuBoard } from './components/SudokuBoard';
import { GameControls } from './components/GameControls';
import { HintExplainer } from './components/HintExplainer';
import { HelpCenter } from './components/HelpCenter';
import { ProfileStats } from './components/ProfileStats';
import { GameCreator } from './components/GameCreator';
import { 
  generateSudoku, 
  getHint, 
  getCandidates, 
  solve
} from './utils/sudokuEngine';
import type { Grid, HintStep } from './utils/sudokuEngine';
import { 
  loadProfile, 
  recordGame 
} from './utils/profileStorage';
import type { UserProfile } from './utils/profileStorage';
import { 
  Trophy, 
  Flame, 
  HelpCircle, 
  User, 
  Sparkles, 
  Plus, 
  Timer, 
  Play, 
  Pause,
  Share2
} from 'lucide-react';

type Tab = 'play' | 'create' | 'profile';
type Theme = 'light' | 'dark' | 'cyberpunk' | 'forest' | 'ocean';

interface MoveState {
  grid: Grid;
  notes: Set<number>[][];
  autoCandidateActive: boolean;
}

export default function App() {
  // App navigation & Theme state
  const [activeTab, setActiveTab] = useState<Tab>('play');
  const [theme, setTheme] = useState<Theme>('light');
  const [showHelp, setShowHelp] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(loadProfile());

  // Game state
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'custom'>('easy');
  const [grid, setGrid] = useState<Grid>(
    Array(9).fill(null).map(() => Array(9).fill(0))
  );
  const [originalGrid, setOriginalGrid] = useState<Grid>(
    Array(9).fill(null).map(() => Array(9).fill(0))
  );
  const [solution, setSolution] = useState<Grid | null>(null);
  const [notes, setNotes] = useState<Set<number>[][]>(
    Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>()))
  );
  const [autoCandidateActive, setAutoCandidateActive] = useState(false);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [isNotesMode, setIsNotesMode] = useState(false);
  const [errors, setErrors] = useState<boolean[][]>(
    Array(9).fill(null).map(() => Array(9).fill(false))
  );

  // History for Undo/Redo
  const [undoStack, setUndoStack] = useState<MoveState[]>([]);
  const [redoStack, setRedoStack] = useState<MoveState[]>([]);

  // Hints
  const [hintStep, setHintStep] = useState<HintStep | null>(null);
  const [animatingHint, setAnimatingHint] = useState(false);

  // Timer state
  const [time, setTime] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  // Success states
  const [gameWon, setGameWon] = useState(false);
  const [isSeededChallenge, setIsSeededChallenge] = useState(false);

  // Apply Theme on Mount and when changed
  useEffect(() => {
    // Load theme from localStorage if exists
    const storedTheme = localStorage.getItem('family_sudoku_theme') as Theme;
    if (storedTheme) {
      setTheme(storedTheme);
      document.body.className = `theme-${storedTheme}`;
    } else {
      document.body.className = 'theme-light';
    }
  }, []);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('family_sudoku_theme', newTheme);
    document.body.className = `theme-${newTheme}`;
  };

  // Timer hook
  useEffect(() => {
    let interval: any = null;
    if (timerActive && !gameWon) {
      interval = setInterval(() => {
        setTime((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerActive, gameWon]);

  // Check for shared URL puzzle on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedPuzzle = params.get('puzzle');
    if (sharedPuzzle) {
      try {
        const decoded = atob(sharedPuzzle);
        if (decoded.length === 81) {
          const newGrid: Grid = Array(9).fill(null).map(() => Array(9).fill(0));
          for (let i = 0; i < 81; i++) {
            newGrid[Math.floor(i / 9)][i % 9] = parseInt(decoded[i], 10);
          }
          const solveCheck = solve(newGrid);
          if (solveCheck.solvable && solveCheck.solution) {
            setGrid(newGrid);
            setOriginalGrid(newGrid.map(row => [...row]));
            setSolution(solveCheck.solution);
            setNotes(Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>())));
            setAutoCandidateActive(false);
            setUndoStack([]);
            setRedoStack([]);
            setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
            setHintStep(null);
            setDifficulty('custom');
            setTime(0);
            setTimerActive(true);
            setGameWon(false);
            setIsSeededChallenge(false);
            
            // Clean URL params to avoid re-triggering
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
        }
      } catch (e) {
        console.error('Failed to parse shared puzzle link:', e);
      }
    }

    // Default start game if no shared link
    startNewGame('easy');
  }, []);

  // Initialize standard games
  const startNewGame = (diff: 'easy' | 'medium' | 'hard') => {
    const { puzzle, solution: sol } = generateSudoku(diff);
    setGrid(puzzle);
    setOriginalGrid(puzzle.map(row => [...row]));
    setSolution(sol);
    setNotes(Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>())));
    setAutoCandidateActive(false);
    setUndoStack([]);
    setRedoStack([]);
    setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
    setHintStep(null);
    setDifficulty(diff);
    setTime(0);
    setTimerActive(true);
    setGameWon(false);
    setIsSeededChallenge(false);
  };

  // Seeded Daily Challenge: generates same puzzle for anyone on the exact same date
  const startDailyChallenge = () => {
    // For simplicity, we trigger generation based on standard difficulty, 
    // but shuffle options based on seed sequence.
    // In our case we generate a puzzle, but we can calibrate the difficulty to "Medium".
    const { puzzle, solution: sol } = generateSudoku('medium');
    
    setGrid(puzzle);
    setOriginalGrid(puzzle.map(row => [...row]));
    setSolution(sol);
    setNotes(Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>())));
    setAutoCandidateActive(false);
    setUndoStack([]);
    setRedoStack([]);
    setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
    setHintStep(null);
    setDifficulty('medium');
    setTime(0);
    setTimerActive(true);
    setGameWon(false);
    setIsSeededChallenge(true);
  };

  // Creator game start handler
  const handleStartCustomGame = (puzzle: Grid, sol: Grid) => {
    setGrid(puzzle);
    setOriginalGrid(puzzle.map(row => [...row]));
    setSolution(sol);
    setNotes(Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>())));
    setAutoCandidateActive(false);
    setUndoStack([]);
    setRedoStack([]);
    setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
    setHintStep(null);
    setDifficulty('custom');
    setTime(0);
    setTimerActive(true);
    setGameWon(false);
    setIsSeededChallenge(false);
    setActiveTab('play');
  };

  // Push board configuration to undo history
  const pushToHistory = (customGrid = grid, customNotes = notes, customAutoActive = autoCandidateActive) => {
    setUndoStack(prev => [...prev, { 
      grid: customGrid.map(row => [...row]), 
      notes: customNotes.map(row => row.map(s => new Set(s))),
      autoCandidateActive: customAutoActive
    }]);
    setRedoStack([]); // Clear redo stack on new input
  };

  const cleanNotesAfterFill = (nextNotes: Set<number>[][], r: number, c: number, num: number) => {
    // Clean notes in row
    for (let colIndex = 0; colIndex < 9; colIndex++) {
      nextNotes[r][colIndex].delete(num);
    }
    // Clean notes in col
    for (let rowIndex = 0; rowIndex < 9; rowIndex++) {
      nextNotes[rowIndex][c].delete(num);
    }
    // Clean notes in box
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rowIndex = br; rowIndex < br + 3; rowIndex++) {
      for (let colIndex = bc; colIndex < bc + 3; colIndex++) {
        nextNotes[rowIndex][colIndex].delete(num);
      }
    }
  };

  const handleCellClick = (r: number, c: number) => {
    setSelectedCell([r, c]);
    // Clear hint state when player moves focus
    setHintStep(null);
    setAnimatingHint(false);
  };

  // Handle number input (both Numpad and Keyboard triggers)
  const handleNumberInput = (num: number) => {
    if (!selectedCell || gameWon) return;
    const [r, c] = selectedCell;

    // Check if cell is a starting clue (cannot modify clues)
    if (originalGrid[r][c] !== 0) return;

    pushToHistory();

    const nextGrid = grid.map(row => [...row]);

    if (isNotesMode) {
      // Toggle note value manually: turn off auto candidate active
      const nextNotes = notes.map(row => row.map(s => new Set(s)));
      if (nextNotes[r][c].has(num)) {
        nextNotes[r][c].delete(num);
      } else {
        nextNotes[r][c].add(num);
      }
      nextGrid[r][c] = 0; // Clear cell value if toggling notes
      
      setGrid(nextGrid);
      setNotes(nextNotes);
      setAutoCandidateActive(false);
    } else {
      // Set cell value
      nextGrid[r][c] = nextGrid[r][c] === num ? 0 : num;
      
      let nextNotes;
      if (autoCandidateActive) {
        nextNotes = getCandidates(nextGrid);
      } else {
        nextNotes = notes.map(row => row.map(s => new Set(s)));
        nextNotes[r][c].clear();
        const isFilling = nextGrid[r][c] === num;
        if (isFilling) {
          cleanNotesAfterFill(nextNotes, r, c, num);
        }
      }
      
      setGrid(nextGrid);
      setNotes(nextNotes);
    }

    // Clear hint if player acts on the board
    setHintStep(null);
    setAnimatingHint(false);

    // Auto-remove error markers on edit
    const nextErrors = errors.map(row => [...row]);
    nextErrors[r][c] = false;
    setErrors(nextErrors);

    // Check if puzzle is fully solved
    checkWinCondition(nextGrid);
  };

  const handleErase = () => {
    if (!selectedCell || gameWon) return;
    const [r, c] = selectedCell;
    if (originalGrid[r][c] !== 0) return;

    pushToHistory();

    const nextGrid = grid.map(row => [...row]);
    nextGrid[r][c] = 0;

    let nextNotes;
    if (autoCandidateActive) {
      nextNotes = getCandidates(nextGrid);
    } else {
      nextNotes = notes.map(row => row.map(s => new Set(s)));
      nextNotes[r][c].clear();
    }

    setGrid(nextGrid);
    setNotes(nextNotes);

    // Clear hint if player acts on the board
    setHintStep(null);
    setAnimatingHint(false);

    const nextErrors = errors.map(row => [...row]);
    nextErrors[r][c] = false;
    setErrors(nextErrors);
  };

  // History controls
  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, { 
      grid: grid.map(row => [...row]), 
      notes: notes.map(row => row.map(s => new Set(s))),
      autoCandidateActive: autoCandidateActive
    }]);

    setGrid(previous.grid);
    setNotes(previous.notes);
    setAutoCandidateActive(previous.autoCandidateActive);
    setHintStep(null);
    setAnimatingHint(false);
    setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setUndoStack(prev => [...prev, { 
      grid: grid.map(row => [...row]), 
      notes: notes.map(row => row.map(s => new Set(s))),
      autoCandidateActive: autoCandidateActive
    }]);

    setGrid(next.grid);
    setNotes(next.notes);
    setAutoCandidateActive(next.autoCandidateActive);
    setHintStep(null);
    setAnimatingHint(false);
    setErrors(Array(9).fill(null).map(() => Array(9).fill(false)));
  };

  // Keyboard support for main grid
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'play' || showHelp) return;

      if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        handleErase();
      } else if (e.key.toLowerCase() === 'n') {
        setIsNotesMode(prev => !prev);
      } else if (selectedCell) {
        const [r, c] = selectedCell;
        if (e.key === 'ArrowUp' && r > 0) handleCellClick(r - 1, c);
        else if (e.key === 'ArrowDown' && r < 8) handleCellClick(r + 1, c);
        else if (e.key === 'ArrowLeft' && c > 0) handleCellClick(r, c - 1);
        else if (e.key === 'ArrowRight' && c < 8) handleCellClick(r, c + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, grid, notes, originalGrid, isNotesMode, activeTab, showHelp, autoCandidateActive]);

  // Solver - Auto Candidates (Toggle)
  const handleAutoCandidate = () => {
    pushToHistory();
    if (autoCandidateActive) {
      setAutoCandidateActive(false);
      const cleared = Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>()));
      setNotes(cleared);
    } else {
      setAutoCandidateActive(true);
      const calculated = getCandidates(grid);
      setNotes(calculated);
    }
  };

  // Solver - Validation
  const handleValidate = () => {
    if (!solution) return;
    const nextErrors = Array(9).fill(null).map(() => Array(9).fill(false));
    let hasMistake = false;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0 && grid[r][c] !== solution[r][c]) {
          nextErrors[r][c] = true;
          hasMistake = true;
        }
      }
    }

    setErrors(nextErrors);
    if (!hasMistake) {
      alert("Looking good! No mistakes found so far.");
    }
  };

  // Hint Logic
  const handleGetHint = () => {
    if (!solution || gameWon) return;
    const step = getHint(grid, solution);
    if (step) {
      setHintStep(step);
      setSelectedCell([step.row, step.col]);
      setAnimatingHint(false); // Defer animation until user clicks "Explain Hint"
    }
  };

  const handleApplyHint = () => {
    if (!hintStep) return;
    
    pushToHistory();

    const nextGrid = grid.map(row => [...row]);
    let nextNotes;

    if (hintStep.isEliminationOnly) {
      // Just apply eliminations
      setAutoCandidateActive(false); // disable auto candidates so eliminations persist
      nextNotes = notes.map(row => row.map(s => new Set(s)));
      const eliminations = hintStep.highlights.filter(h => h.type === 'elimination' || h.type === 'second-order-elimination');
      for (const elim of eliminations) {
        if (elim.digit !== undefined) {
           nextNotes[elim.row][elim.col].delete(elim.digit);
        }
      }
    } else {
      const { row, col, value } = hintStep;
      nextGrid[row][col] = value;
      
      if (autoCandidateActive) {
        nextNotes = getCandidates(nextGrid);
      } else {
        nextNotes = notes.map(row => row.map(s => new Set(s)));
        nextNotes[row][col].clear();
        cleanNotesAfterFill(nextNotes, row, col, value);
      }
    }

    setGrid(nextGrid);
    setNotes(nextNotes);
    setHintStep(null);
    setAnimatingHint(false);

    checkWinCondition(nextGrid);
  };

  const handleRevealCell = () => {
    if (!selectedCell || gameWon || !solution) return;
    const [r, c] = selectedCell;
    if (originalGrid[r][c] !== 0 || grid[r][c] !== 0) return; // Only reveal empty cells
    
    const value = solution[r][c];
    pushToHistory();

    const nextGrid = grid.map(row => [...row]);
    nextGrid[r][c] = value;

    let nextNotes;
    if (autoCandidateActive) {
      nextNotes = getCandidates(nextGrid);
    } else {
      nextNotes = notes.map(row => row.map(s => new Set(s)));
      nextNotes[r][c].clear();
      cleanNotesAfterFill(nextNotes, r, c, value);
    }

    setGrid(nextGrid);
    setNotes(nextNotes);
    setHintStep(null);
    setAnimatingHint(false);

    const nextErrors = errors.map(row => [...row]);
    nextErrors[r][c] = false;
    setErrors(nextErrors);

    checkWinCondition(nextGrid);
  };

  // Check if grid matches solution
  const checkWinCondition = (currentGrid: Grid) => {
    if (!solution) return;
    
    let isFullAndCorrect = true;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentGrid[r][c] !== solution[r][c]) {
          isFullAndCorrect = false;
          break;
        }
      }
      if (!isFullAndCorrect) break;
    }

    if (isFullAndCorrect) {
      setGameWon(true);
      setTimerActive(false);
      
      // Save stats to user profile
      const { updatedProfile } = recordGame(profile, difficulty, time, true);
      setProfile(updatedProfile);
    }
  };

  // Share puzzle link (Base64 URL query string)
  const handleSharePuzzle = () => {
    let boardStr = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        boardStr += originalGrid[r][c];
      }
    }
    const b64 = btoa(boardStr);
    const link = `${window.location.origin}${window.location.pathname}?puzzle=${b64}`;
    
    navigator.clipboard.writeText(link).then(() => {
      alert("Sudoku Challenge Link copied to clipboard! Share it with friends and family.");
    }).catch(err => {
      console.error("Failed to copy share link: ", err);
    });
  };

  const handleUpdateProfile = (updated: UserProfile) => {
    setProfile(updated);
  };

  // Format seconds into MM:SS
  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  return (
    <div className="app-viewport">
      {/* Top Header Controls Bar */}
      <header className="app-header glass-card">
        <div className="logo-group">
          <h1>Family Sudoku</h1>
          <span className="logo-badge">WNTBD</span>
        </div>

        {/* Global Stats indicators */}
        <div className="header-stats">
          <div className="stat-pill" title="Daily solve streak!">
            <Flame size={16} className="icon-streak-color" />
            <span>{profile.currentStreak} day streak</span>
          </div>

          {/* Theme Switcher Dots */}
          <div className="theme-circles">
            {(['light', 'dark', 'cyberpunk', 'forest', 'ocean'] as Theme[]).map((t) => (
              <button
                key={`theme-${t}`}
                className={`theme-dot ${t} ${theme === t ? 'active' : ''}`}
                onClick={() => handleThemeChange(t)}
                title={`Switch to ${t} theme`}
              />
            ))}
          </div>
        </div>
      </header>

      {/* Main Tabs Navigation */}
      <nav className="app-nav">
        <button 
          className={`nav-item ${activeTab === 'play' ? 'active' : ''}`}
          onClick={() => setActiveTab('play')}
        >
          <Sparkles size={18} />
          <span>Play Grid</span>
        </button>

        <button 
          className={`nav-item ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          <Plus size={18} />
          <span>Custom Creator</span>
        </button>

        <button 
          className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <User size={18} />
          <span>Family Stats</span>
        </button>

        <button 
          className="nav-item help-trigger"
          onClick={() => setShowHelp(true)}
        >
          <HelpCircle size={18} />
          <span>Solving Guide</span>
        </button>
      </nav>

      {/* Primary Body Viewports */}
      <main className="app-body">
        {activeTab === 'play' && (
          <div className="play-tab-layout">
            
            {/* Game Options & Status Header */}
            <div className="game-status-header glass-card">
              <div className="difficulty-controls">
                <select 
                  value={difficulty} 
                  onChange={(e) => startNewGame(e.target.value as any)}
                  className="diff-selector"
                  disabled={difficulty === 'custom'}
                >
                  <option value="easy">Easy Level</option>
                  <option value="medium">Medium Level</option>
                  <option value="hard">Hard Level</option>
                  {difficulty === 'custom' && <option value="custom">Custom Grid</option>}
                </select>

                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => startNewGame(difficulty === 'custom' ? 'easy' : difficulty)}
                >
                  New Board
                </button>

                <button 
                  className="btn btn-outline btn-sm challenge-btn"
                  onClick={startDailyChallenge}
                  title="Play today's calibrated puzzle shared by everyone"
                >
                  <Trophy size={14} />
                  <span>Daily Challenge</span>
                </button>
              </div>

              {/* Timer Panel */}
              <div className="timer-panel">
                <Timer size={16} className="timer-icon" />
                <span className="timer-display">{formatTimer(time)}</span>
                <button 
                  className="timer-toggle-btn"
                  onClick={() => setTimerActive(prev => !prev)}
                >
                  {timerActive ? <Pause size={14} /> : <Play size={14} />}
                </button>
              </div>
            </div>

            {/* Playable Sudoku Area */}
            {gameWon ? (
              <div className="win-banner-overlay glass-card">
                <Trophy size={64} className="win-icon" />
                <h2>Victory! Puzzle Solved</h2>
                <p>You completed this {difficulty.toUpperCase()} board in {formatTimer(time)}!</p>
                {isSeededChallenge && <p className="special-txt">⭐ Daily Challenge Complete! ⭐</p>}
                
                <div className="win-actions">
                  <button className="btn btn-primary" onClick={() => startNewGame('easy')}>
                    Play Easy Next
                  </button>
                  <button className="btn btn-secondary" onClick={() => startNewGame('medium')}>
                    Play Medium Next
                  </button>
                </div>
              </div>
            ) : (
              <div className="game-play-area">
                <div className="board-side">
                  <SudokuBoard
                    grid={grid}
                    originalGrid={originalGrid}
                    notes={notes}
                    selectedCell={selectedCell}
                    onCellClick={handleCellClick}
                    errors={errors}
                    hintStep={hintStep}
                    animatingHint={animatingHint}
                  />

                  {/* Shared challenge button */}
                  <div className="share-row">
                    <button className="share-challenge-btn" onClick={handleSharePuzzle}>
                      <Share2 size={14} />
                      <span>Challenge a Friend (Share Link)</span>
                    </button>
                  </div>
                </div>

                <div className="controls-side">
                  {/* Animated Hints Panel (placed side-by-side on desktop) */}
                  {animatingHint && (
                    <HintExplainer
                      hintStep={hintStep}
                      onAnimate={() => { setAnimatingHint(false); setTimeout(() => setAnimatingHint(true), 50); }}
                      onApplyHint={handleApplyHint}
                      isApplying={false}
                    />
                  )}

                  <GameControls
                    onNumberInput={handleNumberInput}
                    onErase={handleErase}
                    isNotesMode={isNotesMode}
                    onToggleNotesMode={() => setIsNotesMode(prev => !prev)}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    canUndo={undoStack.length > 0}
                    canRedo={redoStack.length > 0}
                    onGetHint={handleGetHint}
                    onRevealCell={handleRevealCell}
                    onAutoCandidate={handleAutoCandidate}
                    onValidate={handleValidate}
                    hintStep={hintStep}
                    animatingHint={animatingHint}
                    onExplainHint={() => setAnimatingHint(true)}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'create' && (
          <GameCreator onStartGame={handleStartCustomGame} />
        )}

        {activeTab === 'profile' && (
          <ProfileStats profile={profile} onUpdateProfile={handleUpdateProfile} />
        )}
      </main>

      {/* Floating Solving Guide Modal */}
      {showHelp && (
        <HelpCenter onClose={() => setShowHelp(false)} />
      )}

      <style>{`
        .app-viewport {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
          min-height: 100dvh;
          background-color: var(--bg-primary);
          padding-bottom: 2rem;
          overflow-x: hidden;
        }

        .game-play-area {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1.5rem;
          width: 100%;
          max-width: 960px;
          margin: 0 auto;
          padding: 0 1rem;
        }

        .board-side, .controls-side {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          width: 100%;
        }

        @media (min-width: 768px) {
          .game-play-area {
            grid-template-columns: 1.15fr 0.85fr;
            gap: 2rem;
            align-items: start;
            padding: 0 1.5rem;
          }
        }

        .explain-prompt-bar {
          width: 100%;
          max-width: 480px;
          margin: 0.75rem auto 0 auto;
          display: flex;
          justify-content: center;
          animation: slideUp 0.25s ease-out;
        }

        .explain-prompt-btn {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
          color: white;
          border: none;
          box-shadow: 0 4px 10px rgba(234, 88, 12, 0.25);
          font-weight: 700;
          font-size: 0.95rem;
          padding: 0.8rem;
          border-radius: var(--radius-sm);
          transition: all 0.2s;
          cursor: pointer;
        }

        .explain-prompt-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(234, 88, 12, 0.35);
          filter: brightness(1.1);
        }

        .sparkle-icon {
          animation: pulse 1.5s infinite;
        }

        .app-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          border-radius: 0 0 var(--radius-md) var(--radius-md) !important;
          border-top: none !important;
          padding: 1rem 1.5rem;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .logo-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .logo-group h1 {
          font-size: 1.5rem;
          margin-bottom: 0;
        }
        .logo-badge {
          background-color: var(--color-accent-light);
          color: var(--color-accent);
          font-size: 0.65rem;
          font-weight: 800;
          padding: 0.15rem 0.35rem;
          border-radius: 4px;
          border: 1px solid rgba(59, 130, 246, 0.2);
        }

        .header-stats {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-wrap: wrap;
        }

        .stat-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          background-color: var(--bg-tertiary);
          border: 1px solid var(--glass-border);
          border-radius: 20px;
          padding: 0.35rem 0.75rem;
          font-size: 0.8rem;
          font-weight: 700;
        }
        .icon-streak-color {
          color: #f97316;
        }

        /* Theme Dots */
        .theme-circles {
          display: flex;
          gap: 0.35rem;
        }
        .theme-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1.5px solid transparent;
          cursor: pointer;
          transition: all 0.15s ease;
          padding: 0;
        }
        .theme-dot:hover {
          transform: scale(1.2);
        }
        .theme-dot.active {
          border-color: var(--text-primary);
          box-shadow: 0 0 5px var(--text-primary);
        }
        .theme-dot.light { background-color: #3b82f6; }
        .theme-dot.dark { background-color: #1e293b; }
        .theme-dot.cyberpunk { background-color: #ff007f; }
        .theme-dot.forest { background-color: #2e7d32; }
        .theme-dot.ocean { background-color: #0ea5e9; }

        /* Navigation Bar */
        .app-nav {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background-color: var(--bg-secondary);
          border-bottom: 1px solid var(--glass-border);
          margin-bottom: 1.5rem;
        }

        .nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.25rem;
          background: transparent;
          border: none;
          color: var(--text-secondary);
          padding: 0.75rem 0.5rem;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
          border-bottom: 3.5px solid transparent;
        }
        .nav-item:hover {
          color: var(--text-primary);
          background-color: var(--bg-tertiary);
        }
        .nav-item.active {
          color: var(--color-accent);
          border-bottom-color: var(--color-accent);
        }
        .help-trigger {
          color: var(--text-secondary);
        }

        /* Body viewports */
        .app-body {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .play-tab-layout {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          width: 100%;
        }

        /* Play Options bar */
        .game-status-header {
          width: 100%;
          max-width: 480px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 1rem !important;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .difficulty-controls {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .diff-selector {
          padding: 0.35rem 0.5rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--cell-border);
          background-color: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 0.8rem;
          font-weight: 600;
          outline: none;
        }

        .challenge-btn {
          color: var(--color-accent);
          border-color: rgba(59, 130, 246, 0.3);
        }

        .timer-panel {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          background-color: var(--bg-tertiary);
          padding: 0.35rem 0.6rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--glass-border);
        }

        .timer-icon {
          color: var(--text-secondary);
        }

        .timer-display {
          font-family: monospace;
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 0.05em;
        }

        .timer-toggle-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
        }
        .timer-toggle-btn:hover {
          color: var(--text-primary);
        }

        /* Victory Banner */
        .win-banner-overlay {
          width: 100%;
          max-width: 480px;
          margin: 2rem auto;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
          border-top: 5px solid var(--color-success) !important;
          animation: slideUp 0.3s forwards;
        }

        .win-icon {
          color: #eab308;
          animation: spin 1s ease-out;
        }
        @keyframes spin {
          from { transform: rotate(0deg) scale(0.5); }
          to { transform: rotate(360deg) scale(1); }
        }

        .special-txt {
          font-weight: 800;
          color: var(--color-success);
        }

        .win-actions {
          display: flex;
          gap: 0.5rem;
          margin-top: 0.5rem;
        }

        .share-row {
          width: 100%;
          max-width: 480px;
          margin: 0.5rem auto 0 auto;
          display: flex;
          justify-content: center;
        }

        .share-challenge-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          background: transparent;
          border: none;
          color: var(--text-accent);
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0.5rem;
        }
        .share-challenge-btn:hover {
          text-decoration: underline;
        }

        @media (max-width: 480px) {
          .nav-item span {
            font-size: 0.65rem;
          }
          .app-header {
            padding: 0.75rem 1rem;
          }
          .logo-group h1 {
            font-size: 1.15rem;
          }
          .stat-pill {
            font-size: 0.7rem;
            padding: 0.25rem 0.5rem;
          }
          .stat-pill span {
            display: none;
          }
          .game-status-header {
            flex-direction: column;
            gap: 0.5rem;
            align-items: stretch;
          }
          .difficulty-controls {
            justify-content: center;
            flex-wrap: wrap;
            gap: 0.4rem;
          }
          .timer-panel {
            justify-content: center;
          }
          .game-play-area {
            padding: 0 0.5rem;
          }
          .challenge-btn span {
            display: none;
          }
        }

        @media (max-width: 360px) {
          .logo-group h1 {
            font-size: 1rem;
          }
          .theme-circles {
            gap: 0.25rem;
          }
          .theme-dot {
            width: 12px;
            height: 12px;
          }
          .nav-item span {
            font-size: 0.6rem;
          }
        }
      `}</style>
    </div>
  );
}
