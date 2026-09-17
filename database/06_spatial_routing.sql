-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 06_spatial_routing.sql
-- Description: Geo-Spatial Haversine Routing Engine for Rapid Incident Dispatch
-- Standards: Great-Circle Spherical Geodesic Distance (WGS84 Earth Radius = 6371 km)
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET SERVEROUTPUT ON
SET FEEDBACK ON

-- ------------------------------------------------------------------------------
-- 1. HAVERSINE GREAT-CIRCLE DISTANCE FUNCTION (Kilometers)
-- Returns the direct spherical distance between two coordinate pairs (lat, lon)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_haversine_distance_km (
    p_lat1 IN NUMBER,
    p_lon1 IN NUMBER,
    p_lat2 IN NUMBER,
    p_lon2 IN NUMBER
) RETURN NUMBER DETERMINISTIC
IS
    c_earth_radius_km CONSTANT NUMBER := 6371.0;
    c_pi CONSTANT NUMBER := 3.14159265358979323846;
    
    v_dlat NUMBER;
    v_dlon NUMBER;
    v_lat1_rad NUMBER;
    v_lat2_rad NUMBER;
    v_a NUMBER;
    v_c NUMBER;
BEGIN
    -- Input boundary validation
    IF p_lat1 IS NULL OR p_lon1 IS NULL OR p_lat2 IS NULL OR p_lon2 IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- Convert decimal degrees to radians
    v_lat1_rad := p_lat1 * (c_pi / 180.0);
    v_lat2_rad := p_lat2 * (c_pi / 180.0);
    v_dlat := (p_lat2 - p_lat1) * (c_pi / 180.0);
    v_dlon := (p_lon2 - p_lon1) * (c_pi / 180.0);
    
    -- Haversine formula
    v_a := POWER(SIN(v_dlat / 2.0), 2) +
           COS(v_lat1_rad) * COS(v_lat2_rad) * POWER(SIN(v_dlon / 2.0), 2);
           
    v_c := 2.0 * ATAN2(SQRT(v_a), SQRT(1.0 - v_a));
    
    RETURN ROUND(c_earth_radius_km * v_c, 2);
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL;
END;
/

-- ------------------------------------------------------------------------------
-- 2. QUERY: NEAREST MEDICAL CAMPS TO AN EMERGENCY INCIDENT (e.g. Tambaram 12.9249, 80.1000)
-- ------------------------------------------------------------------------------
SELECT 
    mc.camp_id,
    mc.name AS camp_name,
    mc.incharge,
    mc.contact_no,
    loc.name AS camp_location,
    fn_haversine_distance_km(12.9249, 80.1000, loc.latitude, loc.longitude) AS distance_km
FROM medical_camp mc
JOIN location loc ON loc.location_id = mc.location_id
ORDER BY distance_km ASC;

-- ------------------------------------------------------------------------------
-- 3. QUERY: NEAREST AVAILABLE SHELTERS WITH VACANT CAPACITY
-- Prioritizes shelters that are geographically closest and have occupancy < capacity
-- ------------------------------------------------------------------------------
SELECT 
    s.shelter_id,
    s.name AS shelter_name,
    s.capacity,
    s.current_occupancy,
    (s.capacity - s.current_occupancy) AS available_beds,
    loc.name AS shelter_location,
    fn_haversine_distance_km(12.9249, 80.1000, loc.latitude, loc.longitude) AS distance_km
FROM shelter s
JOIN location loc ON loc.location_id = s.location_id
WHERE s.capacity > s.current_occupancy
ORDER BY distance_km ASC, available_beds DESC;

-- ------------------------------------------------------------------------------
-- 4. PIPELINED DISPATCH ROUTING DEMO
-- ------------------------------------------------------------------------------
DECLARE
    v_incident_lat NUMBER := 12.9249;
    v_incident_lon NUMBER := 80.1000;
    v_nearest_shelter VARCHAR2(100);
    v_min_dist NUMBER;
BEGIN
    SELECT s.name, fn_haversine_distance_km(v_incident_lat, v_incident_lon, l.latitude, l.longitude)
    INTO v_nearest_shelter, v_min_dist
    FROM shelter s
    JOIN location l ON l.location_id = s.location_id
    WHERE (s.capacity - s.current_occupancy) > 0
    ORDER BY fn_haversine_distance_km(v_incident_lat, v_incident_lon, l.latitude, l.longitude) ASC
    FETCH FIRST 1 ROW ONLY;

    DBMS_OUTPUT.PUT_LINE('>>> Spatial Routing Alert: Recommended Emergency Destination');
    DBMS_OUTPUT.PUT_LINE('Shelter: ' || v_nearest_shelter || ' | Distance: ' || v_min_dist || ' km');
END;
/
