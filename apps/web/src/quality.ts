import { useSyncExternalStore } from 'react';

const key = 'liars-bar:quality';
export type Quality = 'auto' | 'low' | 'balanced' | 'high';
/** 旧档和禁用持久化的浏览器默认启用自动档。 */
function initial(): Quality {
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'balanced' || saved === 'low' || saved === 'high') return saved;
  } catch { /* 保留会话内选择。 */ }
  return 'auto';
}
let quality = initial();
const listeners = new Set<() => void>();
/** 将设置同步给已入座的 WebGL 画布。 */
export function setQuality(next: Quality) {
  quality = next;
  try { localStorage.setItem(key, quality) } catch { /* 隐私浏览模式只改当前页面。 */ }
  listeners.forEach(listener => listener());
}
/** 离桌后移除对应画布的观察者。 */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener) };
}
/** 对局和设置读取同一份偏好。 */
export function useQuality() {
  return useSyncExternalStore(subscribe, () => quality, () => 'auto' as const);
}

/** 每秒统计有效帧。连续两秒过慢才降档，四秒稳定才逐步恢复，忽略切后台和资源加载的超长帧。 */
export function makeDprGovernor(limit: number) {
  let sum = 0, frames = 0, slow = 0, fast = 0, dpr = limit;
  let steadyFrames = 0, cappedWindows = 0, trialDpr = 0;
  /** 只在连续稳定的 30 Hz 窗口内比较降档收益，迟滞或负载变化立即恢复常规调节。 */
  return function sample(dt: number) {
    if (dt <= 0 || dt > .25) return dpr;
    sum += dt;
    frames++;
    if (Math.abs(dt - 1 / 30) < .002) steadyFrames++;
    if (sum < 1) return dpr;
    const ms = 1000 * sum / frames;
    const capped = steadyFrames >= frames * .9 && Math.abs(ms - 1000 / 30) < 1;
    cappedWindows = capped ? cappedWindows + 1 : 0;
    // 试降两秒后若仍然锁帧，恢复原有清晰度，避免循环调整。
    if (!capped) trialDpr = 0;
    if (cappedWindows === 4 && trialDpr) {
      dpr = trialDpr;
      trialDpr = 0;
    }
    slow = capped ? (cappedWindows <= 2 ? cappedWindows : 0) : ms > 27 ? slow + 1 : 0;
    fast = ms < 19.5 ? fast + 1 : 0;
    if (slow >= 2 || fast >= 4) {
      if (cappedWindows === 2) trialDpr = dpr;
      dpr = Math.max(.8, Math.min(limit, Math.round((dpr + (slow ? -.25 : .15)) * 100) / 100));
      slow = fast = 0;
    }
    sum = frames = steadyFrames = 0;
    return dpr;
  };
}

/** 采样设备特征仅用于选初始资源，帧率波动时不重新下载模型。 */
export function lightAssets(mode:Quality) {
  return mode==='low'||(mode==='auto' && (navigator.hardwareConcurrency<=4 ||
    ((navigator as Navigator & {deviceMemory?:number}).deviceMemory??8)<=4));
}
