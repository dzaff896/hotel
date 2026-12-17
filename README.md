# Huss Huss Huss Hotel

Next.js hotel dashboard with MySQL-backed staff authentication.

## Requirements

- Node.js 20.9 or newer
- MySQL available from Laragon

## First-time setup

1. Create a database named `hotel` in phpMyAdmin.
2. Import [`database/schema.sql`](./database/schema.sql) in phpMyAdmin. It creates the staff, role, room, guest, check-in, transaction, payment-setting, activity-log, and migration tables, plus a live daily transaction-report view. It also inserts the Admin, Manager, and Resepsionis roles.
3. Copy `.env.example` to `.env.local` and set either `DATABASE_URL` for hosted MySQL or the `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` settings for local MySQL. Keep credentials only in `.env.local`; never commit them. Generate `AUTH_SECRET` with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   For Railway, import [`database/schema.sql`](./database/schema.sql) into the target database before starting the app. Switching the connection does not copy data from the local database; migrate/export local records separately if needed.

4. Install dependencies and provision accounts from an interactive terminal. The password prompt is hidden:

   ```powershell
   npm install
   npm run user:create -- admin@hotel.com "Hotel Admin" admin
   npm run user:create -- manager@hotel.com "Hotel Manager" manager
   npm run user:create -- resepsionis@hotel.com "Resepsionis" resepsionis
   ```

5. Start Next.js and open `http://localhost:3000`.

   ```powershell
   npm run dev
   ```

## Role access

- **Admin:** manage rooms, guests, check-in/out, services, sales, transaction history and receipts; configure bank accounts and QRIS; reset operational data.
- **Manager:** monitor rooms and guests, manage check-in/out and guest services, use the cashier, and review transaction history; cannot change payment settings or reset data.
- **Resepsionis:** check room availability, manage guest check-in/out and services, and record quick-cashier sales; cannot view transaction history, change settings, or reset data.

The authenticated dashboard displays each role's task list. Disallowed tabs and actions are hidden and blocked by the dashboard's role policy.

## Role features

- **Admin:** Kelola akun staf, ubah nama/email/role/status akun, reset password, hapus akun, lalu buka pengaturan hotel dan laporan lengkap.
- **Manager:** Buka ringkasan operasional, laporan transaksi, front desk, dan monitoring kasir. Pengelolaan akun dan pengaturan hotel diblokir.
- **Resepsionis:** Buka front desk, daftar tamu menginap, dan Kasir Cepat. Laporan, pengaturan, dan akun staf diblokir.

Staff accounts and roles are stored in MySQL. On the first authenticated dashboard visit after installing the relational schema, existing `hotel_operational_state` data is migrated once into `hotel_rooms`, `hotel_guests`, `hotel_bookings`, `hotel_booking_services`, `hotel_transactions`, and payment-setting tables. The old snapshot remains intact as an archive. If there is no database data, existing `mr-kasir` browser data is imported once; the browser copy is removed only after the database confirms the import. Subsequent dashboard reads and writes use the relational tables in a transaction. Concurrent edits are protected by a revision check and require a reload if another user saved first.

Account changes, operational updates, check-ins/outs, and transactions are written to `hotel_audit_logs`. Reports are calculated from `hotel_transactions`; `hotel_daily_transaction_reports` is a live database view, not a stored report snapshot. Check-ins are immediate and do not create future reservations.

The hotel dashboard's room photography and Fraunces/Plus Jakarta Sans fonts are bundled locally in `public/hotel-assets` for offline use. Font license notices are included alongside the font files.
