import type { Appearance, ColorName } from "../src/types.ts";

const PAINT: Record<ColorName, string> = {
  黑: "#2a2a2a",
  棕: "#8a5a32",
  金: "#e2b340",
  蓝: "#3c7dd9",
  粉: "#f2a0c0",
  红: "#d64545",
  白: "#f7f4ee",
};

export function petSvg(appearance: Appearance): string {
  const hair = PAINT[appearance.hair_color];
  const outfit = PAINT[appearance.outfit_color];
  const longHair =
    appearance.hair === "长发"
      ? `<path d="M48 86 C36 120 34 150 46 168 C58 150 56 120 62 96" fill="${hair}"/><path d="M112 86 C124 120 126 150 114 168 C102 150 104 120 98 96" fill="${hair}"/>`
      : "";
  const hat =
    appearance.accessory === "帽子"
      ? `<path d="M52 70 H108 Q100 34 80 32 Q60 34 52 70 Z" fill="#314236"/><path d="M40 72 H120" stroke="#314236" stroke-width="8" stroke-linecap="round"/>`
      : "";
  const scarf =
    appearance.accessory === "围巾"
      ? `<path d="M58 112 Q80 136 102 112 Q88 122 80 120 Q72 122 58 112 Z" fill="#c44949"/>`
      : "";
  const glasses =
    appearance.glasses === "圆眼镜"
      ? `<g fill="none" stroke="#243044" stroke-width="3"><circle cx="66" cy="84" r="14"/><circle cx="94" cy="84" r="14"/></g>`
      : "";

  return `
    <svg viewBox="0 0 160 210" role="img" aria-label="角色">
      <ellipse cx="80" cy="196" rx="38" ry="8" fill="#00000022"/>
      <rect x="52" y="118" width="56" height="62" rx="26" fill="${outfit}"/>
      ${scarf}
      <circle cx="80" cy="84" r="36" fill="#f3d2b8"/>
      <path d="M46 88 Q80 36 114 88 Q98 70 80 68 Q62 70 46 88 Z" fill="${hair}"/>
      ${longHair}
      ${hat}
      <circle cx="68" cy="86" r="3.2" fill="#243044"/>
      <circle cx="92" cy="86" r="3.2" fill="#243044"/>
      <path d="M74 98 Q80 102 86 98" fill="none" stroke="#c4847a" stroke-width="2" stroke-linecap="round"/>
      ${glasses}
    </svg>
  `;
}
