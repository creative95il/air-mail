import { useState, useEffect, useCallback } from 'react';
import socket from './socket';
import MapView from './components/MapView';
import UsernameModal from './components/UsernameModal';
import Sidebar from './components/Sidebar';

export default function App() {
  const [username] = useState(() => localStorage.getItem('air-mail-username'));
  const [joined, setJoined] = useState(false);
  const [myId, setMyId] = useState(null);
  const [users, setUsers] = useState({});
  const [connected, setConnected] = useState(false);

  const [pendingUsername, setPendingUsername] = useState(null);

  useEffect(() => {
    const name = pendingUsername || username;
    if (!name) return;

    socket.connect();

    socket.on('connect', () => {
      setMyId(socket.id);
      setConnected(true);
      socket.emit('user:join', { name });
    });

    socket.on('disconnect', () => {
      setConnected(false);
      setMyId(null);
    });

    socket.on('sync:state', ({ users: u }) => {
      setUsers(u);
      setJoined(true);
    });

    socket.on('user:joined', (user) => {
      setUsers((prev) => ({ ...prev, [user.id]: user }));
    });

    socket.on('user:location', ({ id, lat, lng, accuracy }) => {
      setUsers((prev) => {
        if (!prev[id]) return prev;
        return { ...prev, [id]: { ...prev[id], location: { lat, lng, accuracy } } };
      });
    });

    socket.on('user:left', ({ id }) => {
      setUsers((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('sync:state');
      socket.off('user:joined');
      socket.off('user:location');
      socket.off('user:left');
      socket.disconnect();
    };
  }, [pendingUsername, username]);

  const handleJoin = useCallback((name) => {
    localStorage.setItem('air-mail-username', name);
    setPendingUsername(name);
  }, []);

  const handleLocationUpdate = useCallback((lat, lng) => {
    socket.emit('user:location', { lat, lng });
  }, []);

  const activeUsername = pendingUsername || username;

  if (!activeUsername) {
    return <UsernameModal onJoin={handleJoin} />;
  }

  if (!joined) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">✈</div>
        <div className="loading-text">מתחבר...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <Sidebar
        myId={myId}
        username={activeUsername}
        users={users}
        connected={connected}
      />
      <MapView
        myId={myId}
        myColor={users[myId]?.color || '#4ECDC4'}
        users={users}
        onLocationUpdate={handleLocationUpdate}
      />
    </div>
  );
}
