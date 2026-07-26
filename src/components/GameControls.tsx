import React from 'react';
import type { HintStep } from '../utils/sudokuEngine';
import { 
  RotateCcw, 
  RotateCw, 
  Trash2, 
  Pencil, 
  Lightbulb, 
  Sparkles, 
  CheckCircle2 
} from 'lucide-react';

interface GameControlsProps {
  onNumberInput: (num: number) => void;
  onErase: () => void;
  isNotesMode: boolean;
  onToggleNotesMode: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onGetHint: () => void;
  onRevealCell: () => void;
  onAutoCandidate: () => void;
  onValidate: () => void;
  hintStep: HintStep | null;
  animatingHint: boolean;
  onExplainHint: () => void;
}

export const GameControls: React.FC<GameControlsProps> = ({
  onNumberInput,
  onErase,
  isNotesMode,
  onToggleNotesMode,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onGetHint,
  onRevealCell,
  onAutoCandidate,
  onValidate,
  hintStep,
  animatingHint,
  onExplainHint,
}) => {
  return (
    <div className="game-controls-container">
      {/* Undo, Redo, Erase, Pencil Row */}
      <div className="utility-bar">
        <button 
          className="util-btn" 
          onClick={onUndo} 
          disabled={!canUndo}
          title="Undo last move"
        >
          <RotateCcw size={18} />
          <span>Undo</span>
        </button>

        <button 
          className="util-btn" 
          onClick={onRedo} 
          disabled={!canRedo}
          title="Redo last move"
        >
          <RotateCw size={18} />
          <span>Redo</span>
        </button>

        <button 
          className="util-btn" 
          onClick={onErase}
          title="Clear cell"
        >
          <Trash2 size={18} />
          <span>Erase</span>
        </button>

        <button 
          className={`util-btn pencil-btn ${isNotesMode ? 'active' : ''}`} 
          onClick={onToggleNotesMode}
          title="Toggle Pencil Notes mode (Keyboard shortcut: N)"
        >
          <Pencil size={18} />
          <span>Notes {isNotesMode ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Number Pad (1-9) */}
      <div className="number-pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button 
            key={`pad-${num}`} 
            className="numpad-btn" 
            onClick={() => onNumberInput(num)}
          >
            {num}
          </button>
        ))}
      </div>

      {/* Solving Assistance Actions */}
      <div className="assistance-bar">
        <button className="assist-btn btn-hint" onClick={onGetHint}>
          <Lightbulb size={16} />
          <span>Hint</span>
        </button>

        <button className="assist-btn btn-reveal" onClick={onRevealCell} title="Reveal the correct number for the selected empty cell">
          <Sparkles size={16} />
          <span>Reveal Cell</span>
        </button>

        <button className="assist-btn btn-auto-cand" onClick={onAutoCandidate}>
          <Sparkles size={16} />
          <span>Auto Candidate</span>
        </button>

        <button className="assist-btn btn-validate" onClick={onValidate}>
          <CheckCircle2 size={16} />
          <span>Validate Board</span>
        </button>
      </div>

      <div className="explain-prompt-bar">
        <button 
          className={`explain-prompt-btn ${hintStep && !animatingHint ? 'active-highlight' : 'disabled'}`} 
          onClick={onExplainHint}
          disabled={!hintStep || animatingHint}
          title={hintStep ? (animatingHint ? "Hint explanation is playing" : "Animate the logic behind this hint") : "Get a hint first to enable explanations"}
        >
          <Sparkles size={16} className={hintStep && !animatingHint ? 'sparkle-icon' : ''} />
          <span>
            {animatingHint ? "Hint Explanation Active" : "Explain Hint (With Animation)"}
          </span>
        </button>
      </div>

      <style>{`
        .explain-prompt-bar {
          width: 100%;
          animation: slideUp 0.25s ease-out;
        }

        .explain-prompt-btn {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          font-weight: 700;
          font-size: 0.95rem;
          padding: 0.8rem;
          border-radius: var(--radius-sm);
          transition: all 0.2s;
          cursor: pointer;
        }

        .explain-prompt-btn.active-highlight {
          background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
          color: white;
          border: none;
          box-shadow: 0 4px 10px rgba(234, 88, 12, 0.25);
        }

        .explain-prompt-btn.active-highlight:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(234, 88, 12, 0.35);
          filter: brightness(1.1);
        }

        .explain-prompt-btn.disabled {
          background-color: var(--bg-tertiary);
          color: var(--text-secondary);
          border: 1px solid var(--glass-border);
          opacity: 0.45;
          cursor: not-allowed;
        }

        .sparkle-icon {
          animation: pulse 1.5s infinite;
        }

        .game-controls-container {
          width: 100%;
          max-width: 480px;
          margin: 1.25rem auto 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          padding: 0;
        }

        .utility-bar {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 0.5rem;
        }

        .util-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.25rem;
          background-color: var(--bg-tertiary);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          padding: 0.6rem 0.25rem;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          min-width: 0;
        }

        .util-btn:hover:not(:disabled) {
          background-color: var(--cell-bg-given);
          transform: translateY(-1px);
        }

        .util-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .pencil-btn.active {
          background-color: var(--color-accent);
          color: #ffffff;
          border-color: var(--color-accent);
        }

        .number-pad {
          display: grid;
          grid-template-columns: repeat(9, 1fr);
          gap: 0.3rem;
        }

        .numpad-btn {
          background-color: var(--bg-secondary);
          border: 1.5px solid var(--cell-border);
          border-radius: var(--radius-sm);
          color: var(--text-accent);
          font-size: 1.3rem;
          font-weight: 700;
          aspect-ratio: 1 / 1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: var(--shadow-sm);
          transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
          min-width: 0;
          padding: 0;
        }

        .numpad-btn:hover {
          background-color: var(--color-accent);
          color: #ffffff;
          border-color: var(--color-accent);
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }

        .numpad-btn:active {
          transform: translateY(0);
        }

        @media (hover: none) {
          .numpad-btn:hover {
            transform: none;
            background-color: var(--bg-secondary);
            color: var(--text-accent);
            border-color: var(--cell-border);
          }
          .numpad-btn:active {
            background-color: var(--color-accent);
            color: #ffffff;
            border-color: var(--color-accent);
          }
        }

        .assistance-bar {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0.5rem;
        }

        @media (min-width: 420px) {
          .assistance-bar {
            grid-template-columns: repeat(4, 1fr);
          }
        }

        .assist-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          padding: 0.75rem 0.5rem;
          border-radius: var(--radius-sm);
          font-weight: 600;
          font-size: 0.8rem;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.2s ease;
          box-shadow: var(--shadow-sm);
          min-width: 0;
          white-space: nowrap;
        }

        .btn-hint {
          background-color: var(--color-warning-light);
          color: var(--color-warning);
          border-color: rgba(245, 158, 11, 0.2);
        }
        .btn-hint:hover {
          background-color: var(--color-warning);
          color: #ffffff;
          transform: translateY(-1px);
        }

        .btn-reveal {
          background-color: var(--color-success-light);
          color: var(--color-success);
          border-color: rgba(16, 185, 129, 0.2);
        }
        .btn-reveal:hover {
          background-color: var(--color-success);
          color: #ffffff;
          transform: translateY(-1px);
        }

        .btn-auto-cand {
          background-color: var(--color-accent-light);
          color: var(--color-accent);
          border-color: rgba(59, 130, 246, 0.2);
        }
        .btn-auto-cand:hover {
          background-color: var(--color-accent);
          color: #ffffff;
          transform: translateY(-1px);
        }

        .btn-validate {
          background-color: var(--color-success-light);
          color: var(--color-success);
          border-color: rgba(16, 185, 129, 0.2);
        }
        .btn-validate:hover {
          background-color: var(--color-success);
          color: #ffffff;
          transform: translateY(-1px);
        }

        @media (max-width: 480px) {
          .assist-btn {
            font-size: 0.7rem;
            padding: 0.6rem 0.3rem;
            gap: 0.2rem;
          }
          .numpad-btn {
            font-size: 1.1rem;
            border-radius: 6px;
          }
          .util-btn {
            padding: 0.5rem 0.15rem;
            font-size: 0.65rem;
            gap: 0.15rem;
          }
          .utility-bar {
            gap: 0.35rem;
          }
          .number-pad {
            gap: 0.25rem;
          }
        }
      `}</style>
    </div>
  );
};
