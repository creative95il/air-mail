import { useState } from 'react';

export default function Sidebar({ myId, username, users, connected }) {
  const [tab, setTab] = useState('users');
  const [collapsed, setCollapsed] = useState(false);

  const userList = Object.values(users);
  const me = users[myId];

  if (collapsed) {
    return (
      <div className="sidebar sidebar--collapsed">
        <button className="collapse-btn" onClick={() => setCollapsed(false)} title="פתח">
          ›
        </button>
        <div className="sidebar-mini-users">
          {userList.map((u) => (
            <div
              key={u.id}
              className="mini-dot"
              style={{ background: u.color }}
              title={u.name}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">
          <span className="sidebar-logo">✈</span>
          <span>דואר אוויר</span>
        </div>
        <div className="sidebar-header-right">
          <div className={`status-dot ${connected ? 'online' : 'offline'}`} title={connected ? 'מחובר' : 'מנותק'} />
          <button className="collapse-btn" onClick={() => setCollapsed(true)} title="כווץ">‹</button>
        </div>
      </div>

      {me && (
        <div className="my-info" style={{ borderColor: me.color }}>
          <div className="my-color-dot" style={{ background: me.color }} />
          <div>
            <div className="my-name">{me.name}</div>
            <div className="my-status">
              {me.location
                ? `${me.location.lat.toFixed(5)}, ${me.location.lng.toFixed(5)}`
                : 'ממתין למיקום...'}
            </div>
          </div>
        </div>
      )}

      <div className="tab-bar">
        <button
          className={`tab-btn ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          משתמשים ({userList.length})
        </button>
      </div>

      <div className="tab-content">
        {tab === 'users' && (
          <div className="users-list">
            {userList.length === 0 && (
              <div className="empty-state">אין משתמשים מחוברים</div>
            )}
            {userList.map((u) => (
              <div key={u.id} className={`user-item ${u.id === myId ? 'me' : ''}`}>
                <div className="user-item-color" style={{ background: u.color }} />
                <div className="user-item-info">
                  <div className="user-item-name">
                    {u.name} {u.id === myId && <span className="you-badge">אתה</span>}
                  </div>
                  <div className="user-item-loc">
                    {u.location
                      ? `${u.location.lat.toFixed(4)}, ${u.location.lng.toFixed(4)}`
                      : 'ממתין למיקום...'}
                  </div>
                </div>
                <div className={`user-item-gps ${u.location ? 'active' : ''}`} title="GPS">
                  {u.location ? '📡' : '⊘'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
