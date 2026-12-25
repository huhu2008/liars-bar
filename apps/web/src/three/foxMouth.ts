import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 在狐狸上颌空间安装口腔。牙弓随头骨，舌尖另受开口与圆唇控制。 */
export function mountFoxMouth(face: THREE.SkinnedMesh, jaw: THREE.Vector3, lips: THREE.Vector2) {
  const head = face.skeleton.bones.findIndex(b => b.name === 'mixamorigHead');
  if (head < 0) return;
  const root = new THREE.Group();
  root.name = 'FoxMouth';
  root.visible = false;
  root.matrixAutoUpdate = false;
  root.matrix.multiplyMatrices(face.skeleton.boneInverses[head]!, face.bindMatrix);
  // 咽壁只显示内侧，斜视时挡住口缝对面的脸颊。
  const wall = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12),
    new THREE.MeshBasicMaterial({color: 0x230b0c, side: THREE.BackSide}));
  wall.position.set(.001,.639,.391);
  wall.scale.set(.024,.016,.026);
  // 外侧犬齿向下渐尖，中央小门齿沿吻部轮廓后退。
  const crowns = [];
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const canine = i===3;
      const tooth = new THREE.SphereGeometry(1,12,10);
      const p = tooth.attributes.position;
      for (let j=0;j<p.count;j++) {
        const h=p.getY(j);
        const width=canine ? .0023*(.77+.52*h) : .00178;
        p.setXYZ(j, p.getX(j)*width, h*(canine ? .007 : .0038), p.getZ(j)*.002);
      }
      const x=canine ? .013 : .0035*(i+.5);
      tooth.rotateZ(-side*(canine ? .14 : .04));
      tooth.translate(.001+side*x,.6435-.001*side*i/3,.413-46*x*x);
      crowns.push(tooth);
    }
  }
  const teeth = new THREE.Mesh(mergeGeometries(crowns),new THREE.MeshBasicMaterial({color:0x76543d}));
  teeth.name = 'FoxTeeth';
  for (const crown of crowns) crown.dispose();
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1,20,12),
    new THREE.MeshBasicMaterial({color:0x732f30,vertexColors:true}));
  // 口腔被吻部遮住，舌根和两侧比舌尖暗，避免正面灯把整片舌面照成亮红色。
  const pos=tongue.geometry.attributes.position, colors=[];
  for(let i=0;i<pos.count;i++){
    const light=.27+.58*Math.max(0,pos.getY(i))+.15*Math.max(0,pos.getZ(i));
    colors.push(light,light,light);
  }
  tongue.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  tongue.name='FoxTongue';
  tongue.scale.set(.013,.005,.011);
  root.add(wall,teeth,tongue);
  face.skeleton.bones[head]!.add(root);
  return {
    /** 上颌固定，舌根随下巴下沉，圆唇时舌尖后收。 */
    update(){
      root.visible=jaw.x>.0015;
      tongue.position.set(.001,.636-.71*jaw.x,.402-.024*lips.x);
      tongue.rotation.x=-.17+6*jaw.x;
    },
    /** 只释放当前角色实例的私有网格和材质。 */
    dispose(){
      root.removeFromParent();
      for(const part of [wall,teeth,tongue]){part.geometry.dispose();part.material.dispose()}
    },
  };
}
