import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { type DiceGame } from '@liars/engine';
import { type Character } from '../data/characters';
import { asset } from '../data/assetPath';
import { gameNow } from '../gameClock';
import { useGameGLTF } from '../three/useGameGLTF';
import { characterModelPath } from '../three/models';
import { mountCharacterFinish } from '../three/characterFinish';
import { makeFaceMotion } from '../three/faceMotion';
import { dressProp } from '../three/surfaceDetail';

interface StageProps {
  game: DiceGame;
  guests: Character[];
  opened: number[];
  rolling: boolean;
  shakingAt: number;
  animated: boolean;
  settled: boolean;
  amber: boolean;
  ready: ()=>void;
  facesReady: ()=>void;
}

// 原象牙骰的六个模型法向，来自 Dark pips 的六组孔位。正面点数必须与判定完全相同。
const direction = [[0,0,1],[0,1,0],[1,0,0],[0,0,-1],[0,0,1],[-1,0,0],[0,-1,0]];
const outward=new THREE.Vector3(0,0,1);

/** 沿用选角的角色骨架和眼睑，让叫点者、听众与失骰者有不同的视线与表情。 */
function Guest({hero,seat,game,settled,animated}:Pick<StageProps,'game'|'settled'|'animated'> & {hero:Character;seat:number}){
  const {size}=useThree();
  const {scene}=useGameGLTF(asset('assets/models/characters/'+characterModelPath(hero.species,false)+'.glb'));
  const {body,center,height,top,head,rest}=useMemo(()=>{
    const body=cloneSkeleton(scene);
    body.traverse(m=>{if(/card/i.test(m.name))m.visible=false});
    const bounds=new THREE.Box3().setFromObject(body,true);
    const head=body.getObjectByName(hero.species==='fox'?'mixamorigHead':'head');
    return {body,center:bounds.getCenter(new THREE.Vector3()),height:bounds.max.y-bounds.min.y,top:bounds.max.y,head,rest:head?.quaternion.clone()};
  },[scene,hero]);
  const motion=useRef<ReturnType<typeof makeFaceMotion>|null>(null);
  const pivot=useRef<THREE.Group>(null);
  const age=useRef(0);
  const look=useRef(0);
  useLayoutEffect(()=>{
    const rig=makeFaceMotion(body,hero.species,false);
    const remove=mountCharacterFinish(body,hero.species,false);
    motion.current=rig;
    return ()=>{remove?.();rig.dispose();motion.current=null};
  },[body,hero]);
  useLayoutEffect(()=>{age.current=0},[game,settled]);
  const scale=Math.min(size.height*.64,size.width*.69)/height;
  const x=size.width*(seat-2)/3;
  const upright=size.height*.482;
  const hasLost=settled&&game.reveal?.loser===seat;
  const leader=game.bid?.seat===seat;
  const acting=game.turn===seat&&!game.reveal;
  const target=game.reveal?.challenger??game.bid?.seat??0;
  const yaw=target===0||target===seat?(2-seat)*.12:(target-seat)*.16;
  useFrame((_,delta)=>{
    const node=pivot.current;
    if(!node)return;
    const dt=Math.min(.08,delta);
    age.current+=dt;
    const t=gameNow()*.001;
    const response=animated?Math.sin(Math.PI*Math.min(1,age.current/.82)):0;
    const breath=animated?Math.sin(t*1.74+seat*1.5):0;
    look.current=animated?THREE.MathUtils.damp(look.current,yaw,6,dt):yaw;
    node.rotation.y=look.current*.62;
    node.position.y=upright+breath*.72-(hasLost?4:0);
    if(head&&rest){
      head.quaternion.copy(rest);
      head.rotateY(look.current*.42);
      head.rotateX((hasLost?.17:acting?.04:0)+(leader?-.09:.07)*response+.012*breath);
      head.rotateZ((hero.species==='raven'?.17:.06)*response*(acting?-1:1));
    }
    motion.current?.update(animated?dt:0,yaw-look.current*.55,hasLost?.16:.05,leader||acting,false,dt,
      hasLost?-.93:leader?.72:acting?-.3:.04,seat%2,age.current,leader?response:0,-1,response*.7);
  });
  return <group ref={pivot} position={[x,upright,0]} scale={scale}>
    <group position={[-center.x,-top,-center.z]}><primitive object={body}/></group>
  </group>;
}

/** 旋转截面闭合铜箍、内壁、底座，摇盅时能看到真实厚度和杯底。 */
function makeCup(){
  const outline=[[.001,.405],[.276,.405],[.302,.39],[.305,.335],[.34,.13],[.415,-.23],
    [.425,-.30],[.435,-.34],[.425,-.362],[.39,-.362],[.378,-.326],[.261,.32],[.001,.32]];
  return new THREE.LatheGeometry(outline.map(([x,y])=>new THREE.Vector2(x,y)),48);
}

/** 给皮革生成对象空间细纹和竖向压线，所有杯子共用一份材质。 */
function leatherFinish(){
  const material=new THREE.MeshStandardMaterial({color:'#794126',roughness:.72});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 cupUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncupUv=uv;');
    shader.fragmentShader='varying vec2 cupUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float seam=abs(fract(cupUv.x*12.)-.5);
      float tooth=fract(sin(dot(floor(cupUv*vec2(290.,170.)),vec2(72.68,37.91)))*2561.);
      diffuseColor.rgb*=(.75+.32*tooth)*mix(.32,1.,smoothstep(.0,.062,seam));
    `);
  };
  return material;
}

/** 铜环和皮革共用一套几何，盅盖的碰桌回弹只改变局部姿态。 */
function Cup({seat,shown,rolling,shakingAt,animated,scale,geometry,leather}:Pick<StageProps,'rolling'|'shakingAt'|'animated'> & {
  seat:number;shown:boolean;scale:number;geometry:THREE.LatheGeometry;leather:THREE.MeshStandardMaterial;
}){
  const group=useRef<THREE.Group>(null);
  const lift=useRef(shown?1:0);
  useFrame((_,dt)=>{
    const obj=group.current;
    if(!obj)return;
    const elapsed=gameNow()-shakingAt;
    const t=animated&&rolling?THREE.MathUtils.clamp((elapsed-seat*36)/740,0,1):0;
    const wave=Math.sin(t*3.14159),shake=Math.sin(t*Math.PI*7)*wave;
    // 减少动态时只画一帧，必须先更新盅的位置，再决定是否显示骰子。
    lift.current=animated?THREE.MathUtils.damp(lift.current,shown?1:0,23,Math.min(.08,dt)):Number(shown);
    const local=lift.current;
    const bounce=t>.85?Math.sin(Math.PI*(t-.85)/.15)*.027:0;
    obj.position.set(shake*.19+local*.23,.22*wave+bounce+local*.72,0);
    obj.rotation.set(.32-.17*wave+.68*local,.08*shake,.3*shake-local*.26);
    obj.visible=local<.985;
    obj.scale.setScalar(1-.93*local*local);
  });
  return <group scale={scale}>
    <group ref={group}>
      <mesh geometry={geometry} material={leather} dispose={null}/>
      {[[.301,.368,.034],[.32,.241,.014],[.416,-.226,.021],[.422,-.332,.039]].map(([r,h,w])=>
        <mesh key={h} position={[0,h!,0]} rotation={[Math.PI/2,0,0]}>
          <torusGeometry args={[r,w,8,40]}/><meshStandardMaterial color="#e6a24a" metalness={.46} roughness={.34}/>
        </mesh>)}
      <mesh position={[0,.411,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.212,.012,6,32]}/><meshStandardMaterial color="#f3ae5f" metalness={.41}/></mesh>
      <mesh position={[0,.02,.369]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[.126,.126,.018]}/><meshStandardMaterial color="#ffd080" metalness={.46}/></mesh>
    </group>
  </group>;
}

/** 等三位面部模型都挂载完成再撤下立绘，让骰盅先于大模型可用。 */
function FacesReady({notify}:{notify:()=>void}){
  useLayoutEffect(()=>notify(),[notify]);
  return null;
}

/** 前方四只盅共用同一个 WebGL 上下文。只有获准查看时才实例化真实点数。 */
function Board({game,opened,guests,ready,facesReady,animated,rolling,shakingAt,settled,amber}:StageProps){
  const {size}=useThree();
  const cloth=useTexture(asset('assets/table/felt.jpg'));
  const die=useGameGLTF(asset('models/props/die-reference-brass-detail-merged-trial-v1.glb'));
  const cast=useMemo(()=>{
    const body=die.scene.clone(true),materials:THREE.MeshStandardMaterial[]=[];
    body.traverse(node=>{
      if(!(node instanceof THREE.Mesh)||!(node.material instanceof THREE.MeshStandardMaterial))return;
      const mat=node.material=node.material.clone();
      if(amber)dressProp(mat,'dice',true);
      materials.push(mat);
    });
    // 只采原桌布的绒面区域，克隆 UV 变换，不影响牌桌原图。
    const felt=cloth.clone();
    felt.repeat.set(.52,.145);
    felt.offset.set(.24,.707);
    felt.colorSpace=THREE.SRGBColorSpace;
    return {body,materials,leather:leatherFinish(),geometry:makeCup(),felt};
  },[die.scene,amber,cloth]);
  useLayoutEffect(()=>{
    ready();
    return ()=>{cast.felt.dispose();cast.geometry.dispose();cast.leather.dispose();cast.materials.forEach(m=>m.dispose())};
  },[cast,ready]);
  const w=size.width,h=size.height;
  return <>
    <hemisphereLight args={['#e8eff9','#764a3d',1.36]}/>
    <directionalLight position={[-150,180,320]} intensity={3.2} color="#ffe4c0"/>
    <directionalLight position={[120,65,-140]} intensity={3.25} color="#b4d6ff"/>
    <directionalLight position={[150,90,210]} intensity={1.32} color="#ffbd81"/>
    <Suspense fallback={null}>
      {guests.map((hero,i)=><Guest key={hero.id} hero={hero} seat={i+1} game={game} settled={settled} animated={animated}/>)}
      <FacesReady notify={facesReady}/>
    </Suspense>
    <mesh position={[0,-.145*h,210]}><planeGeometry args={[w,h*.71]}/><meshBasicMaterial map={cast.felt} color="#cef5f0"/></mesh>
    {game.hands.map((hand,seat)=>{
      const own=seat===0,shown=opened.includes(seat);
      const dieSize=Math.min(h*(own?.104:.072),w*(own?.098:.079));
      const d=dieSize*(own?2.22:2.48);
      if(!hand.length)return null;
      return <group key={seat} position={[own?0:w*(seat-2)/3,h*(own?-.349:.063),350]}>
        {/* 揭开时换成每枚骰子的接触影，盅影不能留在空桌上。 */}
        {!shown&&<mesh position={[0,-d*.32,-70]} scale={[1,.28,1]}>
          <circleGeometry args={[d*.5,32]}/><meshBasicMaterial color="#080604" transparent opacity={.46}/>
        </mesh>}
        <Cup seat={seat} shown={shown} rolling={rolling} shakingAt={shakingAt} animated={animated}
          scale={d} geometry={cast.geometry} leather={cast.leather}/>
        {shown&&hand.map((face,i)=><DicePiece key={i} source={cast.body} face={face} size={dieSize} index={i}
          count={hand.length} match={!!game.reveal&&face===game.bid?.face}/>)}
      </group>;
    })}
  </>;
}

/** 模型朝向和游戏点数对应。金圈只标记公开且计入本次叫点的骰子。 */
function DicePiece({source,face,size,index,count,match}:{source:THREE.Group;face:number;size:number;index:number;count:number;match:boolean}){
  const die=useMemo(()=>{
    const copy=source.clone(true);
    copy.quaternion.setFromUnitVectors(new THREE.Vector3(...direction[face]!),outward);
    return copy;
  },[source,face]);
  return <group position={[(index-(count-1)/2)*size*1.185,0,-40]}>
    <mesh position={[0,-size*.37,-24]} scale={[1,.46,1]}>
      <circleGeometry args={[size*.58,24]}/><meshBasicMaterial color="#080604" transparent opacity={.44}/>
    </mesh>
    {match&&<mesh position={[0,0,-22]}><ringGeometry args={[size*.61,size*.69,28]}/><meshBasicMaterial color="#ffd469"/></mesh>}
    <group rotation={[.125,-.065,(index-1)*.045]} scale={size}><primitive object={die}/></group>
  </group>;
}

/** 只在打开骰子桌后创建共享画布，缩窄时正交投影同步尺寸，点数不会透视变形。 */
export default function DiceStage(props:StageProps){
  return <Canvas orthographic dpr={[1,1.6]} camera={{position:[0,0,950],near:.1,far:2200,zoom:1}}
    gl={{alpha:true,antialias:true}} frameloop={props.animated?'always':'demand'}>
    <Suspense fallback={null}><Board {...props}/></Suspense>
  </Canvas>;
}
