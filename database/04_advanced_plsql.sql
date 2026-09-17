-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 04_advanced_plsql.sql
-- Description: Stored Procedures, Functions, State Triggers, and Materialized Views
-- Standards: Strongly-typed parameters, Bind Variable Safety, Autonomous Validation
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET SERVEROUTPUT ON
SET FEEDBACK ON

-- 1. Optimized Dispatch View
CREATE OR REPLACE VIEW vw_pending_emergencies AS
SELECT r.request_id,
       v.name AS victim_name,
       r.request_type,
       r.priority,
       r.request_time,
       r.status
FROM emergency_request r
JOIN victim v ON v.victim_id = r.victim_id
WHERE r.status IN ('PENDING','ASSIGNED','IN_PROGRESS');

SELECT *
FROM vw_pending_emergencies
ORDER BY request_time;

-- 2. Performance & FK Acceleration Indexes
CREATE INDEX idx_victim_zone
ON victim(zone_id);

CREATE INDEX idx_request_victim
ON emergency_request(victim_id);

CREATE INDEX idx_request_priority_status
ON emergency_request(priority, status);

CREATE INDEX idx_assignment_team
ON rescue_assignment(team_id);

CREATE INDEX idx_operation_location
ON rescue_operation(location_id);

CREATE INDEX idx_distribution_resource
ON resource_distribution(resource_id);

-- 3. Procedure: Register Emergency Request (Parameterized)
CREATE OR REPLACE PROCEDURE register_emergency_request (
    p_victim_id IN NUMBER,
    p_request_type IN VARCHAR2,
    p_priority IN VARCHAR2,
    p_description IN VARCHAR2
) AS
    v_request_id NUMBER;
BEGIN
    v_request_id := seq_request.NEXTVAL;

    INSERT INTO emergency_request
        (request_id, victim_id, request_type, priority,
         description, request_time, status)
    VALUES
        (v_request_id, p_victim_id, UPPER(p_request_type),
         UPPER(p_priority), p_description, SYSTIMESTAMP, 'PENDING');

    COMMIT;
    DBMS_OUTPUT.PUT_LINE(
        'Emergency request created. Request ID = ' || v_request_id
    );
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('Error: ' || SQLERRM);
END;
/

-- 4. Procedure: Assign Response Team (Parameterized)
CREATE OR REPLACE PROCEDURE assign_response_team (
    p_request_id IN NUMBER,
    p_team_id IN NUMBER
) AS
    v_assign_id NUMBER;
BEGIN
    v_assign_id := seq_assign.NEXTVAL;

    INSERT INTO rescue_assignment
        (assign_id, request_id, team_id, assign_time, status)
    VALUES
        (v_assign_id, p_request_id, p_team_id,
         SYSTIMESTAMP, 'ASSIGNED');

    UPDATE emergency_request
    SET status = 'ASSIGNED'
    WHERE request_id = p_request_id;

    COMMIT;
    DBMS_OUTPUT.PUT_LINE(
        'Team assigned. Assignment ID = ' || v_assign_id
    );
EXCEPTION
    WHEN DUP_VAL_ON_INDEX THEN
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE(
            'This team is already assigned to the request.'
        );
    WHEN OTHERS THEN
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('Error: ' || SQLERRM);
END;
/

-- 5. Function: Get Shelter Availability (Deterministic calculation)
CREATE OR REPLACE FUNCTION get_shelter_availability (
    p_shelter_id IN NUMBER
) RETURN NUMBER
AS
    v_available NUMBER;
BEGIN
    SELECT capacity - current_occupancy
    INTO v_available
    FROM shelter
    WHERE shelter_id = p_shelter_id;

    RETURN v_available;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RETURN NULL;
END;
/

-- 6. Procedure: Distribute Resource (Safe allocation & audit)
CREATE OR REPLACE PROCEDURE distribute_resource (
    p_resource_id IN NUMBER,
    p_shelter_id IN NUMBER,
    p_camp_id IN NUMBER,
    p_quantity IN NUMBER,
    p_distributed_by IN VARCHAR2
) AS
    v_dist_id NUMBER;
BEGIN
    IF p_quantity <= 0 THEN
        RAISE_APPLICATION_ERROR(
            -20001, 'Quantity must be greater than zero.'
        );
    END IF;

    IF (p_shelter_id IS NULL AND p_camp_id IS NULL)
       OR (p_shelter_id IS NOT NULL AND p_camp_id IS NOT NULL) THEN
        RAISE_APPLICATION_ERROR(
            -20002, 'Specify exactly one destination.'
        );
    END IF;

    v_dist_id := seq_dist.NEXTVAL;

    INSERT INTO resource_distribution
        (dist_id, resource_id, shelter_id, camp_id,
         quantity, dist_date, distributed_by)
    VALUES
        (v_dist_id, p_resource_id, p_shelter_id, p_camp_id,
         p_quantity, SYSDATE, p_distributed_by);

    COMMIT;
    DBMS_OUTPUT.PUT_LINE(
        'Distribution created. Distribution ID = ' || v_dist_id
    );
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        DBMS_OUTPUT.PUT_LINE('Error: ' || SQLERRM);
END;
/

-- 7. Trigger: Synchronize Request Status
CREATE OR REPLACE TRIGGER trg_assignment_status
AFTER INSERT OR UPDATE OF status ON rescue_assignment
FOR EACH ROW
BEGIN
    IF :NEW.status IN ('ASSIGNED','ACCEPTED') THEN
        UPDATE emergency_request
        SET status = 'ASSIGNED'
        WHERE request_id = :NEW.request_id
          AND status = 'PENDING';

    ELSIF :NEW.status = 'COMPLETED' THEN
        UPDATE emergency_request
        SET status = 'RESOLVED'
        WHERE request_id = :NEW.request_id;
    END IF;
END;
/

-- 8. Triggers: Validate EER Subtype Specialization (Disjoint Total constraint)
CREATE OR REPLACE TRIGGER trg_flood_type
BEFORE INSERT OR UPDATE ON flood
FOR EACH ROW
DECLARE
    v_type disaster.type%TYPE;
BEGIN
    SELECT type
    INTO v_type
    FROM disaster
    WHERE disaster_id = :NEW.disaster_id;

    IF UPPER(v_type) <> 'FLOOD' THEN
        RAISE_APPLICATION_ERROR(
            -20011, 'Flood subtype requires disaster type FLOOD.'
        );
    END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_earthquake_type
BEFORE INSERT OR UPDATE ON earthquake
FOR EACH ROW
DECLARE
    v_type disaster.type%TYPE;
BEGIN
    SELECT type
    INTO v_type
    FROM disaster
    WHERE disaster_id = :NEW.disaster_id;

    IF UPPER(v_type) <> 'EARTHQUAKE' THEN
        RAISE_APPLICATION_ERROR(
            -20012,
            'Earthquake subtype requires disaster type EARTHQUAKE.'
        );
    END IF;
END;
/

CREATE OR REPLACE TRIGGER trg_cyclone_type
BEFORE INSERT OR UPDATE ON cyclone
FOR EACH ROW
DECLARE
    v_type disaster.type%TYPE;
BEGIN
    SELECT type
    INTO v_type
    FROM disaster
    WHERE disaster_id = :NEW.disaster_id;

    IF UPPER(v_type) <> 'CYCLONE' THEN
        RAISE_APPLICATION_ERROR(
            -20013,
            'Cyclone subtype requires disaster type CYCLONE.'
        );
    END IF;
END;
/
