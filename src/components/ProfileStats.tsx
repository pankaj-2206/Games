import React, { useState } from 'react';
import type { UserProfile } from '../utils/profileStorage';
import { ACHIEVEMENTS, createDefaultProfile } from '../utils/profileStorage';
import { 
  Trophy, 
  Flame, 
  Clock, 
  Award, 
  Zap, 
  ShieldAlert, 
  User, 
  LogOut
} from 'lucide-react';

interface ProfileStatsProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
}

export const ProfileStats: React.FC<ProfileStatsProps> = ({ profile, onUpdateProfile }) => {
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState(profile.name);

  // Icon mapping helper
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Zap': return <Zap size={24} className="badge-icon-yellow" />;
      case 'ShieldAlert': return <ShieldAlert size={24} className="badge-icon-red" />;
      case 'Flame': return <Flame size={24} className="badge-icon-orange" />;
      case 'Trophy': return <Trophy size={24} className="badge-icon-gold" />;
      default: return <Award size={24} className="badge-icon-blue" />;
    }
  };

  const handleSaveName = () => {
    if (tempName.trim()) {
      const updated = { ...profile, name: tempName.trim(), isGuest: false };
      onUpdateProfile(updated);
      setEditingName(false);
    }
  };

  const handleResetProfile = () => {
    if (window.confirm("Are you sure you want to clear your stats, history, and achievements? This cannot be undone.")) {
      const defaultProf = createDefaultProfile('Guest', true);
      onUpdateProfile(defaultProf);
      setTempName('Guest');
    }
  };

  // Calculations
  const totalGames = profile.history.length;
  const solvedGames = profile.history.filter(h => h.solved).length;
  const winRate = totalGames > 0 ? Math.round((solvedGames / totalGames) * 100) : 0;

  // Filter out custom puzzles for average speed calc
  const standardSolved = profile.history.filter(h => h.solved && h.difficulty !== 'custom');
  const avgTime = standardSolved.length > 0
    ? Math.round(standardSolved.reduce((sum, h) => sum + h.timeSpent, 0) / standardSolved.length)
    : 0;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="profile-container glass-card">
      {/* Header Name Card */}
      <div className="profile-header">
        <div className="avatar-container">
          <User size={36} className="avatar-icon" />
        </div>
        <div className="user-details">
          {editingName ? (
            <div className="name-edit-row">
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                maxLength={16}
                className="name-input"
                autoFocus
              />
              <button className="btn btn-primary btn-xs" onClick={handleSaveName}>Save</button>
              <button className="btn btn-secondary btn-xs" onClick={() => { setTempName(profile.name); setEditingName(false); }}>Cancel</button>
            </div>
          ) : (
            <div className="name-display-row">
              <h2>{profile.name}</h2>
              {profile.isGuest && <span className="guest-tag">Guest</span>}
              <button className="edit-btn" onClick={() => setEditingName(true)}>Rename</button>
            </div>
          )}
          <p className="profile-subtitle">Family Solver Level: {solvedGames < 3 ? 'Novice' : solvedGames < 8 ? 'Intermediate' : 'Master'}</p>
        </div>
        
        {!profile.isGuest && (
          <button className="reset-profile-btn" onClick={handleResetProfile} title="Reset profile">
            <LogOut size={16} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Streaks and Quick stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <Flame size={24} className="icon-streak" />
          <div className="stat-info">
            <span className="stat-num">{profile.currentStreak}</span>
            <span className="stat-label">Current Streak</span>
          </div>
        </div>

        <div className="stat-card">
          <Trophy size={24} className="icon-trophy" />
          <div className="stat-info">
            <span className="stat-num">{profile.longestStreak}</span>
            <span className="stat-label">Best Streak</span>
          </div>
        </div>

        <div className="stat-card">
          <Clock size={24} className="icon-clock" />
          <div className="stat-info">
            <span className="stat-num">{avgTime > 0 ? formatTime(avgTime) : '--'}</span>
            <span className="stat-label">Avg. Solve Time</span>
          </div>
        </div>

        <div className="stat-card">
          <Award size={24} className="icon-award" />
          <div className="stat-info">
            <span className="stat-num">{winRate}%</span>
            <span className="stat-label">Win Rate ({solvedGames}/{totalGames})</span>
          </div>
        </div>
      </div>

      {/* Achievements Section */}
      <div className="achievements-section">
        <h3>Unlocked Achievements ({profile.achievements.length}/{ACHIEVEMENTS.length})</h3>
        <div className="badges-list">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = profile.achievements.includes(ach.id);
            return (
              <div key={ach.id} className={`badge-item ${isUnlocked ? 'unlocked' : 'locked'}`}>
                <div className="badge-icon-wrapper">
                  {getIcon(ach.icon)}
                </div>
                <div className="badge-text">
                  <h4>{ach.title}</h4>
                  <p>{ach.desc}</p>
                </div>
                {isUnlocked && <span className="unlocked-check">✓</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* History section */}
      {profile.history.length > 0 && (
        <div className="history-section">
          <h3>Solve History</h3>
          <div className="history-list">
            {profile.history.slice(0, 5).map((game) => (
              <div key={game.id} className="history-item">
                <div className="history-left">
                  <span className={`diff-dot ${game.difficulty}`}></span>
                  <span className="history-difficulty">{game.difficulty.toUpperCase()}</span>
                </div>
                <div className="history-right">
                  <span className="history-time">{formatTime(game.timeSpent)}</span>
                  <span className={`history-status ${game.solved ? 'solved' : 'failed'}`}>
                    {game.solved ? 'Solved' : 'Attempted'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .profile-container {
          width: 100%;
          max-width: 540px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }

        .profile-header {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding-bottom: 1.25rem;
          border-bottom: 1px solid var(--glass-border);
          position: relative;
        }

        .avatar-container {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background-color: var(--color-accent-light);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid var(--color-accent);
        }

        .avatar-icon {
          color: var(--color-accent);
        }

        .user-details {
          flex: 1;
        }

        .name-display-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .guest-tag {
          font-size: 0.7rem;
          font-weight: 700;
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          background-color: var(--bg-tertiary);
          color: var(--text-secondary);
        }

        .edit-btn {
          background: transparent;
          border: none;
          color: var(--text-accent);
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          padding: 0.25rem;
        }
        .edit-btn:hover {
          text-decoration: underline;
        }

        .name-edit-row {
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }

        .name-input {
          padding: 0.25rem 0.5rem;
          border-radius: var(--radius-sm);
          border: 1.5px solid var(--cell-border);
          background-color: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 1rem;
          font-weight: 600;
          width: 140px;
        }

        .btn-xs {
          padding: 0.25rem 0.5rem;
          font-size: 0.75rem;
        }

        .profile-subtitle {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .reset-profile-btn {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          background: transparent;
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.75rem;
          padding: 0.35rem 0.5rem;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .reset-profile-btn:hover {
          color: var(--color-error);
          border-color: var(--color-error-light);
          background-color: var(--color-error-light);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0.75rem;
        }

        .stat-card {
          background-color: var(--bg-tertiary);
          border: 1px solid var(--glass-border);
          border-radius: var(--radius-sm);
          padding: 0.75rem 1rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .icon-streak { color: #f97316; }
        .icon-trophy { color: #eab308; }
        .icon-clock { color: #06b6d4; }
        .icon-award { color: #3b82f6; }

        .stat-info {
          display: flex;
          flex-direction: column;
        }

        .stat-num {
          font-size: 1.25rem;
          font-weight: 800;
          line-height: 1.1;
        }

        .stat-label {
          font-size: 0.7rem;
          color: var(--text-secondary);
          font-weight: 600;
        }

        .achievements-section h3, .history-section h3 {
          margin-bottom: 0.75rem;
          font-size: 1.1rem;
          font-weight: 700;
        }

        .badges-list {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .badge-item {
          display: flex;
          align-items: center;
          padding: 0.75rem 1rem;
          border-radius: var(--radius-sm);
          border: 1px solid var(--glass-border);
          gap: 1rem;
          transition: background-color 0.2s;
        }

        .badge-item.unlocked {
          background-color: var(--bg-secondary);
        }

        .badge-item.locked {
          background-color: var(--bg-tertiary);
          opacity: 0.6;
        }

        .badge-icon-wrapper {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background-color: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .badge-icon-yellow { color: #eab308; }
        .badge-icon-red { color: #ef4444; }
        .badge-icon-orange { color: #f97316; }
        .badge-icon-gold { color: #ca8a04; }
        .badge-icon-blue { color: #3b82f6; }

        .badge-text {
          flex: 1;
        }

        .badge-text h4 {
          font-size: 0.95rem;
          font-weight: 700;
        }

        .badge-text p {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .unlocked-check {
          color: var(--color-success);
          font-weight: 800;
          font-size: 1.25rem;
        }

        .history-list {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }

        .history-item {
          display: flex;
          justify-content: space-between;
          padding: 0.6rem 0.8rem;
          background-color: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          font-weight: 600;
        }

        .history-left {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .diff-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .diff-dot.easy { background-color: var(--color-success); }
        .diff-dot.medium { background-color: var(--color-warning); }
        .diff-dot.hard { background-color: var(--color-error); }
        .diff-dot.custom { background-color: var(--text-secondary); }

        .history-difficulty {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .history-right {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .history-time {
          color: var(--text-primary);
        }

        .history-status.solved { color: var(--color-success); }
        .history-status.failed { color: var(--text-secondary); }
      `}</style>
    </div>
  );
};
