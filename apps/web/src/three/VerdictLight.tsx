import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Mesh } from 'three';
import { useFx } from '../fx';
import { gameNow } from '../gameClock';
import { useGame } from '../store';
import { CARD_D, CARD_T, CARD_W } from './constants';

// 使用牌面自身 UV，裂纹和扫光随相机透视，不挡住点数和角标。
const vertex = `varying vec2 p;
void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment = `varying vec2 p;
uniform float age, lie, strength;
float fissure(vec2 q,vec2 a,vec2 b){
  vec2 v=b-a;
  float t=clamp(dot(q-a,v)/dot(v,v),0.,1.);
  float d=length(q-a-t*v);
  return 1.-smoothstep(.002,.011,d);
}
void main(){
  vec2 q=vec2(p.x,p.y*1.4);
  float f=fissure(q,vec2(.05,.35),vec2(.38,.62))
         +fissure(q,vec2(.38,.62),vec2(.29,.71))
         +fissure(q,vec2(.29,.71),vec2(.69,.84))
         +fissure(q,vec2(.69,.84),vec2(.94,1.17))
         +fissure(q,vec2(.38,.62),vec2(.56,.44))
         +fissure(q,vec2(.56,.44),vec2(.54,.23))
         +fissure(q,vec2(.69,.84),vec2(.57,1.13));
  float wave=1.-smoothstep(.0,.19,abs(p.x+.32*p.y-age*1.9+.22));
  float fade=1.-smoothstep(.55,1.,age);
  gl_FragColor=lie>.5?vec4(.58,.025,.015,min(1.,f)*fade*strength*smoothstep(p.x,p.x+.1,age*6.))
    :vec4(1.,.81,.35,wave*fade*strength*.66);
}`;

/** 只有公开判定后才挂载，恢复旧局不重播。时间跟随暂停时钟。 */
export function VerdictLight({kind}:{kind:'truth'|'lie'}) {
  const level = useFx();
  const mesh = useRef<Mesh>(null);
  const start = useRef(gameNow());
  const active = useRef(!!useGame.getState().challengeReveal);
  const uniforms = useMemo(()=>({ age:{value:0}, lie:{value:Number(kind==='lie')},strength:{value:level} }),[kind,level]);
  useFrame(()=>{
    if (!mesh.current) return;
    const age = (gameNow()-start.current)/900;
    mesh.current.visible = age < 1;
    uniforms.age.value = age;
  });
  if (!level || !active.current) return null;
  return <mesh name="VerdictLight" ref={mesh} position={[0,CARD_T/2+.0003,0]} rotation={[-Math.PI/2,0,0]}>
    <planeGeometry args={[CARD_W*.97,CARD_D*.97]} />
    <shaderMaterial transparent depthWrite={false} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
  </mesh>;
}
