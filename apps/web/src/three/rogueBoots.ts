import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** 对两种姿态按高度切开原网格，取靴筒内部射线的首个交点，排除靴外的风衣。 */
function bootSection(geometry:THREE.BufferGeometry,side:number,seated:boolean){
  const pos=geometry.attributes.position,index=geometry.index;
  const faces:number[]=[];
  // 只保留本侧膝下的面。站姿有索引，桌边低模也可能直接使用三角形列表。
  for(let k=0;k<(index?.count??pos.count);k+=3){
    const a=index?index.getX(k):k;
    if(pos.getX(a)*side<.072||pos.getY(a)>-.38||pos.getY(a)<-.99)continue;
    faces.push(a,index?index.getX(k+1):k+1,index?index.getX(k+2):k+2);
  }
  const cache=new Map<number,number[]>();
  /** 同一高度的所有扣件复用横截面线段。 */
  function slice(y:number){
    const saved=cache.get(y);
    if(saved)return saved;
    const edges:number[]=[];
    for(let k=0;k<faces.length;k+=3){
      // 绝大多数三角面在截面同一侧，略过它们的逐边求交。
      const above=pos.getY(faces[k])>y;
      if((pos.getY(faces[k+1])>y)===above&&(pos.getY(faces[k+2])>y)===above)continue;
      for(let j=0;j<3;j++){
        const a=faces[k+j],b=faces[k+(j+1)%3],lo=pos.getY(a),hi=pos.getY(b);
        if((lo>y)===(hi>y))continue;
        const t=(y-lo)/(hi-lo);
        edges.push(THREE.MathUtils.lerp(pos.getX(a),pos.getX(b),t),THREE.MathUtils.lerp(pos.getZ(a),pos.getZ(b),t));
      }
    }
    cache.set(y,edges);
    return edges;
  }
  /** 角度以正前方为零，正角沿外侧展开，左右靴互为镜像。 */
  return function point(y:number,angle:number,lift:number){
    const x=seated?(side>0?.28:-.26):side*(.177-.12*(y+.56))-.009;
    const z=seated?-.046-.15*(y+.56):.018+.045*(y+.56);
    const dx=side*Math.sin(angle),dz=Math.cos(angle),edges=slice(y);
    let radius=Infinity;
    for(let i=0;i<edges.length;i+=4){
      const ax=edges[i]-x,az=edges[i+1]-z,bx=edges[i+2]-x,bz=edges[i+3]-z;
      const a=ax*dz-az*dx,b=bx*dz-bz*dx;
      if((a>0)===(b>0))continue;
      const f=a/(a-b),d=(ax+(bx-ax)*f)*dx+(az+(bz-az)*f)*dz;
      if(d>.012&&d<radius)radius=d;
    }
    const r=(Number.isFinite(radius)?radius:.055)+lift;
    return new THREE.Vector3(x+r*dx,y,z+r*dz);
  };
}

/** 装配原画的靴带、铜扣、穿绳孔和皮绳，整只靴子随当前姿态的腿骨移动。 */
export function mountRogueBoots(mesh:THREE.SkinnedMesh,seated:boolean){
  const mounted:THREE.Mesh[]=[];
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.15,side:THREE.DoubleSide});
  for(const side of [-1,1]){
    const bone=mesh.skeleton.getBoneByName(seated?'root':side>0?'leg_L':'leg_R');
    if(!bone)continue;
    const point=bootSection(mesh.geometry,side,seated);
    const parts:THREE.BufferGeometry[]=[];
    /** 每个配件写入本身的皮革或铜色，复用一次绘制。 */
    function append(g:THREE.BufferGeometry,hex:number){
      const color=new THREE.Color(hex),c=new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
      for(let i=0;i<c.count;i++)c.setXYZ(i,color.r,color.g,color.b);
      g.setAttribute('color',c);
      g.deleteAttribute('uv');
      parts.push(g);
    }
    /** 用弧形线管制作缝边与鞋绳，绳结交替压在另一股上方。 */
    function cord(path:THREE.Vector3[],r:number,tint:number,closed=false){
      append(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path,closed),path.length*2,r,5,closed),tint);
    }
    const count=36;
    // 右膝原有两块分离网格，在两端内侧搭起连续裤管，向小腿逐圈收窄。
    if(seated&&side<0){
      const rings=[
        [-.218,-.303,-.098,.084,.068],[-.266,-.302,-.111,.087,.062],
        [-.306,-.301,-.106,.091,.076],[-.341,-.299,-.099,.090,.087],
        [-.375,-.297,-.087,.085,.084],[-.412,-.292,-.079,.081,.076],
        [-.451,-.288,-.073,.079,.075],[-.482,-.282,-.065,.066,.060],
        [-.506,-.279,-.061,.052,.042]
      ];
      const pts:number[]=[],tri:number[]=[];
      for(const [j,[y,x,z,rx,rz]] of rings.entries()){
        for(let i=0;i<count;i++){
          const a=2*Math.PI*i/count;
          const fold=.004*Math.sin(5*a+7*y)+.003*Math.sin(8*a-16*y)+.004*Math.sin(j*2.7+a*2);
          pts.push(x+(rx+fold)*Math.sin(a),y+.004*Math.cos(3*a),z+(rz+fold)*Math.cos(a));
          const k=j*count+i,l=j*count+(i+1)%count;
          if(j)tri.push(k,l,k-count,l,l-count,k-count);
        }
      }
      const leg=new THREE.BufferGeometry();
      leg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      leg.setIndex(tri);leg.computeVertexNormals();append(leg,0x341d14);
      // 缝线沿外侧胫骨延续，弯曲处叠加裤管受压的明暗。
      const tint=leg.attributes.color;
      for(let i=0;i<tint.count;i++){
        const a=2*Math.PI*(i%count)/count,j=Math.floor(i/count);
        const shade=(.81+.19*Math.sin(j*2.7+a*2)+.075*Math.cos(9*a+j))*(i%count===31?.45:1);
        tint.setXYZ(i,tint.getX(i)*shade,tint.getY(i)*shade,tint.getZ(i)*shade);
      }
    }
    for(const [y,h] of [[-.551,.025],[-.606,.057],[-.777,.025]]){
      const verts:number[]=[],faces:number[]=[];
      for(let j=0;j<=4;j++){
        const row:THREE.Vector3[]=[];
        for(let i=0;i<count;i++){
          const p=point(y+h*(j/4-.5),2*Math.PI*i/count,j===0||j===4?.002:.004);
          row.push(p);verts.push(...p.toArray());
          const a=j*count+i,b=j*count+(i+1)%count;
          if(j)faces.push(a,b,a-count,b,b-count,a-count);
        }
        if(j===0||j===4)cord(row,.0016,0x935a33,true);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      g.setIndex(faces);g.computeVertexNormals();append(g,0x432215);
    }
    // 方扣略偏外侧，扣针朝向靴筒正中。
    const rim=[[.29,-.022],[.32,-.027],[.77,-.027],[.82,-.022],[.82,.022],[.77,.027],[.32,.027],[.29,.022]];
    cord(rim.map(([a,v])=>point(-.606+v,a,.009)),.0036,0xc88b42,true);
    cord([.84,.67,.49].map(a=>point(-.606,a,.012)),.0024,0xd99c4d);
    // 鞋尖方向半径增加，按弧长约束孔距，避免坐姿最后一排鞋绳扇形散开。
    function eyelet(row:number,sign:number){
      const y=-.79-row*.022;
      const half=seated?.020:.016;
      const depth=point(y,0,0).z-(seated?-.046-.15*(y+.56):.018+.045*(y+.56));
      return point(y,sign*Math.atan2(half,depth),.003);
    }
    for(let j=0;j<5;j++){
      const y=-.79-j*.022;
      for(const s of [-1,1]){
        const p=eyelet(j,s);
        append(new THREE.TorusGeometry(.004,.0013,5,10).rotateY(s*side*.34).translate(p.x,p.y,p.z),0xb67c39);
        if(j)cord([p,point(y+.011,0,s===1?.007:.003),eyelet(j-1,-s)],.0022,0x814623);
      }
    }
    const geo=mergeGeometries(parts);
    for(const part of parts)part.dispose();
    const boot=new THREE.Mesh(geo,mat);
    boot.name=side>0?'RogueBootLeft':'RogueBootRight';
    boot.matrixAutoUpdate=false;
    boot.matrix.multiplyMatrices(mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bone)]!,mesh.bindMatrix);
    bone.add(boot);mounted.push(boot);
  }
  // 原始 GLB 和骨骼由加载器维护，卸载时仅回收附加的皮具。
  return ()=>{for(const boot of mounted){boot.removeFromParent();boot.geometry.dispose()}mat.dispose()};
}
