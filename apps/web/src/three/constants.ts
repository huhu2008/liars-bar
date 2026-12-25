// 后窗的位置同时驱动场景补光和毛发、衣料的掠射光。
export const WINDOW_LIGHT: [number,number,number] = [1.32,3.32,-4.55];

// 与椅脚共用地面，桌布比座面约高 0.23，留出膝部空间。
export const FLOOR_Y = .005;
export const TABLE_TOP = .73;
// 牌桌正上方主灯的世界高度，供照明和桌面投影共同使用。
export const TABLE_KEY_Y = 2.6;
// 同一套杯座坐标供模型、握柄和杯印使用，杯底留在桌沿内侧。
export const CUP_RADIUS = 1.85;
export const CUP_SIDE = -.24;
// 桌沿停在座面之前，座距单独控制，不随桌宽改变镜头位置。
export const TABLE_RADIUS = 2.24;

/** 猫爪斜向压住牌角，纸牌随翻腕逐渐对准掌心。 */
export const CAT_PICKUP_YAW = -2.05;
// 63mm 宽的牌在角色掌中占 0.2046 场景单位，对应直径 4.48 的四座牌桌约 1.38m。
export const CARD_W = 0.2046;
export const CARD_D = CARD_W * 88 / 63;
export const CARD_T = CARD_W * 0.30 / 63;
export const TABLE_CARD_SPACING = CARD_W * 1.16;
// 纸底略高于共用桌布基准，分开深度值，同时保持牌叠与桌面的接触。
export const CARD_SURFACE_Y = TABLE_TOP + .00015;

/** 将纸牌盒体的三个半轴投影到世界高度，倾斜时按最低的牌角计算净空。 */
export function cardHalfHeight(q: { x: number; y: number; z: number; w: number }, scale: number): number {
  const { x, y, z, w } = q;
  return scale / 2 * (
    CARD_W * Math.abs(2 * (x * y + w * z)) +
    CARD_T * Math.abs(1 - 2 * (x * x + z * z)) +
    CARD_D * Math.abs(2 * (y * z - w * x))
  );
}
export const DECK_CENTER: [number, number, number] = [.78, CARD_SURFACE_Y + CARD_T / 2, -.99];

/** 返回一至三张牌在绒布中央的落点，翻牌和收牌从同一个位置交接。 */
export function tableCardSlot(index: number, count: number): [number, number, number] {
  return [(index - (count - 1) / 2) * TABLE_CARD_SPACING, CARD_SURFACE_Y + CARD_T / 2, -0.12];
}
