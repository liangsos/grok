import { PERSONALITIES, type Personality } from "./types.ts";

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

function codePointLength(value: string): number {
  return Array.from(value).length;
}

export function requirePersonality(value: unknown): Personality {
  if (typeof value !== "string" || !(PERSONALITIES as readonly string[]).includes(value)) {
    throw new InputError("性格要选活泼、安静或毒舌");
  }
  return value as Personality;
}

function isCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

export function readPosition(body: Record<string, unknown>): { x: number; y: number } {
  if (!isCoordinate(body.x) || !isCoordinate(body.y)) {
    throw new InputError("位置要在舞台里面");
  }
  return { x: body.x, y: body.y };
}

export function readPetInput(body: Record<string, unknown>): {
  name: string;
  description: string;
  personality: Personality;
  x: number;
  y: number;
} {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) throw new InputError("请填写名字");
  if (codePointLength(name) > 20) throw new InputError("名字太长");

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (codePointLength(description) > 200) throw new InputError("描述太长");

  return {
    name,
    description,
    personality: requirePersonality(body.personality),
    ...readPosition(body),
  };
}
