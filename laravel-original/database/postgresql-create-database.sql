-- Jalankan di pgAdmin sebagai role yang memiliki CREATEDB.
CREATE DATABASE our_little_archive
    WITH ENCODING = 'UTF8'
    TEMPLATE = template0;

-- Opsional: jalankan setelah connect ke database our_little_archive.
-- Ganti password sebelum digunakan.
-- CREATE USER archive_user WITH PASSWORD 'ganti_password_kuat';
-- GRANT ALL PRIVILEGES ON DATABASE our_little_archive TO archive_user;
-- GRANT USAGE, CREATE ON SCHEMA public TO archive_user;
