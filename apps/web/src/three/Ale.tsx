import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {setDown} from '../audio/tavernSound';
import {useFx} from '../fx';
import {useGame} from '../store';
import {TABLE_TOP} from './constants';

/** 酒液和泡沫共用一个液面，局部坐标随杯体晃动，远景滤掉过细的气泡。 */
function finishAle(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = 'varying vec2 alePoint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    alePoint = position.xy / .055;
  `);
  shader.fragmentShader = 'varying vec2 alePoint;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    vec2 p = alePoint;
    float r = length(p);
    float aa = max(.012, fwidth(r));
    // 不等宽的挂沫在杯口留出缺口，内圈可见深色酒液。
    float arc = sin(p.x*8.+p.y*3.)*.052 + sin(p.y*14.-p.x*4.)*.028;
    float edge = .82 + arc + .27*smoothstep(.44,.94,p.x-.28*p.y);
    vec2 cells = p*13.;
    vec2 id = floor(cells);
    float seed = fract(sin(dot(id,vec2(37.17,71.43)))*4375.);
    float bubble = length(fract(cells)-.5+vec2(seed-.5,.5-seed)*.23);
    float fine = 1.-smoothstep(.018,.064,aa);
    float foam = smoothstep(edge-aa,edge+aa,r+.06*seed*fine);
    float gas = smoothstep(.11,.30,bubble)*fine;
    float shade = 1.-.71*smoothstep(.63,1.,r);
    vec3 beer = mix(vec3(.047,.009,.0015),vec3(.24,.063,.006),.5+.43*p.y+.06*sin(p.x*5.));
    vec3 froth = vec3(.68,.425,.19)*(.65+.22*gas+.16*seed*fine);
    diffuseColor.rgb = mix(beer,froth,foam)*shade;
  `).replace('#include <roughnessmap_fragment>', `
    #include <roughnessmap_fragment>
    roughnessFactor = mix(.19,.62,foam);
  `).replace('#include <emissivemap_fragment>', `
    #include <emissivemap_fragment>
    // 杯沿的弯月面反射窗光，液面倾斜时亮带向另一侧移动。
    vec3 n = normalize(normal + vec3(p*.18*smoothstep(.54,.98,r),0.));
    vec3 ray = reflect(-normalize(vViewPosition), n);
    float light = pow(max(0.,dot(ray,normalize(vec3(-.27,.65,-.72)))),32.);
    totalEmissiveRadiance += vec3(.27,.20,.13)*light*(1.-foam);
  `);
}

/** 杯柄偏右，实体杯的圆心在包围盒中心左侧 28 毫米。湿泡沫留一圈透亮酒液。 */
export function Ale(){
  const surface=useRef<THREE.Group>(null);
  const fx=useFx();
  const match=useGame(s=>s.matchId);
  const state=useMemo(()=>({
    last:new THREE.Vector3(),point:new THREE.Vector3(),speed:new THREE.Vector3(),prev:new THREE.Vector3(),
    q:new THREE.Quaternion(),up:new THREE.Vector3(),target:new THREE.Vector3(),
    wave:new THREE.Vector3(),rate:new THREE.Vector3(),level:.102,seat:-1,raised:false,impact:0
  }),[match]);
  useFrame((_,raw)=>{
    const node=surface.current;
    if(!node?.parent||raw<=0)return;
    const s=state,dt=Math.min(.055,raw);
    const cup=node.parent;
    cup.getWorldPosition(s.point);
    if(s.seat<0){
      // 仅在静置时标定方位。举杯越过桌面中线后仍从原座位发声。
      const n=useGame.getState().characters.length;
      s.seat=s.point.z>1?0:n===2?1:s.point.x>.72?1:s.point.x<-.72?n-1:2;
      s.last.copy(s.point);
    }
    s.speed.subVectors(s.point,s.last).multiplyScalar(1/dt);
    s.last.copy(s.point);
    const height=s.point.y-TABLE_TOP-.07;
    if(height>.047)s.raised=true;
    if(s.raised){
      s.impact=Math.max(s.impact*Math.exp(-dt*5),-s.speed.y);
      if(height<.004){
        if(fx) setDown(s.seat,s.impact);
        s.raised=false;s.impact=0;
      }
    }
    // 在杯内坐标中求世界水平面的斜率。重力始终有效，特效档位只控制惯性波动。
    cup.getWorldQuaternion(s.q).invert();
    s.up.set(0,1,0).applyQuaternion(s.q);
    s.up.multiplyScalar(1/Math.max(.5,s.up.y));
    s.up.y=0;
    // 杯底仍在移动时只计算晃动。靠近嘴边且倾角增大时，越过内沿的部分被喝掉。
    const radius=.055, rim=.117;
    if(height>.25 && s.up.lengthSq()>.09){
      s.level=Math.min(s.level,rim-radius*Math.min(.69,s.up.length()));
    }
    s.target.subVectors(s.speed,s.prev).multiplyScalar(.012/dt).applyQuaternion(s.q);
    s.prev.copy(s.speed);
    s.target.y=0;
    s.target.clampLength(0,.20*fx);
    // 用短步长积分，低帧率下杯子落桌也不会激起过大的波浪。
    const steps=Math.ceil(dt*90),step=dt/steps;
    for(let i=0;i<steps;i++){
      s.rate.addScaledVector(s.target,step*150).addScaledVector(s.wave,-step*150).multiplyScalar(Math.exp(-step*9));
      s.wave.addScaledVector(s.rate,step);
    }
    s.target.copy(s.up).addScaledVector(s.wave,fx).clampLength(0,(rim-s.level)/radius);
    // 剪切平面保持水平截面为圆形，边缘伸入杯壁，避免旋转圆片产生月牙形空隙。
    node.matrix.set(1,0,0,-.028, -s.target.x,1,-s.target.z,s.level, 0,0,1,0, 0,0,0,1);
    node.matrixWorldNeedsUpdate=true;
  });
  return <group ref={surface} name="AmberAle" matrixAutoUpdate={false}>
    <mesh rotation-x={-Math.PI/2}>
      <circleGeometry args={[.055,40]}/>
      <meshStandardMaterial onBeforeCompile={finishAle} roughness={.19} emissive="#160401"/>
    </mesh>
  </group>;
}
