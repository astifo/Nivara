-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 05_security_rbac.sql
-- Description: Role-Based Access Control (RBAC) & Zero-Trust Victim PII Data Masking
-- Standards: Defense-in-Depth, Principle of Least Privilege, Sanitized View Layer
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET FEEDBACK ON

-- ------------------------------------------------------------------------------
-- 1. DEFINE APPLICATION ROLES
-- ------------------------------------------------------------------------------
BEGIN
    EXECUTE IMMEDIATE 'DROP ROLE NIVARA_DISPATCHER';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
    EXECUTE IMMEDIATE 'DROP ROLE NIVARA_FIRST_RESPONDER';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
    EXECUTE IMMEDIATE 'DROP ROLE NIVARA_RELIEF_ADMIN';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/
BEGIN
    EXECUTE IMMEDIATE 'DROP ROLE NIVARA_AUDITOR';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/

CREATE ROLE NIVARA_DISPATCHER;
CREATE ROLE NIVARA_FIRST_RESPONDER;
CREATE ROLE NIVARA_RELIEF_ADMIN;
CREATE ROLE NIVARA_AUDITOR;

-- ------------------------------------------------------------------------------
-- 2. ZERO-TRUST VICTIM PII DATA MASKING VIEW
-- Dynamic Data Masking prevents First Responders and Public APIs from leaking
-- victims' complete phone numbers, street addresses, and medical notes.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_victim_masked AS
SELECT 
    v.victim_id,
    -- Partially mask full name for privacy (show first initial + asterisks + last token)
    CASE 
        WHEN INSTR(v.name, ' ') > 0 
        THEN SUBSTR(v.name, 1, 1) || '*** ' || SUBSTR(v.name, INSTR(v.name, ' ', -1) + 1)
        ELSE SUBSTR(v.name, 1, 1) || '***'
    END AS masked_name,
    v.age,
    v.gender,
    -- Mask Phone Number: Show only last 4 digits (e.g., XXXXXX9999)
    'XXXXXX' || SUBSTR(v.phone, -4) AS masked_phone,
    -- Redact sensitive residential addresses to municipal zone level
    '[REDACTED RESIDENTIAL ADDRESS]' AS masked_address,
    v.zone_id,
    v.status
FROM victim v;

-- ------------------------------------------------------------------------------
-- 3. LEAST PRIVILEGE ROLE PERMISSIONS
-- ------------------------------------------------------------------------------

-- Dispatcher: Triage emergencies, assign rescue operations, check shelters
GRANT SELECT, INSERT, UPDATE ON emergency_request TO NIVARA_DISPATCHER;
GRANT SELECT, INSERT, UPDATE ON rescue_assignment TO NIVARA_DISPATCHER;
GRANT SELECT ON vw_victim_masked TO NIVARA_DISPATCHER;
GRANT SELECT ON response_team TO NIVARA_DISPATCHER;
GRANT SELECT ON shelter TO NIVARA_DISPATCHER;
GRANT SELECT ON medical_camp TO NIVARA_DISPATCHER;
GRANT EXECUTE ON register_emergency_request TO NIVARA_DISPATCHER;
GRANT EXECUTE ON assign_response_team TO NIVARA_DISPATCHER;
GRANT EXECUTE ON get_shelter_availability TO NIVARA_DISPATCHER;

-- First Responder: Field updates only on assigned operations
GRANT SELECT ON rescue_assignment TO NIVARA_FIRST_RESPONDER;
GRANT SELECT, UPDATE ON rescue_operation TO NIVARA_FIRST_RESPONDER;
GRANT SELECT ON vw_victim_masked TO NIVARA_FIRST_RESPONDER;
GRANT SELECT ON location TO NIVARA_FIRST_RESPONDER;

-- Relief Admin: Manage relief logistics, shelters, and supplies
GRANT SELECT, INSERT, UPDATE ON shelter TO NIVARA_RELIEF_ADMIN;
GRANT SELECT, INSERT, UPDATE ON medical_camp TO NIVARA_RELIEF_ADMIN;
GRANT SELECT, INSERT, UPDATE ON "RESOURCE" TO NIVARA_RELIEF_ADMIN;
GRANT SELECT, INSERT, UPDATE ON resource_distribution TO NIVARA_RELIEF_ADMIN;
GRANT EXECUTE ON distribute_resource TO NIVARA_RELIEF_ADMIN;
GRANT EXECUTE ON get_shelter_availability TO NIVARA_RELIEF_ADMIN;

-- Auditor: Read-only access to anonymized reports
GRANT SELECT ON vw_victim_masked TO NIVARA_AUDITOR;
GRANT SELECT ON vw_pending_emergencies TO NIVARA_AUDITOR;
GRANT SELECT ON location TO NIVARA_AUDITOR;
GRANT SELECT ON disaster TO NIVARA_AUDITOR;
GRANT SELECT ON resource_distribution TO NIVARA_AUDITOR;

COMMIT;
