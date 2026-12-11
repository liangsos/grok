import { DEFAULT_APPEARANCE, type Appearance, type Personality } from "../src/types.ts";
import { petSvg } from "./draw.ts";

function must<T extends Element>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`页面缺了 ${selector}`);
  return node;
}

const stage = must<HTMLElement>("#stage");
const pet = must<HTMLElement>("#pet");
const bubble = must<HTMLElement>("#bubble");
const form = must<HTMLFormElement>("#card");
const nameInput = must<HTMLInputElement>("#name");
const descriptionInput = must<HTMLInputElement>("#description");
const personalityInput = must<HTMLSelectElement>("#personality");
const heard = must<HTMLElement>("#heard");
const status = must<HTMLElement>("#status");

let appearance: Appearance = { ...DEFAULT_APPEARANCE };
let x = 50;
let y = 50;
let saved = false;

function draw() {
  pet.innerHTML = petSvg(appearance);
  pet.style.left = `${x}%`;
  pet.style.top = `${y}%`;
  bubble.style.left = `${x}%`;
  bubble.style.top = `${y}%`;
  const vertical = y < 32 ? "calc(-50% + 150px)" : "calc(-50% - 150px)";
  const horizontal = x < 18 ? "calc(-50% + 120px)" : x > 82 ? "calc(-50% - 120px)" : "-50%";
  bubble.style.transform = `translate(${horizontal}, ${vertical})`;
}

function showHeard(words: string[]) {
  heard.textContent = words.length === 0 ? "这次没有听懂外形词" : words.join("、");
}

async function request(path: string, method: string, body?: unknown): Promise<Record<string, unknown> | null> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    status.textContent = "连不上";
    return null;
  }
  const data = (await response.json().catch(() => null)) as { error?: string; pet?: Appearance & { x: number; y: number; name: string; description: string; personality: Personality }; line?: string } | null;
  if (!response.ok) {
    status.textContent = data?.error ?? "连不上";
    return null;
  }
  status.textContent = "";
  return data;
}

function applyPet(petRow: {
  name: string;
  description: string;
  personality: Personality;
  x: number;
  y: number;
} & Appearance) {
  appearance = {
    hair: petRow.hair,
    hair_color: petRow.hair_color,
    glasses: petRow.glasses,
    accessory: petRow.accessory,
    outfit_color: petRow.outfit_color,
    recognized: petRow.recognized,
  };
  x = petRow.x;
  y = petRow.y;
  nameInput.value = petRow.name;
  descriptionInput.value = petRow.description;
  personalityInput.value = petRow.personality;
  saved = true;
  showHeard(petRow.recognized);
  draw();
}

async function load() {
  const data = await request("/api/pet", "GET");
  if (!data) {
    draw();
    return;
  }
  if (data.pet) applyPet(data.pet as Parameters<typeof applyPet>[0]);
  else draw();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = await request("/api/pet", "PUT", {
    name: nameInput.value,
    description: descriptionInput.value,
    personality: personalityInput.value,
    x,
    y,
  });
  if (!data?.pet) return;
  applyPet(data.pet as Parameters<typeof applyPet>[0]);
});

let dragging = false;
let moved = false;
let originX = 0;
let originY = 0;

function clamp(value: number) {
  return Math.min(100, Math.max(0, value));
}

pet.addEventListener("pointerdown", (event) => {
  dragging = true;
  moved = false;
  originX = event.clientX;
  originY = event.clientY;
  pet.setPointerCapture(event.pointerId);
});

pet.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  if (Math.hypot(event.clientX - originX, event.clientY - originY) > 4) moved = true;
  const rect = stage.getBoundingClientRect();
  x = clamp(((event.clientX - rect.left) / rect.width) * 100);
  y = clamp(((event.clientY - rect.top) / rect.height) * 100);
  draw();
});

pet.addEventListener("pointerup", async () => {
  if (!dragging) return;
  dragging = false;
  if (moved) {
    if (saved) {
      const data = await request("/api/pet/position", "PATCH", { x, y });
      if (data?.pet) {
        const movedPet = data.pet as { x: number; y: number };
        x = movedPet.x;
        y = movedPet.y;
        draw();
      }
    }
    return;
  }
  const data = await request("/api/pet/speak", "POST", saved ? {} : { personality: personalityInput.value });
  if (!data?.line) return;
  bubble.textContent = String(data.line);
  bubble.hidden = false;
});

void load();
