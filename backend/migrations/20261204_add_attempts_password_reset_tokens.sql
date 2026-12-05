-- Ejecutar una sola vez sobre bases de datos que ya tengan password_reset_tokens.
-- Requiere MariaDB 10.4 o compatible.
ALTER TABLE password_reset_tokens
    ADD COLUMN IF NOT EXISTS attempts TINYINT UNSIGNED NOT NULL DEFAULT 0;
