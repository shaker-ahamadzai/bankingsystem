# Simple Banking System

A full-stack demonstration of everyday banking workflows, built with a Laravel JSON API and a React single-page application. It is intended for learning and portfolio review; it is **not a real banking platform** and does not connect to financial institutions or move real funds.

## Features

- **Admin:** database-backed dashboard and activity summary; create customers and AFN accounts; set an account's initial balance; search customers and accounts; activate, block, or close accounts; review and filter transactions.
- **Customer:** view own accounts, balances, recent transactions, and seven-day activity; deposit, withdraw, and transfer between accounts.
- Transfers update both account balances and create paired ledger entries in one database transaction. Deposits, withdrawals, and transfers are restricted to active accounts; withdrawals and transfers cannot exceed the available balance.
- API authorization uses Laravel Sanctum and role middleware. Customer account and transaction data is scoped to the signed-in customer.

## Technology and structure

- **Backend:** PHP 8.3+, Laravel 13, Laravel Sanctum, MySQL.
- **Frontend:** React 19, Vite 8, React Router, Axios, and Tailwind CSS 4.
- **Tests:** PHPUnit; the configured test environment uses in-memory SQLite.

```text
backend/    Laravel JSON API, database migrations, seed data, and PHPUnit tests
frontend/   React + Vite banking interface
```

## Local setup

Requirements: PHP 8.3 or newer, Composer, Node.js/npm, and a running MySQL server.

On Windows, use **Laravel Herd PHP 8.4** for Composer and all Artisan commands (not XAMPP PHP). Verify `php -v` reports 8.4; if `php` does not resolve to Herd, invoke the Herd `php.exe` by its installation-specific absolute path and configure Composer to use that same PHP runtime.

1. Create a MySQL database named `banking_system` (or choose another name and update the backend environment file).
2. Configure and install the backend:

   ```powershell
   Set-Location backend
   Copy-Item .env.example .env
   # Edit .env if your local MySQL host, database, username, or password differs.
   composer install
   php artisan key:generate
   php artisan migrate
   php artisan db:seed
   ```

   The backend `.env.example` uses MySQL at `127.0.0.1:3306`, database `banking_system`, username `root`, and a blank password as local development defaults. Replace these values to match your own MySQL setup.

3. In a backend terminal, start the API:

   ```powershell
   php artisan serve --host=127.0.0.1 --port=8000
   ```

4. In a second terminal, configure and start the frontend:

   ```powershell
   Set-Location frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   The frontend template sets `VITE_API_URL` to `http://localhost:8000/api`. Update it if the API runs at a different address.

## Development demo accounts

Running `php artisan db:seed` creates the following **development-only** accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bank.local` | `password` |
| Customer | `customer@bank.local` | `password` |

These known credentials and seeded data are for local demonstration only. Do not use them in a deployed environment.

## Tests and frontend checks

From `backend/`, run the Laravel/PHPUnit suite (configured to use SQLite in memory):

```powershell
composer test
```

From `frontend/`, run the available lint and production-build checks:

```powershell
npm run lint
npm run build
```

The frontend package does not currently define a separate test script.

## Security and limitations

This project simulates ledger operations in its database; it has no real payment rails, bank integrations, KYC/AML workflows, or production fraud controls. Accounts use AFN. The frontend stores the Sanctum bearer token in browser `localStorage`, and the seeder contains known demo credentials. Treat the application as a local learning project, review its security model, and do not deploy it for real financial use.
