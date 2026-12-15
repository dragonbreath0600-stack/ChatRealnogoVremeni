# ChatRealnogoVremeni — чат в реальном времени (Python + React)

## Запуск (два терминала, оба оставить открытыми)

### Терминал 1 — backend
    cd backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    python -m uvicorn main:app --reload

### Терминал 2 — frontend
    cd frontend
    npm install
    npm run dev

Открыть http://localhost:5173 в двух вкладках, войти с разными именами.

## Тесты
    cd backend
    pytest -v --timeout=10
