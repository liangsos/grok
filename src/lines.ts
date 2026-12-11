import type { Personality } from "./types.ts";

export const LINES: Record<Personality, readonly string[]> = {
  活泼: ["嗨，我在这儿！", "今天也要开心呀。", "点我一下，我就精神了。", "我们就在这页纸上晃晃。"],
  安静: ["嗯。", "我在。", "好安静。", "你来了。"],
  毒舌: ["又点我？手痒吗。", "说吧，我听着，虽然不一定想听。", "这个造型是你选的，可别赖我。", "我在休息，你最好有正事。"],
};

let lastLine: string | undefined;

export function speak(personality: Personality, random: () => number = Math.random): string {
  const bank = LINES[personality];
  const choices = bank.filter((line) => line !== lastLine);
  const pool = choices.length > 0 ? choices : bank;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  const line = pool[index] ?? bank[0];
  lastLine = line;
  return line;
}

export function resetSpeakMemory(): void {
  lastLine = undefined;
}
