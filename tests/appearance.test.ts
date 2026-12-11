import { describe, expect, it } from "vitest";
import { parseAppearance } from "../src/appearance.ts";

describe("parseAppearance", () => {
  it("reads hair, both uses of one color, glasses, and a scarf in order", () => {
    const appearance = parseAppearance("短发、圆眼镜、蓝色围巾");
    expect(appearance).toEqual({
      hair: "短发",
      hair_color: "蓝",
      glasses: "圆眼镜",
      accessory: "围巾",
      outfit_color: "蓝",
      recognized: ["短发", "眼镜", "蓝", "围巾"],
    });
  });

  it("uses the second color for the outfit and prefers a scarf over a hat", () => {
    expect(parseAppearance("长发红色帽子，白色衣服")).toEqual({
      hair: "长发",
      hair_color: "红",
      glasses: "无",
      accessory: "帽子",
      outfit_color: "白",
      recognized: ["长发", "红", "帽子", "白"],
    });
    expect(parseAppearance("帽子围巾")).toMatchObject({
      accessory: "围巾",
      recognized: ["帽子", "围巾"],
    });
  });

  it("uses one color for both hair and clothes", () => {
    expect(parseAppearance("蓝色")).toMatchObject({
      hair_color: "蓝",
      outfit_color: "蓝",
      recognized: ["蓝"],
    });
  });

  it("records a repeated color once and still colors both hair and clothes", () => {
    expect(parseAppearance("蓝衣服蓝头发")).toEqual({
      hair: "短发",
      hair_color: "蓝",
      glasses: "无",
      accessory: "无",
      outfit_color: "蓝",
      recognized: ["蓝"],
    });
  });

  it("keeps the default look when nothing is recognized", () => {
    const defaults = {
      hair: "短发",
      hair_color: "黑",
      glasses: "无",
      accessory: "无",
      outfit_color: "蓝",
      recognized: [],
    };
    expect(parseAppearance("今天天气不错")).toEqual(defaults);
    expect(parseAppearance("")).toEqual(defaults);
    expect(parseAppearance("   ")).toEqual(defaults);
  });

  it("keeps the first hairstyle", () => {
    expect(parseAppearance("长发然后短发")).toMatchObject({
      hair: "长发",
      recognized: ["长发", "短发"],
    });
  });
});
