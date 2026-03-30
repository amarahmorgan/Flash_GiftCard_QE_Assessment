# Practical API and Database

Student-focused setup for a voucher purchase practical.

## Project Structure

- Practical/
  - server.js
  - package.json
- Database/
  - Setup.sql
  - Practical.sql

## Setup

1. Run `Database/Setup.sql` (optional if SQL login is already configured).
2. Run `Database/Practical.sql` to create the database and table.
3. Open a terminal in `Practical` and run `npm install`.
4. Start the API with one of the commands below.

## Run Command (PowerShell/CMD/Git Bash)

Use this first (default for most students on Windows):

```bash
cd Practical && npm start
```

If SQL is not reachable on localhost, set environment variables and start:

PowerShell:

```powershell
cd Practical
$env:DB_SERVER = "localhost"
$env:DB_NAME = "PracticalDB"
$env:DB_USER = "sa"
$env:DB_PASSWORD = "Password123"
$env:DB_PORT = "1433"
npm start
```

Bash (including WSL fallback):

```bash
cd Practical
export DB_SERVER=localhost
export DB_NAME=PracticalDB
export DB_USER=sa
export DB_PASSWORD=Password123
export DB_PORT=1433
npm start
```

If running inside WSL and localhost fails:

```bash
cd Practical
DB_SERVER="$(ip route show default | awk '{print $3}')" DB_NAME="PracticalDB" DB_USER="sa" DB_PASSWORD="Password123" DB_PORT="1433" npm start
```

## Optional One-Time Setup

If you do not want to set environment variables every session, add them once to your shell profile.

Bash (`~/.bashrc`):

```bash
export DB_SERVER=localhost
export DB_NAME=PracticalDB
export DB_USER=sa
export DB_PASSWORD=Password123
export DB_PORT=1433
```

PowerShell profile:

```powershell
$env:DB_SERVER = "localhost"
$env:DB_NAME = "PracticalDB"
$env:DB_USER = "sa"
$env:DB_PASSWORD = "Password123"
$env:DB_PORT = "1433"
```

## Endpoint

- POST `http://localhost:3001/api/v1/vouchers/purchase`
- Swagger docs: `http://localhost:3001/api-docs`
