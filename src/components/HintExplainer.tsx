import React from 'react';
import type { HintStep } from '../utils/sudokuEngine';
import { Play, Sparkles } from 'lucide-react';

interface HintExplainerProps {
  hintStep: HintStep | null;
  onAnimate: () => void;
  onApplyHint: () => void;
  isApplying: boolean;
}

export const HintExplainer: React.FC<HintExplainerProps> = ({
  hintStep,
  onAnimate,
  onApplyHint,
  isApplying,
}) => {
  if (!hintStep) return null;

  // Map hint type to human readable tag
  const getTypeBadge = (type: HintStep['type']) => {
    switch (type) {
      case 'naked-single':
        return { text: 'Naked Single', class: 'badge-easy' };
      case 'hidden-single':
        return { text: 'Hidden Single', class: 'badge-medium' };
      case 'pointing-pair':
        return { text: 'Pointing Pair / Triple', class: 'badge-hard' };
      case 'naked-pair':
        return { text: 'Naked Pair', class: 'badge-hard' };
      default:
        return { text: 'Deduction', class: 'badge-general' };
    }
  };

  const badge = getTypeBadge(hintStep.type);

  return (
    <div className="hint-explainer glass-card">
      <div className="hint-header">
        <span className={`hint-badge ${badge.class}`}>{badge.text}</span>
        <span className="hint-location">
          {hintStep.isEliminationOnly ? 'Multiple Cells' : `Cell R${hintStep.row + 1}C${hintStep.col + 1}`}
        </span>
      </div>

      <p className="hint-desc">{hintStep.description}</p>

      <div className="hint-actions">
        <button className="btn btn-secondary btn-sm" onClick={onAnimate}>
          <Play size={14} />
          <span>Play Animation</span>
        </button>

        <button 
          className="btn btn-primary btn-sm" 
          onClick={onApplyHint}
          disabled={isApplying}
        >
          <Sparkles size={14} />
          <span>{hintStep.isEliminationOnly ? 'Apply Eliminations' : 'Reveal Number'}</span>
        </button>
      </div>

      <style>{`
        .hint-explainer {
          width: 100%;
          max-width: 480px;
          margin: 1rem auto 0 auto;
          border-left: 4px solid var(--color-warning);
          animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes slideUp {
          from { transform: translateY(10px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .hint-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.5rem;
        }

        .hint-badge {
          font-size: 0.75rem;
          font-weight: 700;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .badge-easy {
          background-color: var(--color-success-light);
          color: var(--color-success);
        }

        .badge-medium {
          background-color: var(--color-accent-light);
          color: var(--color-accent);
        }

        .badge-hard {
          background-color: var(--color-error-light);
          color: var(--color-error);
        }

        .badge-general {
          background-color: var(--bg-tertiary);
          color: var(--text-secondary);
        }

        .hint-location {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
        }

        .hint-desc {
          font-size: 0.9rem;
          color: var(--text-primary);
          line-height: 1.4;
          margin-bottom: 1rem;
        }

        .hint-actions {
          display: flex;
          gap: 0.5rem;
        }

        .btn-sm {
          padding: 0.5rem 0.75rem;
          font-size: 0.8rem;
        }
      `}</style>
    </div>
  );
};
