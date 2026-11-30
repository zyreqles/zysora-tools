/**
 * Image URLs. Game art is served from AutumnVN/ssassets on GitHub
 * (© Yostar — used for fan/reference purposes).
 */
const BASE = 'https://raw.githubusercontent.com/AutumnVN/ssassets/refs/heads/main';
const AB = `${BASE}/export/assets/assetbundles`;
const AB_EN = `${BASE}/export/assets/assetbundles_en`;

export const img = {
  head: (id: number | string, size: 'XL' | 'XXL' = 'XL') => `${AB}/icon/head/head_${id}01_${size}.webp`,
  /** Portrait used for small/round avatars. Render with <Img crop="face"> to centre the face. */
  face: (id: number | string) => `${AB}/icon/head/head_${id}01_XL.webp`,
  /** Tall gacha-card portrait (204×712). */
  gachaArt: (id: number | string) => `${AB}/icon/head/head_${id}01_GC.webp`,
  /**
   * Tall full art with background (218×420).
   * Variant '01' = base portrait, '02' = awakened art, '03'/'04' = outfits.
   */
  art: (id: number | string, variant = '01') => `${AB}/icon/head/head_${id}${variant}_SK.webp`,
  disc: (id: number | string) => `${AB}/icon/outfit/outfit_${String(id).replace(/^.{2}/, '')}.webp`,
  skill: (icon?: string) => (icon ? `${AB}/icon/skill/${icon}.webp` : ''),
  discSkill: (icon?: string) => (icon ? `${AB}/icon/discskill/${icon}.webp` : ''),
  potential: (id: number | string) => `${BASE}/potential/${id}.webp`,
  note: (itemId: number | string) => `${AB}/icon/note/note_${itemId}_S.webp`,
  item: (id: number | string) => `${AB}/icon/item/item_${id}.webp`,
  monster: (icon: string) => `${AB}/icon/monster/${icon}.webp`,
  boss: (icon: string) => `${AB}/icon/mapchallenge/${icon}.webp`,
  gacha: (icon: string) => `${AB_EN}/icon/gacha/${icon}.webp`,
  eventBanner: (name: string) => `${AB_EN}/icon/banner/${name}.webp`,
  buff: (icon: string) => `${AB}/icon/buff/${icon}.webp`,
  bg: (icon: string) => `${AB}/image/uibg/${icon}.webp`,
};

/** Which crop preset fits an enemy/boss icon (monster heads have a fixed transparent margin). */
export function enemyCrop(icon: string): 'monster' | 'cover' | undefined {
  if (icon.startsWith('monsterhead')) return 'monster';
  if (icon.startsWith('rogue_cover')) return 'cover';
  return undefined; // boss art is a character cut-out: shown on its tile, not croppable
}

/** Best-effort icon for an enemy/boss icon key. */
export function enemyImg(icon: string): string {
  if (icon.startsWith('monsterhead')) return img.monster(icon);
  return img.boss(icon);
}

export const ELEMENTS = ['Aqua', 'Ignis', 'Terra', 'Ventus', 'Lux', 'Umbra'] as const;
export const CLASSES = ['Vanguard', 'Versatile', 'Support'] as const;
