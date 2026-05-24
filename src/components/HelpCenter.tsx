import React, { useState } from 'react';
import { BookOpen, GraduationCap, X } from 'lucide-react';

interface HelpCenterProps {
  onClose: () => void;
}

type TabType = 'easy' | 'medium' | 'hard';

export const HelpCenter: React.FC<HelpCenterProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('easy');

  return (
    <div className="help-center-modal-overlay">
      <div className="help-center-modal glass-card">
        <div className="modal-header">
          <div className="header-title">
            <BookOpen size={24} className="icon-accent" />
            <h2>Sudoku Masterclass</h2>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Tab Headers */}
        <div className="tab-headers">
          <button 
            className={`tab-btn ${activeTab === 'easy' ? 'active' : ''}`}
            onClick={() => setActiveTab('easy')}
          >
            <GraduationCap size={16} />
            <span>Easy Rules</span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'medium' ? 'active' : ''}`}
            onClick={() => setActiveTab('medium')}
          >
            <GraduationCap size={16} />
            <span>Medium Rules</span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'hard' ? 'active' : ''}`}
            onClick={() => setActiveTab('hard')}
          >
            <GraduationCap size={16} />
            <span>Hard Rules</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="modal-body">
          {activeTab === 'easy' && (
            <div className="rules-section">
              <div className="rule-card">
                <h3>1. The Core Golden Rules</h3>
                <p>Every Sudoku grid contains a 9x9 layout subdivided into nine 3x3 smaller boxes. To solve it, fill the grid so that:</p>
                <ul>
                  <li>Each row must contain numbers 1 to 9 with no repeats.</li>
                  <li>Each column must contain numbers 1 to 9 with no repeats.</li>
                  <li>Each 3x3 box must contain numbers 1 to 9 with no repeats.</li>
                </ul>
              </div>

              <div className="rule-card">
                <h3>2. Naked Single (Sole Candidate)</h3>
                <p>This occurs when a cell has only one possible candidate remaining. By scanning its row, column, and box, all other numbers 1-9 are already present, leaving only one possible digit choice.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-mini-grid">
                    <div className="mini-cell given">1</div>
                    <div className="mini-cell given">2</div>
                    <div className="mini-cell given">3</div>
                    <div className="mini-cell given">4</div>
                    <div className="mini-cell highlight-target" title="Naked Single: 9 is the only remaining number!">
                      <span className="single-candidate">9</span>
                    </div>
                    <div className="mini-cell given">6</div>
                    <div className="mini-cell given">7</div>
                    <div className="mini-cell given">5</div>
                    <div className="mini-cell given">8</div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing Naked Single (Digit 9):</strong> The center cell has candidates ruled out by numbers <strong>1, 2, 3, 4, 5, 6, 7, 8</strong> already present in the box (or surrounding row/col), leaving <strong>9</strong> as the sole remaining option.
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'medium' && (
            <div className="rules-section">
              <div className="rule-card">
                <h3>1. Hidden Single</h3>
                <p>Sometimes a cell has multiple candidates, but a particular number can only fit in <strong>one single cell</strong> within a row, column, or 3x3 block. Scan each number individually to see if it is blocked from all other cells in the unit.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-mini-grid">
                    <div className="mini-cell given">1</div>
                    <div className="mini-cell given">2</div>
                    <div className="mini-cell given">3</div>
                    <div className="mini-cell given">4</div>
                    <div className="mini-cell notes-cell">
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">8</div><div className="note-num">9</div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">6</div>
                    <div className="mini-cell given">7</div>
                    <div className="mini-cell notes-cell">
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">8</div><div className="note-num">9</div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell highlight-target notes-cell" title="Hidden Single cell: only cell with candidate 5!">
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num">9</div><div className="note-num"></div>
                    </div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing Hidden Single (Digit 5):</strong> Although the bottom-right cell has candidates <strong>{"{5, 9}"}</strong>, the number <strong>5</strong> is not a candidate anywhere else in this 3x3 box. Thus, <strong>5</strong> is "hidden" here and must be the solution for this cell.
                  </div>
                </div>
              </div>

              <div className="rule-card">
                <h3>2. Pointing Pairs / Triples</h3>
                <p>If candidates for a number inside a 3x3 box are restricted to a single row or column, then that number <strong>must</strong> go in one of those cells. Consequently, you can eliminate that number as a candidate from any other cell in that same row or column outside the box.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-double-grid">
                    {/* Box 1 (Left) */}
                    <div className="mini-box">
                      <div className="mini-cell given">1</div>
                      <div className="mini-cell given">2</div>
                      <div className="mini-cell given">3</div>
                      
                      <div className="mini-cell highlight-source notes-cell" title="5 is restricted to row 2 in Box 1">
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">8</div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell highlight-source notes-cell" title="5 is restricted to row 2 in Box 1">
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">8</div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell given">4</div>
                      
                      <div className="mini-cell given">6</div>
                      <div className="mini-cell given">7</div>
                      <div className="mini-cell given">9</div>
                    </div>
                    {/* Box 2 (Right) */}
                    <div className="mini-box border-left-double">
                      <div className="mini-cell given">4</div>
                      <div className="mini-cell given">5</div>
                      <div className="mini-cell given">6</div>
                      
                      <div className="mini-cell highlight-elimination notes-cell" title="5 is eliminated because of pointing pair on Row 2">
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num crossed-out">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">9</div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell given">2</div>
                      <div className="mini-cell given">3</div>
                      
                      <div className="mini-cell given">1</div>
                      <div className="mini-cell given">7</div>
                      <div className="mini-cell given">8</div>
                    </div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing Pointing Pair (Digit 5):</strong> In Box 1 (left), candidate <strong>5</strong> can only go in Row 2. Because one of those two cells must contain 5, we can safely eliminate <strong>5</strong> as a candidate from Row 2 outside Box 1, such as the cell in Row 2 of Box 2 (right), leaving it as a solved <strong>9</strong>!
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hard' && (
            <div className="rules-section">
              <div className="rule-card">
                <h3>1. Naked Pairs</h3>
                <p>When two cells in a single unit (row, column, or box) contain exactly the same two candidates (and no others), those two numbers must occupy those two cells. Therefore, you can eliminate both numbers as candidates from all other cells in that unit.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-row-grid">
                    <div className="mini-cell highlight-source notes-cell" title="Naked Pair cell 1">
                      <div className="note-num"></div><div className="note-num active-candidate">2</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">7</div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">3</div>
                    <div className="mini-cell highlight-elimination notes-cell" title="2 and 7 eliminated">
                      <div className="note-num"></div><div className="note-num crossed-out">2</div><div className="note-num"></div>
                      <div className="note-num">4</div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num crossed-out">7</div><div className="note-num">8</div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">5</div>
                    <div className="mini-cell highlight-source notes-cell" title="Naked Pair cell 2">
                      <div className="note-num"></div><div className="note-num active-candidate">2</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">7</div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">6</div>
                    <div className="mini-cell highlight-elimination notes-cell" title="2 and 7 eliminated">
                      <div className="note-num"></div><div className="note-num crossed-out">2</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num crossed-out">7</div><div className="note-num">8</div><div className="note-num">9</div>
                    </div>
                    <div className="mini-cell given">1</div>
                    <div className="mini-cell highlight-elimination notes-cell" title="2 eliminated">
                      <div className="note-num"></div><div className="note-num crossed-out">2</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num">9</div><div className="note-num"></div>
                    </div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing Naked Pair (Digits 2 and 7):</strong> Cells 1 and 5 in this row contain only candidates <strong>{"{2, 7}"}</strong>. Since one cell must contain 2 and the other must contain 7, no other cell in this row can contain 2 or 7. We can eliminate them from cells 3, 7, and 9. Cell 9 is now reduced to a solvable <strong>9</strong>!
                  </div>
                </div>
              </div>

              <div className="rule-card">
                <h3>2. Box-Line Reduction (Claiming)</h3>
                <p>This is the reverse of Pointing Pairs. If a candidate number in a row or column is restricted to a single 3x3 box, then that number must go in that box. You can eliminate that candidate from all other cells in that 3x3 box.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-double-grid">
                    {/* Box 1 (Left) */}
                    <div className="mini-box">
                      <div className="mini-cell highlight-source notes-cell" title="5 is in Row 1 inside Box 1">
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">8</div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell highlight-source notes-cell" title="5 is in Row 1 inside Box 1">
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">8</div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell given">3</div>
                      
                      <div className="mini-cell highlight-elimination notes-cell" title="5 is eliminated because Row 1 claims 5 inside Box 1">
                        <div className="note-num"></div><div className="note-num crossed-out">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">9</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell given">2</div>
                      <div className="mini-cell given">4</div>
                      
                      <div className="mini-cell given">1</div>
                      <div className="mini-cell highlight-elimination notes-cell" title="5 is eliminated because Row 1 claims 5 inside Box 1">
                        <div className="note-num"></div><div className="note-num crossed-out">5</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num">7</div><div className="note-num"></div>
                        <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      </div>
                      <div className="mini-cell given">6</div>
                    </div>
                    {/* Box 2 (Right) */}
                    <div className="mini-box border-left-double">
                      <div className="mini-cell given">7</div>
                      <div className="mini-cell given">6</div>
                      <div className="mini-cell given">1</div>
                      
                      <div className="mini-cell given">4</div>
                      <div className="mini-cell given">8</div>
                      <div className="mini-cell given">2</div>
                      
                      <div className="mini-cell given">9</div>
                      <div className="mini-cell given">3</div>
                      <div className="mini-cell given">7</div>
                    </div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing Box-Line Reduction (Digit 5):</strong> In Row 1, the candidate <strong>5</strong> is restricted to Box 1 (no other box in Row 1 has a candidate 5). Therefore, <strong>5</strong> must go in Row 1 of Box 1. This means no other cell in Box 1 can contain 5, allowing us to eliminate <strong>5</strong> from Row 2 Col 1 and Row 3 Col 2!
                  </div>
                </div>
              </div>

              <div className="rule-card">
                <h3>3. Advanced X-Wing & Swordfish</h3>
                <p>Looking at parallel lines (rows or columns). If a number is restricted to exactly two cells in two different rows, and those cells align vertically in the same columns, they form a rectangle. You can eliminate that number from other cells in those columns.</p>
                
                <div className="solving-guide-visual-container">
                  <div className="solving-guide-row-grid" style={{ gridTemplateColumns: 'repeat(4, 36px)', width: 'max-content' }}>
                    {/* Row 1 */}
                    <div className="mini-cell highlight-source notes-cell" title="X-Wing Corner 1">
                      <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">8</div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">1</div>
                    <div className="mini-cell given">2</div>
                    <div className="mini-cell highlight-source notes-cell" title="X-Wing Corner 2">
                      <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">9</div><div className="note-num"></div><div className="note-num"></div>
                    </div>

                    {/* Row 2 */}
                    <div className="mini-cell given">3</div>
                    <div className="mini-cell given">4</div>
                    <div className="mini-cell given">6</div>
                    <div className="mini-cell given">7</div>

                    {/* Row 3 */}
                    <div className="mini-cell highlight-source notes-cell" title="X-Wing Corner 3">
                      <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">7</div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">8</div>
                    <div className="mini-cell given">9</div>
                    <div className="mini-cell highlight-source notes-cell" title="X-Wing Corner 4">
                      <div className="note-num"></div><div className="note-num active-candidate">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                      <div className="note-num">3</div><div className="note-num"></div><div className="note-num"></div>
                    </div>

                    {/* Row 4 */}
                    <div className="mini-cell highlight-elimination notes-cell" title="5 eliminated by X-Wing column block">
                      <div className="note-num"></div><div className="note-num crossed-out">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num">6</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                    <div className="mini-cell given">2</div>
                    <div className="mini-cell given">1</div>
                    <div className="mini-cell highlight-elimination notes-cell" title="5 eliminated by X-Wing column block">
                      <div className="note-num"></div><div className="note-num crossed-out">5</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num">8</div><div className="note-num"></div>
                      <div className="note-num"></div><div className="note-num"></div><div className="note-num"></div>
                    </div>
                  </div>
                  <div className="visual-explanation">
                    <strong>Visualizing X-Wing (Digit 5):</strong> In Row 1 and Row 3, candidate <strong>5</strong> is restricted to Column 1 and Column 4. Since the 5s in these rows must occupy opposite corners of the rectangle, they block any other 5 in Column 1 and Column 4. Thus, we can safely eliminate <strong>5</strong> from Row 4 Col 1 and Row 4 Col 4!
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-primary" onClick={onClose}>
            Got it, Let's Play!
          </button>
        </div>
      </div>

      <style>{`
        .help-center-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
        }

        .help-center-modal {
          width: 100%;
          max-width: 600px;
          max-height: 85vh;
          display: flex;
          flex-direction: column;
          background: var(--bg-secondary);
          color: var(--text-primary);
          overflow: hidden;
          animation: modalFadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes modalFadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid var(--glass-border);
        }

        .header-title {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .icon-accent {
          color: var(--color-accent);
        }

        .close-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          transition: color 0.15s ease;
          display: flex;
        }
        .close-btn:hover {
          color: var(--text-primary);
        }

        .tab-headers {
          display: flex;
          border-bottom: 1px solid var(--glass-border);
          background-color: var(--bg-tertiary);
          padding: 0.25rem 0.5rem 0 0.5rem;
          gap: 0.25rem;
        }

        .tab-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          background: transparent;
          border: none;
          border-bottom: 3px solid transparent;
          padding: 0.75rem 0.5rem;
          color: var(--text-secondary);
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.15s ease;
          border-radius: 4px 4px 0 0;
        }

        .tab-btn:hover {
          color: var(--text-primary);
          background-color: rgba(255, 255, 255, 0.05);
        }

        .tab-btn.active {
          color: var(--color-accent);
          border-bottom-color: var(--color-accent);
          background-color: var(--bg-secondary);
        }

        .modal-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .rules-section {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .rule-card {
          background-color: var(--bg-tertiary);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          padding: 1rem;
        }

        .rule-card h3 {
          margin-bottom: 0.5rem;
          color: var(--text-accent);
        }

        .rule-card p {
          font-size: 0.9rem;
          margin-bottom: 0.5rem;
          line-height: 1.45;
        }

        .rule-card ul {
          padding-left: 1.25rem;
          font-size: 0.9rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        /* Guide Visual Grids */
        .solving-guide-visual-container {
          margin-top: 1rem;
          background-color: var(--bg-primary);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
          box-shadow: var(--shadow-sm);
        }

        .solving-guide-mini-grid {
          display: grid;
          grid-template-columns: repeat(3, 36px);
          grid-template-rows: repeat(3, 36px);
          gap: 2px;
          background-color: var(--board-border);
          border: 2px solid var(--board-border);
          border-radius: 4px;
        }

        .solving-guide-double-grid {
          display: flex;
          background-color: var(--board-border);
          border: 2.5px solid var(--board-border);
          border-radius: 4px;
          gap: 4px;
        }

        .mini-box {
          display: grid;
          grid-template-columns: repeat(3, 32px);
          grid-template-rows: repeat(3, 32px);
          gap: 2px;
        }

        .border-left-double {
          border-left: 2px double var(--board-border);
        }

        .solving-guide-row-grid {
          display: grid;
          grid-template-columns: repeat(9, 36px);
          gap: 2px;
          background-color: var(--board-border);
          border: 2px solid var(--board-border);
          border-radius: 4px;
          width: max-content;
          max-width: 100%;
          overflow-x: auto;
          padding: 1px;
        }

        .mini-cell {
          background-color: var(--cell-bg-empty);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--text-primary);
          position: relative;
          user-select: none;
          height: 36px;
        }
        
        .mini-box .mini-cell {
          height: 32px;
        }

        .mini-cell.given {
          background-color: var(--cell-bg-given);
          color: var(--text-primary);
          font-weight: 500;
        }

        .mini-cell.highlight-target {
          background-color: var(--color-success-light);
          color: var(--color-success);
          box-shadow: inset 0 0 0 1.5px var(--color-success);
          font-weight: 800;
        }

        .mini-cell.highlight-source {
          background-color: var(--color-warning-light);
          color: var(--color-warning);
          box-shadow: inset 0 0 0 1.5px var(--color-warning);
        }

        .mini-cell.highlight-elimination {
          background-color: var(--color-error-light);
          box-shadow: inset 0 0 0 1.5px var(--color-error);
        }

        .single-candidate {
          font-size: 1.15rem;
        }

        .notes-cell {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          grid-template-rows: repeat(3, 1fr);
          padding: 2px;
          box-sizing: border-box;
        }

        .note-num {
          font-size: 0.55rem;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .note-num.active-candidate {
          color: var(--color-warning);
          font-weight: 800;
        }

        .note-num.crossed-out {
          color: rgba(239, 68, 68, 0.85);
          text-decoration: line-through;
          font-weight: 800;
          position: relative;
        }

        .visual-explanation {
          font-size: 0.8rem;
          color: var(--text-secondary);
          line-height: 1.4;
          text-align: center;
          max-width: 480px;
        }
        .visual-explanation strong {
          color: var(--text-primary);
        }

        @media (max-width: 520px) {
          .solving-guide-row-grid {
            grid-template-columns: repeat(9, 28px);
          }
          .solving-guide-row-grid .mini-cell {
            height: 28px;
            font-size: 0.8rem;
          }
          .solving-guide-row-grid .note-num {
            font-size: 0.45rem;
          }
          .mini-box {
            grid-template-columns: repeat(3, 24px);
            grid-template-rows: repeat(3, 24px);
          }
          .mini-box .mini-cell {
            height: 24px;
            font-size: 0.75rem;
          }
          .mini-box .note-num {
            font-size: 0.45rem;
          }
          .solving-guide-mini-grid {
            grid-template-columns: repeat(3, 28px);
            grid-template-rows: repeat(3, 28px);
          }
          .solving-guide-mini-grid .mini-cell {
            height: 28px;
            font-size: 0.8rem;
          }
        }

        .modal-footer {
          padding: 1rem 1.5rem;
          border-top: 1px solid var(--glass-border);
          display: flex;
          justify-content: flex-end;
          background-color: var(--bg-tertiary);
        }

        @media (max-width: 480px) {
          .tab-btn span {
            display: none;
          }
          .tab-btn {
            padding: 0.6rem 0.25rem;
          }
        }
      `}</style>
    </div>
  );
};
