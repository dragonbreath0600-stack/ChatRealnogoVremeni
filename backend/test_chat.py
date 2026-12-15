from fastapi.testclient import TestClient

from main import app, manager

client = TestClient(app)


def read_until(ws, type_):
    while True:
        msg = ws.receive_json()
        if msg["type"] == type_:
            return msg


def test_1_1_connect_adds_name():
    with client.websocket_connect("/ws/Islam"):
        assert "Islam" in manager.connections


def test_1_2_disconnect_removes_name():
    with client.websocket_connect("/ws/Islam"):
        pass
    assert "Islam" not in manager.connections


def test_1_3_broadcast_to_all():
    with client.websocket_connect("/ws/a") as a, \
         client.websocket_connect("/ws/b") as b, \
         client.websocket_connect("/ws/c") as c:
        a.send_json({"text": "hi"})
        for ws in (a, b, c):
            assert read_until(ws, "message")["text"] == "hi"


def test_1_4_broadcast_after_disconnect():
    with client.websocket_connect("/ws/a") as a, \
         client.websocket_connect("/ws/b") as b:
        with client.websocket_connect("/ws/c"):
            pass
        a.send_json({"text": "hi"})
        for ws in (a, b):
            assert read_until(ws, "message")["text"] == "hi"


def test_2_1_system_on_connect():
    with client.websocket_connect("/ws/a") as a:
        with client.websocket_connect("/ws/b"):
            msg = a.receive_json()
            assert msg["type"] == "system"
            assert "b" in msg["text"]


def test_2_2_system_on_disconnect():
    with client.websocket_connect("/ws/a") as a:
        with client.websocket_connect("/ws/b"):
            a.receive_json()
        msg = a.receive_json()
        assert msg["type"] == "system"
        assert "b" in msg["text"]


def test_2_3_message_structure():
    with client.websocket_connect("/ws/a") as a, \
         client.websocket_connect("/ws/b") as b:
        a.send_json({"text": "привет"})
        msg = read_until(b, "message")
        assert set(msg) == {"type", "username", "text", "timestamp"}
        assert msg["username"] == "a"
        assert msg["text"] == "привет"
