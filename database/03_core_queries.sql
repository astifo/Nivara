-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 03_core_queries.sql
-- Description: 25 Core Analytical Relational Queries
-- Security Audit: Injection-Hardened, Read-Only Relational Projections
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET FEEDBACK ON
SET PAGESIZE 100
SET LINESIZE 200

-- Q1. Display all locations
SELECT * FROM location;

-- Q2. Display all disasters
SELECT * FROM disaster;

-- Q3. Display high and critical disasters
SELECT disaster_id, name, type, severity
FROM disaster
WHERE severity IN ('HIGH','CRITICAL')
ORDER BY disaster_date;

-- Q4. Display pending high/critical emergency requests
SELECT request_id, victim_id, request_type, priority, status
FROM emergency_request
WHERE status = 'PENDING'
  AND priority IN ('HIGH','CRITICAL')
ORDER BY CASE priority
           WHEN 'CRITICAL' THEN 1
           WHEN 'HIGH' THEN 2
           ELSE 3
         END;

-- Q5. Victims grouped by disaster
SELECT d.name AS disaster_name,
       v.victim_id,
       v.name AS victim_name,
       v.status
FROM disaster d
JOIN affected_zone z ON z.disaster_id = d.disaster_id
JOIN victim v ON v.zone_id = z.zone_id
ORDER BY d.name, v.victim_id;

-- Q6. Requests with victim and location details
SELECT r.request_id,
       v.name AS victim_name,
       l.name AS location_name,
       r.request_type,
       r.priority,
       r.status
FROM emergency_request r
JOIN victim v ON v.victim_id = r.victim_id
JOIN affected_zone z ON z.zone_id = v.zone_id
JOIN location l ON l.location_id = z.location_id
ORDER BY r.request_id;

-- Q7. Team assignments
SELECT a.assign_id,
       a.request_id,
       t.name AS team_name,
       a.assign_time,
       a.status
FROM rescue_assignment a
JOIN response_team t ON t.team_id = a.team_id
ORDER BY a.assign_id;

-- Q8. Rescue operations with team and location
SELECT o.operation_id,
       o.operation_type,
       t.name AS team_name,
       l.name AS location_name,
       o.status
FROM rescue_operation o
JOIN response_team t ON t.team_id = o.team_id
JOIN location l ON l.location_id = o.location_id
ORDER BY o.operation_id;

-- Q9. Shelter availability
SELECT shelter_id,
       name,
       capacity,
       current_occupancy,
       capacity - current_occupancy AS available_capacity
FROM shelter
ORDER BY available_capacity DESC;

-- Q10. Resources distributed to shelters
SELECT rd.dist_id,
       r.name AS resource_name,
       s.name AS shelter_name,
       rd.quantity,
       rd.dist_date
FROM resource_distribution rd
JOIN "RESOURCE" r ON r.resource_id = rd.resource_id
JOIN shelter s ON s.shelter_id = rd.shelter_id;

-- Q11. Resources distributed to medical camps
SELECT rd.dist_id,
       r.name AS resource_name,
       m.name AS camp_name,
       rd.quantity,
       rd.dist_date
FROM resource_distribution rd
JOIN "RESOURCE" r ON r.resource_id = rd.resource_id
JOIN medical_camp m ON m.camp_id = rd.camp_id;

-- Q12. Victim count by status
SELECT status, COUNT(*) AS victim_count
FROM victim
GROUP BY status
ORDER BY victim_count DESC;

-- Q13. Request count by priority
SELECT priority, COUNT(*) AS request_count
FROM emergency_request
GROUP BY priority
ORDER BY request_count DESC;

-- Q14. Team member count
SELECT t.team_id,
       t.name AS team_name,
       COUNT(tm.person_id) AS member_count
FROM response_team t
LEFT JOIN team_member tm ON tm.team_id = t.team_id
GROUP BY t.team_id, t.name
ORDER BY member_count DESC;

-- Q15. Disaster-wise victim count
SELECT d.disaster_id,
       d.name AS disaster_name,
       COUNT(v.victim_id) AS victim_count
FROM disaster d
JOIN affected_zone z ON z.disaster_id = d.disaster_id
LEFT JOIN victim v ON v.zone_id = z.zone_id
GROUP BY d.disaster_id, d.name
ORDER BY victim_count DESC;

-- Q16. Teams handling critical requests
SELECT DISTINCT t.team_id, t.name AS team_name
FROM response_team t
JOIN rescue_assignment a ON a.team_id = t.team_id
JOIN emergency_request r ON r.request_id = a.request_id
WHERE r.priority = 'CRITICAL';

-- Q17. Locations and shelters
SELECT l.name AS location_name,
       s.name AS shelter_name,
       s.capacity,
       s.current_occupancy
FROM location l
JOIN shelter s ON s.location_id = l.location_id
ORDER BY l.name;

-- Q18. Locations and medical camps
SELECT l.name AS location_name,
       m.name AS camp_name,
       m.incharge
FROM location l
JOIN medical_camp m ON m.location_id = l.location_id;

-- Q19. UNION: all response destinations
SELECT s.name AS destination, 'SHELTER' AS destination_type
FROM shelter s
UNION
SELECT m.name AS destination, 'MEDICAL CAMP' AS destination_type
FROM medical_camp m
ORDER BY destination_type, destination;

-- Q20. Victims affected by high/critical disasters
SELECT victim_id, name, status
FROM victim
WHERE zone_id IN (
    SELECT z.zone_id
    FROM affected_zone z
    JOIN disaster d ON d.disaster_id = z.disaster_id
    WHERE d.severity IN ('HIGH','CRITICAL')
);

-- Q21. Teams having at least one assignment
SELECT team_id, name
FROM response_team
WHERE team_id IN (
    SELECT team_id FROM rescue_assignment
);

-- Q22. Total resource quantity distributed
SELECT r.resource_id,
       r.name,
       SUM(rd.quantity) AS total_distributed
FROM "RESOURCE" r
JOIN resource_distribution rd ON rd.resource_id = r.resource_id
GROUP BY r.resource_id, r.name
ORDER BY total_distributed DESC;

-- Q23. Disaster response summary
SELECT d.disaster_id,
       d.name,
       d.type,
       d.severity,
       COUNT(DISTINCT v.victim_id) AS victims,
       COUNT(DISTINCT o.operation_id) AS operations
FROM disaster d
LEFT JOIN affected_zone z ON z.disaster_id = d.disaster_id
LEFT JOIN victim v ON v.zone_id = z.zone_id
LEFT JOIN rescue_operation o ON o.location_id = z.location_id
GROUP BY d.disaster_id, d.name, d.type, d.severity
ORDER BY d.disaster_id;

-- Q24. Critical pending requests with no assignment
SELECT r.request_id,
       v.name AS victim_name,
       r.priority
FROM emergency_request r
JOIN victim v ON v.victim_id = r.victim_id
WHERE r.priority = 'CRITICAL'
  AND r.status = 'PENDING'
  AND NOT EXISTS (
      SELECT 1
      FROM rescue_assignment a
      WHERE a.request_id = r.request_id
  );

-- Q25. Subtype data for the EER model
SELECT d.disaster_id, d.name, d.type,
       f.water_level, f.flood_area
FROM disaster d
JOIN flood f ON f.disaster_id = d.disaster_id
WHERE d.type = 'FLOOD';

SELECT d.disaster_id, d.name, d.type,
       e.magnitude, e.depth
FROM disaster d
JOIN earthquake e ON e.disaster_id = d.disaster_id;

SELECT d.disaster_id, d.name, d.type,
       c.wind_speed, c.category
FROM disaster d
JOIN cyclone c ON c.disaster_id = d.disaster_id;
