-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 02_seed_data_dml.sql
-- Description: Verified Baseline Seed Data (Realistic Tamil Nadu Relief Sectors)
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET FEEDBACK ON

-- LOCATIONS
INSERT INTO location VALUES
(seq_location.NEXTVAL,'Tambaram Relief Zone','Urban Area',
 'Chengalpattu','Tamil Nadu',12.9249,80.1000);

INSERT INTO location VALUES
(seq_location.NEXTVAL,'Cuddalore Coastal Zone','Coastal Area',
 'Cuddalore','Tamil Nadu',11.7480,79.7714);

INSERT INTO location VALUES
(seq_location.NEXTVAL,'Chennai Central','Urban Area',
 'Chennai','Tamil Nadu',13.0827,80.2707);

INSERT INTO location VALUES
(seq_location.NEXTVAL,'Nagapattinam Coast','Coastal Area',
 'Nagapattinam','Tamil Nadu',10.7672,79.8449);

-- DISASTERS
INSERT INTO disaster VALUES
(seq_disaster.NEXTVAL,'Tambaram Flood 2026','FLOOD',
 DATE '2026-11-10','HIGH','Urban flooding after heavy rainfall');

INSERT INTO disaster VALUES
(seq_disaster.NEXTVAL,'Cuddalore Cyclone 2026','CYCLONE',
 DATE '2026-11-15','CRITICAL','Severe coastal cyclone');

INSERT INTO disaster VALUES
(seq_disaster.NEXTVAL,'Chennai Earthquake Drill','EARTHQUAKE',
 DATE '2026-11-20','MODERATE','Emergency response drill');

-- EER SUBTYPES
INSERT INTO flood VALUES (201,4.20,35.50);
INSERT INTO cyclone VALUES (202,145,4);
INSERT INTO earthquake VALUES (203,5.10,18.00);

-- AFFECTED ZONES
INSERT INTO affected_zone VALUES
(seq_zone.NEXTVAL,201,101,35.50,DATE '2026-11-10',NULL);

INSERT INTO affected_zone VALUES
(seq_zone.NEXTVAL,202,102,70.00,DATE '2026-11-15',NULL);

INSERT INTO affected_zone VALUES
(seq_zone.NEXTVAL,203,103,15.00,DATE '2026-11-20',DATE '2026-11-20');

-- VICTIMS
INSERT INTO victim VALUES
(seq_victim.NEXTVAL,'Exercise 1',32,'M','0000000001',
 'Tambaram',301,'INJURED');

INSERT INTO victim VALUES
(seq_victim.NEXTVAL,'Exercise 2',27,'F','0000000002',
 'Tambaram',301,'MISSING');

INSERT INTO victim VALUES
(seq_victim.NEXTVAL,'Exercise 3',45,'M','0000000003',
 'Cuddalore',302,'SAFE');

INSERT INTO victim VALUES
(seq_victim.NEXTVAL,'Exercise 4',19,'F','0000000004',
 'Cuddalore',302,'INJURED');

INSERT INTO victim VALUES
(seq_victim.NEXTVAL,'Exercise 5',38,'M','0000000005',
 'Chennai',303,'RESCUED');

-- EMERGENCY REQUESTS
INSERT INTO emergency_request
(request_id,victim_id,request_type,priority,description,status)
VALUES
(seq_request.NEXTVAL,401,'MEDICAL','CRITICAL',
 'Severe leg injury; urgent medical support needed','PENDING');

INSERT INTO emergency_request
(request_id,victim_id,request_type,priority,description,status)
VALUES
(seq_request.NEXTVAL,402,'RESCUE','HIGH',
 'Person missing after evacuation','PENDING');

INSERT INTO emergency_request
(request_id,victim_id,request_type,priority,description,status)
VALUES
(seq_request.NEXTVAL,403,'FOOD','MEDIUM',
 'Food packet required','PENDING');

INSERT INTO emergency_request
(request_id,victim_id,request_type,priority,description,status)
VALUES
(seq_request.NEXTVAL,404,'MEDICAL','HIGH',
 'First aid and medicines required','PENDING');

INSERT INTO emergency_request
(request_id,victim_id,request_type,priority,description,status)
VALUES
(seq_request.NEXTVAL,405,'TRANSPORT','LOW',
 'Transport request completed','RESOLVED');

-- RESPONSE TEAMS
INSERT INTO response_team VALUES
(seq_team.NEXTVAL,'Rapid Rescue Team A','NDRF',
 'Exercise 6','0000000006','Chennai');

INSERT INTO response_team VALUES
(seq_team.NEXTVAL,'Coastal Relief Team','State Disaster Response',
 'Exercise 7','0000000007','Cuddalore');

INSERT INTO response_team VALUES
(seq_team.NEXTVAL,'Medical Response Team','Health Department',
 'Exercise 8','0000000008','Chennai');

-- TEAM MEMBERS
INSERT INTO team_member VALUES
(seq_person.NEXTVAL,601,'Team Leader',
 'Swift-water rescue, coordination',DATE '2026-01-10');

INSERT INTO team_member VALUES
(seq_person.NEXTVAL,601,'Rescuer',
 'Boat rescue, first aid',DATE '2026-02-01');

INSERT INTO team_member VALUES
(seq_person.NEXTVAL,602,'Team Leader',
 'Coastal evacuation',DATE '2026-01-15');

INSERT INTO team_member VALUES
(seq_person.NEXTVAL,603,'Medical Officer',
 'Trauma care, emergency medicine',DATE '2026-03-05');

-- RESCUE ASSIGNMENTS
INSERT INTO rescue_assignment
(assign_id,request_id,team_id,status)
VALUES (seq_assign.NEXTVAL,501,601,'ASSIGNED');

INSERT INTO rescue_assignment
(assign_id,request_id,team_id,status)
VALUES (seq_assign.NEXTVAL,502,601,'ACCEPTED');

INSERT INTO rescue_assignment
(assign_id,request_id,team_id,status)
VALUES (seq_assign.NEXTVAL,504,603,'ASSIGNED');

-- RESCUE OPERATIONS
INSERT INTO rescue_operation
(operation_id,request_id,team_id,operation_type,
 start_time,end_time,status,location_id,remarks)
VALUES
(seq_operation.NEXTVAL,501,601,'Emergency Rescue',
 SYSTIMESTAMP,NULL,'IN_PROGRESS',101,'Rescue team dispatched');

INSERT INTO rescue_operation
(operation_id,request_id,team_id,operation_type,
 start_time,end_time,status,location_id,remarks)
VALUES
(seq_operation.NEXTVAL,502,601,'Search Operation',
 SYSTIMESTAMP,NULL,'PLANNED',101,'Search in affected zone');

INSERT INTO rescue_operation
(operation_id,request_id,team_id,operation_type,
 start_time,end_time,status,location_id,remarks)
VALUES
(seq_operation.NEXTVAL,504,603,'Medical Evacuation',
 SYSTIMESTAMP,NULL,'IN_PROGRESS',102,'Medical team deployed');

-- SHELTERS
INSERT INTO shelter VALUES
(seq_shelter.NEXTVAL,'Tambaram Community Shelter',
 101,300,120,'Exercise 9','0000000009');

INSERT INTO shelter VALUES
(seq_shelter.NEXTVAL,'Cuddalore Relief Shelter',
 102,500,260,'Exercise 10','0000000010');

-- MEDICAL CAMPS
INSERT INTO medical_camp VALUES
(seq_camp.NEXTVAL,'Cuddalore Emergency Medical Camp',
 102,'Exercise 11','0000000011',DATE '2026-11-15',NULL);

INSERT INTO medical_camp VALUES
(seq_camp.NEXTVAL,'Tambaram First Aid Camp',
 101,'Exercise 12','0000000012',
 DATE '2026-11-10',DATE '2026-11-20');

-- RESOURCES
INSERT INTO "RESOURCE" VALUES
(seq_resource.NEXTVAL,'Drinking Water','ESSENTIAL','LITRE',
 'Packaged drinking water');

INSERT INTO "RESOURCE" VALUES
(seq_resource.NEXTVAL,'Rice','FOOD','KG',
 'Relief rice');

INSERT INTO "RESOURCE" VALUES
(seq_resource.NEXTVAL,'First Aid Kit','MEDICAL','KIT',
 'Basic emergency medical kit');

INSERT INTO "RESOURCE" VALUES
(seq_resource.NEXTVAL,'Blanket','SHELTER','PIECE',
 'Emergency blankets');

-- DISTRIBUTIONS
INSERT INTO resource_distribution VALUES
(seq_dist.NEXTVAL,1201,1001,NULL,500,
 DATE '2026-11-10','Relief Officer A');

INSERT INTO resource_distribution VALUES
(seq_dist.NEXTVAL,1202,1002,NULL,300,
 DATE '2026-11-15','Relief Officer B');

INSERT INTO resource_distribution VALUES
(seq_dist.NEXTVAL,1203,NULL,1101,40,
 DATE '2026-11-15','Medical Officer');

INSERT INTO resource_distribution VALUES
(seq_dist.NEXTVAL,1204,1001,NULL,100,
 DATE '2026-11-10','Relief Officer A');

COMMIT;
