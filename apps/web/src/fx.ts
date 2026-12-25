import { useSyncExternalStore } from 'react';

export type FxLevel = 0 | 0.5 | 1;
const key = 'liars-bar:fx';
const reduced = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const listeners = new Set<() => void>();

/** 默认完整演出；系统减少动态效果时限制强度。 */
function loadLevel(): FxLevel {
  try {
    const saved = localStorage.getItem(key);
    return saved === '0' ? 0 : saved === '0.5' ? 0.5 : 1;
  } catch { return 1 }
}
let level = loadLevel();
/** 共享订阅，避免每张牌都注册媒体查询。 */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener) };
}
/** 在设置或系统偏好改变后立即刷新场景。 */
function refresh() { listeners.forEach(listener => listener()) }
reduced?.addEventListener('change', refresh);
/** 即使浏览器拒绝存储，本次会话仍然有效。 */
export function setFx(value: FxLevel) {
  level = value;
  try { localStorage.setItem(key, String(level)) } catch { /* 仅当前页面 */ }
  refresh();
}
/** 非 React 演出事件使用同一档位。 */
export function getFx(): FxLevel { return reduced?.matches && level === 1 ? 0.5 : level }
/** 设置面板显示用户的原始选择。 */
function preference() { return level }
/** 场景读取实际强度，设置面板可选择读取偏好。 */
export function useFx(raw = false) { return useSyncExternalStore(subscribe, raw ? preference : getFx) }
