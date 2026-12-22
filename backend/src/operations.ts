import { DatabaseSync } from 'node:sqlite'

export const db = new DatabaseSync(process.env.DB_PATH || 'nivara.sqlite')
export class Conflict extends Error {}

export function atomic<T>(operation: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = operation()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON')
atomic(() => {
  if (db.prepare('PRAGMA user_version').get()?.user_version === 1) return
  db.exec(`
    CREATE TABLE teams(id INTEGER PRIMARY KEY, name TEXT UNIQUE, skill TEXT);
    CREATE TABLE shelters(id INTEGER PRIMARY KEY, name TEXT, lat REAL, lon REAL,
      capacity INTEGER, occupancy INTEGER CHECK(occupancy BETWEEN 0 AND capacity));
    CREATE TABLE stock(id INTEGER PRIMARY KEY, name TEXT, quantity INTEGER CHECK(quantity>=0));
    CREATE TABLE incidents(id INTEGER PRIMARY KEY, area TEXT, latitude REAL, longitude REAL,
      requestType TEXT, priority TEXT, people INTEGER, description TEXT,
      created INTEGER DEFAULT(unixepoch()), teamId INTEGER REFERENCES teams,
      shelterId INTEGER REFERENCES shelters, closed INTEGER);
    CREATE UNIQUE INDEX active_team ON incidents(teamId) WHERE closed IS NULL;
    CREATE TABLE events(id INTEGER PRIMARY KEY, actor TEXT, detail TEXT, created INTEGER DEFAULT(unixepoch()));
    INSERT INTO teams VALUES (1,'Marina 01','RESCUE'),(2,'Cooum 02','MEDICAL'),
      (3,'Adyar 03','TRANSPORT'),(4,'Kosasthalaiyar 04','FOOD'),(5,'Marina 05','RESCUE');
    INSERT INTO shelters VALUES (1,'Anna Nagar',13.085,80.21,150,102),
      (2,'Adyar',13.006,80.257,100,94),(3,'Perungudi',12.96,80.24,120,67),
      (4,'Royapuram',13.115,80.29,80,52);
    INSERT INTO stock VALUES (1,'Water · litres',450),(2,'Meal packs',250),(3,'First aid kits',35);
    INSERT INTO incidents(area,latitude,longitude,requestType,priority,people,description) VALUES
      ('Perungudi',12.961,80.245,'RESCUE','CRITICAL',12,'Rising water around a residential block. Two households waiting upstairs.'),
      ('Royapuram',13.11,80.288,'MEDICAL','HIGH',2,'Clinic access interrupted by flooding. Medical support requested.'),
      ('Adyar',13.001,80.251,'TRANSPORT','HIGH',9,'Families need transport to a centre with space for the whole group.'),
      ('Anna Nagar',13.083,80.21,'FOOD','MEDIUM',36,'Meal delivery needed at the community hall.'),
      ('Sholinganallur',12.9,80.227,'RESCUE','MEDIUM',4,'Check on residents in a waterlogged lane.');
    INSERT INTO events(actor,detail) VALUES ('System','Chennai monsoon drill started');
    PRAGMA user_version=1;
  `)
})

export function board() {
  return {
    incidents: db.prepare(`SELECT * FROM incidents ORDER BY closed IS NOT NULL,
      CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END,id`).all(),
    teams: db.prepare('SELECT * FROM teams').all(),
    shelters: db.prepare('SELECT * FROM shelters').all(),
    stock: db.prepare('SELECT * FROM stock').all(),
    events: db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 50').all()
  }
}

export function nearby(latitude:number, longitude:number, people:number) {
  const rad = Math.PI / 180
  return db.prepare('SELECT *,capacity-occupancy AS availableBeds FROM shelters WHERE capacity-occupancy>=?')
    .all(people).map(s => {
      const a = Math.sin((Number(s.lat)-latitude)*rad/2)**2 +
        Math.cos(latitude*rad)*Math.cos(Number(s.lat)*rad)*Math.sin((Number(s.lon)-longitude)*rad/2)**2
      return {...s, distanceKm: Math.round(1274200*Math.asin(Math.sqrt(a)))/100}
    }).sort((a,b)=>a.distanceKm-b.distanceKm)
}

export function record(actor:string, detail:string) {
  db.prepare('INSERT INTO events(actor, detail) VALUES (?,?)').run(actor,detail)
}
