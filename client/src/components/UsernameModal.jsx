import { useState } from 'react';

export default function UsernameModal({ onJoin }) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onJoin(trimmed);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-logo">✈</div>
        <h1 className="modal-title">דואר אוויר</h1>
        <p className="modal-subtitle">מערכת תיאום שטח בזמן אמת</p>
        <form onSubmit={handleSubmit} className="modal-form">
          <label className="modal-label">שם מזהה</label>
          <input
            className="modal-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="הכנס שם..."
            maxLength={30}
            autoFocus
            dir="rtl"
          />
          <button
            className="modal-btn"
            type="submit"
            disabled={!name.trim()}
          >
            כניסה למפה
          </button>
        </form>
        <p className="modal-note">האתר ידרוש גישה למיקום שלך</p>
      </div>
    </div>
  );
}
