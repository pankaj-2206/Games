import React, { useState, useRef, useEffect } from 'react';
import { scanSudokuCanvas } from '../utils/ocrEngine';
import type { ScanProgress } from '../utils/ocrEngine';
import { solve, isBoardValid } from '../utils/sudokuEngine';
import type { Grid } from '../utils/sudokuEngine';
import { 
  Upload, 
  Check, 
  AlertCircle, 
  Play, 
  Sparkles, 
  Image as ImageIcon,
  Edit3
} from 'lucide-react';

interface GameCreatorProps {
  onStartGame: (puzzle: Grid, solution: Grid, difficulty: 'easy' | 'medium' | 'hard' | 'custom') => void;
}

type Mode = 'generate' | 'manual' | 'image';

export const GameCreator: React.FC<GameCreatorProps> = ({ onStartGame }) => {
  const [activeMode, setActiveMode] = useState<Mode>('manual');
  
  // Custom manual/image puzzle state
  const [draftGrid, setDraftGrid] = useState<Grid>(
    Array(9).fill(null).map(() => Array(9).fill(0))
  );
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  
  // Image scan state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState<ScanProgress>({
    status: 'idle',
    progress: 0,
    message: ''
  });
  
  // Alignment Cropper bounds (percentages 0-100)
  const [cropBox, setCropBox] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Validation output
  const [validationResult, setValidationResult] = useState<{
    status: 'unchecked' | 'valid' | 'invalid' | 'multiple_solutions' | 'unsolvable';
    message: string;
    solution: Grid | null;
  }>({
    status: 'unchecked',
    message: 'Grid not verified yet.',
    solution: null
  });

  // Re-run validation whenever draft grid changes
  useEffect(() => {
    setValidationResult({
      status: 'unchecked',
      message: 'Grid changed. Click "Validate & Solve" to check.',
      solution: null
    });
  }, [draftGrid]);

  const handleCellClick = (r: number, c: number) => {
    setSelectedCell([r, c]);
  };

  const handleNumberInput = (num: number) => {
    if (!selectedCell) return;
    const [r, c] = selectedCell;
    const newGrid = draftGrid.map(row => [...row]);
    newGrid[r][c] = num;
    setDraftGrid(newGrid);
  };

  const handleCellClear = () => {
    if (!selectedCell) return;
    const [r, c] = selectedCell;
    const newGrid = draftGrid.map(row => [...row]);
    newGrid[r][c] = 0;
    setDraftGrid(newGrid);
  };

  // Keyboard navigation for manual input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedCell) return;
      const [r, c] = selectedCell;

      if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        handleCellClear();
      } else if (e.key === 'ArrowUp' && r > 0) {
        setSelectedCell([r - 1, c]);
      } else if (e.key === 'ArrowDown' && r < 8) {
        setSelectedCell([r + 1, c]);
      } else if (e.key === 'ArrowLeft' && c > 0) {
        setSelectedCell([r, c - 1]);
      } else if (e.key === 'ArrowRight' && c < 8) {
        setSelectedCell([r, c + 1]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCell, draftGrid]);

  // Image Upload handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageSrc(event.target.result as string);
          setScanProgress({ status: 'idle', progress: 0, message: '' });
          setCropBox({ top: 0, bottom: 0, left: 0, right: 0 });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Clipboard Paste handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (activeMode !== 'image' || imageSrc) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
              if (event.target?.result) {
                setImageSrc(event.target.result as string);
                setScanProgress({ status: 'idle', progress: 0, message: '' });
                setCropBox({ top: 0, bottom: 0, left: 0, right: 0 });
              }
            };
            reader.readAsDataURL(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [activeMode, imageSrc]);

  // Run the OCR Engine on the cropped segment
  const handleScanImage = async () => {
    if (!imageRef.current || !imageSrc) return;

    try {
      const img = imageRef.current;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Natural dimensions of the image
      const natW = img.naturalWidth;
      const natH = img.naturalHeight;

      // Crop calculations based on offsets
      const cropX = (cropBox.left / 100) * natW;
      const cropY = (cropBox.top / 100) * natH;
      const cropW = (1 - (cropBox.left + cropBox.right) / 100) * natW;
      const cropH = (1 - (cropBox.top + cropBox.bottom) / 100) * natH;

      // Output size for OCR (keep high resolution for accuracy)
      canvas.width = 450;
      canvas.height = 450;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 450, 450);
      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, 450, 450);

      // Run scanner
      const grid = await scanSudokuCanvas(canvas, (prog) => {
        setScanProgress(prog);
      });

      setDraftGrid(grid);
      setActiveMode('manual'); // Return to manual edit grid to allow tweaks
    } catch (err: any) {
      console.error(err);
      setScanProgress({
        status: 'error',
        progress: 100,
        message: 'Scan failed. Please adjust crop or upload a clearer photo.'
      });
    }
  };

  // Run Backtracking solver validation
  const handleValidateGrid = () => {
    // 1. Basic rule validation (no immediate duplicates)
    if (!isBoardValid(draftGrid)) {
      setValidationResult({
        status: 'invalid',
        message: 'Invalid Board: There are duplicate numbers in the same row, column, or 3x3 block.',
        solution: null
      });
      return;
    }

    // Check count of clues (minimum 17 clues required for unique Sudoku solutions)
    let cluesCount = 0;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (draftGrid[r][c] !== 0) cluesCount++;
      }
    }

    if (cluesCount === 0) {
      setValidationResult({
        status: 'unsolvable',
        message: 'The board is completely empty! Add some clues to start.',
        solution: null
      });
      return;
    }

    // 2. Solve board to determine uniqueness
    const result = solve(draftGrid);

    if (!result.solvable) {
      setValidationResult({
        status: 'unsolvable',
        message: 'Unsolvable Board: No mathematical solution exists for this configuration.',
        solution: null
      });
    } else if (!result.unique) {
      setValidationResult({
        status: 'multiple_solutions',
        message: 'Multiple Solutions Exist: The puzzle has more than one valid solution. Add a few more starting numbers to make it unique!',
        solution: result.solution
      });
    } else {
      setValidationResult({
        status: 'valid',
        message: 'Board Validated! Exactly one unique solution exists.',
        solution: result.solution
      });
    }
  };

  const handleLaunchGame = () => {
    if (validationResult.status === 'valid' && validationResult.solution) {
      onStartGame(draftGrid, validationResult.solution, 'custom');
    }
  };

  const handleClearDraft = () => {
    if (window.confirm('Reset the board to blank?')) {
      setDraftGrid(Array(9).fill(null).map(() => Array(9).fill(0)));
    }
  };

  return (
    <div className="creator-container glass-card">
      <h2>Custom Puzzle Builder</h2>

      {/* Mode Switches */}
      <div className="creator-tabs">
        <button 
          className={`creator-tab ${activeMode === 'manual' ? 'active' : ''}`}
          onClick={() => setActiveMode('manual')}
        >
          <Edit3 size={16} />
          <span>Manual Input</span>
        </button>

        <button 
          className={`creator-tab ${activeMode === 'image' ? 'active' : ''}`}
          onClick={() => setActiveMode('image')}
        >
          <ImageIcon size={16} />
          <span>Scan Photo (OCR)</span>
        </button>
      </div>

      {/* Manual Input Grid Editor */}
      {activeMode === 'manual' && (
        <div className="manual-creator-layout">
          <div className="creator-grid-side">
            <div className="creator-grid">
              {draftGrid.map((row, r) => (
                <div key={`cr-row-${r}`} className="cr-row">
                  {row.map((val, c) => {
                    const isSelected = selectedCell && selectedCell[0] === r && selectedCell[1] === c;
                    let classes = 'cr-cell ';
                    if (isSelected) classes += 'selected ';
                    if (r === 2 || r === 5) classes += 'border-bottom-thick ';
                    if (c === 2 || c === 5) classes += 'border-right-thick ';
                    
                    return (
                      <div 
                        key={`cr-cell-${r}-${c}`} 
                        className={classes}
                        onClick={() => handleCellClick(r, c)}
                      >
                        {val !== 0 ? val : ''}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            
            {/* Pad buttons */}
            <div className="creator-pad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button 
                  key={`cr-pad-${num}`} 
                  className="cr-pad-btn"
                  onClick={() => handleNumberInput(num)}
                >
                  {num}
                </button>
              ))}
            </div>
            <button className="creator-clear-btn" onClick={handleCellClear}>Clear Cell</button>
          </div>

          <div className="creator-controls-side">
            <div className="instructions-card">
              <h3>Starting Clues Editor</h3>
              <p>Click cells and use the keypad (or keyboard numbers) to set up your Sudoku. To check if the puzzle has exactly one valid solution, click the validate button.</p>
            </div>

            {/* Validation Banner */}
            <div className={`validation-banner ${validationResult.status}`}>
              <div className="banner-icon-row">
                {validationResult.status === 'valid' && <Check size={20} />}
                {validationResult.status !== 'valid' && validationResult.status !== 'unchecked' && <AlertCircle size={20} />}
                <h4>
                  {validationResult.status === 'unchecked' && 'Verification Status'}
                  {validationResult.status === 'valid' && 'Puzzle Ready!'}
                  {validationResult.status === 'invalid' && 'Immediate Rule Conflict'}
                  {validationResult.status === 'unsolvable' && 'Unsolvable'}
                  {validationResult.status === 'multiple_solutions' && 'Ambiguous Puzzle'}
                </h4>
              </div>
              <p className="banner-message">{validationResult.message}</p>
            </div>

            <div className="action-row">
              <button className="btn btn-secondary" onClick={handleClearDraft}>
                Reset Grid
              </button>

              <button className="btn btn-secondary" onClick={handleValidateGrid}>
                Validate & Solve
              </button>

              <button 
                className="btn btn-primary"
                onClick={handleLaunchGame}
                disabled={validationResult.status !== 'valid'}
              >
                <Play size={16} />
                <span>Play Puzzle</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Scanning Board Interface */}
      {activeMode === 'image' && (
        <div className="image-scan-layout">
          {!imageSrc ? (
            <div className="upload-dropzone" onClick={() => fileInputRef.current?.click()}>
              <Upload size={48} className="icon-upload" style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
              <h3>Upload or Paste Sudoku Image</h3>
              <p>Supports print/newspaper photos, clipboard pastes (Ctrl+V), screenshots, and online games (PNG, JPG).</p>
              <button className="btn btn-primary btn-sm">Select File</button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                style={{ display: 'none' }} 
              />
            </div>
          ) : (
            <div className="cropper-container">
              <div className="cropper-header">
                <h3>Align Bounding Grid</h3>
                <p>Drag the sliders below so the red grid aligns perfectly with the Sudoku box borders in your photo.</p>
              </div>

              <div className="image-viewport-wrapper">
                <img 
                  ref={imageRef} 
                  src={imageSrc} 
                  alt="Sudoku board to scan" 
                  className="source-image" 
                />
                {/* 9x9 crop grid overlay */}
                <div 
                  className="cropper-overlay"
                  style={{
                    top: `${cropBox.top}%`,
                    bottom: `${cropBox.bottom}%`,
                    left: `${cropBox.left}%`,
                    right: `${cropBox.right}%`
                  }}
                >
                  <div className="crop-grid-lines">
                    {Array(8).fill(null).map((_, i) => (
                      <div key={`h-line-${i}`} className="crop-h-line" style={{ top: `${(i + 1) * 11.11}%` }}></div>
                    ))}
                    {Array(8).fill(null).map((_, i) => (
                      <div key={`v-line-${i}`} className="crop-v-line" style={{ left: `${(i + 1) * 11.11}%` }}></div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Slider boundary controls */}
              <div className="cropper-sliders glass-card">
                <div className="slider-row">
                  <span className="slider-label">Top Border</span>
                  <input 
                    type="range" min="0" max="45" value={cropBox.top} 
                    onChange={(e) => setCropBox({ ...cropBox, top: parseInt(e.target.value, 10) })} 
                  />
                </div>
                <div className="slider-row">
                  <span className="slider-label">Bottom Border</span>
                  <input 
                    type="range" min="0" max="45" value={cropBox.bottom} 
                    onChange={(e) => setCropBox({ ...cropBox, bottom: parseInt(e.target.value, 10) })} 
                  />
                </div>
                <div className="slider-row">
                  <span className="slider-label">Left Border</span>
                  <input 
                    type="range" min="0" max="45" value={cropBox.left} 
                    onChange={(e) => setCropBox({ ...cropBox, left: parseInt(e.target.value, 10) })} 
                  />
                </div>
                <div className="slider-row">
                  <span className="slider-label">Right Border</span>
                  <input 
                    type="range" min="0" max="45" value={cropBox.right} 
                    onChange={(e) => setCropBox({ ...cropBox, right: parseInt(e.target.value, 10) })} 
                  />
                </div>
              </div>

              {/* Progress and actions */}
              <div className="scan-actions">
                {scanProgress.status !== 'idle' && (
                  <div className="progress-container glass-card">
                    <span className="progress-msg">{scanProgress.message}</span>
                    <div className="progress-track">
                      <div className="progress-bar-fill" style={{ width: `${scanProgress.progress}%` }}></div>
                    </div>
                  </div>
                )}

                <div className="btn-row">
                  <button className="btn btn-secondary" onClick={() => setImageSrc(null)}>
                    Upload Different Photo
                  </button>

                  <button 
                    className="btn btn-primary" 
                    onClick={handleScanImage}
                    disabled={scanProgress.status === 'scanning' || scanProgress.status === 'initializing'}
                  >
                    <Sparkles size={16} />
                    <span>Run Scanner OCR</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        .creator-container {
          width: 100%;
          max-width: 800px;
          margin: 0 auto;
        }

        .creator-tabs {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
          border-bottom: 1px solid var(--glass-border);
          padding-bottom: 0.5rem;
        }

        .creator-tab {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: transparent;
          border: none;
          border-bottom: 3px solid transparent;
          padding: 0.5rem 1rem;
          color: var(--text-secondary);
          font-weight: 600;
          cursor: pointer;
          font-size: 0.95rem;
          transition: all 0.15s ease;
        }
        .creator-tab.active {
          color: var(--color-accent);
          border-bottom-color: var(--color-accent);
        }

        /* Manual Input Layout */
        .manual-creator-layout {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 2rem;
        }

        .creator-grid-side {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          align-items: center;
        }

        .creator-grid {
          display: flex;
          flex-direction: column;
          border: 3px solid var(--board-border);
          border-radius: 8px;
          overflow: hidden;
          background-color: var(--board-border);
          width: 100%;
          max-width: 380px;
          aspect-ratio: 1 / 1;
        }

        .cr-row {
          display: flex;
          flex: 1;
        }

        .cr-cell {
          flex: 1;
          background-color: var(--cell-bg-empty);
          border: 0.5px solid var(--cell-border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--text-primary);
          cursor: pointer;
          user-select: none;
          aspect-ratio: 1 / 1;
          transition: background-color 0.1s;
        }
        .cr-cell.selected {
          background-color: var(--cell-bg-selected);
          box-shadow: inset 0 0 0 2px var(--color-accent);
        }

        .creator-pad {
          display: grid;
          grid-template-columns: repeat(9, 1fr);
          gap: 0.4rem;
          width: 100%;
          max-width: 380px;
          margin-bottom: 0.5rem;
        }

        .cr-pad-btn {
          background-color: var(--bg-secondary);
          border: 1.5px solid var(--cell-border);
          border-radius: var(--radius-sm);
          color: var(--text-accent);
          font-size: 1.4rem;
          font-weight: 700;
          aspect-ratio: 1 / 1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: var(--shadow-sm);
          transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .cr-pad-btn:hover {
          background-color: var(--color-accent);
          color: #ffffff;
          border-color: var(--color-accent);
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }
        .cr-pad-btn:active {
          transform: translateY(0);
        }

        .creator-clear-btn {
          width: 100%;
          max-width: 380px;
          padding: 0.6rem 0;
          background-color: var(--color-error-light);
          color: var(--color-error);
          border: 1.5px solid rgba(239, 68, 68, 0.2);
          border-radius: var(--radius-sm);
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .creator-clear-btn:hover {
          background-color: var(--color-error);
          color: white;
          border-color: var(--color-error);
          transform: translateY(-1px);
        }

        .creator-controls-side {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
          justify-content: space-between;
        }

        .instructions-card {
          background-color: var(--bg-tertiary);
          border: 1px solid var(--glass-border);
          padding: 1rem;
          border-radius: var(--radius-sm);
        }
        .instructions-card h3 { margin-bottom: 0.4rem; }
        .instructions-card p { font-size: 0.85rem; color: var(--text-secondary); line-height: 1.45; }

        .validation-banner {
          padding: 1rem;
          border-radius: var(--radius-sm);
          border: 1px solid transparent;
        }
        .validation-banner.unchecked {
          background-color: var(--bg-tertiary);
          border-color: var(--glass-border);
          color: var(--text-secondary);
        }
        .validation-banner.valid {
          background-color: var(--color-success-light);
          border-color: rgba(16, 185, 129, 0.2);
          color: var(--color-success);
        }
        .validation-banner.invalid, .validation-banner.unsolvable {
          background-color: var(--color-error-light);
          border-color: rgba(239, 68, 68, 0.2);
          color: var(--color-error);
        }
        .validation-banner.multiple_solutions {
          background-color: var(--color-warning-light);
          border-color: rgba(245, 158, 11, 0.2);
          color: var(--color-warning);
        }

        .banner-icon-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.25rem;
        }
        .banner-message {
          font-size: 0.8rem;
          line-height: 1.4;
          font-weight: 500;
        }

        .action-row {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        /* Image Scan Layout */
        .image-scan-layout {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.5rem;
        }

        .upload-dropzone {
          border: 3px dashed var(--cell-border);
          border-radius: var(--radius-md);
          padding: 3rem 1.5rem;
          text-align: center;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
          width: 100%;
          max-width: 480px;
          transition: all 0.2s ease;
        }
        .upload-dropzone:hover {
          border-color: var(--color-accent);
          background-color: var(--color-accent-light);
        }

        .icon-upload {
          color: var(--text-secondary);
        }

        .cropper-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.25rem;
          width: 100%;
          max-width: 500px;
        }

        .cropper-header {
          text-align: center;
        }
        .cropper-header p { font-size: 0.85rem; color: var(--text-secondary); }

        .image-viewport-wrapper {
          position: relative;
          max-width: 100%;
          border: 2px solid var(--board-border);
          border-radius: var(--radius-sm);
          overflow: hidden;
          background-color: #000;
        }

        .source-image {
          display: block;
          max-width: 100%;
          height: auto;
          opacity: 0.7;
        }

        .cropper-overlay {
          position: absolute;
          border: 3px solid var(--color-error);
          box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5); /* darkened mask outside crop area */
          pointer-events: none;
        }

        .crop-grid-lines {
          position: relative;
          width: 100%;
          height: 100%;
        }

        .crop-h-line, .crop-v-line {
          position: absolute;
          background-color: rgba(239, 68, 68, 0.4);
        }
        .crop-h-line { width: 100%; height: 1px; }
        .crop-v-line { height: 100%; width: 1px; }

        .cropper-sliders {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .slider-row {
          display: grid;
          grid-template-columns: 100px 1fr;
          align-items: center;
          gap: 1rem;
        }
        .slider-label {
          font-size: 0.85rem;
          font-weight: 600;
        }

        .scan-actions {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .btn-row {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
        }

        .progress-container {
          padding: 0.75rem 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .progress-msg {
          font-size: 0.8rem;
          font-weight: 600;
        }
        .progress-track {
          height: 6px;
          border-radius: 3px;
          background-color: var(--bg-tertiary);
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          background-color: var(--color-success);
          transition: width 0.2s ease;
        }

        @media (max-width: 768px) {
          .manual-creator-layout {
            grid-template-columns: 1fr;
            gap: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};
