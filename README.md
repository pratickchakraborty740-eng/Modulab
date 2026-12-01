# ModuLab

**Dynamic Adaptive Modulation & Digital Communication Virtual Laboratory**

ModuLab is a full-stack interactive simulation and virtual laboratory platform for digital communications. Its flagship system models **autonomous closed-loop Adaptive Modulation & Coding (AMC)** under changing channel conditions, paired with a **10-experiment Virtual Communication Laboratory**, real-time **theoretical vs. experimental verification**, **machine-learning modulation classification**, and a **single real-time print-ready Laboratory Report generator**.

> *Educational Simulation Platform*: ModuLab models digital signal processing, channel noise/fading, and link adaptation mathematically in real time without external radio hardware.

---

## Key Features

### 1. Adaptive Modulation & Coding (AMC) Engine (Flagship)
- **Autonomous Closed-Loop Adaptation**: Continuously senses Channel State Information (SNR from `0` to `30 dB`) and selects the highest spectral-efficiency scheme (`BPSK` 1 bps/Hz, `QPSK` 2 bps/Hz, `16-QAM` 4 bps/Hz, `64-QAM` 6 bps/Hz) that satisfies the active Target BER constraint.
- **Dynamic Fading Channel Walk**: Real-time automated SNR walk simulating multipath propagation fluctuations with live constellation switching.
- **Multi-Tier QoS Policies**:
  - **Conservative (URLLC)**: Target $\text{BER} \le 10^{-4}$
  - **Balanced (5G Cellular)**: Target $\text{BER} \le 10^{-3}$
  - **High Throughput (eMBB)**: Target $\text{BER} \le 10^{-2}$
- **3GPP LTE / 5G NR CQI Feedback Mapping**: Maps instantaneous channel conditions to CQI indices `1–15`, code rates, and effective goodput against the Shannon capacity bound $C/B = \log_2(1 + \text{SNR})$.
- **Configurable Bitstream & Carrier Frequency**:
  - Selectable random bitstream lengths: **1,000**, **10,000**, or **1,000,000 bits (1M)**, plus custom binary sequences (`1010 Clock`, `PRBS Sequence`, `Square Pulse`).
  - Adjustable carrier frequency $f_c$ from `2 kHz` to `40 kHz` with dual **I/Q Constellation Scope** (hybrid HTML5 Canvas + SVG) and **Passband RF Waveform Scope** $x(t)$.

### 2. Digital Communication Virtual Laboratory (10 Experiments)
Interactive virtual lab stations covering core digital communication experiments with live parameter sliders, carrier frequency controls, and oscilloscope waveform synthesis:
1. **Exp 01**: Amplitude Shift Keying (ASK / OOK)
2. **Exp 02**: Frequency Shift Keying (FSK)
3. **Exp 03**: Line Coding (Unipolar NRZ, Polar NRZ, Manchester)
4. **Exp 04**: Pulse Amplitude Modulation (PAM — Natural & Flat-Top sampling)
5. **Exp 05**: Pulse Width Modulation (PWM)
6. **Exp 06**: Pulse Position Modulation (PPM)
7. **Exp 07**: Pulse Code Modulation (PCM — 8-bit uniform quantizer, DAC staircase, LPF reconstruction)
8. **Exp 08**: Delta Modulation (DM — 1-bit tracking, slope overload & granular noise)
9. **Exp 09**: Gaussian Minimum Shift Keying (GMSK, $BT = 0.3$)
10. **Exp 10**: BCH Channel Error-Control Coding ((15,7) cyclic block code, error injection & syndrome correction)

Includes a **100-question Academic Quiz Bank** (10 questions per experiment) with persistent per-user score tracking.

### 3. Single Real-Time Academic Report & Formula Verification
- **Live Synchronization**: Directly fetches parameters, carrier frequencies, and waveform vectors generated in the active Virtual Lab experiment.
- **Theoretical vs. Experimental Verification**: Cross-checks measured simulation data against textbook equations (e.g., Nyquist sampling criteria, PCM SQNR $= 6.02N + 1.76\text{ dB}$, parity/syndrome checks) and reports exact percentage deviation.
- **Customizable Official Document**: Editable **Student Name**, **Student ID / Roll**, and **Teacher / Evaluator Name** fields with print-optimized A4 layout, evaluation marks box, and signature lines (`Print / Save PDF`).

### 4. Engineering Simulation, BER Analysis & AI/ML Labs
- **Modulation Lab (Passband)**: Gray-coded BPSK, QPSK, 16-QAM, and 64-QAM modulation/demodulation with up to `4` simultaneous carriers and magnitude spectrum visualization.
- **Channel & Constellation Labs**: Client-side DSP modeling for `AWGN`, `Rayleigh` (MMSE equalized), `Rician` ($K = 4$), and 2-tap `Multipath` (ISI) channels using deterministic seeded PRNGs (`mulberry32`) and Box-Muller Gaussian pairs. *(Backend API implements `AWGN` via NumPy; reserved slots return `501`.)*
- **BER Waterfall Curves**: Recharts logarithmic empirical vs. theoretical BER sweep (`0–30 dB`).
- **AI / ML Classification Lab & Dataset Generator**: Generates labeled link datasets and trains **Decision Tree** and **Random Forest** classifiers (`scikit-learn` on backend with TypeScript fallback) to predict optimal modulation schemes and compare accuracy against rule-based AMC.

### 5. Authentication & Role-Based Access Control (RBAC)
- **Two Primary Login Roles** (with `(i)` role-permission popovers on the login screen):
  - **Student**: Full access to Adaptive Modulation, Modulation Lab, Virtual Lab (10 experiments), Quizzes, Reports, ML Lab, and personal history.
  - **Administrator**: System maintenance, user administration (search, role promotion, activation/deactivation), audit logs, and server telemetry.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, React Router 6, Recharts, Lucide Icons, HTML5 Canvas + SVG |
| **Backend** | Python 3.10+, FastAPI, Uvicorn (ASGI), Pydantic v2, NumPy, `scikit-learn` |
| **Database** | SQLite (`backend/modulab.sqlite3`, versioned migrations, foreign keys enforced) |
| **Security** | Argon2id password hashing (`argon2-cffi`), HS256 JWT access tokens (`PyJWT`, memory-only), `HttpOnly` rotating refresh cookies, double-submit CSRF tokens, rate limiting |
| **Testing** | Vitest + Testing Library (100 frontend tests), Pytest (60 backend tests) |

---

## Project Structure

```text
modulab/
├── backend/
│   ├── app/
│   │   ├── core/            # NumPy modulation, AWGN channel, BER metrics, adaptive & dataset engines
│   │   ├── db/              # SQLite connection manager, migrations (schema_version), repositories
│   │   ├── ml/              # scikit-learn DecisionTree & RandomForest training/prediction service
│   │   ├── routers/         # FastAPI endpoints: auth, admin, dashboards
│   │   ├── cli.py           # CLI tool for creating admins, promoting roles, listing users
│   │   ├── config.py        # Environment variable configuration
│   │   ├── main.py          # FastAPI app, middleware, simulation & persistence routes
│   │   └── security.py      # Argon2id hashing, password policy, JWT encode/decode
│   ├── tests/               # Pytest suite (60 tests)
│   ├── .env.example         # Backend configuration template
│   ├── modulab.sqlite3      # Active SQLite database (when MODULAB_DB=./modulab.sqlite3)
│   └── requirements.txt
├── frontend/
│   ├── public/              # Static assets & showcase PDF
│   ├── src/
│   │   ├── adaptive/        # Closed-loop AMC decision engine & adaptation timeline
│   │   ├── auth/            # AuthContext, validation, route guards
│   │   ├── components/      # Charts (ConstellationScope, SignalTrace, PassbandScope), AcademicWorkbench, UI
│   │   ├── experiments/     # Definitions for the 10 Virtual Lab experiments
│   │   ├── layouts/         # AppLayout, TopNavRail, SlideBar, DashboardLayout, Footer
│   │   ├── ml/              # Client-side ML feature encoding & fallback classifiers
│   │   ├── pages/           # Lazy-loaded application pages (Home, AdaptiveModulation, VirtualLab, Reports, etc.)
│   │   ├── quiz/            # 100-question quiz bank across all 10 experiments
│   │   ├── services/        # HTTP client (in-memory JWT, CSRF, silent refresh), typed API calls
│   │   ├── simulation/      # Modulation registry, passband carrier synthesizer, pipeline
│   │   ├── simulations/     # Baseband DSP, channels, 10 academic experiment models, theoretical verification
│   │   └── state/           # SimulationContext (live experiment state sync to Reports)
│   ├── package.json
│   └── vite.config.ts       # Proxies /api to http://127.0.0.1:8000 in dev & preview
├── ModuLab_Project_Showcase.pdf
├── showcase.html
├── run-dev.sh
└── README.md
```

---

## Quick Start

### Prerequisites
- **Node.js 18+** and **npm**
- **Python 3.10+** and **pip**

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` from `.env.example` (generate a secure JWT secret):
```bash
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(64))"
```
Paste the generated string into `MODULAB_JWT_SECRET=` inside `backend/.env`.

Create an Administrator account (optional if using existing database):
```bash
python -m app.cli create-admin --email admin@example.com --name "Administrator"
```

Start the FastAPI backend:
```bash
python -m uvicorn app.main:app --port 8000 --env-file .env
```
API health check: `http://127.0.0.1:8000/api/health` · Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
In a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

*(Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000` so authentication cookies remain same-origin without extra CORS setup.)*

---

## Running Tests & Production Build

```bash
# Backend automated test suite (60 tests)
cd backend
python -m pytest -q

# Frontend type-check, test suite (100 tests), and production build
cd frontend
npm run typecheck
npm test
npm run build
```

---

## Application Routes

| Route | Access | Description |
| :--- | :--- | :--- |
| `/`, `/how-it-works`, `/about` | Public | Platform overview, architecture, and documentation |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Public only | Authentication and account recovery |
| `/dashboard/student` | Student | Simulation count, quiz attempts, module progress, quick links |
| `/dashboard/admin` | Admin | User directory, role/status management, audit logs, system telemetry |
| `/adaptive-modulation` | Signed in | Flagship AMC engine, dynamic channel walk, 1k–1M bits, carrier scope |
| `/virtual-lab`, `/virtual-lab/:experimentId` | Signed in | 10 interactive digital communication lab stations |
| `/reports` | Signed in | Real-time customizable laboratory report with formula verification |
| `/modulation-lab`, `/modulation-lab/:scheme` | Signed in | Multi-carrier passband simulator and spectrum analyzer |
| `/channel-simulator`, `/constellation-lab`, `/ber-analysis` | Signed in | Physical channel, constellation scatter, and BER waterfall plots |
| `/ai-ml-lab`, `/dataset-generator` | Signed in | Synthetic dataset creation and Decision Tree / Random Forest training |
| `/quiz`, `/quiz/:experimentId`, `/history`, `/profile`, `/settings` | Signed in | 100-question quiz bank, simulation history, and user preferences |
