import * as THREE from 'three';
import { asset, cardFaceAsset } from '../data/assetPath';

const SUIT_GLYPH: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

const IMAGE_CACHE = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

function loadImageTexture(url: string): THREE.Texture {
  const hit = IMAGE_CACHE.get(url);
  if (hit) return hit;
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.center.set(0.5, 0.5);
  // 与 canvas 牌面保持同一套 UV 补偿
  tex.rotation = Math.PI;
  IMAGE_CACHE.set(url, tex);
  return tex;
}

const faceCache = new Map<string, THREE.Texture>();
let back: THREE.Texture | null = null;
let felt: THREE.Texture | null = null;

/** 牌面：Canvas 现画，零素材依赖。+Y 面 UV 有 180° 偏转，用 texture.rotation 补偿（探针实测）。 */
export function cardFaceTexture(rank: string, suit: string, id?: string): THREE.Texture {
  const face = cardFaceAsset(rank, suit, id);
  if (face) return loadImageTexture(face);
  const key = `${rank}${suit}`;
  const hit = faceCache.get(key);
  if (hit) return hit;

  const w = 256;
  const h = 358;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, '#fbf6ec');
  paper.addColorStop(1, '#ece0ca');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(122,90,44,0.35)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  const red = suit === 'H' || suit === 'D';
  const ink = red ? '#b3261e' : '#211710';
  ctx.fillStyle = ink;
  ctx.font = 'bold 48px "PingFang SC", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(rank, 22, 18);
  ctx.save();
  ctx.translate(w - 22, h - 18);
  ctx.rotate(Math.PI);
  ctx.fillText(rank, 0, 0);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '136px system-ui, "Apple Symbols", sans-serif';
  ctx.fillText(SUIT_GLYPH[suit] ?? '?', w / 2, h / 2 + 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI;
  faceCache.set(key, tex);
  return tex;
}

export function cardBackTexture(): THREE.Texture {
  return loadImageTexture(asset('assets/cards/back-tankard.webp'));
}

/** 以双层金边和放射章绘出解锁的牌背，沿用原牌背 UV。 */
export function sealBackTexture(): THREE.Texture {
  if (back) return back;
  const w = 256;
  const h = 358;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#241339';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(224,176,98,0.22)';
  ctx.lineWidth = 2;
  for (let i = -h; i < w + h; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c8923f';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.save();
  ctx.translate(w/2,h/2);
  ctx.strokeStyle='#f9d693';
  ctx.lineWidth=2;
  for(let i=0;i<12;i++){
    ctx.rotate(Math.PI/12);
    ctx.strokeRect(-62,-62,124,124);
  }
  ctx.fillStyle='#411d47';
  ctx.beginPath();
  ctx.arc(0,0,64,0,2*Math.PI);
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.strokeRect(23,23,w-46,h-46);
  ctx.fillStyle='#f5cd7d';
  ctx.font = 'bold 96px "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('诈', w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.center.set(0.5, 0.5);
  tex.rotation = Math.PI;
  tex.name = 'seal-back';
  tex.anisotropy = 8;
  back = tex;
  return tex;
}

/** 桌面绒布 */
export function feltTexture(): THREE.Texture {
  if (felt) return felt;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  // 深酒红丝绒：原来那套饱和深绿和琥珀色酒馆光是冷色/暖色对撞，
  // 桌子像贴在暗背景上的绿卡片。改成暗酒红后进同一色域，灯一照就沉下去。
  g.addColorStop(0, '#5c2a22');
  g.addColorStop(0.5, '#42201a');
  g.addColorStop(1, '#22100c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // 细颗粒，避免大面积纯色发死
  for (let i = 0; i < 6000; i += 1) {
    ctx.fillStyle = `rgba(255,214,180,${Math.random() * 0.028})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }
  // 绒面绒毛走向：短促的暖色亮丝，靠近中心多一些
  for (let i = 0; i < 2200; i += 1) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const d = Math.hypot(cx - size / 2, cy - size / 2) / (size / 2);
    if (Math.random() < d * 0.9) continue;
    ctx.strokeStyle = `rgba(255,190,150,${0.03 + Math.random() * 0.05})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (Math.random() - 0.5) * 3, cy + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  felt = tex;
  return tex;
}

/** 小丑牌（小王）：桌面牌堆最上面那张，素材来自 Codex 蓝金 Joker */
let jokerTex: THREE.Texture | null = null;
export function jokerTexture(): THREE.Texture {
  if (jokerTex) return jokerTex;
  jokerTex = loadImageTexture(asset('assets/cards/joker.jpg'));
  return jokerTex;
}

/** 每个角色一套专属牌背：从原型图按完整外框取得山羊、酒杯、猫与鸦和鹿骨。 */
const CHAR_BACK: Record<string, string> = {
  fox: 'goat',
  boar: 'chalice',
  raven: 'cat-raven',
  cat: 'stag',
};

export function characterBackTexture(characterId?: string): THREE.Texture {
  const key = characterId ? CHAR_BACK[characterId] : undefined;
  return key ? loadImageTexture(asset(`assets/cards/back-${key}.webp`)) : cardBackTexture();
}

/** 琥珀牌背共用一张双向对称烫金纹样，翻转时不会暴露牌面朝向。 */
export function amberBackTexture() {
  const id='vault-amber';
  const cached=IMAGE_CACHE.get(id);
  if (cached) return cached;
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=716;
  const ctx=canvas.getContext('2d')!;
  ctx.translate(256,358);
  const lacquer=ctx.createRadialGradient(0,0,12,0,0,430);
  lacquer.addColorStop(0,'#9f4313');
  lacquer.addColorStop(.55,'#5b1e0c');
  lacquer.addColorStop(1,'#220a07');
  ctx.fillStyle=lacquer;
  ctx.fillRect(-256,-358,512,716);
  ctx.strokeStyle='#ffe29b';
  for(const d of [9,19,27,49]) {
    ctx.lineWidth=d===19?7:2;
    ctx.strokeRect(d-256,d-358,512-2*d,716-2*d);
  }
  // 四角卷叶和中心玫瑰窗都以牌心为基点。
  for (const x of [-1,1]) for(const y of [-1,1]) {
    ctx.save();
    ctx.scale(x,y);
    for(let i=0;i<6;i++){
      ctx.beginPath();
      ctx.moveTo(0,302-12*i);
      ctx.bezierCurveTo(122,297-12*i,194-13*i,247,197-13*i,72);
      ctx.stroke();
    }
    ctx.font='78px serif';
    ctx.fillStyle='#ffcf73';
    ctx.fillText('♦',150,294);
    ctx.restore();
  }
  for(let i=0;i<24;i++){
    ctx.rotate(Math.PI/12);
    ctx.beginPath();
    ctx.ellipse(0,102,23,87,0,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.fillStyle='#ffda85';
  ctx.fillRect(-21,-21,42,42);
  const tex=new THREE.CanvasTexture(canvas);
  tex.name=id;
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=8;
  IMAGE_CACHE.set(id,tex);
  return tex;
}
