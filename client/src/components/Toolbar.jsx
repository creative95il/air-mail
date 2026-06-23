export default function Toolbar({
  activeTool,
  onToolSelect,
  drawColor,
  onColorChange,
  drawLabel,
  onLabelChange,
}) {
  const tools = [
    { id: 'polygon', icon: '⬡', title: 'ציור פוליגון' },
    { id: 'line',    icon: '⟋', title: 'ציור קו / ציר התקדמות' },
    { id: 'number',  icon: '#', title: 'סמן ממוספר' },
    { id: 'clock',   icon: '🕐', title: 'סימון פאות (3-6-9-12)' },
  ];

  const PRESET_COLORS = [
    '#FF6B6B', '#FF8C42', '#FFEAA7', '#2ECC71',
    '#4ECDC4', '#45B7D1', '#6C63FF', '#DDA0DD',
    '#ffffff', '#ff0000',
  ];

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <span className="toolbar-heading">כלים</span>
        {tools.map((t) => (
          <button
            key={t.id}
            className={`tool-btn ${activeTool === t.id ? 'active' : ''}`}
            onClick={() => onToolSelect(t.id)}
            title={t.title}
          >
            <span className="tool-icon">{t.icon}</span>
            <span className="tool-label">{t.title}</span>
          </button>
        ))}
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <span className="toolbar-heading">צבע שכבה</span>
        <div className="color-grid">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              className={`color-swatch ${drawColor === c ? 'selected' : ''}`}
              style={{ background: c }}
              onClick={() => onColorChange(c)}
            />
          ))}
        </div>
        <input
          className="color-custom"
          type="color"
          value={drawColor}
          onChange={(e) => onColorChange(e.target.value)}
          title="צבע מותאם"
        />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-section">
        <span className="toolbar-heading">שם שכבה</span>
        <input
          className="label-input"
          type="text"
          value={drawLabel}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder="שם אופציונלי..."
          dir="rtl"
          maxLength={40}
        />
      </div>

      {activeTool && (
        <div className="toolbar-hint">
          {activeTool === 'polygon' && 'לחץ לסמן נקודות • לחץ פעמיים לסיום'}
          {activeTool === 'line' && 'לחץ לסמן נקודות • לחץ פעמיים לסיום'}
          {activeTool === 'number' && 'לחץ על המפה למיקום הסמן'}
          {activeTool === 'clock' && 'לחץ על מרכז האזור לסימון פאות'}
        </div>
      )}
    </div>
  );
}
