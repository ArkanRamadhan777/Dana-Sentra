-- Dana Sentra MySQL Database Schema
-- Production Ready

CREATE DATABASE IF NOT EXISTS `dana_sentra_db`;
USE `dana_sentra_db`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'pengurus', 'bendahara', 'anggota') NOT NULL DEFAULT 'anggota',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Members Table
CREATE TABLE IF NOT EXISTS `members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL UNIQUE,
  `member_number` VARCHAR(50) UNIQUE NOT NULL,
  `full_name` VARCHAR(255) NOT NULL,
  `nik` VARCHAR(50) UNIQUE NOT NULL,
  `address` TEXT NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `email` VARCHAR(255) NULL,
  `joined_date` DATE NOT NULL,
  `status` ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_members_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Savings Accounts Table
CREATE TABLE IF NOT EXISTS `savings_accounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `member_id` INT UNIQUE NOT NULL,
  `pokok_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `wajib_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `sukarela_balance` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_savings_members` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Savings Transactions Table
CREATE TABLE IF NOT EXISTS `savings_transactions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `member_id` INT NOT NULL,
  `transaction_type` ENUM('deposit', 'withdrawal') NOT NULL,
  `saving_type` ENUM('pokok', 'wajib', 'sukarela') NOT NULL,
  `amount` DECIMAL(15, 2) NOT NULL,
  `transaction_date` DATE NOT NULL,
  `notes` TEXT NULL,
  `created_by` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_savings_tx_members` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_savings_tx_users` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  INDEX `idx_savings_tx_member_type` (`member_id`, `saving_type`),
  INDEX `idx_savings_tx_date` (`transaction_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Loans Table
CREATE TABLE IF NOT EXISTS `loans` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `member_id` INT NOT NULL,
  `amount` DECIMAL(15, 2) NOT NULL,
  `tenor_months` INT NOT NULL,
  `interest_rate` DECIMAL(5, 2) NOT NULL, -- Flat monthly interest rate, e.g. 1.50 for 1.5%
  `monthly_principal` DECIMAL(15, 2) NOT NULL,
  `monthly_interest` DECIMAL(15, 2) NOT NULL,
  `monthly_installment` DECIMAL(15, 2) NOT NULL,
  `total_payable` DECIMAL(15, 2) NOT NULL,
  `guarantor_name` VARCHAR(255) NULL,
  `guarantor_phone` VARCHAR(50) NULL,
  `purpose` TEXT NULL,
  `status` ENUM('pending', 'approved', 'rejected', 'disbursed', 'completed', 'defaulted') NOT NULL DEFAULT 'pending',
  `rejection_reason` TEXT NULL,
  `applied_date` DATE NOT NULL,
  `disbursed_date` DATE NULL,
  `completed_date` DATE NULL,
  `created_by` INT NOT NULL, -- The user processing the request
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_loans_members` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_loans_users` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  INDEX `idx_loans_status` (`status`),
  INDEX `idx_loans_member` (`member_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Loan Installments Table
CREATE TABLE IF NOT EXISTS `loan_installments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `loan_id` INT NOT NULL,
  `installment_number` INT NOT NULL,
  `due_date` DATE NOT NULL,
  `principal_amount` DECIMAL(15, 2) NOT NULL,
  `interest_amount` DECIMAL(15, 2) NOT NULL,
  `total_amount` DECIMAL(15, 2) NOT NULL,
  `paid_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `remaining_amount` DECIMAL(15, 2) NOT NULL,
  `penalty_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `paid_date` DATE NULL,
  `status` ENUM('belum_bayar', 'sebagian', 'lunas', 'telat') NOT NULL DEFAULT 'belum_bayar',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_installments_loans` FOREIGN KEY (`loan_id`) REFERENCES `loans` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `uk_loan_installment` (`loan_id`, `installment_number`),
  INDEX `idx_installments_due` (`due_date`),
  INDEX `idx_installments_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Loan Payments Table
CREATE TABLE IF NOT EXISTS `loan_payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `installment_id` INT NOT NULL,
  `amount_paid` DECIMAL(15, 2) NOT NULL,
  `penalty_paid` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `payment_date` DATE NOT NULL,
  `payment_method` VARCHAR(50) NOT NULL DEFAULT 'cash',
  `notes` TEXT NULL,
  `processed_by` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_payments_installments` FOREIGN KEY (`installment_id`) REFERENCES `loan_installments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_users` FOREIGN KEY (`processed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Penalties Table
CREATE TABLE IF NOT EXISTS `penalties` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `installment_id` INT NOT NULL,
  `amount` DECIMAL(15, 2) NOT NULL,
  `days_late` INT NOT NULL,
  `calculation_date` DATE NOT NULL,
  `status` ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_penalties_installments` FOREIGN KEY (`installment_id`) REFERENCES `loan_installments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Guarantors Table
CREATE TABLE IF NOT EXISTS `guarantors` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `loan_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `nik` VARCHAR(50) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `relationship` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_guarantors_loans` FOREIGN KEY (`loan_id`) REFERENCES `loans` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. SHU Distributions Table
CREATE TABLE IF NOT EXISTS `shu_distributions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `year` INT NOT NULL,
  `total_shu` DECIMAL(15, 2) NOT NULL,
  `member_id` INT NOT NULL,
  `savings_portion` DECIMAL(15, 2) NOT NULL,
  `loans_portion` DECIMAL(15, 2) NOT NULL,
  `total_received` DECIMAL(15, 2) NOT NULL,
  `distributed_date` DATE NULL,
  `status` ENUM('pending', 'distributed') NOT NULL DEFAULT 'pending',
  `created_by` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_shu_members` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_shu_users` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  UNIQUE KEY `uk_member_shu_year` (`member_id`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Cooperative Settings Table
CREATE TABLE IF NOT EXISTS `cooperative_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(100) UNIQUE NOT NULL,
  `setting_value` TEXT NOT NULL,
  `description` TEXT NULL,
  `updated_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_settings_users` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Audit Logs Table
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `action` VARCHAR(255) NOT NULL,
  `table_name` VARCHAR(100) NULL,
  `record_id` INT NULL,
  `old_values` JSON NULL,
  `new_values` JSON NULL,
  `ip_address` VARCHAR(50) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_audit_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================================
-- SEED INITIAL DATA
-- =========================================================================

-- Seed Cooperative Settings
INSERT INTO `cooperative_settings` (`setting_key`, `setting_value`, `description`) VALUES
('min_member_months_for_loan', '1', 'Minimal bulan bergabung sebagai anggota untuk bisa mengajukan pinjaman'),
('loan_multiplier', '3', 'Kelipatan maksimal pinjaman dari total simpanan (pokok + wajib)'),
('loan_max_fixed_limit', '5000000', 'Batas maksimal pinjaman tetap alternatif (Rupiah)'),
('loan_use_fixed_limit', '0', 'Gunakan batas tetap alternatif (1) atau kelipatan simpanan (0)'),
('penalty_rate_per_day', '2000', 'Denda keterlambatan flat per hari (Rupiah)'),
('penalty_rate_percent_monthly', '0.01', 'Denda keterlambatan persentase per bulan (0.01 = 1%)'),
('penalty_use_percent', '0', 'Gunakan denda persentase (1) atau denda flat per hari (0)'),
('early_settlement_penalty_percent', '0.01', 'Denda pelunasan dipercepat (0.01 = 1% dari sisa pokok)'),
('early_settlement_charge_interest', '0', 'Apakah melunasi dipercepat harus bayar bunga berjalan (0 = Tidak, 1 = Ya)'),
('simpanan_pokok_amount', '50000', 'Nominal simpanan pokok yang wajib dibayar sekali di awal'),
('simpanan_wajib_amount', '10000', 'Nominal simpanan wajib per bulan');

-- Seed Standard Users (Password is 'password123', hashed with bcrypt)
-- Bcrypt Hash: $2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6
INSERT INTO `users` (`name`, `email`, `password`, `role`) VALUES
('Administrator Dana', 'admin@danasentra.com', '$2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6', 'admin'),
('Pengurus Koperasi', 'pengurus@danasentra.com', '$2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6', 'pengurus'),
('Bendahara Koperasi', 'bendahara@danasentra.com', '$2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6', 'bendahara'),
('Budi Santoso', 'budi@gmail.com', '$2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6', 'anggota'),
('Siti Aminah', 'siti@gmail.com', '$2a$10$eImiTXuWV51cKddmZXvWjO82Zt7aJjW3b4PjS1N6.G.jEeeU3r5K6', 'anggota');

-- Seed Initial Members
INSERT INTO `members` (`user_id`, `member_number`, `full_name`, `nik`, `address`, `phone`, `email`, `joined_date`, `status`) VALUES
(4, 'DS-0001', 'Budi Santoso', '3301020304050001', 'RT 02 / RW 04, Desa Bojonggede', '081234567890', 'budi@gmail.com', '2026-02-01', 'aktif'),
(5, 'DS-0002', 'Siti Aminah', '3301020304050002', 'RT 01 / RW 04, Desa Bojonggede', '081298765432', 'siti@gmail.com', '2026-03-15', 'aktif');

-- Seed Savings Accounts
INSERT INTO `savings_accounts` (`member_id`, `pokok_balance`, `wajib_balance`, `sukarela_balance`) VALUES
(1, 50000.00, 30000.00, 150000.00), -- Joined 3.5 months ago: Pokok paid (50k), Wajib paid 3x (30k)
(2, 50000.00, 20000.00, 50000.00);  -- Joined 2 months ago: Pokok paid (50k), Wajib paid 2x (20k)

-- Seed Savings Transactions for Budi Santoso
INSERT INTO `savings_transactions` (`member_id`, `transaction_type`, `saving_type`, `amount`, `transaction_date`, `notes`, `created_by`) VALUES
(1, 'deposit', 'pokok', 50000.00, '2026-02-01', 'Simpanan pokok pendaftaran', 3),
(1, 'deposit', 'wajib', 10000.00, '2026-02-01', 'Simpanan wajib Februari', 3),
(1, 'deposit', 'wajib', 10000.00, '2026-03-01', 'Simpanan wajib Maret', 3),
(1, 'deposit', 'wajib', 10000.00, '2026-04-01', 'Simpanan wajib April', 3),
(1, 'deposit', 'sukarela', 200000.00, '2026-02-10', 'Setoran awal tabungan', 3),
(1, 'withdrawal', 'sukarela', 50000.00, '2026-03-12', 'Penarikan kebutuhan mendesak', 3);

-- Seed Savings Transactions for Siti Aminah
INSERT INTO `savings_transactions` (`member_id`, `transaction_type`, `saving_type`, `amount`, `transaction_date`, `notes`, `created_by`) VALUES
(2, 'deposit', 'pokok', 50000.00, '2026-03-15', 'Simpanan pokok pendaftaran', 3),
(2, 'deposit', 'wajib', 10000.00, '2026-03-15', 'Simpanan wajib Maret', 3),
(2, 'deposit', 'wajib', 10000.00, '2026-04-15', 'Simpanan wajib April', 3),
(2, 'deposit', 'sukarela', 50000.00, '2026-04-20', 'Setoran tabungan', 3);
