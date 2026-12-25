import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 以鼻盘下缘为基准，在头骨局部空间布置口腔。门齿不随下颌位移。 */
export function mountBoarMouth(face:THREE.SkinnedMesh,jaw:THREE.Vector3,lips:THREE.Vector2){
  const head=face.skeleton.bones.findIndex(b=>b.name==='head');
  if(head<0)return;
  const root=new THREE.Group();
  root.name='BoarMouth';
  root.visible=false;
  root.matrixAutoUpdate=false;
  root.matrix.multiplyMatrices(face.skeleton.boneInverses[head]!,face.bindMatrix);
  // 口腔朝向前方，上部深入鼻盘，下部向后退让下巴。
  const cavity=new THREE.SphereGeometry(1,28,16);
  const pos=cavity.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i),z=pos.getZ(i);
    // 口腔侧壁沿脸颊收拢，在牙弓两侧保留足够的深度。
    const h=Math.sign(y)*Math.pow(Math.abs(y),.54);
    const w=Math.sign(x)*Math.pow(Math.abs(x),.54);
    const depth=Math.sign(z)*Math.pow(Math.abs(z),.54);
    pos.setXYZ(i,-.004+.054*w,.701+.025*h,.166+.056*depth+.018*h-.023*w*w-.003*w);
  }
  const wall=new THREE.Mesh(cavity,new THREE.MeshBasicMaterial({side:THREE.BackSide,color:0x1a0806}));
  // 用六枚圆角牙冠组成略不对称的牙弓，合并为一次绘制。
  const crowns=[];
  for(let i=0;i<6;i++){
    const t=i-2.5,x=.010*t;
    const tooth=new THREE.SphereGeometry(1,12,8);
    tooth.scale(.0052,.009-.0006*Math.abs(t),.0046);
    tooth.rotateZ(.04*t+.04*Math.sin(i*5));
    tooth.translate(.004+x,.702+.00048*t*t,.215-.002*t*t);
    crowns.push(tooth);
  }
  const teeth=new THREE.Mesh(mergeGeometries(crowns),new THREE.MeshBasicMaterial({color:0x634634}));
  for(const g of crowns)g.dispose();
  teeth.name='BoarIncisors';
  const tongue=new THREE.Mesh(new THREE.SphereGeometry(1,20,10),new THREE.MeshBasicMaterial({color:0x471f1b}));
  tongue.name='BoarTongue';
  tongue.scale.set(.039,.013,.026);
  root.add(wall,teeth,tongue);
  face.skeleton.bones[head]!.add(root);
  return {
    /** 舌根跟随下颌，圆唇时舌尖后收。 */
    update(){
      root.visible=jaw.x>.001;
      // 下颌前移时撑开颊侧内壁，保持斜视时的口腔深度。
      wall.position.set(0,-.12*jaw.x,.38*jaw.x);
      tongue.position.set(.004,.684-.83*jaw.x,.17-.03*lips.x);
      tongue.rotation.x=jaw.x*6-.14*lips.y;
    },
    /** 卸载角色时释放口腔私有资源。 */
    dispose(){
      root.removeFromParent();
      for(const part of [wall,teeth,tongue]){part.geometry.dispose();part.material.dispose()}
    },
  };
}
