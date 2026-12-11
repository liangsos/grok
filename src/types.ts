export const PERSONALITIES = ["活泼", "安静", "毒舌"] as const;
export type Personality = (typeof PERSONALITIES)[number];

export const COLORS = ["黑", "棕", "金", "蓝", "粉", "红", "白"] as const;
export type ColorName = (typeof COLORS)[number];

export type Hair = "短发" | "长发";
export type Glasses = "无" | "圆眼镜";
export type Accessory = "无" | "围巾" | "帽子";

export type Appearance = {
  hair: Hair;
  hair_color: ColorName;
  glasses: Glasses;
  accessory: Accessory;
  outfit_color: ColorName;
  recognized: string[];
};

export type Pet = Appearance & {
  name: string;
  description: string;
  personality: Personality;
  x: number;
  y: number;
};

export const DEFAULT_APPEARANCE: Appearance = {
  hair: "短发",
  hair_color: "黑",
  glasses: "无",
  accessory: "无",
  outfit_color: "蓝",
  recognized: [],
};
