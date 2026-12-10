-- ====================================================================
-- SEED DATA DE DESARROLLO Y DEMO AGRONEX V2
-- Distrito de Andarapa, Apurímac, Perú
-- ====================================================================

-- 1. Usuarios demo (Admin y Productor con hash bcrypt de 12 rondas)
INSERT INTO users (id, dni, password_hash, name, phone, role, is_active)
VALUES
    ('aaaa0000-0000-4000-8000-000000000001', '10000001', '$2b$12$rvRbzWocodQZynN/T78ExuEOxBzPWaTvBmX/0mzbfAKw1EIRER2bO', 'Ing. Administrador Agrícola', '987654321', 'admin', TRUE),
    ('bbbb0000-0000-4000-8000-000000000002', '20000002', '$2b$12$rvRbzWocodQZynN/T78ExuEOxBzPWaTvBmX/0mzbfAKw1EIRER2bO', 'Don Fortunato Quispe', '984112233', 'productor', TRUE)
ON CONFLICT (dni) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- 2. Padrón del Productor
INSERT INTO producers (id, user_id, community, sector, status)
VALUES 
    ('c0000000-0000-4000-8000-000000000001', 'bbbb0000-0000-4000-8000-000000000002', 'Huancas', 'Chuspi', 'ACTIVO')
ON CONFLICT (user_id) DO NOTHING;

-- 3. Parcela de Palto Hass en Andarapa (RN-04: altitud entre 2000 y 3800)
INSERT INTO parcels (id, producer_id, name, latitude, longitude, altitude_msnm, total_area_m2, irrigation_type, status)
VALUES 
    ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Parcela Chuspi Alta', -13.5823000, -73.3541000, 2850, 12500.00, 'GOTEO', 'ACTIVA')
ON CONFLICT (id) DO NOTHING;

-- 4. Lote de Palto Hass con QR Token
INSERT INTO lots (id, parcel_id, producer_id, code, variety, rootstock, tree_count, year_planted, area_m2, qr_token, is_public_trace_active, status)
VALUES 
    ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'LOTE-AND-001', 'HASS', 'Zutano', 320, 2021, 5000.00, '55555555-5555-4555-8555-555555555555', TRUE, 'ACTIVO')
ON CONFLICT (code) DO NOTHING;

-- 5. Actividad inicial de Poda y Cosecha de muestra
INSERT INTO activities (id, lot_id, producer_id, type, date, description, specific_data, is_audited)
VALUES 
    ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'PODA', CURRENT_DATE - INTERVAL '15 days', 'Poda de aclareo y mantenimiento post-cosecha', '{"pruningType": "MANTENIMIENTO", "toolsDisinfected": true, "wasteTreated": true}', TRUE),
    ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'COSECHA', CURRENT_DATE - INTERVAL '2 days', 'Cosecha de exportación calibrada', '{"totalKg": 1700, "boxCount": 85, "dryMatterPercentage": 23.4, "destiny": "EXPORTACION"}', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 6. Evidencias fotográficas de muestra
INSERT INTO evidences (id, activity_id, lot_id, remote_url, upload_status, caption, captured_at)
VALUES 
    ('10000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=800', 'UPLOADED', 'Frutos de palto Hass seleccionados con MS 23.4%', CURRENT_TIMESTAMP - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;
