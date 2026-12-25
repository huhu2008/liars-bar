import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {PlayerView} from '@liars/engine';
import type {Character} from '../data/characters';
import {nightOf} from '../data/night';
import {useFx} from '../fx';
import {useQuality} from '../quality';
import {useGame} from '../store';
import {CARD_D,CARD_W,CARD_T,TABLE_TOP,CUP_RADIUS,CUP_SIDE} from './constants';
import {characterBackTexture} from './cardTextures';
import {useTavernSound} from '../audio/tavernSound';

type At=(seat:number)=>[number,number,number];

/** 合并同一刚体上的衣领、毛毡帽、袖口和托盘。远景保持低反差，避免占用玩家轮廓。 */
function silhouette(kind:'keeper'|'visitor'|'hare'|'counter'|'shell',guestTable=false) {
  const parts:THREE.BufferGeometry[]=[];
  let trayStart=-1;
  /** 全部颜色写入顶点，每组远景只需要一次绘制。 */
  function add(g:THREE.BufferGeometry,x:number,y:number,z:number,hex:string,angle=0){
    // 烛光只沿远景轮廓轻轻反射，不让后排人物像坐在牌桌主灯下。
    const color=new THREE.Color(hex);
    if(kind!=='shell')color.multiplyScalar(kind==='counter'?.42:.48);
    g.rotateZ(angle);g.translate(x,y,z);
    const attr=new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    // 远处只留一圈暖色轮廓，压暗下颌和袖底，避免整块纯色塑料感。
    for(let i=0;i<attr.count;i++){
      const n=g.attributes.normal;
      const glow=kind==='shell'||kind==='counter'?0:Math.max(0,n.getY(i)*.62-n.getZ(i)*.56+n.getX(i)*.35);
      const shade=kind==='shell'||kind==='counter'?1:.65+.6*glow;
      attr.setXYZ(i,color.r*shade+.016*glow**4,color.g*shade+.007*glow**4,color.b*shade+.002*glow**4);
    }
    g.setAttribute('color',attr);
    // 纯色材质不读取 UV，合并前统一去掉基础体自带的纹理坐标。
    g.deleteAttribute('uv');
    parts.push(g);
  }
  /** 局部椭球用于肩线和后脑勺，保留绒帽和尖耳轮廓。 */
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,color:string,angle=0){
    // 远景铜扣和眼部反光仅占数个像素，肩背和长耳保留更密的弧线。
    const fine=Math.max(w,h,d)>.09;
    add(new THREE.SphereGeometry(1,fine?12:8,fine?8:5).scale(w,h,d),x,y,z,color,angle);
  }
  /** 依次绘制椭圆截面，截面中心可前移，形成鼻梁、收腰外套和弯曲的帽檐。 */
  function contour(rows:number[][],tint:string,x=0,z=0,tilt=0){
    const vertices:number[]=[],faces:number[]=[],steps=16;
    for(const [j,[height,width,depth,offset=0,curl=0]] of rows.entries()){
      for(let i=0;i<steps;i++){
        const angle=i*2*Math.PI/steps,side=Math.sin(angle);
        vertices.push(width*side,height+curl*side*side,offset+depth*Math.cos(angle));
        if(!j)continue;
        const a=j*steps+i,b=j*steps+(i+1)%steps;
        faces.push(a-steps,b-steps,a,b-steps,b,a);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(faces);g.computeVertexNormals();
    add(g,x,0,z,tint,tilt);
  }
  /** 细口瓶和陶杯共用旋转截面，瓶底落在台面上。 */
  function bottle(x:number,z:number,h:number,y=1.043){
    contour([[y,.048,.048],[y+.014,.053,.053],[y+h*.62,.052,.052],[y+h*.76,.021,.021],
      [y+h,.018,.018],[y+h,.001,.001]],'#394131',x,z);
    add(new THREE.CylinderGeometry(.023,.023,.018,10),x,y+h-.012,z,'#9d663a');
    add(new THREE.CylinderGeometry(.053,.054,h*.21,12),x,y+h*.37,z,'#956840');
  }
  if(kind==='counter'){
    add(new THREE.BoxGeometry(2.75,1,.46),0,.5,0,'#24120c');
    // 拼板的深浅、端面和铆钉都烘入原来的顶点色，保留一张合并网格。
    for(let plank=0;plank<4;plank++){
      const board=new THREE.BoxGeometry(2.89,.085,.148,12,1,3);
      add(board,0,1,(plank-1.5)*.15,['#5b321b','#66361c','#542915','#62321b'][plank]!);
      const colors=board.getAttribute('color'),pos=board.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i);
        const grain=.93+.115*Math.sin(119*z+1.4*Math.sin(x*4)+plank)+.062*Math.sin(50*z+x*3);
        const edge=pos.getY(i)>.99?1:.58;
        colors.setXYZ(i,colors.getX(i)*grain*edge,colors.getY(i)*grain*edge,colors.getZ(i)*grain*edge);
      }
    }
    // 远桌杯间留一对旧骨骰，按桌面非等比缩放补偿，点数并入静态网格。
    if(guestTable)for(const side of [-1,1]){
      const x=.105*side,z=.12+.033*side;
      add(new THREE.BoxGeometry(.112,.072,.06),x,1.079,z,'#bda784');
      for(const dot of [-1,1]){
        add(new THREE.CircleGeometry(.009,6).rotateX(-Math.PI/2).scale(1.56,1,.83),x+.028*dot,1.1155,z+.015*dot,'#27170e');
        if(side>0)add(new THREE.CircleGeometry(.009,6).scale(1.56,1,1),x+.028*dot,1.079-.017*dot,z+.0305,'#27170e');
      }
      add(new THREE.CircleGeometry(.009,6).scale(1.56,1,1),x,1.079,z+.0305,'#27170e');
    }
    // 客桌两只带铜箍的陶杯避开手掌，暗底圈压住杯底。
    if(guestTable)for(const side of [-1,1]){
      const x=side*.46,z=side<0?.09:.16;
      add(new THREE.CylinderGeometry(.155,.156,.005,16),x,1.045,z,'#28140c');
      contour([[1.047,.091,.062],[1.056,.104,.071],[1.202,.115,.078],[1.208,.103,.07],[1.183,.098,.068]],side<0?'#784324':'#563423',x,z);
      // 铜箍只包覆外壁，保留杯口可见的内沿与酒液。
      for(const y of [1.066,1.193])add(new THREE.CylinderGeometry(.079,.079,.012,16,1,true).scale(1.48,1,1),x,y,z,'#b27a43');
      add(new THREE.CylinderGeometry(.069,.069,.004,16).scale(1.48,1,1),x,1.193,z,'#47230f');
      add(new THREE.TorusGeometry(.046,.012,6,12).scale(1.52,1,1),x+side*.124,1.132,z,'#9d6136');
    }
    add(new THREE.BoxGeometry(2.85,.024,.595),0,.96,0,'#9b6030');
    // 中间为酒保转身留空，前缘的酒瓶远离托盘，木框打破原来的平板轮廓。
    for(const side of [-1,1]){
      if(!guestTable||side<0)bottle(1.30*side,.15,side<0?.34:.28);
      if(!guestTable&&side>0)bottle(1.12*side,.19,.21);
      for(const y of [.18,.83])add(new THREE.SphereGeometry(.021,8,5),side*1.28,y,.26,'#a47241');
      add(new THREE.BoxGeometry(.065,.85,.032),side*1.28,.49,.24,'#663721');
    }
    for(const x of [-.65,0,.65])add(new THREE.BoxGeometry(.035,.88,.04),x,.5,.24,'#58321f');
    add(new THREE.BoxGeometry(2.74,.055,.04),0,.877,.246,'#764423');
  }else if(kind==='shell'){
    add(new THREE.CylinderGeometry(.018,.018,.084,12,1,true),0,0,0,'#d49d42');
    add(new THREE.CylinderGeometry(.021,.021,.007,12),0,-.041,0,'#925321');
    add(new THREE.CylinderGeometry(.016,.016,.002,12),0,.039,0,'#26190e');
  }else{
    const serving=kind==='keeper',hare=kind==='hare';
    const coat=serving?'#483124':hare?'#50302b':'#25282b';
    const fur=serving?'#75523d':hare?'#927561':'#574639';
    // 连续肩线和外套下摆，避免手臂与躯干之间露出背景。
    contour([[.68,.23,.14],[1.09,.24,.16],[1.29,.274,.165],[1.36,.30,.151],
      [1.405,.25,.129],[1.438,.112,.107],[1.49,.09,.085]],coat);
    contour([[1.32,.13,.13,.028],[1.40,.158,.154,.014],[1.456,.121,.129,.018]],hare?'#905134':'#35201a');
    for(const side of [-1,1]){
      oval(.278*side,1.227,.047,.078,.193,.096,serving?'#987057':coat,side*.17);
      oval(.246*side,serving?1.128:1.111,.153,.071,.065,.17,serving?'#745340':coat);
      // 托盘下表面在 1.1475，手心与盘底相接，指尖沿盘边托住。
      oval(.195*side,serving?1.119:1.085,.292,.062,.044,.071,fur);
      if(serving)oval(.226*side,1.151,.312,.019,.024,.036,fur);
      oval(side*.103,1.31,.151,.036,.136,.018,serving?'#84603b':'#463126',-side*.39);
    }
    // 酒保的长吻、旅客的短吻和兔耳在远处也有各自的侧影。
    const snout=serving?.288:hare?.168:.233;
    contour([[1.405,.055,.068,.052],[1.46,.108,.114,.054],[1.496,.119,.115,snout-.115],
      [1.533,.131,.135,snout-.135],[1.58,.155,.152,.021],[1.655,.141,.144],
      [1.708,.105,.118],[1.726,.001,.001]],fur);
    oval(0,1.535,snout,.036,.022,.025,'#170f0b');
    for(const side of [-1,1]){
      // 颊毛与口鼻分色，眼窝保留小块暖色反光，侧脸也能读出眉眼。
      oval(side*.058,1.519,snout-.078,.063,.041,.069,serving?'#896044':hare?'#a48768':'#674f3d',side*.21);
      oval(side*.026,1.51,snout-.021,.042,.023,.029,hare?'#b49a75':'#866344');
      oval(side*.074,1.587,.142,.032,.018,.012,'#291a12',side*.18);
      oval(side*.073,1.587,.153,.016,.012,.007,'#ae6a2b');
      oval(side*.071,1.588,.159,.008,.011,.005,'#130e09');
      oval(side*.068,1.593,.163,.004,.004,.003,'#f2d299');
      // 翻折袖口、衬衣和铜扣随原有胸骨与前臂运动。
      oval(side*.234,serving?1.127:1.111,.243,.075,.063,.033,serving?'#b39873':'#805137',side*.1);
      oval(side*.061,1.387,.149,.033,.072,.016,serving?'#b9966e':hare?'#ac774b':'#917353',-side*.62);
      oval(side*.076,1.61,.131,.052,.012,.017,'#36201a',side*.23);
      if(hare){
        oval(side*.106,1.817,-.04,.055,.226,.046,fur,side<0?.33:-.17);
        oval(side*.106,1.822,-.012,.035,.182,.028,'#573126',side<0?.33:-.17);
      }else if(serving){
        add(new THREE.ConeGeometry(.076,.167,10),side*.119,1.709,-.012,fur,-side*.32);
      }
    }
    for(const y of [1.185,1.244,1.303])oval(0,y,.168,.012,.012,.007,'#c48a42');
    oval(0,1.356,.173,.035,.031,.019,hare?'#693324':'#281e19');
    if(serving){
      oval(0,1.145,.14,.163,.198,.037,'#704829');
      for(const side of [-1,1])oval(side*.059,1.498,.257,.075,.021,.023,'#b69a70',-side*.29);
      // 记录托盘和杯子在合并网格中的起点，杯口虽高于腰部也不能随胸腔变形。
      trayStart=parts.reduce((count,g)=>count+g.attributes.position.count,0);
      // 托盘有翻边，瓶与杯分占两侧。两件器具与铜边沿用托盘的刚性权重。
      add(new THREE.CylinderGeometry(.231,.222,.025,24),0,1.16,.312,'#684124');
      contour([[1.159,.23,.23],[1.185,.234,.234],[1.187,.225,.225],[1.172,.222,.222]],'#b28149',0,.312);
      bottle(-.087,.33,.245,1.1725);
      add(new THREE.CylinderGeometry(.056,.05,.136,12),.078,1.24,.31,'#764722');
      add(new THREE.TorusGeometry(.036,.009,5,10),.139,1.242,.31,'#986538');
      add(new THREE.CylinderGeometry(.058,.058,.012,12),.078,1.309,.31,'#c49765');
    }else if(!hare){
      contour([[1.64,.142,.15],[1.64,.239,.218,0,.035],[1.65,.242,.219,0,.035],
        [1.666,.146,.157],[1.77,.123,.134],[1.797,.113,.125],[1.801,.001,.001]],'#31221b');
      add(new THREE.CylinderGeometry(.146,.152,.031,16),0,1.685,0,'#76482b');
    }
  }
  const merged=mergeGeometries(parts);
  merged.userData.trayStart=trayStart;
  for(const g of parts)g.dispose();
  return merged;
}

/** 头颈和肩背独立蒙皮。杯盘、手掌与前臂留在根骨上，避免谈话时沿桌面滑动。 */
function crowdActor(kind:'keeper'|'visitor'|'hare'){
  const geo=silhouette(kind);
  const position=geo.getAttribute('position');
  const joints=new Uint16Array(position.count*4),weights=new Float32Array(position.count*4);
  for(let i=0;i<position.count;i++){
    const y=position.getY(i),z=position.getZ(i);
    // 颈部在衣领内部渐变。长吻下方的胡须与鼻尖必须刚性跟随头部。
    const head=THREE.MathUtils.smoothstep(y,1.452,z>.20?1.465:1.51);
    const tray=kind==='keeper'&&i>=geo.userData.trayStart;
    const chest=tray?0:THREE.MathUtils.smoothstep(y,1.19,1.39);
    joints[i*4+1]=1;joints[i*4+2]=2;
    weights[i*4]=(1-chest)*(1-head);
    weights[i*4+1]=chest*(1-head);
    weights[i*4+2]=head;
  }
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));
  const mesh=new THREE.SkinnedMesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.18}));
  const root=new THREE.Bone(),chest=new THREE.Bone(),head=new THREE.Bone();
  mesh.name=kind==='keeper'?'TrayKeeper':kind==='hare'?'HareListener':'HattedVisitor';
  chest.name='CrowdChest';head.name='CrowdHead';
  chest.position.y=1.19;head.position.y=.267;
  mesh.add(root);root.add(chest);chest.add(head);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([root,chest,head]));
  // 预留侧头空间，避免镜头移到屏幕边缘时耳尖突然被裁掉。
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius+=.12;
  return {mesh,chest,head,dispose(){
    mesh.skeleton.dispose();geo.dispose();mesh.material.dispose();
  }};
}

/** 平滑进入、短暂停留后退出，避免转头到极限时突然反向。 */
function exchange(t:number,start:number,peak:number,hold:number,end:number){
  return THREE.MathUtils.smootherstep(t,start,peak)*(1-THREE.MathUtils.smootherstep(t,hold,end));
}

/** 两位客人错开问话、侧听和点头。酒保先看向行进方向，再带动肩膀。 */
function BarCrowd({hushed}:{hushed:boolean}){
  const [host,guest,hare]=useMemo(()=>[crowdActor('keeper'),crowdActor('visitor'),crowdActor('hare')] as const,[]);
  const counter=useMemo(()=>silhouette('counter'),[]);
  const table=useMemo(()=>silhouette('counter',true),[]);
  // 外部传入的合并几何由这一组演员共同持有，离桌或切换省电档统一释放。
  useEffect(()=>()=>{host.dispose();guest.dispose();hare.dispose();counter.dispose();table.dispose()},[host,guest,hare,counter,table]);
  const time=useRef(0);
  const fx=useFx();
  useFrame((_,dt)=>{
    const step=hushed?0:Math.min(.1,dt)*fx;
    const t=time.current+=step;
    const b=host.mesh;
    const path=t*.38;
    const walk=Math.cos(path);
    // 走完两步后停在吧台两端，托盘随步伐轻微起伏。
    b.position.x=.68*Math.tanh(1.88*Math.sin(path));
    const stepping=walk**4;
    b.position.y=.008*stepping*Math.sin(t*8);
    b.rotation.y=.87*walk-.15;
    // 步行只摇动肩背，托盘和杯口始终与地面平行。
    host.chest.rotation.z=.026*walk*Math.cos(t*4);
    host.head.rotation.set(.045+.08*(1-stepping),.32*Math.cos(path+.62),-.018*walk);
    // 平滑脉冲在对话周期两端都为零。举枪时沿用同一个冻结时钟。
    const phase=t%8.6;
    const question=exchange(phase,.25,1.12,2.17,3.03);
    const answer=exchange(phase,3.48,4.05,5.58,6.56);
    const nod=exchange(phase,2.51,2.85,2.95,3.41)+.55*exchange(phase,6.45,6.76,6.84,7.32);
    guest.head.rotation.set(.055-.13*question+.15*exchange(phase,5.94,6.34,6.41,6.93),.26+.14*answer,-.11*question);
    guest.chest.rotation.x=.068*exchange(phase,.5,1.53,2.4,3.44)+.012*Math.sin(t*1.45);
    hare.head.rotation.set(.06+.19*nod-.08*answer,-.25-.11*question,.14*question-.07*answer);
    hare.chest.rotation.x=.052*exchange(phase,3.71,4.35,5.79,6.85)+.014*Math.sin(t*1.22+.7);
  });
  return <group name="BarCrowd">
    <group position={[4.95,0,-4.17]} rotation-y={-.88}>
      <primitive object={host.mesh} position={[0,0,-.4]}/>
      <mesh geometry={counter}><meshStandardMaterial vertexColors roughness={.91} envMapIntensity={.18}/></mesh>
    </group>
    <group position={[-3.68,0,-5.2]} rotation-y={.61}>
      <group>
        <primitive object={guest.mesh} position={[-.47,0,-.37]} rotation-y={1.05}/>
        <primitive object={hare.mesh} position={[.46,0,-.4]} rotation-y={-1.19}/>
      </group>
      <mesh geometry={table} scale={[.64,1,1.2]}><meshStandardMaterial vertexColors roughness={1} envMapIntensity={.18}/></mesh>
    </group>
  </group>;
}

/** 只按公开轮数与实弹淘汰日志摆放痕迹。未翻开的牌始终只有牌背。 */
function TableMarks({view,seatAt,characters}:{view:PlayerView;seatAt:At;characters:Character[]}){
  const brass=useMemo(()=>silhouette('shell'),[]);
  useEffect(()=>()=>brass.dispose(),[brass]);
  const drops=view.log.filter(e=>e.kind==='eliminate'&&e.seat!==undefined);
  return <group name="TableMarks">
    {view.seats.map(s=>{
      const [x,,z]=seatAt(s.seat),yaw=Math.atan2(-x,-z);
      const mine=s.seat===view.seat;
      const count=Math.min(3,Math.max(0,view.round-1));
      return <group key={s.seat} rotation-y={yaw}>
        {Array.from({length:count},(_,i)=><mesh key={i} name="AleRing" position={[(mine?-.29:CUP_SIDE-.03)+.044*i,TABLE_TOP+.0006+i*.00012,(mine?-1.34:-CUP_RADIUS)+.038*i]}
          rotation={[-Math.PI/2,0,i*1.72+s.seat]}>
          <ringGeometry args={[.074,.084,32,1,.1,4.9]}/>
          <meshBasicMaterial color="#381701" transparent opacity={.43/(i+1)} depthWrite={false}/>
        </mesh>)}
        {!s.alive&&[0,1].map(i=><mesh key={i} name="AbandonedCard" position={[.065*i,TABLE_TOP+CARD_T*(1+1.4*i),-1.49+.044*i]}
          rotation={[-Math.PI/2,0,.22-.54*i]}>
          <planeGeometry args={[CARD_W,CARD_D]}/>
          <meshBasicMaterial map={characterBackTexture(characters[s.seat]?.id)} />
        </mesh>)}
      </group>;
    })}
    {drops.map(e=>{
      const [x,,z]=seatAt(e.seat!);
      return <group key={e.seq} rotation-y={Math.atan2(-x,-z)}>
        <mesh name="SpentShell" geometry={brass} position={[-.47,TABLE_TOP+.021,-1.22]} rotation={[0,e.seq*.61,Math.PI/2]}>
          <meshStandardMaterial vertexColors metalness={.67} roughness={.35} side={THREE.DoubleSide}/>
        </mesh>
      </group>;
    })}
  </group>;
}

/** 与公开视图同一时间线，切换桌号后停止之前的音效和人物动作。 */
export function TavernLife({view,seatAt,characters}:{view:PlayerView;seatAt:At;characters:Character[]}){
  const id=useGame(s=>s.matchId);
  const fx=useFx(), quality=useQuality();
  const night=nightOf(id);
  const quiet=useTavernSound(view);
  return <group name={'TavernNight-'+night}>
    {fx>0&&quality!=='low'&&<BarCrowd key={id} hushed={quiet}/>}
    <TableMarks view={view} seatAt={seatAt} characters={characters} />
  </group>;
}
