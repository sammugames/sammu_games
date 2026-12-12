'use strict';

const crypto = require('crypto');

const ALLOWED_GAMES = new Set(['obstacle-survival', 'tag-chase', 'pass-the-bomb']);
const sessions = new Map();
const MAX_PLAYERS = 20;
const MAX_HISTORY = 40;
const MAX_MESSAGE = 160;
const CHAT_COOLDOWN_MS = 700;

function cleanText(value, max) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
}

function makeSessionId() {
    return crypto.randomBytes(5).toString('hex');
}

function publicPlayer(socket) {
    return {
        id: socket.id,
        username: cleanText(socket.username || 'Player', 24) || 'Player',
        avatar: cleanText(socket.avatar || '🎮', 12) || '🎮'
    };
}

function registerGameChat(io) {
    io.on('connection', (socket) => {
        function getCurrentSession() {
            const id = socket.gameChatSessionId;
            const session = id && sessions.get(id);
            if (!session || !socket.activeServerId || session.serverId !== socket.activeServerId ||
                !session.members.has(socket.id)) return null;
            return session;
        }

        function emitRoster(session) {
            const roster = Array.from(session.members.values());
            io.to(session.room).emit('gameChatRoster', { sessionId: session.id, players: roster, hostId: session.hostId });
        }

        function leaveSession() {
            const id = socket.gameChatSessionId;
            if (!id) return;
            const session = sessions.get(id);
            socket.gameChatSessionId = null;
            if (!session) return;
            session.members.delete(socket.id);
            if (session.hostId === socket.id) session.hostId = session.members.keys().next().value || null;
            socket.leave(session.room);
            emitRoster(session);
            if (session.members.size === 0) sessions.delete(session.id);
        }

        function joinSession(session) {
            if (!socket.activeServerId || !socket.username) {
                socket.emit('gameChatError', { message: 'Join a SammuVerse server before entering a game.' });
                return;
            }
            if (session.serverId !== socket.activeServerId) {
                socket.emit('gameChatError', { message: 'That match belongs to another server.' });
                return;
            }
            if (!session.members.has(socket.id) && session.members.size >= MAX_PLAYERS) {
                socket.emit('gameChatError', { message: 'This match is full.' });
                return;
            }
            leaveSession();
            socket.gameChatSessionId = session.id;
            socket.join(session.room);
            session.members.set(socket.id, publicPlayer(socket));
            socket.emit('gameChatJoined', {
                sessionId: session.id,
                gameId: session.gameId,
                gameTitle: session.gameTitle,
                isHost: session.hostId === socket.id,
                history: session.history.slice(-MAX_HISTORY)
            });
            emitRoster(session);
        }

        socket.on('gameChatCreate', (payload) => {
            if (!socket.activeServerId || !socket.username) {
                socket.emit('gameChatError', { message: 'Join a SammuVerse server first.' });
                return;
            }
            const gameId = cleanText(payload && payload.gameId, 40);
            if (!ALLOWED_GAMES.has(gameId)) {
                socket.emit('gameChatError', { message: 'Unknown game mode.' });
                return;
            }
            const gameTitle = cleanText(payload && payload.gameTitle, 36) || gameId;
            const id = makeSessionId();
            const session = {
                id,
                gameId,
                gameTitle,
                serverId: socket.activeServerId,
                room: 'sv-game-chat:' + socket.activeServerId + ':' + id,
                hostId: socket.id,
                members: new Map(),
                history: [],
                lastMessageAt: new Map(),
                muted: new Set(),
                reported: new Set()
            };
            sessions.set(id, session);
            joinSession(session);
            socket.emit('gameChatSessionCreated', { sessionId: id, gameId, gameTitle });
        });

        socket.on('gameChatJoin', (payload) => {
            const id = cleanText(payload && payload.sessionId, 20);
            const session = sessions.get(id);
            if (!session) {
                socket.emit('gameChatError', { message: 'Match not found or already closed.' });
                return;
            }
            joinSession(session);
        });

        socket.on('gameChatLeave', leaveSession);

        socket.on('gameChatSend', (payload) => {
            const session = getCurrentSession();
            if (!session) {
                socket.emit('gameChatError', { message: 'You are not in an active game chat.' });
                return;
            }
            if (session.muted.has(socket.id)) {
                socket.emit('gameChatError', { message: 'Chat is muted for you in this match.' });
                return;
            }
            const now = Date.now();
            const last = session.lastMessageAt.get(socket.id) || 0;
            if (now - last < CHAT_COOLDOWN_MS) return;
            const text = cleanText(payload && payload.text, MAX_MESSAGE);
            if (!text) return;
            session.lastMessageAt.set(socket.id, now);
            const player = publicPlayer(socket);
            const message = {
                id: crypto.randomBytes(6).toString('hex'),
                senderId: socket.id,
                username: player.username,
                avatar: player.avatar,
                text,
                timestamp: now
            };
            session.history.push(message);
            if (session.history.length > MAX_HISTORY) session.history.shift();
            io.to(session.room).emit('gameChatMessage', message);
        });

        socket.on('gameChatReport', (payload) => {
            const session = getCurrentSession();
            if (!session) return;
            const messageId = cleanText(payload && payload.messageId, 24);
            const reason = cleanText(payload && payload.reason, 40) || 'Inappropriate chat';
            const message = session.history.find(item => item.id === messageId);
            if (!message || message.senderId === socket.id) return;
            const reportKey = socket.id + ':' + messageId;
            if (session.reported.has(reportKey) || session.reported.size >= 200) return;
            session.reported.add(reportKey);
            const report = {
                gameId: session.gameId,
                sessionId: session.id,
                reporter: cleanText(socket.username || 'Player', 24),
                reportedUser: message.username,
                reason,
                message: message.text,
                timestamp: Date.now()
            };
            const host = io.sockets.sockets.get(session.hostId);
            if (host) host.emit('gameChatReportReceived', report);
            socket.emit('gameChatReportStatus', { ok: true });
        });

        socket.on('gameChatMute', (payload) => {
            const session = getCurrentSession();
            if (!session || session.hostId !== socket.id) return;
            const targetId = cleanText(payload && payload.playerId, 24);
            if (!session.members.has(targetId) || targetId === socket.id) return;
            session.muted.add(targetId);
            const target = io.sockets.sockets.get(targetId);
            if (target) target.emit('gameChatError', { message: 'The match host muted chat for you.' });
        });

        socket.on('disconnect', leaveSession);
    });
}

module.exports = registerGameChat;
