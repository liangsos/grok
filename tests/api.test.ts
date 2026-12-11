import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openStore, type PetStore } from "../src/db.ts";
import { LINES, resetSpeakMemory } from "../src/lines.ts";
import { createApp } from "../src/server.ts";

const valid = {
  name: "小蓝",
  description: "短发、圆眼镜、蓝色围巾",
  personality: "安静",
  x: 50,
  y: 40,
};

type Context = {
  base: string;
  store: PetStore;
  close: () => Promise<void>;
};

let ctx: Context;

async function start(): Promise<Context> {
  const dir = mkdtempSync(join(tmpdir(), "pet-api-"));
  const store = openStore(join(dir, "pet.sqlite"));
  const server = createApp(store);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return {
    store,
    base: `http://127.0.0.1:${port}`,
    async close() {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      store.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function request(path: string, method: string, body?: unknown) {
  const response = await fetch(ctx.base + path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

beforeEach(async () => {
  resetSpeakMemory();
  ctx = await start();
});

afterEach(async () => {
  await ctx.close();
});

describe("pet api", () => {
  it("saves a pet and reads the same row back", async () => {
    const saved = await request("/api/pet", "PUT", valid);
    expect(saved.status).toBe(200);
    expect(saved.body.pet).toMatchObject({
      name: "小蓝",
      description: "短发、圆眼镜、蓝色围巾",
      personality: "安静",
      hair: "短发",
      hair_color: "蓝",
      glasses: "圆眼镜",
      accessory: "围巾",
      outfit_color: "蓝",
      recognized: ["短发", "眼镜", "蓝", "围巾"],
      x: 50,
      y: 40,
    });

    const loaded = await request("/api/pet", "GET");
    expect(loaded.body.pet).toEqual(saved.body.pet);
  });

  it("updates the single row instead of inserting another", async () => {
    await request("/api/pet", "PUT", valid);
    const next = await request("/api/pet", "PUT", { ...valid, name: "小白", description: "长发" });
    expect(next.body.pet.name).toBe("小白");
    expect(next.body.pet.hair).toBe("长发");
    expect((await request("/api/pet", "GET")).body.pet.name).toBe("小白");
  });

  it("stores a trimmed name and an empty description as the default look", async () => {
    const saved = await request("/api/pet", "PUT", {
      ...valid,
      name: "  小蓝  ",
      description: "   ",
    });
    expect(saved.status).toBe(200);
    expect(saved.body.pet).toMatchObject({
      name: "小蓝",
      description: "",
      hair: "短发",
      hair_color: "黑",
      glasses: "无",
      accessory: "无",
      outfit_color: "蓝",
      recognized: [],
    });
  });

  it("rejects an empty name, a bad personality, and overlong text without changing the saved pet", async () => {
    await request("/api/pet", "PUT", valid);
    const cases = [
      [{ ...valid, name: "   " }, "请填写名字"],
      [{ ...valid, personality: "高冷" }, "性格要选活泼、安静或毒舌"],
      [{ ...valid, name: "啊".repeat(21) }, "名字太长"],
      [{ ...valid, description: "句".repeat(201) }, "描述太长"],
    ] as const;
    for (const [body, error] of cases) {
      const rejected = await request("/api/pet", "PUT", body);
      expect(rejected.status).toBe(400);
      expect(rejected.body).toEqual({ error });
    }
    expect((await request("/api/pet", "GET")).body.pet.name).toBe("小蓝");
    expect((await request("/api/pet", "PUT", { ...valid, name: "啊".repeat(20) })).status).toBe(200);
    expect((await request("/api/pet", "PUT", { ...valid, description: "句".repeat(200) })).status).toBe(200);
  });

  it("rejects missing or out-of-range coordinates", async () => {
    await request("/api/pet", "PUT", valid);
    const missing = await request("/api/pet", "PUT", { name: "小蓝", description: "", personality: "活泼" });
    expect(missing.status).toBe(400);
    expect(missing.body).toEqual({ error: "位置要在舞台里面" });
    for (const position of [{ x: -1, y: 0 }, { x: 0, y: 101 }, { x: "50", y: 50 }]) {
      const rejected = await request("/api/pet", "PUT", { ...valid, ...position });
      expect(rejected.status).toBe(400);
      expect(rejected.body.error).toBe("位置要在舞台里面");
    }
    expect((await request("/api/pet", "PUT", { ...valid, x: 0, y: 100 })).status).toBe(200);
  });

  it("remembers a new position and refuses to move a pet that has not been saved", async () => {
    const missing = await request("/api/pet/position", "PATCH", { x: 10, y: 20 });
    expect(missing.status).toBe(400);
    expect(missing.body).toEqual({ error: "请先保存角色" });

    await request("/api/pet", "PUT", valid);
    const moved = await request("/api/pet/position", "PATCH", { x: 12, y: 80 });
    expect(moved.status).toBe(200);
    expect(moved.body.pet).toMatchObject({ x: 12, y: 80, name: "小蓝" });
    expect((await request("/api/pet", "GET")).body.pet).toMatchObject({ x: 12, y: 80 });
  });

  it("speaks from the saved personality and ignores a different one in the body", async () => {
    await request("/api/pet", "PUT", valid);
    const first = await request("/api/pet/speak", "POST", { personality: "毒舌" });
    const second = await request("/api/pet/speak", "POST", {});
    expect(first.status).toBe(200);
    expect(LINES.安静).toContain(first.body.line);
    expect(LINES.毒舌).not.toContain(first.body.line);
    expect(LINES.安静).toContain(second.body.line);
    expect(second.body.line).not.toBe(first.body.line);
  });

  it("speaks for an unsaved pet without writing a row", async () => {
    const spoken = await request("/api/pet/speak", "POST", { personality: "毒舌" });
    expect(spoken.status).toBe(200);
    expect(LINES.毒舌).toContain(spoken.body.line);
    expect((await request("/api/pet", "GET")).body).toEqual({ pet: null });

    const missing = await request("/api/pet/speak", "POST", {});
    expect(missing.status).toBe(400);
    expect(missing.body).toEqual({ error: "性格要选活泼、安静或毒舌" });
    expect((await request("/api/pet", "GET")).body).toEqual({ pet: null });
  });
});
