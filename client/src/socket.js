import { io } from 'socket.io-client';

const url = import.meta.env.VITE_SERVER_URL;
const socket = url
  ? io(url, { autoConnect: false })
  : io({ autoConnect: false });

export default socket;
