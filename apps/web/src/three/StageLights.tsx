import {TABLE_KEY_Y,WINDOW_LIGHT} from './constants';
import {useQuality} from '../quality';
import {useThree} from '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import type { PlayerView } from '@liars/engine';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { thunder } from '../audio/tavernSound';
import { nightOf } from '../data/night';
import { useFx } from '../fx';
import { useGame } from '../store';

type Position = [number, number, number];

/** 不使用随机数，暂停后灯火和窗光能从同一时刻接上。 */
function fire(t: number) {
  return .035 * Math.sin(7.3 * t) + .024 * Math.sin(12.7 * t + .8) + .015 * Math.sin(19.1 * t);
}

/** 只在完整档有低频、柔和的远雷反光，桌面关键演出时熄灭。 */
function distantStorm(t: number) {
  const phase = t % 27;
  return Math.exp(-Math.abs(phase - 9) * 5) + .62 * Math.exp(-Math.abs(phase - 21.7) * 4);
}

/** 吊灯真实光照随灯焰缓慢起伏。 */
export function FireLight() {
  const light = useRef<THREE.PointLight>(null);
  const blackout = useGame(s => s.theaterEvent === 'blackout');
  const fx = useFx();
  const outage = useRef(0);
  useFrame(({clock}, dt) => {
    // 只降低灯笼自身的暖光；保留冷色补光，使牌面与手部轮廓清楚。
    outage.current = THREE.MathUtils.damp(outage.current, blackout ? fx : 0, 7, Math.min(dt,.1));
    if (light.current) light.current.intensity = 26 * (1 + fire(clock.elapsedTime) * fx * .6) * (1-.96*outage.current);
  });
  return <pointLight ref={light} name="LanternLight" position={[0,-.2,0]} intensity={26} distance={11} decay={2} color="#ffb066" />;
}

/** 墙图原有蓝色窗格是雨丝的唯一可见区域，沿用圆柱原图的变换后 UV，转头时不会跟镜头走。 */
export function RainWall({map}: {map: THREE.Texture}) {
  const fx = useFx();
  const weather = useMemo(() => new THREE.Vector4(), []);
  const night=useGame(s=>nightOf(s.matchId));
  const busy = useGame(s => !!s.challengeReveal || s.shotSeat !== null);
  useFrame(({clock}) => {
    const t = clock.elapsedTime;
    weather.set(t, fx, night==='storm' && !busy && fx === 1 ? distantStorm(t) : 0, night==='fog'?1:0);
  });
  /** 在原木墙材质内混合雨幕，窗格以外不生成额外几何或透明层。 */
  const shade = useMemo(() => (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.uniforms.weather = { value: weather };
    shader.fragmentShader = 'uniform vec4 weather;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec2 glassUv = vec2(vMapUv.x, 1.0-vMapUv.y);
      if (weather.y > 0. && glassUv.x > .412 && glassUv.x < .499 && glassUv.y > .057 && glassUv.y < .203) {
        vec2 edge = min(glassUv-vec2(.412,.057), vec2(.499,.203)-glassUv);
        float mask = smoothstep(0.,.008,edge.x)*smoothstep(0.,.018,edge.y);
        // 原画铁栅与木窗棂保留为前景，冷色窗外远处才接收雨光。
        mask *= smoothstep(.0004,.007,diffuseColor.b - diffuseColor.r);
        float lane = (glassUv.x + glassUv.y*.065)*440.;
        float seed = fract(sin(floor(lane)*73.92)*984.15);
        float drop = fract(glassUv.y*6. + seed - weather.x*(.68+seed*.7));
        float rain = (1.-smoothstep(.0,.105,abs(fract(lane)-.5))) * smoothstep(.81,.995,drop);
        // 窗外雾层在两种空间频率上缓移，窗格、人物和牌面始终清楚。
        float mist=.125+.058*sin(glassUv.x*95.+sin(glassUv.y*63.+weather.x*.27)+weather.x*.38);
        totalEmissiveRadiance += vec3(.30,.53,.83)*mask*(weather.y*mix(.022+.22*rain,mist,weather.w)+weather.z*.27);
      }
    `);
  }, [weather]);
  return <meshStandardMaterial name="RainWindow" map={map} color="#b4b4b4" roughness={1} side={THREE.BackSide}
    emissive="#2a1608" emissiveIntensity={.85} onBeforeCompile={shade} />;
}

/** 只由公开座位与挑战前已知出牌者驱动光束。枪响后公开的 shot 日志是唯一实弹脉冲触发源。 */
export function StageLights({view, seatAt}: {view: PlayerView; seatAt: (seat: number) => Position}) {
  // 只跨档时重建阴影纹理，避免每帧分配。
  const quality=useQuality();
  const dpr=useThree(s=>s.viewport.dpr);
  const shadow=quality==='low'?0:quality==='high'?2048:quality==='balanced'?1024:dpr<1?512:window.matchMedia('(pointer: coarse)').matches?1024:2048;

  const fx = useFx();
  const night=useGame(s=>nightOf(s.matchId));
  const prior=useRef(0);
  const aim = useMemo(() => new THREE.Object3D(), []);
  const focus = useRef<THREE.SpotLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const overhead = useRef<THREE.PointLight>(null);
  const cool = useRef<THREE.PointLight>(null);
  const rim = useRef<THREE.PointLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const challenged = useGame(s => s.challengeReveal?.before.pendingPlay?.seat ?? null);
  const lifted = useGame(s => s.shotSeat);
  const match = useGame(s => s.matchId);
  const winner = view.phase === 'game_end' ? view.winnerSeat : null;
  const target = winner ?? (lifted === null ? challenged : null);
  const survivors=view.seats.filter(s=>s.alive);
  const duel=survivors.length===2;
  // 转为双人时保留在场角色的冷暖对比。观战时用两名幸存者中点，从不照向空椅。
  const duelLight=useMemo(()=>({
    weight:0, normal:new THREE.Color('#ffd3a4'), close:new THREE.Color('#ffb778'),
    idle:new THREE.Vector3(0,2.2,3.2), facing:new THREE.Vector3(), position:new THREE.Vector3(),
  }),[]);
  const opponents=survivors.filter(s=>s.seat!==view.seat);
  const opponentA=duel?seatAt(opponents[0]!.seat):null;
  const opponentB=duel&&opponents[1]?seatAt(opponents[1].seat):opponentA;
  const shot = view.log.slice(-4).find(e => e.kind === 'shot');
  const event = match + '-' + (shot?.seq ?? 0);
  const last = useRef(event);
  const fade = useRef(0);
  const blackout = useGame(s => s.theaterEvent === 'blackout');
  const outage = useRef(0);
  const flashAt = useRef(-1);
  useFrame(({clock}, dt) => {
    const t = clock.elapsedTime;
    if (last.current !== event) {
      last.current = event;
      flashAt.current = shot && lifted === shot.seat && view.lastReveal?.died && fx === 1 ? t : -1;
    }
    const intensity = fx === 1 && t >= flashAt.current ? Math.exp(-(t-flashAt.current)*16) : 0;
    const activeStorm=night==='storm' && fx===1 && challenged===null && lifted===null && winner===null;
    const storm=activeStorm ? distantStorm(t) : 0;
    const phase=t%27;
    // 闪光过后约一秒才听见远雷，屏幕降效或正在判罚则不插入。
    if(activeStorm&&((prior.current<10.2&&phase>=10.2)||(prior.current<22.9&&phase>=22.9)))thunder();
    prior.current=phase;
    // 用原有轮廓光缓慢转到对手身后，减少光源切换造成的着色器编译和曝光跳变。
    const blend=duelLight.weight=THREE.MathUtils.damp(duelLight.weight,duel?fx:0,2.7,Math.min(dt,.08));
    if(opponentA&&opponentB){
      const x=(opponentA[0]+opponentB[0])*.5,z=(opponentA[2]+opponentB[2])*.5;
      duelLight.facing.set(x*1.36+.48,2.55,z*1.36-.24);
    }
    const dark = target !== null ? .41*fx : .22*blend;
    fade.current = THREE.MathUtils.damp(fade.current,dark,5,Math.min(.1,dt));
    const f = fade.current;
    // 停电回合留下窗光；不改环境光基线、判定聚光和开火时机。
    const shade = outage.current = THREE.MathUtils.damp(outage.current, blackout ? fx : 0, 7, Math.min(dt,.1));
    if (ambient.current) ambient.current.intensity = .72*(1-f);
    if (sun.current) sun.current.intensity = 1.28*(1-f*.8)*(1-.43*shade);
    if (overhead.current) overhead.current.intensity = 16*(1-f+fx*fire(t)*.61)*(1-.58*shade)+15*intensity;
    if (cool.current) cool.current.intensity = (night==='fog' ? 9 : 7) + 13*storm + 8*f + 12*shade;
    if(overhead.current)overhead.current.color.lerpColors(duelLight.normal,duelLight.close,blend);
    if(rim.current){
      // 沿抬高的弧线越过桌心，避开头顶的直射热点。暴雨停电和扳机反光仍由各自控制器接手。
      duelLight.position.lerpVectors(duelLight.idle,duelLight.facing,blend);
      duelLight.position.y+=1.25*Math.sin(blend*Math.PI);
      rim.current.position.copy(duelLight.position);
      rim.current.intensity=9+5*fx*fire(t+.72)+12*intensity-4*f-3*shade-2.9*blend;
    }
    const spot = focus.current;
    if (!spot) return;
    if (target !== null) {
      const [x,,z] = seatAt(target);
      // 第一人称时让光束落在镜头前的手牌，不能打在镜头背后的空位。
      const distance = target === view.seat ? .55 : .92;
      aim.position.set(x*distance, target === view.seat ? .91 : 1.32, z*distance);
      spot.position.set(x*.42,3.7,z*.42);
      spot.color.set(winner !== null ? '#ffda94' : '#ffe6c5');
    }
    const strength = target === null ? 0 : winner !== null ? 24 : 17;
    spot.intensity = fx ? THREE.MathUtils.damp(spot.intensity,strength*fx,9,Math.min(.1,dt)) : 0;
  });
  return <>
    <ambientLight ref={ambient} name="TableAmbient" intensity={.72} color="#fff1e2" />
    <hemisphereLight args={['#ffe9d1','#382627',.56]} />
    <pointLight ref={overhead} name="TableKey" position={[0,TABLE_KEY_Y,0]} intensity={16} distance={13} decay={2} color="#ffd3a4" />
    <pointLight ref={cool} name="StormFill" position={[-4.4,2,-3.4]} intensity={7} distance={11} decay={2} color="#889dc6" />
    <pointLight name="WindowBacklight" position={WINDOW_LIGHT} intensity={23} distance={10} decay={2} color="#93b9e5" />
    <pointLight ref={rim} name="TableRim" position={[0,2.2,3.2]} intensity={9} distance={9} decay={2} color="#ffb27a" />
    <primitive object={aim} />
    <spotLight ref={focus} name="PublicSpot" target={aim} angle={.46} penumbra={.86} intensity={0} distance={8} />
    <directionalLight key={shadow} ref={sun} position={[2.4,6.4,3.6]} intensity={1.28} color="#ffe2bc" castShadow={shadow>0}
      shadow-mapSize={[shadow||512,shadow||512]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5}
      shadow-camera-bottom={-5} shadow-camera-near={.5} shadow-camera-far={20}
      shadow-normalBias={.006} shadow-bias={-.0002} />
  </>;
}
