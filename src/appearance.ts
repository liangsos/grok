import { DEFAULT_APPEARANCE, type Accessory, type Appearance, type ColorName, type Hair } from "./types.ts";

type Token =
  | { kind: "hair"; value: Hair; canonical: Hair }
  | { kind: "color"; value: ColorName; canonical: ColorName }
  | { kind: "glasses"; canonical: "眼镜" }
  | { kind: "accessory"; value: Exclude<Accessory, "无">; canonical: "围巾" | "帽子" };

const KEYWORDS: { text: string; token: Token }[] = [
  { text: "短发", token: { kind: "hair", value: "短发", canonical: "短发" } },
  { text: "长发", token: { kind: "hair", value: "长发", canonical: "长发" } },
  { text: "圆眼镜", token: { kind: "glasses", canonical: "眼镜" } },
  { text: "眼镜", token: { kind: "glasses", canonical: "眼镜" } },
  { text: "围巾", token: { kind: "accessory", value: "围巾", canonical: "围巾" } },
  { text: "帽子", token: { kind: "accessory", value: "帽子", canonical: "帽子" } },
];

const COLOR_NAMES: ColorName[] = ["黑", "棕", "金", "蓝", "粉", "红", "白"];

export function parseAppearance(description: string): Appearance {
  const text = description.trim();
  const tokens: Token[] = [];
  let index = 0;

  while (index < text.length) {
    const keyword = KEYWORDS.find((item) => text.startsWith(item.text, index));
    if (keyword) {
      tokens.push(keyword.token);
      index += keyword.text.length;
      continue;
    }

    const color = COLOR_NAMES.find((name) => text.startsWith(name, index));
    if (color) {
      tokens.push({ kind: "color", value: color, canonical: color });
      index += color.length;
      if (text.startsWith("色", index)) index += 1;
      continue;
    }

    index += 1;
  }

  const recognized: string[] = [];
  for (const token of tokens) {
    if (!recognized.includes(token.canonical)) recognized.push(token.canonical);
  }

  const hair = tokens.find((token) => token.kind === "hair");
  const colors = tokens.filter((token) => token.kind === "color").map((token) => token.value);
  const accessories = tokens.filter((token) => token.kind === "accessory").map((token) => token.value);

  return {
    hair: hair?.kind === "hair" ? hair.value : DEFAULT_APPEARANCE.hair,
    hair_color: colors[0] ?? DEFAULT_APPEARANCE.hair_color,
    glasses: tokens.some((token) => token.kind === "glasses") ? "圆眼镜" : "无",
    accessory: accessories.includes("围巾") ? "围巾" : accessories.includes("帽子") ? "帽子" : "无",
    outfit_color: colors.length >= 2 ? colors[1] : colors.length === 1 ? colors[0] : DEFAULT_APPEARANCE.outfit_color,
    recognized,
  };
}
