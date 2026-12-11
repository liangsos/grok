import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAppearance } from "./appearance.ts";
import { openStore, type PetStore } from "./db.ts";
import { speak } from "./lines.ts";
import type { Pet } from "./types.ts";
import { InputError, readPetInput, readPosition, requirePersonality } from "./validate.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("error", reject);
    request.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8").trim();
      if (!text) {
        resolveBody({});
        return;
      }
      try {
        const value: unknown = JSON.parse(text);
        if (!value || typeof value !== "object" || Array.isArray(value)) {
          reject(new InputError("请求读不懂"));
          return;
        }
        resolveBody(value as Record<string, unknown>);
      } catch (error) {
        reject(error);
      }
    });
  });
}

function serveStatic(pathname: string, response: ServerResponse) {
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = resolve(dist, relative);
  if (!file.startsWith(dist + sep) && file !== dist) {
    sendJson(response, 404, { error: "没有这个页面" });
    return;
  }
  if (!existsSync(file)) {
    sendJson(response, 404, { error: "没有这个页面" });
    return;
  }
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  response.end(readFileSync(file));
}

export function createApp(store: PetStore) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (url.pathname === "/api/pet" && request.method === "GET") {
        sendJson(response, 200, { pet: store.get() });
        return;
      }
      if (url.pathname === "/api/pet" && request.method === "PUT") {
        const input = readPetInput(await readJson(request));
        const pet: Pet = { ...input, ...parseAppearance(input.description) };
        sendJson(response, 200, { pet: store.save(pet) });
        return;
      }
      if (url.pathname === "/api/pet/position" && request.method === "PATCH") {
        const position = readPosition(await readJson(request));
        const pet = store.updatePosition(position.x, position.y);
        if (!pet) throw new InputError("请先保存角色");
        sendJson(response, 200, { pet });
        return;
      }
      if (url.pathname === "/api/pet/speak" && request.method === "POST") {
        const saved = store.get();
        const personality = saved ? saved.personality : requirePersonality((await readJson(request)).personality);
        sendJson(response, 200, { line: speak(personality) });
        return;
      }
      if (request.method === "GET" || request.method === "HEAD") {
        serveStatic(url.pathname, response);
        return;
      }
      sendJson(response, 404, { error: "没有这个接口" });
    } catch (error) {
      if (error instanceof InputError) {
        sendJson(response, 400, { error: error.message });
        return;
      }
      if (error instanceof SyntaxError) {
        sendJson(response, 400, { error: "请求读不懂" });
        return;
      }
      sendJson(response, 500, { error: "服务出错了" });
    }
  });
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return realpathSync(entry) === fileURLToPath(import.meta.url);
}

if (isDirectRun()) {
  const store = openStore(join(root, "data", "pet.sqlite"));
  createApp(store).listen(3001, "127.0.0.1", () => {
    console.log("pet server http://127.0.0.1:3001");
  });
}
