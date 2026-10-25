-- ============================================================
-- VERA DATABASE - SAMPLE DATA FOR TESTING
-- ============================================================
-- Note: all id columns are varchar(255) with no default value,
-- so every row below supplies an explicit id.

USE vera;

-- ── 1. USERS ─────────────────────────────────────────────────
-- Passwords are BCrypt hashed version of "password123".
-- !! LOCAL TESTING ONLY. These accounts (including admin@vera.test) all share a
-- !! publicly known password - never load this file into a shared or online database.

INSERT INTO users (id, email, phone, full_name, hashed_password, role, is_active, is_verified, is_female_verified, created_at, updated_at) VALUES
('user-passenger1', 'passenger1@vera.test', '+27821000001', 'Aisha Ali',       '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'PASSENGER', true, true, true,  NOW(), NOW()),
('user-passenger2', 'passenger2@vera.test', '+27821000002', 'Busi Dlamini',    '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'PASSENGER', true, true, true,  NOW(), NOW()),
('user-passenger3', 'passenger3@vera.test', '+27821000003', 'Fatima Moosa',    '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'PASSENGER', true, true, true,  NOW(), NOW()),
('user-driver1',    'driver1@vera.test',    '+27821000004', 'Priya Singh',     '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'DRIVER',    true, true, true,  NOW(), NOW()),
('user-driver2',    'driver2@vera.test',    '+27821000005', 'Zanele Khumalo',  '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'DRIVER',    true, true, true,  NOW(), NOW()),
('user-driver3',    'driver3@vera.test',    '+27821000006', 'Ann Smith',       '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'DRIVER',    true, true, true,  NOW(), NOW()),
('user-admin',      'admin@vera.test',      '+27821000007', 'Vera Admin',      '$2a$10$N6fi5tIWcF0eFSxRnTj82eJMa4bveW83j.2.gxjsBcseEEYiufyOO', 'ADMIN',     true, true, true,  NOW(), NOW());

-- Keep the verification workflow column consistent with the flags above
-- (VERIFIED only when BOTH is_verified and is_female_verified are 1).
UPDATE users SET verification_status = 'VERIFIED' WHERE is_verified = 1 AND is_female_verified = 1;

-- ── 2. DRIVERS ───────────────────────────────────────────────

INSERT INTO drivers (id, user_id, vehicle_make, vehicle_model, vehicle_year, vehicle_color, registration_number, license_number, status, rating, total_trips, is_approved, created_at) VALUES
('driver-1', 'user-driver1', 'Toyota', 'Corolla', '2021', 'White',  'KZN 123-456', 'DL-111111', 'ONLINE',  4.9, 120, true, NOW()),
('driver-2', 'user-driver2', 'Honda',  'Jazz',    '2020', 'Silver', 'KZN 789-012', 'DL-222222', 'ONLINE',  4.7, 85,  true, NOW()),
('driver-3', 'user-driver3', 'VW',     'Polo',    '2022', 'Black',  'KZN 345-678', 'DL-333333', 'OFFLINE', 4.8, 200, true, NOW());

-- ── 3. RIDES ─────────────────────────────────────────────────

INSERT INTO rides (id, passenger_id, driver_id, pickup_address, pickup_latitude, pickup_longitude, dropoff_address, dropoff_latitude, dropoff_longitude, status, ride_type, estimated_price, final_price, distance_km, duration_minutes, share_trip_token, created_at, accepted_at, started_at, completed_at) VALUES

-- Completed ride 1
(
  'ride-1', 'user-passenger1', 'driver-1',
  '12 Broad Street, Durban Central', -29.8579, 31.0292,
  'Gateway Theatre of Shopping, Umhlanga', -29.7269, 31.0769,
  'COMPLETED', 'NOW', 85.50, 85.50, 8.9, 22.0,
  'tok_abc123', NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 5 MINUTE,
  NOW() - INTERVAL 2 DAY + INTERVAL 10 MINUTE, NOW() - INTERVAL 2 DAY + INTERVAL 32 MINUTE
),

-- Completed ride 2
(
  'ride-2', 'user-passenger2', 'driver-2',
  'Westville Mall, Westville', -29.8364, 30.9325,
  'King Shaka International Airport', -29.6144, 31.1197,
  'COMPLETED', 'NOW', 210.00, 210.00, 23.5, 45.0,
  'tok_def456', NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 6 MINUTE,
  NOW() - INTERVAL 1 DAY + INTERVAL 12 MINUTE, NOW() - INTERVAL 1 DAY + INTERVAL 57 MINUTE
),

-- Completed ride 3
(
  'ride-3', 'user-passenger3', 'driver-1',
  'Pavilion Shopping Centre, Westville', -29.8401, 30.9401,
  'uShaka Marine World, Durban', -29.8707, 31.0507,
  'COMPLETED', 'NOW', 65.00, 65.00, 6.5, 18.0,
  'tok_ghi789', NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY + INTERVAL 4 MINUTE,
  NOW() - INTERVAL 3 DAY + INTERVAL 8 MINUTE, NOW() - INTERVAL 3 DAY + INTERVAL 26 MINUTE
),

-- Active ride (in progress right now)
(
  'ride-4', 'user-passenger1', 'driver-2',
  'Durban Station, NMR Avenue', -29.8530, 31.0180,
  'Musgrave Centre, Berea', -29.8630, 31.0050,
  'IN_PROGRESS', 'NOW', 45.00, NULL, 4.2, 12.0,
  'tok_live001', NOW() - INTERVAL 15 MINUTE, NOW() - INTERVAL 12 MINUTE,
  NOW() - INTERVAL 8 MINUTE, NULL
),

-- Pending ride (waiting for driver)
(
  'ride-5', 'user-passenger2', NULL,
  'Florida Road, Morningside', -29.8490, 31.0090,
  'Suncoast Casino, Durban', -29.8430, 31.0420,
  'PENDING', 'NOW', 38.50, NULL, 3.8, 10.0,
  'tok_pend001', NOW() - INTERVAL 2 MINUTE, NULL, NULL, NULL
),

-- Cancelled ride
(
  'ride-6', 'user-passenger3', NULL,
  'Ballito Junction, Ballito', -29.5390, 31.2140,
  'La Lucia Mall, Umhlanga', -29.7480, 31.0820,
  'CANCELLED', 'NOW', 175.00, NULL, 19.8, 38.0,
  'tok_can001', NOW() - INTERVAL 4 DAY, NULL, NULL, NULL
);

-- ── 4. EARNINGS ──────────────────────────────────────────────

INSERT INTO earnings (id, driver_id, ride_id, amount, created_at) VALUES
('earning-1', 'driver-1', 'ride-1', 85.50, NOW() - INTERVAL 2 DAY),
('earning-2', 'driver-2', 'ride-2', 210.00, NOW() - INTERVAL 1 DAY),
('earning-3', 'driver-1', 'ride-3', 65.00, NOW() - INTERVAL 3 DAY);

-- ── 5. PAYMENTS ──────────────────────────────────────────────

INSERT INTO payments (id, ride_id, passenger_id, amount, status, payment_method, created_at) VALUES
('payment-1', 'ride-1', 'user-passenger1', 85.50, 'SIMULATED', 'CASH', NOW() - INTERVAL 2 DAY),
('payment-2', 'ride-2', 'user-passenger2', 210.00, 'SIMULATED', 'CASH', NOW() - INTERVAL 1 DAY),
('payment-3', 'ride-3', 'user-passenger3', 65.00, 'SIMULATED', 'CASH', NOW() - INTERVAL 3 DAY);

-- ── 6. RATINGS ───────────────────────────────────────────────

INSERT INTO ratings (id, ride_id, given_by_user_id, given_to_user_id, stars, feedback, created_at) VALUES
-- Passenger rates driver for ride 1
('rating-1', 'ride-1', 'user-passenger1', 'user-driver1', 5, 'Very safe and friendly driver! Felt completely comfortable.', NOW() - INTERVAL 2 DAY),
-- Driver rates passenger for ride 1
('rating-2', 'ride-1', 'user-driver1', 'user-passenger1', 5, 'Great passenger, very punctual.', NOW() - INTERVAL 2 DAY),
-- Passenger rates driver for ride 2
('rating-3', 'ride-2', 'user-passenger2', 'user-driver2', 4, 'Good ride, took a slightly longer route but was safe.', NOW() - INTERVAL 1 DAY),
-- Passenger rates driver for ride 3
('rating-4', 'ride-3', 'user-passenger3', 'user-driver1', 5, 'Excellent! Will definitely book again.', NOW() - INTERVAL 3 DAY);

-- ── 7. SOS ALERTS ────────────────────────────────────────────

INSERT INTO sos_alerts (id, user_id, ride_id, latitude, longitude, resolved, notes, created_at) VALUES
-- Resolved alert from a past ride
('sos-1', 'user-passenger1', 'ride-1', -29.8579, 31.0292, true, 'Passenger accidentally triggered SOS. Confirmed safe.', NOW() - INTERVAL 2 DAY),
-- Unresolved alert (needs admin attention)
('sos-2', 'user-passenger3', NULL, -29.8630, 31.0050, false, 'Passenger felt unsafe walking to pickup point.', NOW() - INTERVAL 1 HOUR);

-- ── Verify all inserts ────────────────────────────────────────
SELECT 'users'     AS table_name, COUNT(*) AS total_records FROM users     UNION ALL
SELECT 'drivers',                  COUNT(*)                  FROM drivers   UNION ALL
SELECT 'rides',                    COUNT(*)                  FROM rides     UNION ALL
SELECT 'earnings',                 COUNT(*)                  FROM earnings  UNION ALL
SELECT 'payments',                 COUNT(*)                  FROM payments  UNION ALL
SELECT 'ratings',                  COUNT(*)                  FROM ratings   UNION ALL
SELECT 'sos_alerts',               COUNT(*)                  FROM sos_alerts;
