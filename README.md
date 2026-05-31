# ElecTrack — Electricity Subsidy & Consumption Tracker

ElecTrack is a web application designed to help residents monitor their monthly electricity consumption against a utility-issued or government subsidy allowance. It computes running averages, projects end-of-month (EOM) usage, and provides high-visibility alerts when consumers are at risk of exceeding their monthly subsidy cap.

---

## Key Features

### 1. Consumer Dashboard
- **Consumption Visualization:** A modern Area Chart rendering daily expected consumption vs. actual recorded consumption and estimated projections.
- **Dynamic Status Banner:** Real-time updates categorizing consumption status (`ON_TRACK`, `RUNNING_HIGH`, `AT_RISK`, `EXCEEDED`, `COMPLETED`).
- **200+ Unit Penalty Alert:** Displays a clear warning and penalty notification when cumulative usage crosses a 200 units threshold, indicating the user must pay the entire bill without any subsidy.
- **Fast Meter Entry:** Log current meter readings on any given day. The system automatically computes daily averages, remaining allowance, and days left in the billing period.

### 2. Administrative Console
- **User Directory:** An administrative panel to search, create, and list all accounts with billing period summaries.
- **User Management & Delegation:** Toggle user roles (Admin vs. Standard User) with safety blocks preventing administrators from self-demotion or self-deletion.
- **Cycle & Reading Administration:** Initialize billing cycles, configure starting readings, customize subsidy limits, and override or delete reading logs on behalf of any user.

### 3. User Session Audit Logs
- **Activity Tracking:** Stores secure audit records for user sessions (login timestamps, logout timestamps, IP address, and browser/device user-agents).
- **Session Duration:** Automatically computes active online duration in seconds upon logout.
- **Pulse Badge:** Renders a pulsating live indicator showing which accounts are currently active.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT, Bcrypt.js, Zod (Validation)
- **Containerization:** Docker, Docker Compose, Nginx (Alpine-based static serving & reverse proxy)
- **Testing:** Jest, Supertest

---

## Running Locally

### Prerequisites
- Node.js (v20+)
- MongoDB daemon running locally on port `27017`

### Setup & Run
1. **Clone the Repository:**
   ```bash
   git clone https://github.com/BlueDragon320/Electricity-Bill-Optimizer.git
   cd Electricity-Bill-Optimizer
   ```

2. **Run Backend Server:**
   ```bash
   cd server
   # Create a .env file based on .env.example
   npm install
   npm run dev
   ```
   *The server runs on `http://localhost:5000`*

3. **Run Client Application:**
   ```bash
   cd ../client
   npm install
   npm run dev
   ```
   *The React application runs on `http://localhost:5173`*

---

## Production Deployment via Docker Compose

The application is fully containerized and configured for automated deployments with zero configuration on your host web ports.

1. **Deploy with Docker Compose:**
   ```bash
   docker compose up --build -d
   ```

2. **Accessing the App:**
   - The React UI (client) is served by Nginx on port `8080` (proxying `/api` endpoints internally to the API container on port `5000`).
   - MongoDB runs on port `27017` using a persistent Docker volume (`mongo-data`).

3. **System Cleanups (Optional):**
   To keep your server disk usage minimal, run:
   ```bash
   docker system prune -a --volumes -f
   ```

---

## Security & Best Practices
- **Security Hashing:** User passwords are secured on the server side using the `bcrypt` algorithm.
- **Token Authorization:** Dual-token workflow utilizing short-lived access tokens (stored in memory) and refresh tokens (secured in `HttpOnly` cookies).
- **Database Safety:** Operations like user deletion automatically trigger database cascade triggers to remove associated billing cycles and consumption logs.
