-- Esquema de SAFEPARK. Se ejecuta al iniciar (CREATE IF NOT EXISTS), por lo que es seguro repetirlo.
-- users.photo guarda SOLO el nombre del archivo; las imágenes viven en storage/photos (fuera de public).
CREATE TABLE IF NOT EXISTS users(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  nombres VARCHAR(120), ap_paterno VARCHAR(120), ap_materno VARCHAR(120),
  matricula VARCHAR(50) UNIQUE,
  employee_id VARCHAR(50) UNIQUE,
  tipo_personal VARCHAR(50),
  programa VARCHAR(120),
  email VARCHAR(255) NOT NULL UNIQUE,
  pending_email VARCHAR(255),
  telefono VARCHAR(30),
  pass_hash VARCHAR(255) NOT NULL,
  photo VARCHAR(255),
  verified INT DEFAULT 0,
  active INT DEFAULT 1,
  created_at VARCHAR(40)
);
CREATE TABLE IF NOT EXISTS vehicles(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  tipo VARCHAR(30) DEFAULT 'moto',
  placa VARCHAR(30), marca VARCHAR(60), modelo VARCHAR(60), color VARCHAR(40),
  cilindraje INT,
  accesorios TEXT,
  active INT DEFAULT 1,
  KEY ix_v_user(user_id)
);
CREATE TABLE IF NOT EXISTS tokens(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT,
  hash VARCHAR(255),
  purpose VARCHAR(50),
  data TEXT,
  expires BIGINT,
  KEY ix_t_hash(hash)
);
CREATE TABLE IF NOT EXISTS rfid_cards(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  uid VARCHAR(64) NOT NULL UNIQUE,
  user_id BIGINT,
  vehicle_id BIGINT,
  active INT DEFAULT 1,
  assigned_at VARCHAR(40),
  deactivated_at VARCHAR(40)
);
CREATE TABLE IF NOT EXISTS rfid_log(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  uid VARCHAR(64), user_id BIGINT, vehicle_id BIGINT,
  action VARCHAR(50), admin_id BIGINT, at VARCHAR(40)
);
CREATE TABLE IF NOT EXISTS access_log(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  vehicle_id BIGINT,
  uid VARCHAR(64), tipo VARCHAR(30), at VARCHAR(40), day VARCHAR(20),
  source VARCHAR(30), status VARCHAR(20) DEFAULT 'ok',
  KEY ix_al(user_id,vehicle_id,id)
);
CREATE TABLE IF NOT EXISTS scans(
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  uid VARCHAR(64), at VARCHAR(40)
);
CREATE TABLE IF NOT EXISTS settings(
  k VARCHAR(100) PRIMARY KEY,
  v TEXT
);
INSERT IGNORE INTO settings (k, v) VALUES ('whatsapp_enabled', '1');