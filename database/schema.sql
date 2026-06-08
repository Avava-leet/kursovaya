-- =====================================================
-- РЫБОЛОВНАЯ ФИРМА - СХЕМА БАЗЫ ДАННЫХ
-- PostgreSQL
-- =====================================================

-- 1. СУДА (ТРАУЛЕРЫ)
CREATE TABLE IF NOT EXISTS vessels (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL UNIQUE,
    vessel_type VARCHAR(50) NOT NULL CHECK (vessel_type IN ('ordinary', 'refrigerated', 'flagship')),
    displacement DECIMAL(10,2) NOT NULL CHECK (displacement > 0),
    built_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. КАПИТАНЫ / ПОЛЬЗОВАТЕЛИ СИСТЕМЫ
CREATE TABLE IF NOT EXISTS captains (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(200) NOT NULL,
    login VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'captain' CHECK (role IN ('captain', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. МЕСТА ЛОВА
CREATE TABLE IF NOT EXISTS fishing_locations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. ВИДЫ РЫБ
CREATE TABLE IF NOT EXISTS fish_species (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- 5. РЕЙСЫ
CREATE TABLE IF NOT EXISTS voyages (
    id SERIAL PRIMARY KEY,
    voyage_code VARCHAR(50) UNIQUE NOT NULL,
    vessel_id INTEGER NOT NULL REFERENCES vessels(id) ON DELETE CASCADE,
    captain_id INTEGER NOT NULL REFERENCES captains(id) ON DELETE RESTRICT,
    departure_date DATE NOT NULL,
    return_date DATE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    total_catch_kg DECIMAL(12,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_dates CHECK (return_date IS NULL OR (return_date >= departure_date AND (return_date - departure_date) <= 15))
);

-- 6. ПОСЕЩЕНИЯ МЕСТ ЛОВА В РАМКАХ РЕЙСА
CREATE TABLE IF NOT EXISTS voyage_locations (
    id SERIAL PRIMARY KEY,
    voyage_id INTEGER NOT NULL REFERENCES voyages(id) ON DELETE CASCADE,
    location_id INTEGER NOT NULL REFERENCES fishing_locations(id) ON DELETE RESTRICT,
    arrival_date DATE NOT NULL,
    departure_date DATE,
    CONSTRAINT valid_location_dates CHECK (departure_date IS NULL OR departure_date >= arrival_date)
);

-- 7. УЛОВ (РЫБА, ПОЙМАННАЯ В КОНКРЕТНОМ МЕСТЕ В КОНКРЕТНОМ РЕЙСЕ)
CREATE TABLE IF NOT EXISTS catches (
    id SERIAL PRIMARY KEY,
    voyage_id INTEGER NOT NULL REFERENCES voyages(id) ON DELETE CASCADE,
    voyage_location_id INTEGER REFERENCES voyage_locations(id) ON DELETE SET NULL,
    species_id INTEGER NOT NULL REFERENCES fish_species(id) ON DELETE RESTRICT,
    weight_kg DECIMAL(10,2) NOT NULL CHECK (weight_kg > 0),
    catch_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. ЖУРНАЛ ДЕЙСТВИЙ ПОЛЬЗОВАТЕЛЕЙ (АУДИТ)
CREATE TABLE IF NOT EXISTS audit_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES captains(id) ON DELETE SET NULL,
    user_login VARCHAR(50),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INTEGER,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ИНДЕКСЫ
CREATE INDEX IF NOT EXISTS idx_voyages_vessel ON voyages(vessel_id);
CREATE INDEX IF NOT EXISTS idx_voyages_captain ON voyages(captain_id);
CREATE INDEX IF NOT EXISTS idx_voyages_departure ON voyages(departure_date);
CREATE INDEX IF NOT EXISTS idx_catches_voyage ON catches(voyage_id);
CREATE INDEX IF NOT EXISTS idx_catches_species ON catches(species_id);
CREATE INDEX IF NOT EXISTS idx_catches_date ON catches(catch_date);
CREATE INDEX IF NOT EXISTS idx_voyage_locations_voyage ON voyage_locations(voyage_id);
CREATE INDEX IF NOT EXISTS idx_voyage_locations_location ON voyage_locations(location_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at);
