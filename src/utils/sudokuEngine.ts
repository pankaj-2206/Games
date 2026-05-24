// Sudoku Engine & Solver (TypeScript)

export type Grid = number[][]; // 9x9 grid, 0 represents empty cell

export interface HintStep {
  row: number;
  col: number;
  value: number;
  type: 'naked-single' | 'hidden-single' | 'pointing-pair' | 'naked-pair' | 'general';
  description: string;
  isEliminationOnly?: boolean;
  // Cells to highlight on the board
  highlights: {
    row: number;
    col: number;
    type: 'target' | 'source' | 'elimination' | 'second-order-target' | 'second-order-source' | 'second-order-elimination'; // target: solved cell, source: scanning source, elimination: candidate to remove
    digit?: number;
  }[];
}

// Check if placing num in grid[row][col] is valid according to basic Sudoku rules
export function isValid(grid: Grid, row: number, col: number, num: number): boolean {
  // Row check
  for (let c = 0; c < 9; c++) {
    if (c !== col && grid[row][c] === num) return false;
  }

  // Column check
  for (let r = 0; r < 9; r++) {
    if (r !== row && grid[r][col] === num) return false;
  }

  // Box check
  const boxRowStart = Math.floor(row / 3) * 3;
  const boxColStart = Math.floor(col / 3) * 3;
  for (let r = boxRowStart; r < boxRowStart + 3; r++) {
    for (let c = boxColStart; c < boxColStart + 3; c++) {
      if ((r !== row || c !== col) && grid[r][c] === num) return false;
    }
  }

  return true;
}

// Validate the current board: check if there are any immediate rule violations
export function isBoardValid(grid: Grid): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) {
        if (!isValid(grid, r, c, grid[r][c])) {
          return false;
        }
      }
    }
  }
  return true;
}

// Solve Sudoku using backtracking. Returns solution and uniqueness.
// To check uniqueness, we search for up to 2 solutions.
export function solve(grid: Grid): { solvable: boolean; solution: Grid | null; unique: boolean } {
  let solutionCount = 0;
  let firstSolution: Grid | null = null;

  const tempGrid = grid.map(row => [...row]);

  function backtrack(): boolean {
    let row = -1;
    let col = -1;
    let isEmpty = false;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (tempGrid[r][c] === 0) {
          row = r;
          col = c;
          isEmpty = true;
          break;
        }
      }
      if (isEmpty) break;
    }

    // No empty cell left, solution found
    if (!isEmpty) {
      solutionCount++;
      if (solutionCount === 1) {
        firstSolution = tempGrid.map(row => [...row]);
      }
      // Return false to force backtracking to search for other solutions
      return solutionCount >= 2;
    }

    for (let num = 1; num <= 9; num++) {
      if (isValid(tempGrid, row, col, num)) {
        tempGrid[row][col] = num;
        if (backtrack()) {
          return true; // Stop early if we confirmed multiple solutions
        }
        tempGrid[row][col] = 0; // Backtrack
      }
    }

    return false;
  }

  backtrack();

  return {
    solvable: solutionCount > 0,
    solution: firstSolution,
    unique: solutionCount === 1
  };
}

// Calculate the candidate list (notes) for every cell on the board
export function getCandidates(grid: Grid): Set<number>[][] {
  const candidates: Set<number>[][] = Array(9).fill(null).map(() => 
    Array(9).fill(null).map(() => new Set<number>())
  );

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) continue;

      for (let num = 1; num <= 9; num++) {
        if (isValid(grid, r, c, num)) {
          candidates[r][c].add(num);
        }
      }
    }
  }

  return candidates;
}

// Generate a random solved board
function fillBoard(): Grid {
  const grid: Grid = Array(9).fill(null).map(() => Array(9).fill(0));

  function fillCell(row: number, col: number): boolean {
    if (row === 9) return true;
    const nextRow = col === 8 ? row + 1 : row;
    const nextCol = col === 8 ? 0 : col + 1;

    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
    for (const num of nums) {
      if (isValid(grid, row, col, num)) {
        grid[row][col] = num;
        if (fillCell(nextRow, nextCol)) return true;
        grid[row][col] = 0;
      }
    }
    return false;
  }

  fillCell(0, 0);
  return grid;
}

// Generate a Sudoku puzzle with Easy/Medium/Hard difficulty
export function generateSudoku(difficulty: 'easy' | 'medium' | 'hard'): { puzzle: Grid; solution: Grid } {
  const solution = fillBoard();
  const puzzle = solution.map(row => [...row]);

  // Difficulty calibrates number of clues to remove:
  // Easy: ~36-40 clues left (remove 41-45 cells)
  // Medium: ~30-34 clues left (remove 47-51 cells)
  // Hard: ~22-26 clues left (remove 55-59 cells)
  let targetClues = 38;
  if (difficulty === 'medium') targetClues = 32;
  if (difficulty === 'hard') targetClues = 24;

  const cellsToRemove = 81 - targetClues;
  let removedCount = 0;

  // Make list of all 81 positions and shuffle
  const positions: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push([r, c]);
    }
  }
  positions.sort(() => Math.random() - 0.5);

  for (const [r, c] of positions) {
    if (removedCount >= cellsToRemove) break;

    const temp = puzzle[r][c];
    puzzle[r][c] = 0;

    // Check if puzzle still has a unique solution
    const check = solve(puzzle);
    if (check.unique) {
      removedCount++;
    } else {
      puzzle[r][c] = temp; // Restore if removing it creates multiple solutions
    }
  }

  return { puzzle, solution };
}

// Check if applying eliminations exposes a new Naked Single or Hidden Single
interface RevealedSingle {
  row: number;
  col: number;
  value: number;
  text: string;
}

// Check if applying eliminations exposes a new Naked Single or Hidden Single
function getRevealedSingle(
  grid: Grid, 
  originalCands: Set<number>[][], 
  updatedCands: Set<number>[][]
): RevealedSingle | null {
  // Check for new Naked Singles
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        if (originalCands[r][c].size > 1 && updatedCands[r][c].size === 1) {
          const val = Array.from(updatedCands[r][c])[0];
          return {
            row: r,
            col: c,
            value: val,
            text: `cell R${r + 1}C${c + 1} is left with only one possible candidate: ${val} (forming a Naked Single).`
          };
        }
      }
    }
  }

  // Check for new Hidden Singles in Rows
  for (let r = 0; r < 9; r++) {
    for (let num = 1; num <= 9; num++) {
      let origCount = 0;
      let updatedCount = 0;
      let targetCol = -1;
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          if (originalCands[r][c].has(num)) origCount++;
          if (updatedCands[r][c].has(num)) {
            updatedCount++;
            targetCol = c;
          }
        }
      }
      if (origCount > 1 && updatedCount === 1) {
        return {
          row: r,
          col: targetCol,
          value: num,
          text: `in Row ${r + 1}, the number ${num} can now only be placed in cell R${r + 1}C${targetCol + 1} (forming a Hidden Single).`
        };
      }
    }
  }

  // Check for new Hidden Singles in Columns
  for (let c = 0; c < 9; c++) {
    for (let num = 1; num <= 9; num++) {
      let origCount = 0;
      let updatedCount = 0;
      let targetRow = -1;
      for (let r = 0; r < 9; r++) {
        if (grid[r][c] === 0) {
          if (originalCands[r][c].has(num)) origCount++;
          if (updatedCands[r][c].has(num)) {
            updatedCount++;
            targetRow = r;
          }
        }
      }
      if (origCount > 1 && updatedCount === 1) {
        return {
          row: targetRow,
          col: c,
          value: num,
          text: `in Column ${c + 1}, the number ${num} can now only be placed in cell R${targetRow + 1}C${c + 1} (forming a Hidden Single).`
        };
      }
    }
  }

  // Check for new Hidden Singles in Boxes
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    for (let num = 1; num <= 9; num++) {
      let origCount = 0;
      let updatedCount = 0;
      let targetRow = -1;
      let targetCol = -1;
      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) {
          if (grid[r][c] === 0) {
            if (originalCands[r][c].has(num)) origCount++;
            if (updatedCands[r][c].has(num)) {
              updatedCount++;
              targetRow = r;
              targetCol = c;
            }
          }
        }
      }
      if (origCount > 1 && updatedCount === 1) {
        return {
          row: targetRow,
          col: targetCol,
          value: num,
          text: `in Box ${b + 1}, the number ${num} can now only be placed in cell R${targetRow + 1}C${targetCol + 1} (forming a Hidden Single).`
        };
      }
    }
  }

  return null;
}

function explainPointingPairRestriction(
  grid: Grid,
  originalCands: Set<number>[][],
  box: number,
  num: number,
  restrictedIdx: number,
  type: 'row' | 'col'
): string {
  const br = Math.floor(box / 3) * 3;
  const bc = (box % 3) * 3;

  const otherIdxs: number[] = [];
  if (type === 'row') {
    for (let r = br; r < br + 3; r++) {
      if (r !== restrictedIdx) otherIdxs.push(r);
    }
  } else {
    for (let c = bc; c < bc + 3; c++) {
      if (c !== restrictedIdx) otherIdxs.push(c);
    }
  }

  const reasons = otherIdxs.map(idx => {
    let hadInOriginal = false;
    if (type === 'row') {
      for (let c = bc; c < bc + 3; c++) {
        if (grid[idx][c] === 0 && originalCands[idx][c].has(num)) {
          hadInOriginal = true;
          break;
        }
      }
    } else {
      for (let r = br; r < br + 3; r++) {
        if (grid[r][idx] === 0 && originalCands[r][idx].has(num)) {
          hadInOriginal = true;
          break;
        }
      }
    }

    const name = type === 'row' ? `Row ${idx + 1}` : `Column ${idx + 1}`;
    if (hadInOriginal) {
      return `${name} (eliminated by this Naked Pair)`;
    } else {
      return `${name} (already blocked/solved for ${num})`;
    }
  });

  const targetName = type === 'row' ? `Row ${restrictedIdx + 1}` : `Column ${restrictedIdx + 1}`;
  return `inside Box ${box + 1}, because the other ${type}s are blocked or eliminated - ${reasons.join(' and ')} - candidate ${num} is restricted to ${targetName} (forming a Pointing Pair)`;
}

function findBlockingCells(
  grid: Grid,
  box: number,
  num: number,
  otherIdxs: number[],
  type: 'row' | 'col'
): [number, number][] {
  const br = Math.floor(box / 3) * 3;
  const bc = (box % 3) * 3;
  const blocking: [number, number][] = [];

  for (const idx of otherIdxs) {
    if (type === 'row') {
      for (let c = bc; c < bc + 3; c++) {
        if (grid[idx][c] === 0) {
          for (let r = 0; r < 9; r++) {
            if (r !== idx && grid[r][c] === num) {
              blocking.push([r, c]);
            }
          }
        } else if (grid[idx][c] === num) {
          blocking.push([idx, c]);
        }
      }
    } else {
      for (let r = br; r < br + 3; r++) {
        if (grid[r][idx] === 0) {
          for (let c = 0; c < 9; c++) {
            if (c !== idx && grid[r][c] === num) {
              blocking.push([r, c]);
            }
          }
        } else if (grid[r][idx] === num) {
          blocking.push([r, idx]);
        }
      }
    }
  }
  return blocking;
}

function formatCellsList(cells: [number, number][]): string {
  if (cells.length === 0) return '';
  const formatted = cells.map(([r, c]) => `R${r + 1}C${c + 1}`);
  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(', ')} and ${formatted[formatted.length - 1]}`;
}

interface ConsequenceResult {
  text: string;
  revealedSingle?: {
    row: number;
    col: number;
    value: number;
  };
}

function explainConsequences(
  grid: Grid,
  originalCands: Set<number>[][],
  updatedCands: Set<number>[][],
  eliminations: HintStep['highlights'],
  highlights: HintStep['highlights']
): ConsequenceResult {
  // 1. Try to find immediate singles
  const immediate = getRevealedSingle(grid, originalCands, updatedCands);
  if (immediate) {
    highlights.push({ row: immediate.row, col: immediate.col, type: 'second-order-target' });
    return {
      text: ` Specifically, this elimination leads directly to the next solution: ${immediate.text}`,
      revealedSingle: { row: immediate.row, col: immediate.col, value: immediate.value }
    };
  }

  // 2. Try to find second-order singles through Pointing Pairs
  const tempCands = updatedCands.map(row => row.map(s => new Set(s)));
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    for (let num = 1; num <= 9; num++) {
      const rows = new Set<number>();
      const cols = new Set<number>();
      const cellsWithNum: [number, number][] = [];
      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) {
          if (grid[r][c] === 0 && tempCands[r][c].has(num)) {
            rows.add(r);
            cols.add(c);
            cellsWithNum.push([r, c]);
          }
        }
      }
      if (rows.size === 1 && cellsWithNum.length >= 2) {
        const row = Array.from(rows)[0];
        let didEliminate = false;
        const secondOrderEliminations: { row: number; col: number; type: 'second-order-elimination'; digit: number }[] = [];
        for (let c = 0; c < 9; c++) {
          if ((c < bc || c >= bc + 3) && grid[row][c] === 0 && tempCands[row][c].has(num)) {
            tempCands[row][c].delete(num);
            didEliminate = true;
            secondOrderEliminations.push({ row, col: c, type: 'second-order-elimination', digit: num });
          }
        }
        if (didEliminate) {
          // Find if it reveals a single
          let revealedCell: [number, number, number] | null = null;
          for (let rowIdx = 0; rowIdx < 9; rowIdx++) {
            for (let colIdx = 0; colIdx < 9; colIdx++) {
              if (grid[rowIdx][colIdx] === 0 && updatedCands[rowIdx][colIdx].size > 1 && tempCands[rowIdx][colIdx].size === 1) {
                revealedCell = [rowIdx, colIdx, Array.from(tempCands[rowIdx][colIdx])[0]];
                break;
              }
            }
            if (revealedCell) break;
          }

          if (revealedCell) {
            const [revRow, revCol, revVal] = revealedCell;
            const single = `cell R${revRow + 1}C${revCol + 1} is left with only one possible candidate: ${revVal} (forming a Naked Single).`;

            // Append second-order target
            highlights.push({ row: revRow, col: revCol, type: 'second-order-target' });

            // Append second-order eliminations
            for (const elim of secondOrderEliminations) {
              highlights.push({ row: elim.row, col: elim.col, type: 'second-order-elimination', digit: elim.digit });
            }

            // Append second-order sources (blocking cells)
            const otherIdxs: number[] = [];
            for (let rowIdx = br; rowIdx < br + 3; rowIdx++) {
              if (rowIdx !== row) otherIdxs.push(rowIdx);
            }
            const blockers = findBlockingCells(grid, b, num, otherIdxs, 'row');
            for (const blocker of blockers) {
              highlights.push({ row: blocker[0], col: blocker[1], type: 'second-order-source' });
            }

            const restrictionExplanation = explainPointingPairRestriction(grid, originalCands, b, num, row, 'row');
            return {
              text: ` Specifically, ${restrictionExplanation}. This Pointing Pair then eliminates candidate ${num} from other cells in Row ${row + 1}, which directly reveals: ${single}`,
              revealedSingle: { row: revRow, col: revCol, value: revVal }
            };
          }
        }
      }
      if (cols.size === 1 && cellsWithNum.length >= 2) {
        const col = Array.from(cols)[0];
        let didEliminate = false;
        const secondOrderEliminations: { row: number; col: number; type: 'second-order-elimination'; digit: number }[] = [];
        for (let r = 0; r < 9; r++) {
          if ((r < br || r >= br + 3) && grid[r][col] === 0 && tempCands[r][col].has(num)) {
            tempCands[r][col].delete(num);
            didEliminate = true;
            secondOrderEliminations.push({ row: r, col, type: 'second-order-elimination', digit: num });
          }
        }
        if (didEliminate) {
          // Find if it reveals a single
          let revealedCell: [number, number, number] | null = null;
          for (let rowIdx = 0; rowIdx < 9; rowIdx++) {
            for (let colIdx = 0; colIdx < 9; colIdx++) {
              if (grid[rowIdx][colIdx] === 0 && updatedCands[rowIdx][colIdx].size > 1 && tempCands[rowIdx][colIdx].size === 1) {
                revealedCell = [rowIdx, colIdx, Array.from(tempCands[rowIdx][colIdx])[0]];
                break;
              }
            }
            if (revealedCell) break;
          }

          if (revealedCell) {
            const [revRow, revCol, revVal] = revealedCell;
            const single = `cell R${revRow + 1}C${revCol + 1} is left with only one possible candidate: ${revVal} (forming a Naked Single).`;

            // Append second-order target
            highlights.push({ row: revRow, col: revCol, type: 'second-order-target' });

            // Append second-order eliminations
            for (const elim of secondOrderEliminations) {
              highlights.push({ row: elim.row, col: elim.col, type: 'second-order-elimination', digit: elim.digit });
            }

            // Append second-order sources (blocking cells)
            const otherIdxs: number[] = [];
            for (let colIdx = bc; colIdx < bc + 3; colIdx++) {
              if (colIdx !== col) otherIdxs.push(colIdx);
            }
            const blockers = findBlockingCells(grid, b, num, otherIdxs, 'col');
            for (const blocker of blockers) {
              highlights.push({ row: blocker[0], col: blocker[1], type: 'second-order-source' });
            }

            const restrictionExplanation = explainPointingPairRestriction(grid, originalCands, b, num, col, 'col');
            return {
              text: ` Specifically, ${restrictionExplanation}. This Pointing Pair then eliminates candidate ${num} from other cells in Column ${col + 1}, which directly reveals: ${single}`,
              revealedSingle: { row: revRow, col: revCol, value: revVal }
            };
          }
        }
      }
    }
  }

  // 3. List direct candidate reductions in the affected cells
  const cellReductions: string[] = [];
  const elimsByCell: { [key: string]: { row: number; col: number; digits: number[] } } = {};
  for (const elim of eliminations) {
    if (elim.type === 'elimination' && elim.digit !== undefined) {
      const key = `${elim.row},${elim.col}`;
      if (!elimsByCell[key]) {
        elimsByCell[key] = { row: elim.row, col: elim.col, digits: [] };
      }
      elimsByCell[key].digits.push(elim.digit);
    }
  }

  for (const key in elimsByCell) {
    const { row, col } = elimsByCell[key];
    const original = originalCands[row][col];
    const remaining = Array.from(updatedCands[row][col]);
    cellReductions.push(`cell R${row + 1}C${col + 1} is reduced from {${Array.from(original).join(', ')}} to {${remaining.join(', ')}}`);
  }

  if (cellReductions.length > 0) {
    return {
      text: ` Specifically, this simplifies candidate lists: ${cellReductions.join(', ')}. This narrows the remaining possibilities, helping you discover subsequent solving steps.`
    };
  }

  return {
    text: ` Removing these candidates narrows the possibilities, helping you discover subsequent singles.`
  };
}


// Find a logical hint step for the user based on their current board and solution
export function getHint(currentGrid: Grid, solution: Grid): HintStep | null {
  // First, double check that the current grid doesn't violate rules
  if (!isBoardValid(currentGrid)) {
    // Find the first error cell to guide user
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (currentGrid[r][c] !== 0 && currentGrid[r][c] !== solution[r][c]) {
          return {
            row: r,
            col: c,
            value: solution[r][c],
            type: 'general',
            description: `Cell R${r + 1}C${c + 1} has an incorrect value. Clearing it will help you proceed.`,
            highlights: [{ row: r, col: c, type: 'target' }]
          };
        }
      }
    }
  }

  // Get active candidates
  const candidates = getCandidates(currentGrid);

  // 1. NAKED SINGLE CHECK
  // A cell has exactly 1 candidate remaining.
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (currentGrid[r][c] === 0 && candidates[r][c].size === 1) {
        const value = Array.from(candidates[r][c])[0];
        // Create scanning highlights (other cells in row, col, box that eliminate other options)
        const highlights: HintStep['highlights'] = [{ row: r, col: c, type: 'target' }];
        
        // Find cells in row, col, or box that contain digits 1..9 (excluding this cell's solution value)
        // to show how we ruled out everything else.
        for (let i = 0; i < 9; i++) {
          if (i !== c && currentGrid[r][i] !== 0) highlights.push({ row: r, col: i, type: 'source' });
          if (i !== r && currentGrid[i][c] !== 0) highlights.push({ row: i, col: c, type: 'source' });
        }
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let i = br; i < br + 3; i++) {
          for (let j = bc; j < bc + 3; j++) {
            if ((i !== r || j !== c) && currentGrid[i][j] !== 0) {
              if (!highlights.some(h => h.row === i && h.col === j)) {
                highlights.push({ row: i, col: j, type: 'source' });
              }
            }
          }
        }

        return {
          row: r,
          col: c,
          value,
          type: 'naked-single',
          description: `Cell R${r + 1}C${c + 1} has only one possible candidate remaining: ${value}. All other numbers are seen in its row, column, or 3x3 box.`,
          highlights
        };
      }
    }
  }

  // 2. HIDDEN SINGLE CHECK
  // For each unit (row, col, box) and each number (1-9), see if the number can only fit in a single cell.
  
  // Rows
  for (let r = 0; r < 9; r++) {
    for (let num = 1; num <= 9; num++) {
      let cellCol = -1;
      let count = 0;
      for (let c = 0; c < 9; c++) {
        if (currentGrid[r][c] === 0 && candidates[r][c].has(num)) {
          count++;
          cellCol = c;
        }
      }
      if (count === 1) {
        // Found a hidden single in row r at col cellCol
        const highlights: HintStep['highlights'] = [{ row: r, col: cellCol, type: 'target' }];
        // Source is other cells in the same row
        for (let c = 0; c < 9; c++) {
          if (c !== cellCol && currentGrid[r][c] === 0) {
            highlights.push({ row: r, col: c, type: 'source' });
          }
        }
        return {
          row: r,
          col: cellCol,
          value: num,
          type: 'hidden-single',
          description: `In row ${r + 1}, the number ${num} can only be placed in cell R${r + 1}C${cellCol + 1} because no other empty cell in this row has ${num} as a candidate.`,
          highlights
        };
      }
    }
  }

  // Columns
  for (let c = 0; c < 9; c++) {
    for (let num = 1; num <= 9; num++) {
      let cellRow = -1;
      let count = 0;
      for (let r = 0; r < 9; r++) {
        if (currentGrid[r][c] === 0 && candidates[r][c].has(num)) {
          count++;
          cellRow = r;
        }
      }
      if (count === 1) {
        const highlights: HintStep['highlights'] = [{ row: cellRow, col: c, type: 'target' }];
        for (let r = 0; r < 9; r++) {
          if (r !== cellRow && currentGrid[r][c] === 0) {
            highlights.push({ row: r, col: c, type: 'source' });
          }
        }
        return {
          row: cellRow,
          col: c,
          value: num,
          type: 'hidden-single',
          description: `In column ${c + 1}, the number ${num} can only be placed in cell R${cellRow + 1}C${c + 1} because no other empty cell in this column has ${num} as a candidate.`,
          highlights
        };
      }
    }
  }

  // 3x3 Boxes
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;

    for (let num = 1; num <= 9; num++) {
      let cellRow = -1;
      let cellCol = -1;
      let count = 0;
      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) {
          if (currentGrid[r][c] === 0 && candidates[r][c].has(num)) {
            count++;
            cellRow = r;
            cellCol = c;
          }
        }
      }
      if (count === 1) {
        const highlights: HintStep['highlights'] = [{ row: cellRow, col: cellCol, type: 'target' }];
        for (let r = br; r < br + 3; r++) {
          for (let c = bc; c < bc + 3; c++) {
            if ((r !== cellRow || c !== cellCol) && currentGrid[r][c] === 0) {
              highlights.push({ row: r, col: c, type: 'source' });
            }
          }
        }
        return {
          row: cellRow,
          col: cellCol,
          value: num,
          type: 'hidden-single',
          description: `In 3x3 box ${b + 1}, the number ${num} can only be placed in cell R${cellRow + 1}C${cellCol + 1} because no other cell in this box has ${num} as a candidate.`,
          highlights
        };
      }
    }
  }

  // 3. POINTING PAIRS CHECK
  // If in a box, a candidate only appears in one row (or one column), 
  // then we can remove it from that row (or column) outside of the box.
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;

    for (let num = 1; num <= 9; num++) {
      const rows = new Set<number>();
      const cols = new Set<number>();
      const cellsWithNum: [number, number][] = [];

      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) {
          if (currentGrid[r][c] === 0 && candidates[r][c].has(num)) {
            rows.add(r);
            cols.add(c);
            cellsWithNum.push([r, c]);
          }
        }
      }

      // Pointing Row
      if (rows.size === 1 && cellsWithNum.length >= 2) {
        const row = Array.from(rows)[0];
        // Check if this candidate can be removed from the row outside of this box
        const eliminations: HintStep['highlights'] = [];
        for (let c = 0; c < 9; c++) {
          // If outside the box
          if ((c < bc || c >= bc + 3) && currentGrid[row][c] === 0 && candidates[row][c].has(num)) {
            eliminations.push({ row, col: c, type: 'elimination', digit: num });
          }
        }
        if (eliminations.length > 0) {
          const highlights: HintStep['highlights'] = [
            ...cellsWithNum.map(([r, c]) => ({ row: r, col: c, type: 'source' as const })),
            ...eliminations
          ];

          const updatedCands = candidates.map(row => row.map(s => new Set(s)));
          for (const elim of eliminations) {
            updatedCands[elim.row][elim.col].delete(elim.digit!);
          }
          const result = explainConsequences(currentGrid, candidates, updatedCands, eliminations, highlights);
          let finalRow = -1;
          let finalCol = -1;
          let finalVal = num;
          let isEliminationOnly = true;
          if (result.revealedSingle) {
            finalRow = result.revealedSingle.row;
            finalCol = result.revealedSingle.col;
            finalVal = result.revealedSingle.value;
            highlights.push({ row: finalRow, col: finalCol, type: 'target' });
            isEliminationOnly = false;
          }

          return {
            row: finalRow,
            col: finalCol,
            value: finalVal,
            isEliminationOnly,
            type: 'pointing-pair',
            description: `In Box ${b + 1}, candidates for ${num} are restricted to Row ${row + 1} (cells ${formatCellsList(cellsWithNum)}). Since Box ${b + 1} must contain ${num}, one of these cells must contain it. Consequently, ${num} cannot go anywhere else in Row ${row + 1} outside Box ${b + 1}. We can safely eliminate candidate ${num} from those other cells.${result.text}`,
            highlights
          };
        }
      }

      // Pointing Column
      if (cols.size === 1 && cellsWithNum.length >= 2) {
        const col = Array.from(cols)[0];
        const eliminations: HintStep['highlights'] = [];
        for (let r = 0; r < 9; r++) {
          if ((r < br || r >= br + 3) && currentGrid[r][col] === 0 && candidates[r][col].has(num)) {
            eliminations.push({ row: r, col, type: 'elimination', digit: num });
          }
        }
        if (eliminations.length > 0) {
          const highlights: HintStep['highlights'] = [
            ...cellsWithNum.map(([r, c]) => ({ row: r, col: c, type: 'source' as const })),
            ...eliminations
          ];

          const updatedCands = candidates.map(row => row.map(s => new Set(s)));
          for (const elim of eliminations) {
            updatedCands[elim.row][elim.col].delete(elim.digit!);
          }
          const result = explainConsequences(currentGrid, candidates, updatedCands, eliminations, highlights);
          let finalRow = -1;
          let finalCol = -1;
          let finalVal = num;
          let isEliminationOnly = true;
          if (result.revealedSingle) {
            finalRow = result.revealedSingle.row;
            finalCol = result.revealedSingle.col;
            finalVal = result.revealedSingle.value;
            highlights.push({ row: finalRow, col: finalCol, type: 'target' });
            isEliminationOnly = false;
          }

          return {
            row: finalRow,
            col: finalCol,
            value: finalVal,
            isEliminationOnly,
            type: 'pointing-pair',
            description: `In Box ${b + 1}, candidates for ${num} are restricted to Column ${col + 1} (cells ${formatCellsList(cellsWithNum)}). Since Box ${b + 1} must contain ${num}, one of these cells must contain it. Consequently, ${num} cannot go anywhere else in Column ${col + 1} outside Box ${b + 1}. We can safely eliminate candidate ${num} from those other cells.${result.text}`,
            highlights
          };
        }
      }
    }
  }

  // 4. NAKED PAIRS CHECK
  // If a row/col/box has two cells with candidates size === 2 and they are identical.
  // We can remove those candidates from other cells.
  
  // Rows Check
  for (let r = 0; r < 9; r++) {
    const pairCells: { col: number; cands: Set<number> }[] = [];
    for (let c = 0; c < 9; c++) {
      if (currentGrid[r][c] === 0 && candidates[r][c].size === 2) {
        pairCells.push({ col: c, cands: candidates[r][c] });
      }
    }
    for (let i = 0; i < pairCells.length; i++) {
      for (let j = i + 1; j < pairCells.length; j++) {
        const c1 = pairCells[i].cands;
        const c2 = pairCells[j].cands;
        const arr1 = Array.from(c1);
        if (arr1.every(x => c2.has(x))) {
          // Found Naked Pair in Row r
          const eliminations: HintStep['highlights'] = [];
          for (let c = 0; c < 9; c++) {
            if (c !== pairCells[i].col && c !== pairCells[j].col && currentGrid[r][c] === 0) {
              for (const num of arr1) {
                if (candidates[r][c].has(num)) {
                  eliminations.push({ row: r, col: c, type: 'elimination', digit: num });
                }
              }
            }
          }
          if (eliminations.length > 0) {
            const highlights: HintStep['highlights'] = [
              { row: r, col: pairCells[i].col, type: 'source' },
              { row: r, col: pairCells[j].col, type: 'source' },
              ...eliminations
            ];

            const updatedCands = candidates.map(row => row.map(s => new Set(s)));
            for (const elim of eliminations) {
              updatedCands[elim.row][elim.col].delete(elim.digit!);
            }
            const result = explainConsequences(currentGrid, candidates, updatedCands, eliminations, highlights);
            let finalRow = -1;
            let finalCol = -1;
            let finalVal = -1;
            let isEliminationOnly = true;
            if (result.revealedSingle) {
              finalRow = result.revealedSingle.row;
              finalCol = result.revealedSingle.col;
              finalVal = result.revealedSingle.value;
              highlights.push({ row: finalRow, col: finalCol, type: 'target' });
              isEliminationOnly = false;
            }

            return {
              row: finalRow,
              col: finalCol,
              value: finalVal,
              isEliminationOnly,
              type: 'naked-pair',
              description: `Cells R${r + 1}C${pairCells[i].col + 1} and R${r + 1}C${pairCells[j].col + 1} form a Naked Pair in Row ${r + 1} with candidates {${arr1.join(', ')}}. Since these two cells must occupy ${arr1[0]} and ${arr1[1]} in some order, no other cells in Row ${r + 1} can contain them. We can safely eliminate candidate ${arr1[0]} and ${arr1[1]} from those other cells.${result.text}`,
              highlights
            };
          }
        }
      }
    }
  }

  // Columns Check
  for (let c = 0; c < 9; c++) {
    const pairCells: { row: number; cands: Set<number> }[] = [];
    for (let r = 0; r < 9; r++) {
      if (currentGrid[r][c] === 0 && candidates[r][c].size === 2) {
        pairCells.push({ row: r, cands: candidates[r][c] });
      }
    }
    for (let i = 0; i < pairCells.length; i++) {
      for (let j = i + 1; j < pairCells.length; j++) {
        const c1 = pairCells[i].cands;
        const c2 = pairCells[j].cands;
        const arr1 = Array.from(c1);
        if (arr1.every(x => c2.has(x))) {
          // Found Naked Pair in Column c
          const eliminations: HintStep['highlights'] = [];
          for (let r = 0; r < 9; r++) {
            if (r !== pairCells[i].row && r !== pairCells[j].row && currentGrid[r][c] === 0) {
              for (const num of arr1) {
                if (candidates[r][c].has(num)) {
                  eliminations.push({ row: r, col: c, type: 'elimination', digit: num });
                }
              }
            }
          }
          if (eliminations.length > 0) {
            const highlights: HintStep['highlights'] = [
              { row: pairCells[i].row, col: c, type: 'source' },
              { row: pairCells[j].row, col: c, type: 'source' },
              ...eliminations
            ];

            const updatedCands = candidates.map(row => row.map(s => new Set(s)));
            for (const elim of eliminations) {
              updatedCands[elim.row][elim.col].delete(elim.digit!);
            }
            const result = explainConsequences(currentGrid, candidates, updatedCands, eliminations, highlights);
            let finalRow = -1;
            let finalCol = -1;
            let finalVal = -1;
            let isEliminationOnly = true;
            if (result.revealedSingle) {
              finalRow = result.revealedSingle.row;
              finalCol = result.revealedSingle.col;
              finalVal = result.revealedSingle.value;
              highlights.push({ row: finalRow, col: finalCol, type: 'target' });
              isEliminationOnly = false;
            }

            return {
              row: finalRow,
              col: finalCol,
              value: finalVal,
              isEliminationOnly,
              type: 'naked-pair',
              description: `Cells R${pairCells[i].row + 1}C${c + 1} and R${pairCells[j].row + 1}C${c + 1} form a Naked Pair in Column ${c + 1} with candidates {${arr1.join(', ')}}. Since these two cells must occupy ${arr1[0]} and ${arr1[1]} in some order, no other cells in Column ${c + 1} can contain them. We can safely eliminate candidate ${arr1[0]} and ${arr1[1]} from those other cells.${result.text}`,
              highlights
            };
          }
        }
      }
    }
  }

  // 3x3 Boxes Check
  for (let b = 0; b < 9; b++) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const pairCells: { row: number; col: number; cands: Set<number> }[] = [];
    
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if (currentGrid[r][c] === 0 && candidates[r][c].size === 2) {
          pairCells.push({ row: r, col: c, cands: candidates[r][c] });
        }
      }
    }

    for (let i = 0; i < pairCells.length; i++) {
      for (let j = i + 1; j < pairCells.length; j++) {
        const c1 = pairCells[i].cands;
        const c2 = pairCells[j].cands;
        const arr1 = Array.from(c1);
        if (arr1.every(x => c2.has(x))) {
          // Found Naked Pair in Box b
          const eliminations: HintStep['highlights'] = [];
          for (let r = br; r < br + 3; r++) {
            for (let c = bc; c < bc + 3; c++) {
              if (
                (r !== pairCells[i].row || c !== pairCells[i].col) &&
                (r !== pairCells[j].row || c !== pairCells[j].col) &&
                currentGrid[r][c] === 0
              ) {
                for (const num of arr1) {
                  if (candidates[r][c].has(num)) {
                    eliminations.push({ row: r, col: c, type: 'elimination', digit: num });
                  }
                }
              }
            }
          }
          if (eliminations.length > 0) {
            const highlights: HintStep['highlights'] = [
              { row: pairCells[i].row, col: pairCells[i].col, type: 'source' },
              { row: pairCells[j].row, col: pairCells[j].col, type: 'source' },
              ...eliminations
            ];

            const updatedCands = candidates.map(row => row.map(s => new Set(s)));
            for (const elim of eliminations) {
              updatedCands[elim.row][elim.col].delete(elim.digit!);
            }
            const result = explainConsequences(currentGrid, candidates, updatedCands, eliminations, highlights);
            let finalRow = -1;
            let finalCol = -1;
            let finalVal = -1;
            let isEliminationOnly = true;
            if (result.revealedSingle) {
              finalRow = result.revealedSingle.row;
              finalCol = result.revealedSingle.col;
              finalVal = result.revealedSingle.value;
              highlights.push({ row: finalRow, col: finalCol, type: 'target' });
              isEliminationOnly = false;
            }

            return {
              row: finalRow,
              col: finalCol,
              value: finalVal,
              isEliminationOnly,
              type: 'naked-pair',
              description: `Cells R${pairCells[i].row + 1}C${pairCells[i].col + 1} and R${pairCells[j].row + 1}C${pairCells[j].col + 1} form a Naked Pair in Box ${b + 1} with candidates {${arr1.join(', ')}}. Since these two cells must occupy ${arr1[0]} and ${arr1[1]} in some order, no other cells in Box ${b + 1} can contain them. We can safely eliminate candidate ${arr1[0]} and ${arr1[1]} from those other cells.${result.text}`,
              highlights
            };
          }
        }
      }
    }
  }

  // 5. FALLBACK GENERAL HINT
  // Just find the first empty cell in reading order and give its solution value
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (currentGrid[r][c] === 0) {
        return {
          row: r,
          col: c,
          value: solution[r][c],
          type: 'general',
          description: `By logical deduction, cell R${r + 1}C${c + 1} must contain the value ${solution[r][c]}.`,
          highlights: [{ row: r, col: c, type: 'target' }]
        };
      }
    }
  }

  return null;
}
