import { configureEmulatorTextures } from './emulatorTextures';
import { useQuality, makeDprGovernor } from '../quality';
import type { PlayerView } from '@liars/engine';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useLayoutEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import type { Character } from '../data/characters';
import { TavernFilm } from './TavernFilm';
import { TableScene } from './TableScene';

import { onGameVisibility } from '../gameClock';

const compactTouchScreen = '(max-width: 767px) and (pointer: coarse)';

/** 横竖屏或主指针变化时重新选取渲染像素上限。 */
function subscribeScreen(change: () => void) {
  const query = window.matchMedia(compactTouchScreen);
  // 部分浏览器在暂停画面上只更新 devicePixelRatio，既不触发 resize 也不通知媒体查询。
  // 低频核对屏幕参数，值未变时 React 不会重绘牌桌。
  function checkDensity() {
    if (!document.hidden) change();
  }
  const timer = window.setInterval(checkDensity, 1000);
  window.addEventListener('resize', change);
  document.addEventListener('visibilitychange', checkDensity);
  query.addEventListener('change', change);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('resize', change);
    document.removeEventListener('visibilitychange', checkDensity);
    query.removeEventListener('change', change);
  };
}

/** 小屏触摸设备使用较高像素密度保留远座五官，限制全屏渲染成本。 */
function getTableDpr() {
  const limit = window.matchMedia(compactTouchScreen).matches ? 1.8 : 2;
  return Math.min(limit, Math.max(1, window.devicePixelRatio || 1));
}

/** 服务端尚不能获知设备类型，使用桌面上限。 */
function getServerMaxDpr() {
  return 2;
}

/** 只调整绘制像素密度，不改摄像机、点击坐标或布局。锁档时立即恢复指定分辨率。 */
function Resolution({ limit }: {limit: number}) {
  const mode = useQuality();
  const setDpr = useThree(st => st.setDpr);
  const size = useThree(st => st.size);
  const auto = mode === 'auto' && (size.width < 768 || window.matchMedia('(pointer: coarse)').matches);
  const sample = useMemo(() => makeDprGovernor(limit), [limit, auto]);
  useLayoutEffect(() => {
    setDpr(mode === 'low' ? Math.min(limit, 1) : mode==='balanced'?Math.min(limit,1.4):limit);
  }, [limit, auto, mode, setDpr]);
  useFrame((st,dt) => {
    if (!auto || !st.clock.running) return;
    const next = sample(dt);
    if (Math.abs(st.viewport.dpr - next) > .005) setDpr(next);
  });
  return null;
}

/** 共享游戏暂停状态；冻结动画时间后只响应尺寸等必要的重绘。 */
function TableClock() {
  const clock = useThree((st) => st.clock);
  const invalidate = useThree((st) => st.invalidate);
  useLayoutEffect(() => onGameVisibility((paused) => {
    if (paused) {
      clock.stop();
    } else {
      // Three.js 启动时会重置累计时间，恢复原值以接续出牌或角色动作。
      const elapsed = clock.elapsedTime;
      clock.start();
      clock.elapsedTime = elapsed;
      invalidate();
    }
  }), [clock, invalidate]);

  // 正常对局持续请求下一帧；静止时由 R3F 在尺寸、像素比等发生变化后唤醒。
  useFrame(() => { if (clock.running) invalidate(); });
  return null;
}

/** 与牌桌共享 Suspense 边界。首帧提交后在下一次绘制前撤下遮罩。 */
function FirstTableFrame({ ready }: { ready: () => void }) {
  const pending = useRef<number | null>(null);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    // 对局时钟还在等待牌桌，主动请求一次绘制，避免互相等待。
    invalidate();
    return () => {
      if (pending.current !== null) cancelAnimationFrame(pending.current);
      pending.current = null;
    };
  }, [invalidate]);
  useFrame(() => {
    if (pending.current === null) pending.current = requestAnimationFrame(ready);
  });
  return null;
}

/**
 * 3D 入口单独成文件，好让 three 整包按需加载（选角页不下载 WebGL 栈）。
 */
export default function TableCanvas({
  view,
  characters,
  selected,
  onSelect,
  resetSignal,
  onFirstFrame,
}: {
  view: PlayerView;
  characters: Character[];
  selected: string[];
  onSelect: (id: string) => void;
  resetSignal: number;
  onFirstFrame?: () => void;
}) {
  const tableDpr = useSyncExternalStore(subscribeScreen, getTableDpr, getServerMaxDpr);
  return (
    <Canvas onCreated={configureEmulatorTextures}
      frameloop="demand"
      shadows
      dpr={tableDpr}
      camera={{ position: [0, 1.52, 3.4], fov: 80, near: 0.05, far: 60 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <TableClock />
      <Resolution limit={tableDpr} />
      <TavernFilm />
      <Suspense fallback={null}>
        {/* 牌走确定性动画（不依赖物理仿真），所以不需要 rapier。
            之前那个 2.1MB 的依赖只用来放一张静态桌子。 */}
        <TableScene
          view={view}
          characters={characters}
          selected={selected}
          onSelect={onSelect}
          resetSignal={resetSignal}
        />
        {onFirstFrame && <FirstTableFrame ready={onFirstFrame} />}
      </Suspense>
    </Canvas>
  );
}
