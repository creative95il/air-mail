const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : '*';

const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] },
});

const USER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#F7DC6F', '#FF8C42',
  '#6C63FF', '#2ECC71', '#E74C3C', '#3498DB',
];
let colorIdx = 0;

const state = {
  users: {},
  layers: {},
};

io.on('connection', (socket) => {
  console.log(`[+] ${socket.id}`);

  socket.on('user:join', ({ name }) => {
    const user = {
      id: socket.id,
      name: (name || 'אנונימי').trim().slice(0, 30),
      color: USER_COLORS[colorIdx++ % USER_COLORS.length],
      location: null,
      joinedAt: Date.now(),
    };
    state.users[socket.id] = user;

    socket.emit('sync:state', {
      users: state.users,
      layers: Object.values(state.layers),
    });

    socket.broadcast.emit('user:joined', user);
    console.log(`  join: ${user.name}`);
  });

  socket.on('user:location', ({ lat, lng, accuracy }) => {
    if (!state.users[socket.id]) return;
    state.users[socket.id].location = { lat, lng, accuracy };
    socket.broadcast.emit('user:location', { id: socket.id, lat, lng, accuracy });
  });

  socket.on('layer:create', (data) => {
    const layer = {
      ...data,
      id: uuidv4(),
      userId: socket.id,
      userName: state.users[socket.id]?.name || '?',
      createdAt: Date.now(),
    };
    state.layers[layer.id] = layer;
    io.emit('layer:created', layer);
  });

  socket.on('layer:delete', ({ id }) => {
    if (!state.layers[id]) return;
    delete state.layers[id];
    io.emit('layer:deleted', { id });
  });

  socket.on('layer:visibility', ({ id, visible }) => {
    if (state.layers[id]) state.layers[id].visible = visible;
    io.emit('layer:visibility', { id, visible });
  });

  socket.on('disconnect', () => {
    const user = state.users[socket.id];
    delete state.users[socket.id];
    io.emit('user:left', { id: socket.id });
    console.log(`[-] ${user?.name || socket.id}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`✈  Air Mail server on port ${PORT}`);
});
