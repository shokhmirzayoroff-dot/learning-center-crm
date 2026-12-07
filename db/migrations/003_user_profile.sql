-- 003: profile details for every user.
-- father_phone / mother_phone are used for students (parents' contacts).

ALTER TABLE users ADD COLUMN photo_path   TEXT; -- file name inside the uploads folder
ALTER TABLE users ADD COLUMN birth_date   TEXT; -- 'YYYY-MM-DD'
ALTER TABLE users ADD COLUMN address      TEXT;
ALTER TABLE users ADD COLUMN father_phone TEXT;
ALTER TABLE users ADD COLUMN mother_phone TEXT;
