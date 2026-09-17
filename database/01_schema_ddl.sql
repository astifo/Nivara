-- ==============================================================================
-- NIVARA DISASTER RESPONSE PLATFORM
-- Module: 01_schema_ddl.sql
-- Description: Core Schema DDL, Constraints, and Surrogate Key Sequences
-- Normalization: Boyce-Codd Normal Form (BCNF)
-- Target RDBMS: Oracle Database 21c / SQL*Plus
-- Copyright (c) 2026 Rajesh (Astifo). All Rights Reserved.
-- ==============================================================================

SET ECHO ON
SET FEEDBACK ON

-- Safe Idempotent Object Teardown
BEGIN
    FOR c IN (SELECT table_name FROM user_tables WHERE table_name IN (
        'RESOURCE_DISTRIBUTION','RESCUE_OPERATION','RESCUE_ASSIGNMENT','TEAM_MEMBER',
        'EMERGENCY_REQUEST','VICTIM','MEDICAL_CAMP','SHELTER','RESOURCE',
        'RESPONSE_TEAM','AFFECTED_ZONE','FLOOD','EARTHQUAKE','CYCLONE','DISASTER','LOCATION'
    )) LOOP
        EXECUTE IMMEDIATE 'DROP TABLE "' || c.table_name || '" CASCADE CONSTRAINTS';
    END LOOP;
    FOR s IN (SELECT sequence_name FROM user_sequences WHERE sequence_name LIKE 'SEQ_%') LOOP
        EXECUTE IMMEDIATE 'DROP SEQUENCE ' || s.sequence_name;
    END LOOP;
END;
/

-- Sequences for Surrogate Primary Keys
CREATE SEQUENCE seq_location START WITH 101 INCREMENT BY 1;
CREATE SEQUENCE seq_disaster START WITH 201 INCREMENT BY 1;
CREATE SEQUENCE seq_zone START WITH 301 INCREMENT BY 1;
CREATE SEQUENCE seq_victim START WITH 401 INCREMENT BY 1;
CREATE SEQUENCE seq_request START WITH 501 INCREMENT BY 1;
CREATE SEQUENCE seq_team START WITH 601 INCREMENT BY 1;
CREATE SEQUENCE seq_person START WITH 701 INCREMENT BY 1;
CREATE SEQUENCE seq_assign START WITH 801 INCREMENT BY 1;
CREATE SEQUENCE seq_operation START WITH 901 INCREMENT BY 1;
CREATE SEQUENCE seq_shelter START WITH 1001 INCREMENT BY 1;
CREATE SEQUENCE seq_camp START WITH 1101 INCREMENT BY 1;
CREATE SEQUENCE seq_resource START WITH 1201 INCREMENT BY 1;
CREATE SEQUENCE seq_dist START WITH 1301 INCREMENT BY 1;

-- Relational Tables (BCNF Normalized)
CREATE TABLE location (
    location_id NUMBER PRIMARY KEY,
    name VARCHAR2(80) NOT NULL,
    type VARCHAR2(30) NOT NULL,
    district VARCHAR2(50) NOT NULL,
    state VARCHAR2(50) NOT NULL,
    latitude NUMBER(9,6),
    longitude NUMBER(9,6),
    CONSTRAINT chk_location_lat CHECK (latitude BETWEEN -90 AND 90),
    CONSTRAINT chk_location_lon CHECK (longitude BETWEEN -180 AND 180)
);

CREATE TABLE disaster (
    disaster_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    type VARCHAR2(30) NOT NULL,
    disaster_date DATE NOT NULL,
    severity VARCHAR2(15) NOT NULL,
    description VARCHAR2(250),
    CONSTRAINT chk_disaster_severity
        CHECK (severity IN ('LOW','MODERATE','HIGH','CRITICAL'))
);

CREATE TABLE flood (
    disaster_id NUMBER PRIMARY KEY,
    water_level NUMBER(8,2),
    flood_area NUMBER(10,2),
    CONSTRAINT fk_flood_disaster
        FOREIGN KEY (disaster_id) REFERENCES disaster(disaster_id)
);

CREATE TABLE earthquake (
    disaster_id NUMBER PRIMARY KEY,
    magnitude NUMBER(4,2),
    depth NUMBER(8,2),
    CONSTRAINT fk_eq_disaster
        FOREIGN KEY (disaster_id) REFERENCES disaster(disaster_id)
);

CREATE TABLE cyclone (
    disaster_id NUMBER PRIMARY KEY,
    wind_speed NUMBER(6,2),
    category NUMBER(2),
    CONSTRAINT fk_cyc_disaster
        FOREIGN KEY (disaster_id) REFERENCES disaster(disaster_id),
    CONSTRAINT chk_cyc_category CHECK (category BETWEEN 1 AND 5)
);

CREATE TABLE affected_zone (
    zone_id NUMBER PRIMARY KEY,
    disaster_id NUMBER NOT NULL,
    location_id NUMBER NOT NULL,
    affected_area NUMBER(10,2),
    start_date DATE NOT NULL,
    end_date DATE,
    CONSTRAINT fk_zone_disaster
        FOREIGN KEY (disaster_id) REFERENCES disaster(disaster_id),
    CONSTRAINT fk_zone_location
        FOREIGN KEY (location_id) REFERENCES location(location_id),
    CONSTRAINT chk_zone_dates
        CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE victim (
    victim_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    age NUMBER(3),
    gender VARCHAR2(15),
    phone VARCHAR2(20),
    address VARCHAR2(200),
    zone_id NUMBER NOT NULL,
    status VARCHAR2(20) NOT NULL,
    CONSTRAINT fk_victim_zone
        FOREIGN KEY (zone_id) REFERENCES affected_zone(zone_id),
    CONSTRAINT chk_victim_age CHECK (age BETWEEN 0 AND 120),
    CONSTRAINT chk_victim_status
        CHECK (status IN ('SAFE','INJURED','MISSING','RESCUED','DECEASED'))
);

CREATE TABLE emergency_request (
    request_id NUMBER PRIMARY KEY,
    victim_id NUMBER NOT NULL,
    request_type VARCHAR2(30) NOT NULL,
    priority VARCHAR2(15) NOT NULL,
    description VARCHAR2(250),
    request_time TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    status VARCHAR2(20) NOT NULL,
    CONSTRAINT fk_request_victim
        FOREIGN KEY (victim_id) REFERENCES victim(victim_id),
    CONSTRAINT chk_request_priority
        CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    CONSTRAINT chk_request_status
        CHECK (status IN ('PENDING','ASSIGNED','IN_PROGRESS','RESOLVED','CANCELLED'))
);

CREATE TABLE response_team (
    team_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    agency VARCHAR2(100),
    contact_person VARCHAR2(100),
    phone VARCHAR2(20),
    base_location VARCHAR2(100)
);

CREATE TABLE team_member (
    person_id NUMBER PRIMARY KEY,
    team_id NUMBER NOT NULL,
    role VARCHAR2(50) NOT NULL,
    skills VARCHAR2(200),
    join_date DATE NOT NULL,
    CONSTRAINT fk_member_team
        FOREIGN KEY (team_id) REFERENCES response_team(team_id)
);

CREATE TABLE rescue_assignment (
    assign_id NUMBER PRIMARY KEY,
    request_id NUMBER NOT NULL,
    team_id NUMBER NOT NULL,
    assign_time TIMESTAMP DEFAULT SYSTIMESTAMP NOT NULL,
    status VARCHAR2(20) NOT NULL,
    CONSTRAINT fk_assign_request
        FOREIGN KEY (request_id) REFERENCES emergency_request(request_id),
    CONSTRAINT fk_assign_team
        FOREIGN KEY (team_id) REFERENCES response_team(team_id),
    CONSTRAINT uq_assign_request_team UNIQUE (request_id, team_id),
    CONSTRAINT chk_assign_status
        CHECK (status IN ('ASSIGNED','ACCEPTED','DECLINED','COMPLETED'))
);

CREATE TABLE rescue_operation (
    operation_id NUMBER PRIMARY KEY,
    request_id NUMBER NOT NULL,
    team_id NUMBER NOT NULL,
    operation_type VARCHAR2(50) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP,
    status VARCHAR2(20) NOT NULL,
    location_id NUMBER NOT NULL,
    remarks VARCHAR2(250),
    CONSTRAINT fk_operation_request
        FOREIGN KEY (request_id) REFERENCES emergency_request(request_id),
    CONSTRAINT fk_operation_team
        FOREIGN KEY (team_id) REFERENCES response_team(team_id),
    CONSTRAINT fk_operation_location
        FOREIGN KEY (location_id) REFERENCES location(location_id),
    CONSTRAINT chk_operation_dates
        CHECK (end_time IS NULL OR end_time >= start_time),
    CONSTRAINT chk_operation_status
        CHECK (status IN ('PLANNED','IN_PROGRESS','COMPLETED','CANCELLED'))
);

CREATE TABLE shelter (
    shelter_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    location_id NUMBER NOT NULL,
    capacity NUMBER(6) NOT NULL,
    current_occupancy NUMBER(6) DEFAULT 0 NOT NULL,
    contact_person VARCHAR2(100),
    phone VARCHAR2(20),
    CONSTRAINT fk_shelter_location
        FOREIGN KEY (location_id) REFERENCES location(location_id),
    CONSTRAINT chk_shelter_capacity CHECK (capacity > 0),
    CONSTRAINT chk_shelter_occupancy
        CHECK (current_occupancy BETWEEN 0 AND capacity)
);

CREATE TABLE medical_camp (
    camp_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    location_id NUMBER NOT NULL,
    incharge VARCHAR2(100),
    contact_no VARCHAR2(20),
    start_date DATE NOT NULL,
    end_date DATE,
    CONSTRAINT fk_camp_location
        FOREIGN KEY (location_id) REFERENCES location(location_id),
    CONSTRAINT chk_camp_dates
        CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE "RESOURCE" (
    resource_id NUMBER PRIMARY KEY,
    name VARCHAR2(100) NOT NULL,
    category VARCHAR2(50) NOT NULL,
    unit VARCHAR2(20) NOT NULL,
    description VARCHAR2(200)
);

CREATE TABLE resource_distribution (
    dist_id NUMBER PRIMARY KEY,
    resource_id NUMBER NOT NULL,
    shelter_id NUMBER,
    camp_id NUMBER,
    quantity NUMBER(10,2) NOT NULL,
    dist_date DATE NOT NULL,
    distributed_by VARCHAR2(100),
    CONSTRAINT fk_dist_resource
        FOREIGN KEY (resource_id) REFERENCES "RESOURCE"(resource_id),
    CONSTRAINT fk_dist_shelter
        FOREIGN KEY (shelter_id) REFERENCES shelter(shelter_id),
    CONSTRAINT fk_dist_camp
        FOREIGN KEY (camp_id) REFERENCES medical_camp(camp_id),
    CONSTRAINT chk_dist_destination CHECK (
        (shelter_id IS NOT NULL AND camp_id IS NULL) OR
        (shelter_id IS NULL AND camp_id IS NOT NULL)
    ),
    CONSTRAINT chk_dist_quantity CHECK (quantity > 0)
);
