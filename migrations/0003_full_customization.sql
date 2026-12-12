-- Personalizacao visual completa e textos da placa QR Code

ALTER TABLE program_settings ADD COLUMN logo_image_key TEXT NOT NULL DEFAULT '';
ALTER TABLE program_settings ADD COLUMN primary_color TEXT NOT NULL DEFAULT '#B45309';
ALTER TABLE program_settings ADD COLUMN surface_dark_color TEXT NOT NULL DEFAULT '#24160E';
ALTER TABLE program_settings ADD COLUMN qr_steps_text TEXT NOT NULL DEFAULT '1. Escaneie   2. Receba seu número   3. Acumule no balcão';
ALTER TABLE program_settings ADD COLUMN qr_poster_footer TEXT NOT NULL DEFAULT 'Apresente seu número no balcão a cada compra.';
