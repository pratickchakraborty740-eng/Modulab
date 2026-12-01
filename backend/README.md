# ModuLab backend

FastAPI service: JWT authentication, role-based access control, per-user records (SQLite), and the simulation, adaptive-modulation,
dataset and machine-learning endpoints. See the root [README](../README.md) for setup, environment variables, admin creation and the
security design.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # set MODULAB_JWT_SECRET
python -m app.cli create-admin --email you@example.com --name "Your Name"
uvicorn app.main:app --reload --port 8000 --env-file .env      # docs: http://localhost:8000/docs
pytest -q
```

```text
app/
  main.py            app wiring, error handlers, protected simulation/ML/history routes
  config.py          environment settings (production refuses a weak secret)
  security.py        Argon2, password policy, JWT, opaque-token hashing
  deps.py            current_user, require_roles  <- server-side authorisation
  ratelimit.py       login / reset throttling
  cli.py             create-admin, promote, list-users
  routers/           auth.py, admin.py, dashboards.py
  db/                database.py (migrations), users.py, repository.py
  core/              modulation, channel, metrics, adaptive, dataset (numpy)
  ml/                scikit-learn training and prediction
tests/               test_auth.py, test_rbac.py, test_simulation.py
```
