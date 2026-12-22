from datetime import datetime, timezone

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from starlette.websockets import WebSocketState

app = FastAPI()


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


class ConnectionManager:
    """Хранит активные соединения: имя пользователя -> WebSocket."""

    def __init__(self):
        self.connections: dict[str, WebSocket] = {}

    async def connect(self, username: str, websocket: WebSocket):
        self.connections[username] = websocket
        await websocket.accept()

    def disconnect(self, username: str):
        self.connections.pop(username, None)

    async def broadcast(self, message: dict, exclude: str | None = None):
        """Рассылает сообщение всем активным клиентам (кроме exclude).
        Закрытые соединения убираются из словаря и не ломают рассылку."""
        closed = []
        for name, ws in list(self.connections.items()):
            if name == exclude or ws.application_state == WebSocketState.CONNECTING:
                continue
            try:
                await ws.send_json(message)
            except Exception:
                closed.append(name)
        for name in closed:
            self.disconnect(name)


manager = ConnectionManager()


def system_message(text: str) -> dict:
    return {"type": "system", "username": "system", "text": text, "timestamp": now()}


@app.websocket("/ws/{username}")
async def chat(websocket: WebSocket, username: str):
    await manager.connect(username, websocket)
    await manager.broadcast(system_message(f"{username} подключился к чату"), exclude=username)
    try:
        while True:
            data = await websocket.receive_json()
            await manager.broadcast(
                {
                    "type": "message",
                    "username": username,
                    "text": data["text"],
                    "timestamp": now(),
                }
            )
    except WebSocketDisconnect:
        manager.disconnect(username)
        await manager.broadcast(system_message(f"{username} покинул чат"))