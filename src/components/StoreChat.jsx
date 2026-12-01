import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

const ROOMS = [
  { id: 'support', label: 'Поддержка магазина' },
  { id: 'vinyl-cd', label: 'Винил и CD — новинки' },
  { id: 'orders', label: 'Вопросы по заказам' },
];

export default function StoreChat({ user }) {
  const [room, setRoom] = useState('support');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('token');

    const socket = io(SOCKET_URL, {
      auth: {
        token,
        email: user?.email,
        role: user?.role,
      },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('chat_message', (msg) => {
      setMessages((prev) => [...prev, { ...msg, type: 'chat' }]);
    });

    socket.on('system_message', (sysMsg) => {
      setMessages((prev) => [...prev, { ...sysMsg, type: 'system' }]);
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.email, user?.role]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleRoomChange(nextRoom) {
    if (nextRoom === room || !socketRef.current) return;
    setRoom(nextRoom);
    setMessages([]);
    socketRef.current.emit('join_room', nextRoom);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !socketRef.current) return;

    socketRef.current.emit('chat_message', trimmed, (res) => {
      if (res?.ok) {
        setInput('');
      }
    });
  }

  const roomMessages = messages.filter((m) => m.room === room);

  return (
    <aside className="store-chat">
      <div className="store-chat__header">
        <h3>Чат магазина</h3>
        <span className={connected ? 'status-online' : 'status-offline'}>
          {connected ? '● Онлайн' : '○ Офлайн'}
        </span>
      </div>

      <div className="store-chat__rooms">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            className={room === r.id ? 'room-btn active' : 'room-btn'}
            onClick={() => handleRoomChange(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="store-chat__messages">
        {roomMessages.length === 0 && (
          <p className="store-chat__empty">Сообщений в этой комнате пока нет</p>
        )}
        {roomMessages.map((m) =>
          m.type === 'system' ? (
            <div key={m.id} className="chat-msg chat-msg--system">
              <span>{m.text}</span>
              <time>{m.timestamp}</time>
            </div>
          ) : (
            <div key={m.id} className="chat-msg chat-msg--user">
              <div className="chat-msg__meta">
                <strong>{m.sender}</strong>
                <time>{m.timestamp}</time>
              </div>
              <p>{m.text}</p>
            </div>
          )
        )}
        <div ref={bottomRef} />
      </div>

      <form className="store-chat__form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Написать сообщение..."
        />
        <button type="submit">Отправить</button>
      </form>
    </aside>
  );
}