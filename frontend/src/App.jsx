import { useEffect, useRef, useState } from "react";

const WS_URL = "ws://127.0.0.1:8000/ws";

export default function App() {
  const [nameInput, setNameInput] = useState("");
  const [username, setUsername] = useState("");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (!username) return;
    const ws = new WebSocket(`${WS_URL}/${encodeURIComponent(username)}`);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      setMessages((prev) => [...prev, JSON.parse(event.data)]);
    };
    return () => ws.close();
  }, [username]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const join = (e) => {
    e.preventDefault();
    const name = nameInput.trim();
    if (name) setUsername(name);
  };

  const send = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: value }));
    setText("");
  };

  if (!username) {
    return (
      <main className="join">
        <form onSubmit={join}>
          <h1>Войти в чат</h1>
          <input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Ваше имя"
            autoFocus
          />
          <button type="submit">Войти</button>
        </form>
      </main>
    );
  }

  return (
    <main className="chat">
      <header>
        <span>{username}</span>
        <span className={connected ? "status on" : "status off"}>
          {connected ? "подключено" : "нет соединения с сервером"}
        </span>
      </header>
      <ul className="messages">
        {messages.map((m, i) =>
          m.type === "system" ? (
            <li key={i} className="system">
              {m.text}
            </li>
          ) : (
            <li key={i} className={m.username === username ? "message own" : "message"}>
              <span className="author">{m.username}</span>
              <span className="text">{m.text}</span>
              <time>{new Date(m.timestamp).toLocaleTimeString()}</time>
            </li>
          )
        )}
        <div ref={endRef} />
      </ul>
      <form className="send" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Сообщение"
          autoFocus
        />
        <button type="submit" disabled={!connected}>
          Отправить
        </button>
      </form>
    </main>
  );
}
