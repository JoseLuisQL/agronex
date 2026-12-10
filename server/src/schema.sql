-- ====================================================================
-- SISTEMA AGRONEX V2: DDL RELACIONAL IDEMPOTENTE PARA POSTGRESQL 17
-- Distrito de Andarapa, Andahuaylas, Apurímac, Perú
-- ====================================================================

-- Extensión para generación de UUIDs (compatible con v4 estándar)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabla de deduplicación idempotente de acciones (Offline-First Radical)
CREATE TABLE IF NOT EXISTS applied_actions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    action_type VARCHAR(64) NOT NULL,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Usuarios y Seguridad (RBAC: 'admin' | 'productor')
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dni VARCHAR(8) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(128) NOT NULL,
    phone VARCHAR(15),
    role VARCHAR(16) NOT NULL CHECK (role IN ('admin', 'productor')),
    is_active BOOLEAN DEFAULT TRUE,
    must_change_password BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Migración idempotente para entornos preexistentes
ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(128);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(15);
ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN DEFAULT FALSE;

-- 3. Sesiones activas del sistema (X-AGRO-Token)
CREATE TABLE IF NOT EXISTS sessions (
    token UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- 4. Padrón Oficial de Productores de Palto Hass de Andarapa
CREATE TABLE IF NOT EXISTS producers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    community VARCHAR(64) NOT NULL,
    sector VARCHAR(64) NOT NULL,
    status VARCHAR(16) DEFAULT 'ACTIVO',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Parcelas Georreferenciadas (RN-04: 2000 - 3800 m s.n.m.)
CREATE TABLE IF NOT EXISTS parcels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    name VARCHAR(64) NOT NULL,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    altitude_msnm INTEGER NOT NULL CHECK (altitude_msnm BETWEEN 2000 AND 3800),
    total_area_m2 NUMERIC(12, 2) NOT NULL,
    irrigation_type VARCHAR(32) NOT NULL,
    status VARCHAR(16) DEFAULT 'ACTIVA',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Lotes Agronómicos de Palto (RN-01: Inmutable, RN-05: Eliminación lógica)
CREATE TABLE IF NOT EXISTS lots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    parcel_id UUID NOT NULL REFERENCES parcels(id) ON DELETE RESTRICT,
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    code VARCHAR(32) UNIQUE NOT NULL,
    variety VARCHAR(16) DEFAULT 'HASS',
    rootstock VARCHAR(32) NOT NULL,
    tree_count INTEGER NOT NULL CHECK (tree_count > 0),
    year_planted INTEGER NOT NULL,
    area_m2 NUMERIC(12, 2) NOT NULL,
    qr_token UUID UNIQUE DEFAULT uuid_generate_v4(),
    is_public_trace_active BOOLEAN DEFAULT FALSE,
    status VARCHAR(16) DEFAULT 'ACTIVO',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Los pasaportes QR nacen privados: el administrador los publica solo tras
-- confirmar que la autorización del titular quedó registrada.
ALTER TABLE lots ALTER COLUMN is_public_trace_active SET DEFAULT FALSE;

-- 7. Actividades del Cuaderno de Campo (7 Labores de Palto Hass)
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE RESTRICT,
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    type VARCHAR(32) NOT NULL,
    date DATE NOT NULL,
    description TEXT,
    specific_data JSONB NOT NULL,
    is_audited BOOLEAN DEFAULT FALSE,
    audited_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE,
    deleted_by UUID REFERENCES users(id),
    delete_reason TEXT
);

-- Migración segura para bases de datos existentes
ALTER TABLE activities ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES users(id);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS delete_reason TEXT;

-- Programación y control de labores: retrasos, repeticiones y correcciones
ALTER TABLE activities ADD COLUMN IF NOT EXISTS scheduled_date DATE;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS responsible_name VARCHAR(120);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS schedule_id UUID;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS repetition_of_activity_id UUID;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS corrects_activity_id UUID;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS correction_reason TEXT;

-- 7b. Programación de Labores Agrícolas (Planificación y Control de Retrasos)
CREATE TABLE IF NOT EXISTS labor_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    activity_type VARCHAR(32) NOT NULL,
    planned_date DATE NOT NULL,
    responsible_name VARCHAR(120),
    notes TEXT,
    status VARCHAR(16) DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE', 'EJECUTADA', 'CANCELADA')),
    executed_activity_id UUID,
    executed_date DATE,
    repetition_of_schedule_id UUID,
    reprogrammed_from_id UUID,
    cancel_reason TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_labor_schedules_lot ON labor_schedules(lot_id, planned_date);
CREATE INDEX IF NOT EXISTS idx_labor_schedules_producer ON labor_schedules(producer_id, planned_date);
CREATE INDEX IF NOT EXISTS idx_labor_schedules_status ON labor_schedules(status, planned_date) WHERE status = 'PENDIENTE';

-- 7c. Acceso a Mercados: Requisitos de Certificación por Productor
CREATE TABLE IF NOT EXISTS certification_requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE CASCADE,
    certification_type VARCHAR(24) NOT NULL CHECK (certification_type IN ('GLOBALGAP', 'SENASA_BPA', 'ORGANICO', 'FAIRTRADE', 'OTRO')),
    certification_product VARCHAR(24) DEFAULT 'PALTA_HASS' CHECK (certification_product IN ('PALTA_HASS', 'PALTA', 'OTRO')),
    institution VARCHAR(120),
    catalog_item_id VARCHAR(120),
    catalog_version VARCHAR(80),
    requirement_code VARCHAR(80),
    requirement VARCHAR(300) NOT NULL,
    is_mandatory BOOLEAN DEFAULT TRUE,
    evidence_required BOOLEAN DEFAULT FALSE,
    evidence_attachments JSONB DEFAULT '[]'::jsonb,
    status VARCHAR(16) DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE', 'EN_PROCESO', 'CUMPLIDO', 'NO_APLICA')),
    notes TEXT,
    due_date DATE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_cert_requirements_producer ON certification_requirements(producer_id, certification_type);

ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS certification_product VARCHAR(24) DEFAULT 'PALTA_HASS';
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS institution VARCHAR(120);
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS catalog_item_id VARCHAR(120);
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS catalog_version VARCHAR(80);
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS requirement_code VARCHAR(80);
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS is_mandatory BOOLEAN DEFAULT TRUE;
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS evidence_required BOOLEAN DEFAULT FALSE;
ALTER TABLE certification_requirements ADD COLUMN IF NOT EXISTS evidence_attachments JSONB DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS idx_cert_requirements_catalog ON certification_requirements(producer_id, certification_type, certification_product) WHERE catalog_item_id IS NOT NULL;
DROP INDEX IF EXISTS idx_cert_requirements_catalog_unique;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cert_requirements_catalog_product_unique
    ON certification_requirements(producer_id, certification_type, certification_product, catalog_item_id)
    WHERE catalog_item_id IS NOT NULL;

-- 7d. Acceso a Mercados: Compradores Contactados y Oportunidades (Atribución QR)
CREATE TABLE IF NOT EXISTS buyer_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE CASCADE,
    lot_id UUID REFERENCES lots(id) ON DELETE SET NULL,
    company_name VARCHAR(160) NOT NULL,
    contact_name VARCHAR(120),
    phone VARCHAR(24),
    email VARCHAR(160),
    country VARCHAR(80),
    channel VARCHAR(80),
    origin VARCHAR(16) NOT NULL CHECK (origin IN ('QR_PUBLICO', 'REFERENCIA', 'FERIA', 'PROSPECCION', 'OTRO')),
    status VARCHAR(16) DEFAULT 'CONTACTADO' CHECK (status IN ('CONTACTADO', 'INTERESADO', 'NEGOCIACION', 'OPORTUNIDAD', 'CERRADO', 'DESCARTADO')),
    contact_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_buyer_contacts_producer ON buyer_contacts(producer_id, contact_date DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_contacts_origin ON buyer_contacts(origin) WHERE origin = 'QR_PUBLICO';

-- 8. Evidencias Fotográficas de Campo
-- Red de seguridad: ON DELETE RESTRICT en activity_id para rechazar borrado físico si existen evidencias
CREATE TABLE IF NOT EXISTS evidences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE RESTRICT,
    lot_id UUID NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
    remote_url TEXT,
    upload_status VARCHAR(16) DEFAULT 'PENDING' CHECK (upload_status IN ('PENDING', 'UPLOADED', 'FAILED')),
    caption TEXT,
    captured_at TIMESTAMP WITH TIME ZONE NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_remote_url_clean CHECK (remote_url IS NULL OR (remote_url NOT LIKE 'data:%' AND remote_url NOT LIKE 'file:%'))
);

-- Migración segura para bases de datos existentes
ALTER TABLE evidences ALTER COLUMN remote_url DROP NOT NULL;
ALTER TABLE evidences ADD COLUMN IF NOT EXISTS upload_status VARCHAR(16) DEFAULT 'PENDING'
    CHECK (upload_status IN ('PENDING', 'UPLOADED', 'FAILED'));
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'check_remote_url_clean'
    ) THEN
        -- Limpiar URLs de evidencias heredadas con formato local o base64 antes de activar el constraint
        UPDATE evidences
        SET remote_url = NULL, upload_status = 'PENDING'
        WHERE remote_url LIKE 'data:%' OR remote_url LIKE 'file:%';

        ALTER TABLE evidences ADD CONSTRAINT check_remote_url_clean
            CHECK (remote_url IS NULL OR (remote_url NOT LIKE 'data:%' AND remote_url NOT LIKE 'file:%'));
    END IF;
END $$;

-- Auditoria tecnica de evidencias (accion EVIDENCE_AUDIT, solo admin):
-- solo evidencias con audit_status = 'APROBADO' se publican en el portal publico
ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audit_status VARCHAR(16)
    CHECK (audit_status IS NULL OR audit_status IN ('APROBADO', 'RECHAZADO'));
ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_by UUID REFERENCES users(id);
ALTER TABLE evidences ADD COLUMN IF NOT EXISTS audited_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX IF NOT EXISTS idx_evidences_audit_status ON evidences (audit_status) WHERE audit_status IS NOT NULL;

-- 9. Instrumentos Científicos de Investigación (Tesis Andarapa N=14 muestra / N=60 total)
CREATE TABLE IF NOT EXISTS research_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    producer_id UUID NOT NULL REFERENCES producers(id) ON DELETE RESTRICT,
    instrument_type VARCHAR(32) NOT NULL,
    phase VARCHAR(16) NOT NULL CHECK (phase IN ('PRETEST', 'POSTEST')),
    responses JSONB NOT NULL,
    total_score NUMERIC(6, 2) NOT NULL,
    evaluated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    evaluated_by UUID NOT NULL REFERENCES users(id)
);

-- Índices de alto rendimiento
CREATE INDEX IF NOT EXISTS idx_applied_actions_user ON applied_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_lot_date ON activities(lot_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_not_deleted ON activities(lot_id, date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_lots_qr_token ON lots(qr_token);
CREATE INDEX IF NOT EXISTS idx_evidences_activity ON evidences(activity_id);
CREATE INDEX IF NOT EXISTS idx_evidences_upload_status ON evidences(upload_status);
CREATE INDEX IF NOT EXISTS idx_parcels_producer ON parcels(producer_id);
CREATE INDEX IF NOT EXISTS idx_lots_producer ON lots(producer_id);


-- Feedback publico del portal de trazabilidad (POST /api/trace/:token/feedback)
CREATE TABLE IF NOT EXISTS consumer_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lot_id UUID REFERENCES lots(id) ON DELETE CASCADE,
    qr_token UUID NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_consumer_feedback_qr_token ON consumer_feedback (qr_token);

-- 10. Configuración del sistema y modo de mantenimiento
CREATE TABLE IF NOT EXISTS system_settings (
    id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
    maintenance_mode BOOLEAN DEFAULT FALSE,
    maintenance_message TEXT DEFAULT '',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(128)
);
INSERT INTO system_settings (id, maintenance_mode, maintenance_message)
VALUES ('default', FALSE, '')
ON CONFLICT (id) DO NOTHING;

-- 11. Auditoría del sistema (Cambios de modo, mantenimiento y restablecimiento de datos)
CREATE TABLE IF NOT EXISTS system_audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    action VARCHAR(64) NOT NULL,
    previous_mode VARCHAR(32),
    new_mode VARCHAR(32) NOT NULL,
    executed_by VARCHAR(128) NOT NULL,
    reason TEXT,
    details TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_system_audit_logs_created_at ON system_audit_logs (created_at DESC);


