import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Pet } from "./types.ts";

export type PetStore = {
  get(): Pet | null;
  save(pet: Pet): Pet;
  updatePosition(x: number, y: number): Pet | null;
  close(): void;
};

type Row = Omit<Pet, "recognized"> & { recognized: string };

const COLUMNS = "name, description, personality, hair, hair_color, glasses, accessory, outfit_color, recognized, x, y";

export function openStore(dbPath: string): PetStore {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS pet (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      personality TEXT NOT NULL,
      hair TEXT NOT NULL,
      hair_color TEXT NOT NULL,
      glasses TEXT NOT NULL,
      accessory TEXT NOT NULL,
      outfit_color TEXT NOT NULL,
      recognized TEXT NOT NULL,
      x REAL NOT NULL,
      y REAL NOT NULL
    )
  `);

  const select = db.prepare(`SELECT ${COLUMNS} FROM pet WHERE id = 1`);
  const upsert = db.prepare(`
    INSERT INTO pet (id, ${COLUMNS})
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      personality = excluded.personality,
      hair = excluded.hair,
      hair_color = excluded.hair_color,
      glasses = excluded.glasses,
      accessory = excluded.accessory,
      outfit_color = excluded.outfit_color,
      recognized = excluded.recognized,
      x = excluded.x,
      y = excluded.y
  `);
  const move = db.prepare("UPDATE pet SET x = ?, y = ? WHERE id = 1");

  function read(): Pet | null {
    const row = select.get() as Row | undefined;
    if (!row) return null;
    return { ...row, recognized: JSON.parse(row.recognized) as string[] };
  }

  return {
    get: read,
    save(pet) {
      upsert.run(
        pet.name,
        pet.description,
        pet.personality,
        pet.hair,
        pet.hair_color,
        pet.glasses,
        pet.accessory,
        pet.outfit_color,
        JSON.stringify(pet.recognized),
        pet.x,
        pet.y,
      );
      return read() ?? pet;
    },
    updatePosition(x, y) {
      if (move.run(x, y).changes === 0) return null;
      return read();
    },
    close() {
      db.close();
    },
  };
}
