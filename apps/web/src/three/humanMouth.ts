import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 按两位角色各自的唇线安装上颌。选角模型和坐姿模型共用头部局部坐标。 */
export function mountHumanMouth(face: THREE.SkinnedMesh, mage: boolean, shift: number,
  jaw: THREE.Vector3, lips: THREE.Vector2) {
  const head=face.skeleton.bones.findIndex(b=>b.name===(mage||shift?'head':'SeatedHeadPivot'));
  if(head<0)return;
  const root=new THREE.Group();
  root.name=mage?'MageMouth':'RogueMouth';
  root.matrixAutoUpdate=false;
  root.matrix.multiplyMatrices(face.skeleton.boneInverses[head]!,face.bindMatrix);
  // 希拉的中下脸随原画比例上收，牙弓与舌头共享调整后的唇线锚点。
  root.matrix.multiply(new THREE.Matrix4().makeTranslation(mage?-.003:.0034,mage?.6818:.7024,(mage?.101:-.447)+shift));
  root.visible=false;
  // 切牙稍宽，侧切牙略短，牙冠隐入上唇，齿根和两端保留遮光。
  const crowns=[];
  const width=mage?.0052:.0063;
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const tooth=new THREE.SphereGeometry(1,16,12);
    const pos=tooth.attributes.position,colors=[];
    const x=side*width*(i+.5);
    for(let j=0;j<pos.count;j++){
      const a=pos.getX(j),b=pos.getY(j),c=pos.getZ(j);
      const light=(.35+.65*Math.max(0,c))*(1-.17*i)*(1-.55*Math.max(0,b));
      // 希拉的门牙切缘透光，齿根藏在唇影内，侧切牙沿牙弓逐渐变暗。
      // 上唇遮挡齿根，牙弓两侧和相邻牙冠的接缝少受光，避免形成整条亮带。
      const edge=THREE.MathUtils.smoothstep(Math.abs(a),.54,.96);
      const enamelLight=mage?light:(.53+.47*Math.max(0,c))*(1-.28*i)
        *(.24+.76*THREE.MathUtils.smoothstep(-b,-.36,.86))*(1-.30*edge);
      colors.push(enamelLight,enamelLight,enamelLight);
      // 平缓的切缘和圆角消除球形牙冠，牙缝仅在近景出现。
      pos.setXYZ(j,Math.sign(a)*Math.pow(Math.abs(a),mage?.54:.42)*width*(mage?.514:.523),
        Math.sign(b)*Math.pow(Math.abs(b),mage?.55:.48)*(mage?.005:.0043),c*.002);
    }
    tooth.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    // 牙冠正面沿抛物线牙弓的外法线排列，斜视时相邻牙侧保持接触。
    tooth.rotateY(mage?side*.18*i:Math.atan(38*x));
    tooth.rotateZ(side*(.026+.038*i));
    tooth.translate(x,(mage?-.00065+.00056*i+.06*x:-.00035+.00057*i)+.00012*side,-19*x*x-(mage?.11*x:0));
    crowns.push(tooth);
  }
  const teeth=new THREE.Mesh(mergeGeometries(crowns),new THREE.MeshBasicMaterial({vertexColors:true,color:mage?0x906d50:0xad8b74}));
  teeth.name='UpperTeeth';
  for(const g of crowns)g.dispose();
  const enamel=teeth.material.color.clone();
  const tongue=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),new THREE.MeshBasicMaterial({color:mage?0x461d17:0x5e2026}));
  tongue.name='Tongue';
  tongue.scale.set(.015,.005,.009);
  root.add(teeth,tongue);
  face.skeleton.bones[head]!.add(root);
  return {
    /** 舌尖低于切缘，随开口下降，圆唇时向后收。 */
    update(){
      root.visible=jaw.x>.0016;
      // 上唇投影随开口变浅，闭唇前压暗切缘，避免一帧亮线。
      teeth.material.color.copy(enamel).multiplyScalar(.09+(mage?.82:.69)*THREE.MathUtils.smoothstep(jaw.x,.002,mage?.007:.010));
      tongue.position.set(0,-.0058-.71*jaw.x,-.009-.025*lips.x);
      tongue.rotation.x=-.1+5*jaw.x;
    },
    /** 卸载时只销毁口腔实例，不影响缓存模型。 */
    dispose(){
      root.removeFromParent();
      for(const part of [teeth,tongue]){part.geometry.dispose();part.material.dispose()}
    },
  };
}

/** 绑定空间中的希拉上唇边界，唇红和人中共用同一条双峰曲线。 */
export const rogueUpperLip = `
  #ifndef ROGUE_LIP_EDGE
  #define ROGUE_LIP_EDGE
  float rogueLipEdge(float offset,float opening){
    // 双峰向唇珠靠拢，让上缘从唇峰平缓落到口角。
    vec2 peaks=(offset-vec2(-.0074,.0074))/.0065;
    float bow=dot(exp(-peaks*peaks),vec2(1.));
    float side=abs(offset);
    float corner=(1.-smoothstep(.001,.005,opening))*smoothstep(.018,.030,side);
    return .0082+.0024*bow-.0068*smoothstep(.010,.033,side)-.0026*corner;
  }
  #endif
`;
