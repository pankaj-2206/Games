import React from 'react';
import type { Grid, HintStep } from '../utils/sudokuEngine';

interface SudokuBoardProps {
  grid: Grid;
  originalGrid: Grid;
  notes: Set<number>[][];
  selectedCell: [number, number] | null;
  onCellClick: (row: number, col: number) => void;
  errors: boolean[][];
  hintStep: HintStep | null;
  animatingHint: boolean;
}

export const SudokuBoard: React.FC<SudokuBoardProps> = ({
  grid,
  originalGrid,
  notes,
  selectedCell,
  onCellClick,
  errors,
  hintStep,
  animatingHint,
}) => {
  // Helper to determine cell background and styling
  const getCellClasses = (r: number, c: number) => {
    const isOriginal = originalGrid[r][c] !== 0;
    const isSelected = selectedCell && selectedCell[0] === r && selectedCell[1] === c;
    const isError = errors[r][c];

    let classes = 'sudoku-cell ';

    if (isOriginal) {
      classes += 'cell-given ';
    } else {
      classes += 'cell-input ';
    }

    if (isError) {
      classes += 'cell-wrong ';
    }

    // Checking if cell falls under coordinate scanning (same row, column, or 3x3 box as selected cell)
    const isScanningHighlight =
      selectedCell &&
      (selectedCell[0] === r ||
        selectedCell[1] === c ||
        (Math.floor(selectedCell[0] / 3) === Math.floor(r / 3) &&
          Math.floor(selectedCell[1] / 3) === Math.floor(c / 3)));

    // Highlight cells with the same number value as the selected cell
    const selectedVal = selectedCell ? grid[selectedCell[0]][selectedCell[1]] : 0;
    const isSameValue = selectedVal !== 0 && grid[r][c] === selectedVal;

    if (isSelected) {
      classes += 'cell-selected ';
    } else if (isSameValue) {
      classes += 'cell-same-value ';
    } else if (isScanningHighlight) {
      classes += 'cell-scanned ';
    }

    // Hint Highlights & Guide Lines
    if (hintStep && animatingHint) {
      const isTargetRow = r === hintStep.row;
      const isTargetCol = c === hintStep.col;
      const isTargetBox =
        Math.floor(r / 3) === Math.floor(hintStep.row / 3) &&
        Math.floor(c / 3) === Math.floor(hintStep.col / 3);

      if (isTargetRow) classes += 'hint-line-h ';
      if (isTargetCol) classes += 'hint-line-v ';
      if (isTargetBox) classes += 'hint-box-highlight ';

      const match = hintStep.highlights.find((h) => h.row === r && h.col === c);
      if (match) {
        if (match.type === 'target') {
          classes += 'hint-target-animate ';
        } else if (match.type === 'source') {
          classes += 'hint-source-animate ';
        } else if (match.type === 'second-order-target') {
          classes += 'hint-second-order-target-animate ';
        } else if (match.type === 'second-order-source') {
          classes += 'hint-second-order-source-animate ';
        }
      }
    } else if (hintStep) {
      // If hint is loaded but not yet fully animated, only pulse target cell
      const match = hintStep.highlights.find((h) => h.row === r && h.col === c);
      if (match && match.type === 'target') {
        classes += 'hint-target-animate ';
      }
    }

    // Thick border classes for 3x3 box delineation
    if (r === 2 || r === 5) classes += 'border-bottom-thick ';
    if (c === 2 || c === 5) classes += 'border-right-thick ';

    return classes;
  };

  return (
    <div className="sudoku-board-container">
      <div className="sudoku-board">
        {grid.map((row, r) => (
          <div key={`row-${r}`} className="board-row">
            {row.map((val, c) => {
              const isOriginal = originalGrid[r][c] !== 0;
              const hasVal = val !== 0;
              const cellNotes = notes[r][c];

              // Check if we should animate candidate eliminations for hints
              const elimMatch =
                hintStep &&
                animatingHint &&
                hintStep.highlights.filter(
                  (h) => h.row === r && h.col === c && (h.type === 'elimination' || h.type === 'second-order-elimination')
                );

              return (
                <div
                  key={`cell-${r}-${c}`}
                  className={getCellClasses(r, c)}
                  onClick={() => onCellClick(r, c)}
                >
                  {hasVal ? (
                    <span className={!isOriginal ? 'cell-pop' : ''}>{val}</span>
                  ) : (
                    // 3x3 notes grid inside empty cell
                    <div className="notes-grid">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                        const hasNote = cellNotes.has(num);
                        const matchNote = elimMatch && elimMatch.find((h) => h.digit === num);
                        const isEliminated = matchNote && matchNote.type === 'elimination';
                        const isSecondOrderEliminated = matchNote && matchNote.type === 'second-order-elimination';
                        const showNote = hasNote || !!matchNote;

                        return (
                          <div
                            key={`note-${num}`}
                            className={`note-digit ${showNote ? 'active' : ''} ${
                              isEliminated ? 'hint-elimination-animate' : ''
                            } ${
                              isSecondOrderEliminated ? 'hint-second-order-elimination-animate' : ''
                            }`}
                          >
                            {showNote ? num : ''}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <style>{`
        .sudoku-board-container {
          width: 100%;
          max-width: 480px;
          margin: 0 auto;
          padding: 0;
        }

        .sudoku-board {
          display: flex;
          flex-direction: column;
          border: 3.5px solid var(--board-border);
          border-radius: 8px;
          overflow: hidden;
          background-color: var(--board-border);
          box-shadow: var(--shadow-lg);
          aspect-ratio: 1 / 1;
          touch-action: manipulation;
        }

        .board-row {
          display: flex;
          flex: 1;
        }

        .sudoku-cell {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: var(--cell-bg-empty);
          border: 0.5px solid var(--cell-border);
          font-size: clamp(1rem, 4vw, 1.6rem);
          font-weight: 600;
          cursor: pointer;
          user-select: none;
          position: relative;
          color: var(--text-primary);
          transition: background-color 0.15s ease, color 0.15s ease;
          aspect-ratio: 1 / 1;
        }

        .cell-given {
          background-color: var(--cell-bg-given);
          font-weight: 700;
        }

        .cell-input {
          color: var(--text-accent);
        }

        .cell-selected {
          background-color: var(--cell-bg-selected) !important;
          box-shadow: inset 0 0 0 2px var(--color-accent);
          z-index: 10;
        }

        .cell-scanned {
          background-color: var(--cell-bg-highlighted);
        }

        .cell-same-value {
          background-color: var(--cell-bg-selected);
          font-weight: 800;
        }

        /* Hint guide lines & box highlights */
        .hint-line-h::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          top: 50%;
          height: 1px;
          border-top: 1.5px dashed var(--color-warning);
          opacity: 0.45;
          pointer-events: none;
          z-index: 5;
        }
        .hint-line-v::after {
          content: '';
          position: absolute;
          top: 0;
          bottom: 0;
          left: 50%;
          width: 1px;
          border-left: 1.5px dashed var(--color-warning);
          opacity: 0.45;
          pointer-events: none;
          z-index: 5;
        }
        .hint-box-highlight {
          box-shadow: inset 0 0 8px rgba(245, 158, 11, 0.25) !important;
        }
        .hint-source-animate {
          background-color: var(--color-warning-light) !important;
          box-shadow: inset 0 0 0 1.5px var(--color-warning) !important;
          z-index: 2;
        }
        .hint-second-order-target-animate {
          animation: pulse-second-order-target 1.5s infinite;
          z-index: 3;
        }
        .hint-second-order-source-animate {
          animation: blink-second-order-source 1.5s infinite;
          z-index: 2;
        }
        .hint-second-order-source-animate,
        .hint-second-order-source-animate span {
          color: var(--color-second-order-text) !important;
        }
        .hint-second-order-elimination-animate {
          animation: blink-second-order-elimination 1.5s infinite;
        }

        @keyframes pulse-second-order-target {
          0%, 100% { box-shadow: inset 0 0 0 3px var(--color-second-order-border); }
          50% { box-shadow: inset 0 0 0 6px var(--color-second-order-border), 0 0 10px var(--color-second-order-border); }
        }
        @keyframes blink-second-order-source {
          0%, 100% { background-color: var(--cell-bg-highlighted); box-shadow: inset 0 0 0 1.5px var(--color-second-order-border); }
          50% { background-color: var(--color-second-order-bg); box-shadow: inset 0 0 0 2px var(--color-second-order-border); }
        }
        @keyframes blink-second-order-elimination {
          0%, 100% { background-color: transparent; }
          50% { background-color: var(--color-second-order-bg); border: 1.5px dashed var(--color-second-order-border); color: var(--color-second-order-text); }
        }

        /* 3x3 border dividers */
        .border-bottom-thick {
          border-bottom: 2.5px solid var(--board-border) !important;
        }
        .border-right-thick {
          border-right: 2.5px solid var(--board-border) !important;
        }

        /* Candidates grid */
        .notes-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          grid-template-rows: repeat(3, 1fr);
          width: 100%;
          height: 100%;
          padding: 2px;
          box-sizing: border-box;
          pointer-events: none;
        }

        .note-digit {
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.65rem;
          color: var(--text-secondary);
          opacity: 0;
          font-weight: 500;
          line-height: 1;
        }

        .note-digit.active {
          opacity: 1;
        }

        /* Responsive overrides for text sizes */
        @media (max-width: 480px) {
          .sudoku-cell {
            font-size: clamp(0.9rem, 3.5vw, 1.25rem);
          }
          .note-digit {
            font-size: 0.5rem;
          }
          .sudoku-board {
            border-width: 2.5px;
          }
        }

        @media (max-width: 360px) {
          .note-digit {
            font-size: 0.4rem;
          }
          .notes-grid {
            padding: 1px;
          }
        }
      `}</style>
    </div>
  );
};
