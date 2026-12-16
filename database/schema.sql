CREATE TABLE IF NOT EXISTS hotel_roles (
  id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(24) NOT NULL,
  label VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO hotel_roles (code, label)
VALUES
  ('ADMIN', 'Admin'),
  ('MANAGER', 'Manager'),
  ('RESEPSIONIS', 'Resepsionis')
ON DUPLICATE KEY UPDATE label = VALUES(label);

CREATE TABLE IF NOT EXISTS hotel_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id TINYINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_users_email (email),
  KEY ix_hotel_users_role (role_id),
  CONSTRAINT fk_hotel_users_role
    FOREIGN KEY (role_id) REFERENCES hotel_roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_operational_state (
  id TINYINT UNSIGNED NOT NULL,
  state_json JSON NOT NULL,
  revision BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_by VARCHAR(64) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_room_types (
  code VARCHAR(24) NOT NULL,
  name VARCHAR(60) NOT NULL,
  base_price DECIMAL(14,2) UNSIGNED NOT NULL,
  PRIMARY KEY (code),
  UNIQUE KEY uq_hotel_room_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_rooms (
  room_number VARCHAR(20) NOT NULL,
  room_type_code VARCHAR(24) NOT NULL,
  nightly_price DECIMAL(14,2) UNSIGNED NOT NULL,
  status ENUM('available', 'occupied', 'needs_cleaning') NOT NULL DEFAULT 'available',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (room_number),
  KEY ix_hotel_rooms_type_status (room_type_code, status),
  CONSTRAINT fk_hotel_rooms_type
    FOREIGN KEY (room_type_code) REFERENCES hotel_room_types (code)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_guests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_hotel_guests_name (full_name),
  KEY ix_hotel_guests_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guest_id BIGINT UNSIGNED NOT NULL,
  room_number VARCHAR(20) NOT NULL,
  check_in_at BIGINT UNSIGNED NOT NULL,
  check_out_at BIGINT UNSIGNED NULL,
  nights SMALLINT UNSIGNED NOT NULL,
  guest_count SMALLINT UNSIGNED NOT NULL,
  deposit_amount DECIMAL(14,2) UNSIGNED NOT NULL DEFAULT 0,
  paid_invoice_no VARCHAR(40) NULL,
  status ENUM('checked_in', 'checked_out') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_hotel_bookings_room_status (room_number, status),
  KEY ix_hotel_bookings_guest (guest_id),
  KEY ix_hotel_bookings_check_in (check_in_at),
  CONSTRAINT fk_hotel_bookings_guest
    FOREIGN KEY (guest_id) REFERENCES hotel_guests (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_hotel_bookings_room
    FOREIGN KEY (room_number) REFERENCES hotel_rooms (room_number)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_booking_services (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id BIGINT UNSIGNED NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(14,2) UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_booking_service (booking_id, service_name),
  CONSTRAINT fk_hotel_booking_services_booking
    FOREIGN KEY (booking_id) REFERENCES hotel_bookings (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_no VARCHAR(40) NOT NULL,
  occurred_at BIGINT UNSIGNED NOT NULL,
  payment_method ENUM('Tunai', 'QRIS', 'Bank', 'Kartu') NOT NULL,
  subtotal DECIMAL(14,2) UNSIGNED NOT NULL,
  service_charge DECIMAL(14,2) UNSIGNED NOT NULL,
  tax DECIMAL(14,2) UNSIGNED NOT NULL,
  total_amount DECIMAL(14,2) UNSIGNED NOT NULL,
  deposit_amount DECIMAL(14,2) UNSIGNED NOT NULL DEFAULT 0,
  amount_due DECIMAL(14,2) UNSIGNED NOT NULL,
  amount_received DECIMAL(14,2) UNSIGNED NOT NULL,
  change_given DECIMAL(14,2) UNSIGNED NOT NULL DEFAULT 0,
  payment_reference VARCHAR(500) NOT NULL DEFAULT '',
  guest_name VARCHAR(120) NOT NULL DEFAULT '',
  room_number VARCHAR(20) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_transactions_invoice (invoice_no),
  KEY ix_hotel_transactions_occurred (occurred_at),
  KEY ix_hotel_transactions_payment_method (payment_method),
  KEY ix_hotel_transactions_room (room_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_transaction_lines (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  transaction_id BIGINT UNSIGNED NOT NULL,
  item_name VARCHAR(255) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(14,2) UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY ix_hotel_transaction_lines_transaction (transaction_id),
  CONSTRAINT fk_hotel_transaction_lines_transaction
    FOREIGN KEY (transaction_id) REFERENCES hotel_transactions (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_payment_settings (
  id TINYINT UNSIGNED NOT NULL,
  qris LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_bank_accounts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sort_order SMALLINT UNSIGNED NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  account_number VARCHAR(80) NOT NULL,
  account_holder VARCHAR(120) NOT NULL DEFAULT '-',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_bank_accounts_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id BIGINT UNSIGNED NULL,
  actor_email VARCHAR(254) NOT NULL,
  event_code VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(80) NOT NULL DEFAULT '',
  details JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_hotel_audit_logs_created (created_at),
  KEY ix_hotel_audit_logs_actor (actor_user_id),
  KEY ix_hotel_audit_logs_event (event_code),
  CONSTRAINT fk_hotel_audit_logs_actor
    FOREIGN KEY (actor_user_id) REFERENCES hotel_users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_system_state (
  id TINYINT UNSIGNED NOT NULL,
  revision BIGINT UNSIGNED NOT NULL DEFAULT 0,
  next_invoice_sequence BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_hotel_system_state_updated_by
    FOREIGN KEY (updated_by) REFERENCES hotel_users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO hotel_system_state (id, revision, next_invoice_sequence)
VALUES (1, 0, 1)
ON DUPLICATE KEY UPDATE id = VALUES(id);

CREATE TABLE IF NOT EXISTS hotel_data_migrations (
  version INT UNSIGNED NOT NULL,
  migration_name VARCHAR(120) NOT NULL,
  applied_by BIGINT UNSIGNED NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (version),
  CONSTRAINT fk_hotel_data_migrations_actor
    FOREIGN KEY (applied_by) REFERENCES hotel_users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE OR REPLACE VIEW hotel_daily_transaction_reports AS
SELECT
  DATE(FROM_UNIXTIME(occurred_at / 1000)) AS report_date,
  payment_method,
  COUNT(*) AS transaction_count,
  SUM(amount_due) AS total_revenue
FROM hotel_transactions
GROUP BY DATE(FROM_UNIXTIME(occurred_at / 1000)), payment_method;
