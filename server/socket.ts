import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { verifyToken } from './middleware/auth.ts';
import { store } from './services/store.ts';

let ioInstance: SocketIOServer | null = null;

function parseSocketCookie(cookieStr?: string): string | null {
  if (!cookieStr) return null;
  for (const part of cookieStr.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === 'ac_session') {
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: (origin, cb) => cb(null, true),
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authToken =
        (typeof socket.handshake.auth?.token === 'string' && socket.handshake.auth.token) ||
        parseSocketCookie(socket.handshake.headers.cookie);

      if (!authToken) {
        next(new Error('Authentication required'));
        return;
      }
      const payload = verifyToken(authToken);
      if (!payload) {
        next(new Error('Invalid session'));
        return;
      }
      const user = await store.findUserById(payload.sub);
      if (!user || !user.isActive) {
        next(new Error('Account unavailable'));
        return;
      }
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Socket authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    if (!user) return;

    socket.join(`user:${user._id}`);

    socket.on('order:join', async (orderId: string) => {
      if (typeof orderId !== 'string' || !orderId) return;
      const order = await store.findOrderById(orderId);
      if (!order) return;

      const isParticipant =
        user.role === 'admin' ||
        order.studentId === user._id ||
        order.writerId === user._id;

      if (!isParticipant) return;
      socket.join(`order:${orderId}`);
    });

    socket.on('order:leave', (orderId: string) => {
      if (typeof orderId !== 'string' || !orderId) return;
      socket.leave(`order:${orderId}`);
    });

    socket.on('chat:typing', async (payload: { orderId: string; isTyping: boolean }) => {
      if (!payload || typeof payload.orderId !== 'string') return;
      const order = await store.findOrderById(payload.orderId);
      if (!order) return;
      const isParticipant =
        user.role === 'admin' ||
        order.studentId === user._id ||
        order.writerId === user._id;
      if (!isParticipant) return;

      socket.to(`order:${payload.orderId}`).emit('chat:typing', {
        orderId: payload.orderId,
        userId: user._id,
        userName: user.name,
        isTyping: Boolean(payload.isTyping),
      });
    });
  });

  ioInstance = io;
  return io;
}

export function emitToUser(userId: string, event: string, data: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, data);
}

export function emitToOrder(orderId: string, event: string, data: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`order:${orderId}`).emit(event, data);
}
