import * as THREE from 'three';

/** 在头骨的绑定空间安放口腔和舌头。两层都收在下唇以内，沿用对白的时间和圆唇信号。 */
export function mountCatMouth(face:THREE.SkinnedMesh,jaw:THREE.Vector3,lips:THREE.Vector2){
  const index=face.skeleton.bones.findIndex(b=>b.name==='head');
  if(index<0)return;
  const root=new THREE.Group();
  root.visible=false;
  root.name='CatMouth';
  root.matrixAutoUpdate=false;
  root.matrix.multiplyMatrices(face.skeleton.boneInverses[index]!,face.bindMatrix);
  // 只绘制内壁，使斜视时光线落在口腔侧壁，椭球底部收在下巴内侧。
  const throat=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),new THREE.MeshBasicMaterial({color:0x1a0808,side:THREE.BackSide}));
  // 唇缘一侧压平，下缘略向后收，避免内壁穿出下颌。
  const wall=throat.geometry.attributes.position;
  for(let i=0;i<wall.count;i++){
    const h=wall.getY(i);
    wall.setZ(i,Math.min(wall.getZ(i),.50+.23*h));
  }
  throat.name='CatOralCavity';
  throat.scale.set(.062,.035,.059);
  throat.position.set(-.006,.493,.317);
  const tongue=new THREE.SkinnedMesh(new THREE.SphereGeometry(1,24,12),new THREE.MeshStandardMaterial({
    color:0x49181b,emissive:0x210405,roughness:.91,
  }));
  tongue.name='CatTongue';
  tongue.geometry.scale(.025,.012,.019);
  tongue.geometry.translate(-.006,.481,.315);
  // 舌根和舌尖共用一条骨链。先在局部空间绑定，再整体挂到头骨，避免叠加头部的世界变换。
  const base=new THREE.Bone(),tip=new THREE.Bone();
  base.name='CatTongueBase';
  tip.name='CatTongueTip';
  base.position.set(-.006,.481,.296);
  tip.position.z=.019;
  base.add(tip);
  tongue.add(base);
  const pos=tongue.geometry.attributes.position;
  const indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
  for(let i=0;i<pos.count;i++){
    // 舌面中央的浅沟直接写入静态网格，弯曲后高光跟随真实法线。
    const groove=Math.exp(-(((pos.getX(i)+.006)*265)**2));
    pos.setY(i,pos.getY(i)-.0013*groove*THREE.MathUtils.smoothstep(pos.getY(i),.481,.49));
    const w=THREE.MathUtils.smoothstep(pos.getZ(i),.307,.324);
    indices[i*4+1]=1;
    weights[i*4]=1-w;
    weights[i*4+1]=w;
  }
  tongue.geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
  tongue.geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  tongue.geometry.computeVertexNormals();
  tongue.bind(new THREE.Skeleton([base,tip]));
  tongue.material.onBeforeCompile=shader=>{
    // 口内只有透过唇缝的间接暖光，压低场景主灯直射造成的高光。
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=outgoingLight*.19+vec3(.024,.002,.003);\n#include <opaque_fragment>');
  };
  root.add(throat,tongue);
  face.skeleton.bones[index]!.add(root);
  return {
    /** 只有口缝张开时提交绘制，闭嘴时不占绘制调用。 */
    update(dt:number){
      root.visible=jaw.x>.001;
      // 舌根随下颌走，预备圆唇时整条舌头后缩。舌尖单独缓动，避免逐帧跟着音量抖动。
      base.position.y=.481-.54*jaw.x;
      base.position.z=.296-.022*lips.x;
      base.rotation.x=jaw.x*10;
      const curl=THREE.MathUtils.clamp(.26*lips.x+.18*(lips.y-jaw.x/.01846),-.15,.13);
      tip.rotation.x=root.visible?THREE.MathUtils.damp(tip.rotation.x,curl,23,dt):0;
    },
    /** 释放本角色独有的口腔资源，不影响其它实例。 */
    dispose(){
      root.removeFromParent();
      tongue.skeleton.dispose();
      for(const part of [throat,tongue]){part.geometry.dispose();part.material.dispose()}
    },
  };
}
