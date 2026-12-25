import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 以站姿绑定空间毫米记录发旋、额前卷和鬓发。采样两版原网格，坐姿仅有深度偏移。
const locks = [
  [36, 905, 165, 32, 935, 183, 13, 951, 204, -17, 949, 208, -45, 939, 211, -57, 919, 223, -61, 893, 230, -57, 868, 216, -47, 847, 176],
  [26, 911, 173, 15, 933, 200, -5, 939, 208, -29, 932, 210, -47, 915, 221, -56, 883, 231, -62, 859, 215, -80, 835, 207, -106, 817, 195, -143, 815, 166, -176, 816, 121, -191, 799, 99],
  [6, 944, 205, -15, 954, 203, -42, 953, 182, -66, 941, 168, -82, 925, 166, -103, 894, 165, -130, 877, 126, -163, 875, 111, -190, 885, 76, -207, 899, 47],
  [-6, 963, 169, -43, 967, 161, -79, 955, 163, -101, 933, 160, -118, 904, 150, -134, 882, 123, -148, 874, 110],
  [-9, 970, 167, -39, 982, 152, -70, 979, 129, -96, 962, 108, -112, 947, 103],
  [27, 909, 173, 40, 933, 185, 32, 960, 180, 8, 975, 173, -25, 984, 159, -58, 984, 136, -82, 975, 110],
  [37, 923, 169, 60, 947, 160, 74, 956, 142, 87, 951, 122, 81, 927, 126, 64, 914, 153, 47, 907, 163],
  [46, 899, 158, 76, 913, 149, 110, 909, 131, 136, 897, 111, 163, 880, 94, 168, 870, 78],
  [42, 903, 160, 71, 904, 157, 98, 890, 162, 109, 865, 159, 122, 842, 154, 147, 819, 143, 173, 801, 119, 193, 783, 94],
  [62, 903, 151, 89, 902, 157, 116, 890, 150, 141, 876, 129, 164, 861, 109, 176, 840, 93, 200, 817, 74],
  [-48, 888, 218, -64, 860, 211, -89, 838, 204, -116, 825, 195, -147, 824, 166, -173, 823, 126, -188, 806, 108, -190, 781, 94, -172, 764, 70],
  [-61, 841, 199, -86, 813, 176, -100, 792, 166, -120, 775, 160, -149, 769, 158, -169, 756, 152, -169, 737, 139, -157, 719, 125, -141, 712, 113],
  [-82, 790, 144, -110, 758, 126, -111, 735, 113, -101, 711, 112, -102, 681, 115, -123, 664, 99, -150, 647, 85, -171, 625, 66, -169, 604, 43],
  [-161, 771, 150, -184, 780, 121, -184, 798, 110, -162, 809, 120, -132, 816, 145],
  [143, 816, 138, 158, 782, 88, 149, 753, 52, 136, 735, 42, 157, 708, 31, 169, 683, 28, 165, 657, 32],
  [154, 816, 96, 175, 802, 94, 189, 775, 98, 181, 753, 70, 201, 729, 25, 215, 702, -11, 196, 677, -42, 171, 660, -75],
  [72, 908, 147, 97, 926, 118, 122, 918, 103, 145, 905, 78],
  [-61, 951, 160, -85, 949, 166, -112, 940, 139, -134, 927, 110, -154, 908, 93, -157, 886, 95],
  [-80, 944, 153, -102, 945, 134, -130, 938, 104, -151, 923, 83, -162, 908, 76],
  [-19, 938, 205, -40, 921, 216, -52, 893, 232, -52, 870, 224, -37, 853, 199, -37, 842, 184],
  [-117, 934, 117, -96, 959, 88, -103, 960, 42, -130, 947, -6, -113, 926, -46, -104, 908, -75, -108, 882, -98, -66, 861, -105],
  [-121, 938, 104, -141, 945, 61, -161, 927, 16, -157, 902, -21, -143, 884, -31, -133, 867, -61, -106, 871, -93],
  [-138, 926, 86, -150, 911, 40, -140, 886, 12, -125, 859, -13, -114, 842, -49, -127, 823, -80, -103, 787, -96, -121, 755, -139],
  [-159, 853, 83, -170, 847, 41, -158, 826, 5, -144, 805, -22, -124, 771, -42, -116, 739, -69, -171, 705, -93, -170, 676, -117],
  [-149, 810, 65, -161, 778, 39, -149, 740, 9, -141, 697, -9, -162, 662, -4, -175, 639, 18],
  [-147, 770, 10, -158, 726, -27, -160, 675, -48, -166, 635, -59, -158, 575, -80],
  [30, 950, 174, 45, 974, 140, 57, 978, 96, 62, 975, 55, 75, 964, 32, 110, 945, -2],
  [42, 932, 167, 74, 953, 136, 91, 960, 107, 81, 963, 57, 98, 952, 14, 124, 928, -20, 127, 897, -44, 98, 866, -70],
  [50, 922, 162, 81, 940, 128, 89, 944, 85, 95, 938, 47, 112, 928, 8, 130, 907, -27, 130, 872, -48, 132, 841, -74, 106, 822, -107],
  [54, 907, 156, 82, 921, 126, 128, 922, 83, 147, 903, 43, 143, 889, 9, 132, 894, -22],
  [123, 894, 135, 149, 880, 95, 161, 867, 55, 159, 863, 10, 178, 848, -26, 184, 823, -44],
  [152, 844, 100, 178, 824, 66, 199, 808, 18, 196, 784, -29, 170, 758, -70, 158, 740, -115],
  [165, 807, 81, 181, 793, 23, 188, 776, -31, 170, 755, -76, 114, 717, -101, 57, 673, -138],
  [188, 771, 6, 158, 736, -36, 130, 696, -63, 116, 663, -92, 100, 627, -122, 116, 576, -144],
  [55, 950, 121, 42, 971, 115, 24, 979, 101, -4, 982, 101, -31, 981, 114, -68, 974, 113, -99, 962, 78],
  [58, 930, 113, 48, 963, 125, 15, 977, 143, -14, 979, 152, -36, 975, 155, -72, 974, 118],
  [46, 936, 149, 29, 965, 167, -15, 975, 164, -43, 970, 156, -79, 949, 147],
  [27, 976, 155, 45, 972, 143, 56, 983, 119, 57, 983, 89, 44, 990, 66, 23, 990, 62, -7, 976, 69, -45, 966, 61, -68, 972, 65, -96, 959, 89],
  [29, 975, 146, 49, 985, 122, 48, 989, 97, 25, 991, 85, -11, 981, 88, -54, 966, 79, -87, 960, 86, -101, 951, 104],
  [3, 982, 159, -20, 989, 140, -41, 990, 117, -73, 980, 99, -97, 959, 103],
  [67, 969, 109, 78, 972, 72, 67, 968, 40, 40, 976, 26, 9, 974, 32, -19, 967, 40, -52, 961, 38, -83, 964, 44, -101, 957, 65],
  [79, 972, 79, 81, 957, 46, 58, 971, 20, 28, 975, 9, -9, 965, 19, -43, 960, 21, -68, 960, 13, -107, 963, 16],
  [75, 964, 13, 48, 971, -2, 16, 970, 1, -23, 958, 6, -56, 957, -2, -86, 959, -4, -111, 962, 8],
  [74, 960, 1, 39, 962, -19, 0, 948, -13, -35, 945, -19, -65, 952, -26, -97, 938, -18],
  [66, 947, -16, 35, 935, -38, -12, 935, -37, -48, 936, -50, -79, 947, -42],
  [68, 926, -35, 42, 907, -58, 6, 927, -61, -32, 928, -67, -58, 935, -64],
  [75, 923, -54, 45, 895, -73, 9, 913, -83, -23, 919, -88, -51, 923, -80],
  [66, 958, 139, 88, 919, 125, 108, 928, 99, 116, 925, 62, 113, 927, 24, 124, 912, -11],
  [61, 970, 123, 83, 970, 98, 98, 937, 63, 92, 945, 37, 79, 962, 9, 93, 952, -13],
  // 顺着原画额前发旋向上梳起，再以细卷发遮住耳后的断梢。
  [-52,902,207,-47,928,212,-24,953,212,5,949,203,31,940,187,42,928,178],
  [42,925,161,17,952,200,-15,944,217,-42,921,219,-49,892,232,-43,877,221,-35,860,205,-41,845,195],
  [-14,970,165,-35,967,173,-65,952,179,-86,928,179,-102,912,176,-139,910,156,-166,918,128],
  [71,901,152,101,896,159,125,870,154,150,853,142,174,845,120,196,853,86],
  [86,888,144,110,858,158,137,837,140,169,818,112,181,800,96,178,765,77,160,742,64,149,720,50,159,695,30],
  [148,826,123,168,811,124,187,771,97,184,744,72,164,710,55,160,682,48,173,657,38,183,631,31,169,614,43],
  [-99,792,138,-132,775,157,-152,750,146,-150,729,148,-132,701,142,-131,679,117,-153,654,96,-177,648,77,-199,656,61],
  [-148,761,132,-165,736,130,-172,709,119,-186,683,93,-214,667,61,-236,673,42,-244,685,29],
  [-151,724,121,-172,706,111,-184,673,96,-213,650,61,-239,651,32],
  // 贴着鬓角的原发块补出反卷，控制点从左右太阳穴和耳前的蒙皮表面量取。
  [-61,854,164,-74,827,154,-86,803,153,-99,788,158,-123,777,166,-146,772,164,-159,753,150],
  [-72,843,144,-83,820,152,-90,798,152,-85,784,149,-83,775,145,-87,769,133,-97,765,109,-105,754,87],
  [69,905,156,82,890,163,89,873,169,94,854,164,103,837,159,123,822,160,150,806,142,171,788,124],
  [81,896,140,97,877,152,101,854,155,113,838,156,133,824,149,151,817,137],
  // 额前发根按额骨深度起笔，向左翻过发旋，末端埋入原来主卷。
  [-29,870,174,-25,882,176,-29,906,200,-45,926,224,-60,933,216],
  [-20,873,175,-18,887,178,-23,906,195,-39,923,221,-53,941,219,-69,948,187],
  [-13,875,173,-9,890,178,-14,908,194,-30,928,216,-52,938,213],
  [-6,872,172,-2,882,172,-2,896,181,-7,914,198,-26,933,218,-44,941,210],
  [2,878,168,8,887,176,5,902,189,0,919,202,-18,935,218,-43,941,212],
  [10,881,165,15,892,174,9,910,190,6,924,205,-17,940,217,-36,947,208],
  [19,882,164,24,894,173,21,911,188,15,928,204,-2,938,211,-19,944,206],
  [26,882,164,34,894,171,35,909,184,28,925,200,7,940,212,-8,942,205],
  [34,873,164,44,891,168,43,908,176,40,926,187,29,937,195],
  // 额前小卷从主发束下翻出，发尾顺着眉峰上方的额骨收细。
  [-34,933,193,-45,916,222,-48,896,230,-43,876,225,-32,858,213,-26,840,205,-32,825,195],
  [-27,931,187,-44,914,219,-51,892,227,-45,873,220,-36,859,213,-31,842,207],
];

/** 用连续截面从耳甲腔过渡到耳轮和耳背，底端包住耳钉。 */
function buildPinna(side:number,x:number,y:number,z:number){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  const segments=64;
  const base=new THREE.Color(side<0?0x88452b:0x99482c);
  // 同心截面的半径、前后深度与软骨遮光，外圈向耳背翻卷。
  const rings=[[0,-5,.48],[.29,-4,.53],[.49,1,.93],[.62,-1,.67],[.76,0,.72],[.87,3,1.16],[.96,2,1],[1,-2,.83],[.94,-7,.64],[.65,-12,.6],[0,-14,.5]];
  for(const [row,[radius,depth,tone]] of rings.entries()){
    for(let j=0;j<segments;j++){
      const a=j*Math.PI*2/segments,u=radius*Math.cos(a),v=radius*Math.sin(a);
      // 上端向外舒展，耳垂圆润，耳根向颊侧嵌入。
      const lobe=THREE.MathUtils.smoothstep(-v,.23,.85);
      // 颊侧耳轮逐渐融入耳根，内圈向上分叉，避开下方的耳钉挂点。
      const root=THREE.MathUtils.smoothstep(-u,.16,.84)*(1-lobe);
      const front=1-THREE.MathUtils.smoothstep(row,6,9);
      const fork=Math.exp(-(((u+.12-.52*v)/.14)**2+((v-.42)/.28)**2));
      const tragus=Math.exp(-(((u+.39)/.19)**2+((v+.12)/.21)**2));
      const hollow=Math.exp(-(((u+.06)/.33)**2+((v+.09)/.33)**2));
      const relief=front*(1-lobe)*(2.5*fork+4*tragus-1.6*hollow);
      const dx=.001+.016*u*(1+.19*v)+.004*v-.006*root;
      const fold=depth*(1-.73*lobe)*(1-.76*root)+relief;
      // 耳背向颞部收拢，补足斜侧面耳根厚度，外缘和耳垂保持原位。
      const bridge=THREE.MathUtils.smoothstep(row,7,10)*(1-lobe);
      pos.push(x+side*(dx-.023*bridge),y+.045+.026*v,z+.004+.004*v-.56*dx+.001*fold-.004*lobe-.008*root+.019*bridge);
      // 耳甲腔保留暖色暗部，削弱耳根处完整一圈的亮线。
      const shade=(tone*(1-lobe)+.94*lobe)*(1-.24*root)+.054*relief;
      colors.push(base.r*shade,base.g*shade,base.b*shade);
      if(row){
        const b=row*segments+j,c=row*segments+(j+1)%segments;
        if(side>0)indices.push(b-segments,b,c,c,c-segments,b-segments);
        else indices.push(b-segments,c,b,c,b-segments,c-segments);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** 耳环按原画的椭圆金环建模。两耳实际深度不同，环面沿耳垂弧度向内倾。 */
function makeHoops(seated:boolean){
  const root=new THREE.Group();
  root.name='RogueHammeredGoldHoops';
  const rings:THREE.Mesh[]=[];
  const ears:THREE.BufferGeometry[]=[];
  const material=new THREE.MeshStandardMaterial({color:0xa96d24,roughness:.37,metalness:.77,emissive:0x271405,emissiveIntensity:.14});
  const pieces:THREE.BufferGeometry[]=[];
  for(const sign of [-1,1]){
    const x=sign*(sign>0 ? .108 : .093),y=sign>0 ? .704 : .700;
    const z=(sign>0 ? .102 : .109)-(seated ? .62 : 0);
    ears.push(buildPinna(sign,x,y,z));
    const edge=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,y+.024,z+.002),
      new THREE.Vector3(x+.013*sign,y+.014,z+.012),
      new THREE.Vector3(x+.015*sign,y-.012,z+.017),
      new THREE.Vector3(x+.004*sign,y-.027,z+.006),
      new THREE.Vector3(x-.014*sign,y-.016,z-.015),
      new THREE.Vector3(x-.016*sign,y+.007,z-.019),
    ],true);
    // 以金环和耳钉相接处为旋转中心，网格重心在挂点下方。
    const anchor=edge.points[0]!;
    const segments=40, radialSegments=8;
    const tube=new THREE.TubeGeometry(edge,segments,.00245,radialSegments,true);
    const ringVertices=tube.getAttribute('position');
    const metalPoint=new THREE.Vector3();
    // 原画金环上端较细，下弧较厚；挂点固定，粗细只沿环的截面变化。
    for(let segment=0;segment<=segments;segment++){
      const center=edge.getPointAt(segment/segments);
      const thickness=.79+.52*(1.-THREE.MathUtils.smoothstep(center.y,y-.017,y+.019));
      for(let side=0;side<=radialSegments;side++){
        const index=segment*(radialSegments+1)+side;
        metalPoint.fromBufferAttribute(ringVertices,index).sub(center).multiplyScalar(thickness).add(center);
        ringVertices.setXYZ(index,metalPoint.x,metalPoint.y,metalPoint.z);
      }
    }
    tube.computeVertexNormals();
    tube.translate(-anchor.x,-anchor.y,-anchor.z);
    const ring=new THREE.Mesh(tube,material);
    ring.name=sign<0?'RogueHoopLeft':'RogueHoopRight';
    ring.position.copy(anchor);
    rings.push(ring);
    root.add(ring);
    // 小圆铆钉略埋进耳垂，靠近镜头时能看到连到耳环的搭扣。
    pieces.push(new THREE.SphereGeometry(.0052,12,8).scale(.92,1.12,.74).translate(x,y+.024,z+.003));
    pieces.push(new THREE.TorusGeometry(.004,.001,5,14).rotateY(sign*.34).translate(x,y+.024,z+.006));
  }
  const geometry=mergeGeometries(pieces);
  for(const item of pieces)item.dispose();
  // 双耳共用一次绘制，随头部运动，金环仍单独模拟惯性。
  const pinnae=new THREE.Mesh(mergeGeometries(ears),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76}));
  for(const ear of ears)ear.dispose();
  pinnae.name='RoguePinnae';
  root.add(pinnae);
  const studs=new THREE.Mesh(geometry,material);
  studs.name='RogueFixedStuds';
  root.add(studs);
  const down=new THREE.Vector3(),orientation=new THREE.Quaternion();
  const speeds=[new THREE.Vector2(),new THREE.Vector2()];
  return {
    root,
    /** 将重力转入绑定空间。两侧挂点在转头时沿相反方向移动，摆动随后衰减。 */
    update(dt:number,yawRate:number,turn:THREE.Quaternion){
      down.set(0,-1,0).applyQuaternion(orientation.copy(turn).invert());
      // 小步积分限制低帧率下的摆幅，避免环底穿过脸颊。
      const steps=Math.ceil(dt*120),h=dt/steps;
      for(let i=0;i<rings.length;i++){
        const ring=rings[i]!,speed=speeds[i]!,sign=i===0?-1:1;
        const pitch=THREE.MathUtils.clamp(-down.z*.72-sign*.16*Math.tanh(yawRate),-.31,.31);
        const roll=THREE.MathUtils.clamp(down.x*.68,-.16,.16);
        for(let j=0;j<steps;j++){
          speed.x+=((pitch-ring.rotation.x)*218-speed.x*11)*h;
          speed.y+=((roll-ring.rotation.z)*192-speed.y*12)*h;
          ring.rotation.x+=speed.x*h;
          ring.rotation.z+=speed.y*h;
          // 急转时弹簧会越过目标角，挂扣到达行程端点后仅消去朝外速度。
          if(Math.abs(ring.rotation.x)>.31){
            ring.rotation.x=Math.sign(ring.rotation.x)*.31;
            if(speed.x*ring.rotation.x>0)speed.x=0;
          }
          if(Math.abs(ring.rotation.z)>.16){
            ring.rotation.z=Math.sign(ring.rotation.z)*.16;
            if(speed.y*ring.rotation.z>0)speed.y=0;
          }
        }
      }
    },
    /** 耳钉与双环共用一种金属材质，卸载时仅释放一次。 */
    dispose(){
      root.removeFromParent();
      pinnae.geometry.dispose();
      pinnae.material.dispose();
      for(const ring of rings)ring.geometry.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

// 从后脑网格的实际深度布置交叠卷发。下端收进后领，避免转头时长发扫过肩线。
const rearLocks = [
  [-44,968,-12,-86,918,-95,-118,846,-128,-97,796,-155,-52,759,-189,-39,702,-215,-71,650,-210,-63,603,-196],
  [9,974,9,-28,940,-78,-76,876,-132,-57,812,-155,-15,766,-187,-23,704,-193,-62,676,-217,-54,631,-213],
  [45,957,-14,12,901,-114,-17,852,-146,6,798,-167,57,751,-196,38,703,-191,3,656,-209,18,610,-211],
  [79,932,-16,59,900,-105,28,843,-140,55,783,-173,96,747,-197,119,697,-175,88,646,-164,65,612,-169],
  [98,893,-49,92,843,-116,121,801,-134,148,742,-139,130,682,-156,107,634,-156],
  [-127,885,-64,-142,824,-119,-125,769,-150,-94,717,-180,-104,657,-196,-134,616,-160,-108,571,-178],
  [-12,886,-116,7,839,-145,-21,785,-173,-64,745,-191,-65,692,-218,-22,651,-207,-16,602,-214,8,572,-209],
  [76,856,-106,84,807,-145,55,761,-189,21,721,-194,39,677,-185,80,629,-186,61,579,-206],
];

/** 用弧长和截面转角分配固定数量的采样点，同一主卷和细丝共用一次预采样。 */
function curlSpacing(curve:THREE.CatmullRomCurve3,up:THREE.Vector3,count:number){
  const steps=count*4;
  const weights=new Float64Array(steps+1);
  const previous=new THREE.Vector3(),current=new THREE.Vector3(),axis=new THREE.Vector3();
  const priorAxis=new THREE.Vector3(),direction=new THREE.Vector3();
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    curve.getPoint(t,current);
    axis.crossVectors(up,curve.getTangent(t,direction)).normalize();
    // 固定底权保留直段和发尖的几何精度，窄弯处按转角自动加密。
    if(i)weights[i]=weights[i-1]+.42/steps+current.distanceTo(previous)*2+.47*priorAxis.angleTo(axis);
    previous.copy(current);
    priorAxis.copy(axis);
  }
  // 缩短的细丝按自己的末端截取累计权重，不把短束强行拉到主卷尽头。
  return function sample(fraction:number,end:number){
    if(fraction===0||fraction===1)return fraction*end;
    const limit=end*steps,k=Math.floor(limit);
    const total=k===steps?weights[k]:THREE.MathUtils.lerp(weights[k],weights[k+1],limit-k);
    const goal=total*fraction;
    let lo=0,hi=steps;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(weights[mid]<goal)lo=mid;
      else hi=mid;
    }
    return (lo+(goal-weights[lo])/(weights[hi]-weights[lo]))/steps;
  };
}

/** 沿弯曲导线排布拱形发束和独立细丝，发根埋入原发型，发梢向外分开。 */
function combLocks(seated: boolean, compact: boolean) {
  const coords: number[] = [], colors: number[] = [], motion: number[] = [], indices: number[] = [];
  // 曲线切线与横截面位置用于随发束弯曲的反光和细纹，不增加绘制批次。
  const fibers: number[] = [];
  const up = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3(), side = new THREE.Vector3(), point = new THREE.Vector3();
  const lastSide = new THREE.Vector3();
  const brown = new THREE.Color(), vertex = new THREE.Vector3();
  // 沿实际额头和顶卷的深度采样补出折返发束。单独编号，避免改变已有发梢的惯性相位。
  const crestLocks=[
    // 沿左侧外卷的前后两面绕回鬓发，让原发块尖端落在弯曲的发束内部。
    // 后侧短卷从耳后回绕，包住朝上的截断端面。
    [-164,742,-63,-187,764,-51,-205,773,-38,-216,765,-28,-219,746,-26,-216,724,-21,-206,709,-11,-195,693,-4],
    [-152,807,125,-182,797,95,-208,789,80,-232,774,74,-247,756,67,-243,740,65,-228,725,60,-212,713,66,-198,695,71,-203,676,58,-224,660,44],
    [-167,798,107,-188,792,93,-211,782,81,-236,766,72,-240,749,70,-225,731,69,-205,719,78,-192,705,88,-185,684,95],
    [-184,787,74,-210,784,63,-234,769,58,-251,754,55,-241,732,51,-217,716,47,-204,703,50,-204,685,43],

    [-46,922,208,-64,910,221,-80,892,215,-92,870,202,-112,860,187,-140,863,161,-164,871,119,-191,884,83],
    [-40,931,213,-61,920,221,-81,897,212,-98,877,196,-121,869,172,-143,871,146,-164,881,106],
    [-76,915,166,-87,900,194,-97,879,197,-115,856,182,-136,847,159,-163,842,121,-173,833,109],
    [33,904,163,36,922,177,32,940,192,15,952,206,-7,958,210,-34,953,204,-55,938,202,-72,919,185],
    [46,904,155,50,923,166,46,942,175,33,955,189,17,963,195,-11,970,188,-38,965,168],
    [49,908,158,64,927,161,67,946,151,60,961,138,39,973,127,12,979,117],
    [-115,886,148,-102,909,167,-91,930,172,-78,947,174,-56,962,172,-32,966,159],
  ];
  // 参照原画的额头轮廓，主卷由分缝绕至左眉上方，末端先收向脸内再向外回勾。
  const forelocks=[
    // 额心的卷束起点藏进主卷，保留向左眉回勾的发尾。
    [43,901,163,43,909,192,28,920,213,7,925,225,-17,921,231,-35,909,232,-49,890,224,-56,873,211,-57,854,198,-54,838,187,-63,824,173],
    [34,898,166,31,905,197,16,911,216,-3,912,221,-20,904,224,-34,892,220,-46,877,208,-52,860,195,-50,845,186],
    // 左上缘从发旋抬起，向外滚过太阳穴后向内回收，补足原画中眉外的宽波浪。
    [52,906,159,45,925,199,21,949,214,-12,955,230,-46,945,239,-69,921,237,-78,892,225,-98,870,212,-130,858,191,-162,853,159,-183,842,124],
    [38,911,148,52,912,170,70,905,182,84,891,187,94,870,188,108,851,181,130,837,170,149,830,152,172,823,117,181,803,86,174,784,69],
    [-57,939,181,-91,934,192,-111,914,192,-136,901,175,-161,899,149,-188,901,110,-212,915,77],
    // 分缝两侧跨过原发帽的浅色断面，沿太阳穴向后收束。
    [-35,962,154,-59,952,196,-72,932,214,-85,911,218,-103,896,207,-132,893,183,-162,901,144,-180,917,94,-178,932,58],
    [16,972,134,41,969,160,58,954,170,64,939,173,65,919,175,59,905,170,49,892,155],
    [56,937,163,79,938,157,102,922,145,123,897,128,144,880,105,162,870,75,166,849,39,150,827,10],
    [-89,917,188,-116,915,168,-147,908,142,-166,888,117,-176,867,78,-191,853,47,-199,837,17,-190,810,0],
    // 原画右鬓从颞部卷向颧骨外缘，末梢先离开耳廓再向脸侧回弯。
    [99,839,158,121,824,143,132,803,126,124,780,125,111,760,135,100,747,143,90,743,148,83,749,153],
    [110,839,146,133,821,127,143,797,109,138,776,105,123,756,119,112,743,132,103,740,137],
    // 左耳上方的卷发随主束下垂，留出耳垂到金环之间的活动空间。
    [-122,837,147,-150,824,126,-158,805,105,-144,789,109,-128,778,125,-114,767,137,-107,754,141,-110,743,134],
    // 原画左侧从额角掠过耳上，先向外鼓起，再沿耳后回到肩上发辫。
    [-70,891,177,-98,870,171,-130,849,147,-160,842,123,-188,826,103,-202,802,86,-193,779,78,-174,773,83,-163,783,90],
    [-96,861,162,-124,839,150,-151,820,129,-183,808,113,-216,788,91,-222,763,71,-212,746,62,-195,740,64],
    [-134,810,126,-161,792,110,-192,779,96,-213,757,81,-219,726,68,-206,700,58,-187,697,64,-173,680,57],
    // 右侧外卷先沿太阳穴外展，再从耳背回卷，末端绕开活动金环。
    [79,921,113,110,913,109,136,895,101,154,878,94,179,862,83,192,837,64,189,816,53,175,805,49],
    [150,852,81,169,832,79,191,815,68,200,792,50,189,775,38,174,760,38,165,737,35,180,718,32,199,720,32],
    [174,814,58,196,794,46,201,774,27,188,753,17,176,729,12,186,704,9,207,685,9,204,667,10],
  ];
  // 沿后脑椭球铺设第二层交叠卷束，发尾错开落在后领外侧，避免形成齐平截面。
  const mantle=Array.from({length:15},(_,i)=>{
    const lane=(i-7)/7,phase=lane*3.4;
    const path:number[]=[];
    for(let j=0;j<=16;j++){
      const t=j/16;
      // 从头顶内部绕出，发根藏进原发帽，肩部末端向内回卷。
      const y=933-(544+42*Math.cos(phase*2)+26*Math.sin(i*4))*t+55*Math.sin(Math.min(1,t*3.6)*Math.PI);
      const angle=lane*1.17+.15*Math.sin(13*t+phase)+.064*Math.sin(23*t+i*.43)+.045*Math.cos(18*t+i);
      const radius=25+162*THREE.MathUtils.smoothstep(t,0,.34)-32*THREE.MathUtils.smoothstep(t,.66,1);
      const sweep=12*Math.sin(13*t+phase+1.3)+9*Math.cos(i*3);
      path.push(radius*Math.sin(angle)-12,y,
        -(radius+sweep)*Math.cos(angle)-108*THREE.MathUtils.smoothstep(t,.31,.86));
    }
    return path;
  });
  // 从额角经耳上绕到枕骨。上层从发旋起笔，下层从耳后折回，避免跨过耳垂。
  const sweeps=[-1,1].flatMap(sign=>Array.from({length:9},(_,i)=>{
    const h=i/8,phase=sign*.7+i*.89;
    const path:number[]=[];
    for(let j=0;j<=12;j++){
      const t=j/12;
      const theta=t*2.48-.95+.17*h+.12*(1-t)**4;
      const wave=Math.sin(10*t+phase);
      const fall=THREE.MathUtils.smoothstep(t,.38,1);
      const radius=160+19*Math.sin(Math.PI*t)+7*wave-49*h*h*(1-fall)+(sign<0?12:0);
      const x=sign*(radius*Math.cos(theta)+9*Math.sin(6*t+phase));
      const y=790+149*h+22*(1-h)*(1-THREE.MathUtils.smoothstep(t,0,.29))+13*Math.sin(8*t+phase*.5)-fall*(196+76*h)+10*wave;
      const z=-radius*Math.sin(theta)+22*(1-t)-22*fall;
      path.push(x,y,z);
    }
    return path;
  }));
  // 两条耳后垂卷连接太阳穴与肩上辫根，避开活动金环所在的前侧空间。
  sweeps.push(
    [-134,821,96,-163,792,71,-177,759,39,-168,728,36,-158,701,48,-166,671,41,-159,640,21,-131,623,32],
    [-143,819,70,-181,794,45,-188,764,18,-173,734,6,-167,701,20,-179,673,16,-166,635,10,-145,615,24],
    // 右耳外侧留出耳轮，发束沿后侧贴近颈部，挡住发帽与旧耳饰的交界。
    [127,844,92,151,811,78,154,778,70,145,751,64,140,721,64,147,697,58,150,673,41,136,646,28,126,629,15],
    [144,821,65,160,795,49,169,761,39,163,734,33,157,710,29,165,685,17,160,658,3,143,639,-11]
  );
  const mantleStart=locks.length+rearLocks.length+crestLocks.length+forelocks.length;
  const sweepStart=mantleStart+mantle.length;
  // 从发缝向额角梳出贴额短卷，独立追加以保持其他发束的编号与惯性相位。
  const hairline=[
    [42,933,139,33,920,165,16,912,173,-9,908,169,-32,900,166,-52,886,163,-58,869,151],
  ];
  for (const [id, path] of [...locks,...rearLocks,...crestLocks,...forelocks,...mantle,...sweeps,...hairline].entries()) {
    const atHairline=id>=sweepStart+sweeps.length;
    const swept=!atHairline&&id>=sweepStart;
    const back=!atHairline&&id>=mantleStart;
    const fore=back?-1:id-locks.length-rearLocks.length-crestLocks.length;
    const crest=!back&&id>=locks.length+rearLocks.length;
    const rear=!crest&&id>=locks.length;
    const points = [];
    for (let k = 0; k < path.length; k += 3) {
      // 在头部局部空间梳理发束，先调整导线再计算切线，避免发丝高光与弧度脱节。
      const x=path[k]!,y=path[k+1]!,z=path[k+2]!;
      const smooth=THREE.MathUtils.smoothstep;
      // 右鬓先沿耳轮向外展开，再折回耳后，保留太阳穴到颧骨的短卷。
      const ear=smooth(x,64,90)*(1-smooth(x,134,176))*smooth(y,666,716)
        *(1-smooth(y,779,828))*smooth(z,54,108);
      // 额心的短束沿前额弧面向上回收，让发根藏在主卷下。
      const brow=atHairline?0:(1-smooth(Math.abs(x-9),34,72))*smooth(y,818,856)
        *(1-smooth(y,885,932))*smooth(z,108,163);
      points.push(new THREE.Vector3(x+34*ear,y+10*ear+5*brow,z-73*ear-27*brow-(seated?620:0)).multiplyScalar(.001));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    // 两侧发束的截面沿耳侧法线展开，前后层交叉处以原网格遮挡。
    const profile = id >= 20 && id < 34;
    const crown = id >= 37 && id < 49;
    if(swept)up.set(path[0]!<0?-1:1,.24,-.27).normalize();
    else if(back)up.set(Math.sin((id-mantleStart-7)*.16),0,-Math.cos((id-mantleStart-7)*.16));
    else if (rear) up.set(0,0,-1);
    else if (crown) up.set(0, 1, 0);
    else if (profile) up.set(id < 26 ? -1 : 1, 0, 0);
    else up.set(0, 0, 1);
    const temple = id >= locks.length - 15 && id < locks.length - 11;
    const count = compact && !temple ? 18 : 30;
    // 四束新鬓发有独立相位，保留原有额发的弯曲和摆动节奏。
    // 新增的外卷排在顶卷前，保留原有顶卷的摆动相位。
    const phase = (crest ? id-8 : id >= locks.length-11 ? id-4 : id) * 2.4;
    // 额发较短，发梢不应像耳侧长卷一样散开和摆动。
    const fringe = !crest && !rear && id >= locks.length - 2;
    // 贴近发际的九束只跟随头骨和轻微惯性，不沿用长发的摆幅。
    const roots = !crest && !rear && id >= locks.length - 11 && !fringe;
    // 原画额前的几束宽卷遮住下层细丝，仅增加这些卷束的截面宽度。
    const breadth = atHairline ? .012 : swept ? .022 : back ? .025 : fore>=0 ? [.017,.008,.022,.010,.014,.016,.010,.012,.011,.012,.009,.014,.019,.016,.015,.013,.015,.012][fore]! : crest ? .0068 : rear ? .019 : temple ? .0062 : roots ? .0054 + .0016 * Math.sin(phase) : fringe ? .0047 : id >= 49 ? (id<52?.005:.0036) : crown ? .010 : id === 26 ? .005 : id === 19 || id === 13 ? .004 : id >= 34 ? .013 : profile ? .009 : id >= 11 ? .0049 : .007;
    // 同一导线分出深色主束、两根栗色侧束和暖色反光细丝。
    // 前侧大卷在外沿拆出不等长细丝，后脑与发际保持原面数。
    const wisps=swept&&id%2===0||crest||back&&id%3===0||fore>=0||!rear&&!roots&&!fringe&&!temple&&!crown&&id<20;
    const sample=curlSpacing(curve,up,count);
    // 左侧外卷要读成连续的三维波浪；保留少量游丝，但不把截面拆成多层细片。
    const leftWave=fore>=12&&fore<=14;
    // 从额心向右耳上方拱起的主卷，在正面需要可辨的分束。
    const rightWave=fore===3;
    const bundle=leftWave?(compact?3:4):(compact?(wisps?4:3):(wisps?7:5));
    for (let strand = 0; strand < bundle; strand++) {
      // 仅在耳上及枕部宽卷上分出三至四道互相衔接的小卷，窄发丝沿用原截面。
      const ridged=(back||leftWave||rightWave)&&strand===0;
      const lobes=compact ? 3 : 3+id%2;
      const across = ridged ? (compact ? 6 : 12) : strand === 0 ? 5 : strand>=3 ? 1 : 2;
      const spread = [0, -.78, .64, -.38, 1.13,-1.14,.43][strand]!;
      // 细发按世界宽度限制，宽卷外缘也保留纤细的收尾。
      const radius = strand<3 ? [.81,.26,.21][strand]! : Math.min(.061,(.00035+.00012*Math.sin(phase+strand))/breadth);
      brown.setHex([0x411b10, 0x331811, 0x5f2b17, 0x834021, 0x71341b,0x652e16,0x8b4924][strand]!);
      for (let i = 0; i <= count; i++) {
        // 发丝从发束内部起笔，向外散开，末端提前收束，避免齐头的锋利尖角。
        const fraction=i/count;
        const loose=wisps&&strand>=3;
        const t=sample(fraction,loose?.91+.08*Math.sin(phase+strand*1.76):1);
        curve.getPoint(t, point);
        curve.getTangent(t, tangent);
        // 沿耳侧转向枕骨时逐段更新径向轴，避免固定截面与曲线相切时翻面。
        if(swept)up.set(point.x,.46*(point.y-.786),point.z+(seated?.62:0)).normalize();
        side.crossVectors(up, tangent);
        // 导线方向接近截面法线时沿用上一截面，避免卷面在转折处突然翻向。
        if(leftWave&&i>0){
          if(side.lengthSq()<.06)side.copy(lastSide).addScaledVector(tangent,-lastSide.dot(tangent));
          if(side.dot(lastSide)<0)side.negate();
        }
        side.normalize();
        lastSide.copy(side);
        const arc = Math.sin(Math.PI * t);
        const tip=loose?1-THREE.MathUtils.smoothstep(fraction,.67,1):1;
        // 额前卷在眉上提前收细，末端只留数根发丝。
        const pointTaper=fore===0?1-.72*THREE.MathUtils.smoothstep(t,.65,.97):1;
        const width = pointTaper*breadth * (.055 + .945 * Math.pow(arc, .60)) * (1 - .72 * t ** 5)*(.08+.92*tip);
        const fan=leftWave?.76:rightWave?.81:1;
        const shift = fan*(width * (spread + (temple ? .21 : .37) * Math.sin(t * 10 + phase + strand)) + spread * (fringe || roots || temple ? .003 : .008) * t ** 2);
        // 发根随发旋向侧面展开，在额头上方形成错开的弧线，避免竖直齐头的发排。
        if(roots){
          point.x+=.012*Math.sin(t*4.2)*(1-t);
          // 发际短束的额心端在离开头皮前收高，消除露出的卷束截面。
          const exposedRoot=1-THREE.MathUtils.smoothstep(t,.05,.26);
          point.y+=(.006+.004*Math.cos(phase))*Math.pow(1-t,3)+.016*exposedRoot;
          point.z+=.005*Math.sin(t*Math.PI)-.012*(1-THREE.MathUtils.smoothstep(t,.12,.43));
        }
        const tuck = roots ? .009 * THREE.MathUtils.smoothstep(t,.46,.78) : 0;
        const lift = -tuck + (strand < 3 ? .002 : .005) * arc - .007 * (1 - t) ** 5 - .003 * t ** 6;
        for (let j = 0; j <= across; j++) {
          const axis = (j / across) * 2 - 1;
          // 分缝沿发流缓慢偏移，截面两端固定，外侧轮廓不随缝线摆动。
          const u = ridged ? axis+.12*(1-axis*axis)*Math.sin(t*7+phase+axis*2) : axis;
          // 右额卷分束沿弧线逐渐错位，槽底保持连续，避免亮面铺满整个截面。
          const ridge = ridged ? Math.abs(Math.sin(lobes*Math.PI*j/across)) : 1;
          const furrow=rightWave&&ridged?(1-ridge)*arc*(1-u*u):0;
          const dome = Math.sqrt(Math.max(0, 1 - u * u));
          vertex.copy(point).addScaledVector(side, shift + width * radius * u);
          vertex.addScaledVector(up, lift + width * radius * dome * (.30+.12*ridge-.075*furrow));
          if(loose){
            const bow=Math.sin(Math.PI*fraction);
            vertex.addScaledVector(side,bow*(.0045*Math.sin(phase+strand*3.7+5*t)+.0018*Math.sin(17*t+strand)));
            // 沿主卷拱面抬升，发尾逐渐归束，避免宽发束吞掉细丝。
            const rise=width*.34*Math.sqrt(Math.max(0,1-spread*spread));
            vertex.addScaledVector(up,rise+bow*(.0018+.0016*Math.sin(t*8+phase+strand)));
          }
          const shade = (1-.24*furrow)*(atHairline ? .39 : back ? .68+.16*Math.sin(phase) : fore>=0 ? .94 : roots ? .84 + .17 * Math.sin(phase) : fringe ? .76 : temple ? .71 : 1) * (.74 + .26 * dome) * (.74+.26*ridge) * (.86 + .14 * Math.sin(14 * t + phase));
          const base = coords.length / 3;
          coords.push(vertex.x, vertex.y, vertex.z);
          colors.push(brown.r * shade, brown.g * shade, brown.b * shade);
          fibers.push(tangent.x,tangent.y,tangent.z,u);
          motion.push(t * t * (crest ? .14 : rear ? .16 : roots ? .035 : temple ? .12 : fringe ? .18 : crown ? .15 : id >= 11 ? 1 : .38), phase + strand * .27);
          if (i < count && j < across) {
            const next = base + across + 1;
            indices.push(base, next, base + 1, base + 1, next, next + 1);
          }
        }
      }
    }
  }
  // 后枕到肩胛使用连续环截面，根部埋入头骨，发尾分成错落的弧线。
  // 与外层发束共用材质和头骨空间，避免两套身体网格在颈部产生横缝。
  const cols=compact?52:88,rows=compact?24:40;
  const origin=coords.length/3;
  const ramp=THREE.MathUtils.smoothstep;
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1;
      const wave=13*t+3.4*u;
      const a=u*1.34+.12*Math.sin(wave)+.075*Math.sin(19*t+u*5);
      const root=ramp(t,0,.32),tail=ramp(t,.68,1);
      const lock=28*u+.8*Math.sin(11*t+4*u);
      const radius=.038+.144*root-.064*tail+.006*Math.cos(lock);
      const x=radius*Math.sin(a)-.009;
      const y=.949-.61*t+tail*(.061*u*u+.022*Math.cos(16*u)+.011*Math.cos(27*u));
      const z=-radius*Math.cos(a)-.099*ramp(t,.29,.71)-.018*tail-(seated?.62:0);
      coords.push(x,y,z);
      const light=.62+.19*Math.cos(lock)+.12*Math.sin(2*lock+.37);
      colors.push(.044*light,.010*light,.004*light);
      fibers.push(.19*Math.cos(wave),-1,-.31*(1-root),u*11);
      motion.push(.085*t*t,.17*Math.sin(4*u));
      if(j<rows&&i<cols){
        const n=origin+j*(cols+1)+i;
        indices.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('fiber', new THREE.Float32BufferAttribute(fibers, 4));
  geometry.setAttribute('curl', new THREE.Float32BufferAttribute(motion, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// 站姿和坐姿可以同时渲染。按角色实例共享辫身、金扣与发绳的运动量。
const plaitOffsets=new WeakMap<THREE.Object3D,THREE.Vector2>();

/** 以解析阻尼振子跟随目标，停头后保留一次衰减回摆，不依赖固定帧率。 */
function plaitSpring(decay:number,frequency:number){
  let x=0,speed=0;
  return (target:number,dt:number)=>{
    const delta=x-target,b=(speed+decay*delta)/frequency;
    const phase=frequency*dt,fade=Math.exp(-decay*dt);
    const c=Math.cos(phase),s=Math.sin(phase);
    x=target+fade*(delta*c+b*s);
    speed=fade*(speed*c-(frequency*delta+decay*b)*s);
    return x;
  };
}

/** 使用原头骨的逆绑定矩阵，避免换座、出牌及选角时发束漂离。 */
export function makeRogueHair(model: THREE.Object3D, seated: boolean) {
  const head = model.getObjectByName(seated ? 'SeatedHeadPivot' : 'head');
  let surface: THREE.SkinnedMesh | undefined;
  model.traverse(node => {
    const mesh = node as THREE.SkinnedMesh;
    if (mesh.isSkinnedMesh && !Array.isArray(mesh.material) &&
      mesh.material.name === (seated ? 'rogue-reference-detail' : 'rogue-reference-surface')) surface = mesh;
  });
  const index = head && surface ? surface.skeleton.bones.indexOf(head as THREE.Bone) : -1;
  if (!head || !surface || index < 0) {
    // 允许旧资源回退到本身的发型。
    return { update(_dt: number, _gust = 0) {}, dispose() {} };
  }
  const geo = combLocks(seated, window.matchMedia('(pointer: coarse)').matches);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .88 });
  const drag = new THREE.Vector3();
  const tips = new THREE.Vector2();
  // 逐束分配稍有差异的延迟，根部的权重固定为零。
  material.onBeforeCompile = shader => {
    shader.uniforms.lockDrag = { value: drag };
    shader.uniforms.tipDrag = { value: tips };
    // 同一截面沿发流分出深浅不一的细丝，镜头拉远时先滤掉高频细节。
    const varyings = 'varying vec4 fiberView; varying float lockPhase; varying vec3 curlOut; varying float fineLock; varying float portraitRim;\n';
    // 直接复用引擎已计算的光距、聚光锥和阴影，按入射方向分离反射与背透。
    const lighting=THREE.ShaderChunk.lights_fragment_begin.replace(/RE_Direct\s*\(/g,`
      if(directLight.visible){
        // 各灯分别计算发丝反射，避免多盏灯的平均方向在两束光之间产生虚假亮斑。
        vec3 halfSum=geometryViewDir+directLight.direction;
        vec3 halfRay=halfSum*inversesqrt(max(.00001,dot(halfSum,halfSum)));
        float incident=dot(hairAxis,halfRay)+tilt;
        float primary=incident+.09;
        float secondary=incident-.15;
        float backWeight=smoothstep(-.18,.78,-dot(directLight.direction,geometryViewDir));
        vec3 frontLight=directLight.color*(1.-backWeight);
        hairShine+=frontLight*exp(-39.*primary*primary);
        hairScatter+=frontLight*exp(-14.*secondary*secondary);
        hairFill+=frontLight;
        float edge=backWeight*smoothstep(-.45,.74,dot(hairOuter,directLight.direction));
        hairBack+=directLight.color*edge*(1.-.8*abs(dot(hairAxis,directLight.direction)));
      }
      RE_Direct(`);
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <lights_fragment_begin>',`
      vec3 hairShine=vec3(0.),hairScatter=vec3(0.),hairFill=vec3(0.),hairBack=vec3(0.);
      vec3 hairOuter=normalize(curlOut),hairAxis=normalize(fiberView.xyz);
      // 毛鳞片沿相邻发丝略微错开，细节随屏幕像素覆盖率衰减。
      float tilt=.042*sin(lockPhase*1.71)+.043*coarse+.021*fine;
      ${lighting}
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      // 横向坐标覆盖 -1 到 1。宽度不足一个像素时，逐渐让反光细丝融回栗色主束。
      float unresolved=smoothstep(.82,2.65,fwidth(fiberView.w));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.013,.006),.63*unresolved);
      // 按发束相位错开纹理频率，避免不同宽度的卷面出现同样的等距条纹。
      float along=fiberView.w*(3.7+.84*sin(lockPhase))+lockPhase+.13*sin(fiberView.w*6.+lockPhase);
      // 较宽的卷面保留不等宽的暗槽，远景按屏幕导数滤除。
      float groove=sin(8.3*along+.76*sin(3.1*along)+lockPhase);
      float resolved=1.-smoothstep(.24,.68,fwidth(along));
      diffuseColor.rgb*=1.-.31*resolved*pow(.5+.5*groove,3.);
      float sub=along*2.65+.18*sin(4.7*along);
      float coarse=sin(6.283*along)*(1.-smoothstep(.17,.54,fwidth(along)));
      float fine=sin(6.283*sub)*(1.-smoothstep(.12,.52,fwidth(sub)));
      diffuseColor.rgb*=1.+.20*coarse+.13*fine;
    `).replace('#include <opaque_fragment>', `
      // 沿卷束切线展开暖色反光，重现原画从宽卷面到暗根的明暗过渡。
      vec3 viewRay=normalize(vViewPosition);
      // 主高光和暖色散射共用入射能量归一化，保留各自的光色。
      vec3 normalization=1./(hairFill+vec3(2.));
      vec3 reflectedFiber=hairShine*normalization;
      vec3 scatteredFiber=hairScatter*normalization;
      float shine=dot(reflectedFiber,vec3(.299,.587,.114));
      float scatter=dot(scatteredFiber,vec3(.299,.587,.114));
      outgoingLight+=scatteredFiber*vec3(.069,.029,.015)*(1.-unresolved)*(.78+.22*coarse);
      float rim=pow(clamp(1.-abs(dot(normal,viewRay)),0.,1.),2.4);
      outgoingLight+=vec3(.171,.082,.042)*(1.-.78*unresolved)*(.22*rim*hairFill*normalization+reflectedFiber*(.65+.50*rim))*(1.+.17*coarse+.12*fine);
      // 顶光下压缩发束的金色亮面，保留沿切线移动的暖色高光。
      float brightHair=smoothstep(.09,.48,outgoingLight.r);
      outgoingLight*=mix(vec3(1.),vec3(.87,.71,.66),brightHair);
      outgoingLight *= vec3(1.,.93,.85)/(1.+.65*max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
      // 发团内部吸收逆光，侧逆光沿细发透出。用发流切线调节反光连续度。
      vec3 backTint=hairBack/(hairBack+vec3(3.));
      float exposed=smoothstep(.132,.204,length(curlOut.xy));
      float transmission=exposed*(.045+.46*rim+.62*fineLock+.09*unresolved);
      outgoingLight+=vec3(1.06,.49,.20)*backTint*transmission*(1.+.24*coarse+.14*fine);
      // 原画左后侧暖光透过外缘；掠射角增强反光，正对镜头的发束仍保持栗色。
      float edgeSheen=smoothstep(.035,.46,rim)*(.55+.45*scatter);
      float warmEdge=portraitRim*edgeSheen*(.55+.45*fineLock)*(1.-.36*unresolved);
      outgoingLight+=vec3(.59,.197,.079)*warmEdge*(.84+.16*coarse);
      // 亮边内侧的大卷面保留一条较宽的次反光，避免逆光只落在零散的细丝上。
      // 显式平方避免移动端对负底数求幂时出现无效颜色。
      float bandOffset=(abs(fiberView.w)-.56)*3.9;
      float curlBand=exp(-bandOffset*bandOffset);
      float warmBand=portraitRim*curlBand*(.44+.56*shine)*(.43+.57*rim)*(1.-.54*unresolved);
      outgoingLight+=vec3(.38,.146,.064)*warmBand;
      #include <opaque_fragment>
    `);
    shader.vertexShader = varyings + 'attribute vec4 fiber; attribute vec2 curl; uniform vec3 lockDrag; uniform vec2 tipDrag;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      ${crownVolume(seated)}
      fiberView=vec4(normalize(mat3(modelViewMatrix)*fiber.xyz),fiber.w);
      lockPhase=curl.y;
      // 按头骨空间估算发团朝外的方向，背光只穿过外层卷发。
      vec3 shell=vec3(transformed.x,transformed.y-.789,transformed.z+${seated?'.62':'0.'});
      curlOut=mat3(modelViewMatrix)*shell;
      // 暖光集中在发旋至左鬓外缘，头皮、颈侧和辫根不进入这个范围。
      float leftEdge=smoothstep(.012,.095,-shell.x);
      float upperEdge=.57*smoothstep(.087,.161,shell.y)*(1.-smoothstep(.043,.102,shell.x));
      portraitRim=smoothstep(.104,.171,length(shell.xy))*max(leftEdge,upperEdge)
        *smoothstep(-.124,-.035,shell.y)*(1.-smoothstep(.176,.235,shell.y));
      // 亮栗色的细束比深色主束透光更强。
      fineLock=smoothstep(.063,.17,color.r);
      // 卷尾比发根滞后，发际短束保留原来的贴合度。
      float lag=smoothstep(.035,.82,curl.x)*(.78+.18*sin(curl.y));
      vec2 offset=mix(lockDrag.xy,tipDrag,lag);
      transformed.xy+=curl.x*(offset+.0014*vec2(sin(lockDrag.z+curl.y),cos(1.21*lockDrag.z+curl.y)));
      `);
  };
  const hair = new THREE.Mesh(geo, material);
  hair.name = 'RogueCurls';
  hair.matrixAutoUpdate = false;
  hair.matrix.multiplyMatrices(surface.skeleton.boneInverses[index]!, surface.bindMatrix);
  const hoops=makeHoops(seated);
  hoops.root.matrixAutoUpdate=false;
  hoops.root.matrix.copy(hair.matrix);
  head.add(hair,hoops.root);
  const last = new THREE.Quaternion(), change = new THREE.Quaternion(), turn = new THREE.Quaternion();
  const middle=plaitSpring(11,15),tail=plaitSpring(8,12);
  let started = false;
  return {
    /** 用相邻世界旋转差驱动发梢，暂停后的第一帧重新建立参照。 */
    update(dt: number, gust = 0) {
      // 使用发束和耳环共享的绑定坐标轴，消除站姿与坐姿头骨轴向差异。
      // 发束的局部矩阵固定，主动刷新世界矩阵以读到本帧尚未绘制的头部姿态。
      hair.matrixWorldNeedsUpdate=true;
      hair.getWorldQuaternion(turn);
      // 暂停或长帧只重置角速度的参照，不跳回静止造型。
      if (started && dt > 0 && dt < .15) {
        change.copy(last).invert().multiply(turn);
        const sign = change.w < 0 ? -1 : 1;
        hoops.update(dt,2*sign*change.y/dt,turn);
        drag.x = THREE.MathUtils.damp(drag.x, -.009 * Math.tanh(sign * change.y / dt) + .018 * gust, 12, dt);
        drag.y = THREE.MathUtils.damp(drag.y, .005 * Math.tanh(sign * change.x / dt), 9, dt);
        // 指数响应与帧率无关，头部停下后发梢继续短暂跟随。
        tips.x=THREE.MathUtils.damp(tips.x,drag.x,13,dt);
        tips.y=THREE.MathUtils.damp(tips.y,drag.y,10,dt);
        // 肩前编发比鬓发重，束带先随头转，末端沿衣领稍后回落。
        const plait=plaitOffsets.get(model);
        if(plait){
          const dx=middle(.69*drag.x,dt);
          plait.set(dx,tail(.84*dx,dt));
        }
        drag.z += dt * 2.7;
      }
      last.copy(turn);
      started = true;
    },
    /** 每个角色实例分别释放，避免误删原模型资源。 */
    dispose() {
      hoops.dispose();
      hair.removeFromParent();
      geo.dispose();
      material.dispose();
    },
  };
}

// 原发帽和独立卷束共用同一绑定空间，保留眼眶、耳根与后领的固定点。
export function crownVolume(seated:boolean){return `
  // 前额中段让出眉眼上方的留白，发根和卷束沿同一弧线抬升。
  float rise=smoothstep(.834,.950,position.y);
  float hairlineArch=smoothstep(.835,.879,position.y)*(1.-smoothstep(.88,.947,position.y));
  // 以原画眼距校准额头留白，前卷沿额骨下收而不是整体缩小头骨。
  transformed.y-=.005*hairlineArch*(1.-smoothstep(.034,.097,abs(position.x-.012)));
  float side=smoothstep(.086,.179,abs(position.x))*smoothstep(.648,.821,position.y);
  float crest=smoothstep(.899,.981,position.y);
  // 用正面原画的头顶剪影抬高发旋，向鬓角衰减以保留眉上留白。
  float crownCenter=1.-smoothstep(.070,.188,abs(position.x+.018));
  // 正前方机位确认分缝顶端偏高，而发冠中段偏窄，压低峰值并把卷面向两侧展开。
  transformed.y+=rise*(.008-.008*smoothstep(.07,.17,abs(position.x)))+crest*(.006*crownCenter-.012);
  float crownShoulder=smoothstep(.048,.121,abs(position.x))*smoothstep(.848,.907,position.y)
    *(1.-smoothstep(.934,.973,position.y));
  transformed.x+=sign(position.x)*.010*crownShoulder;
  // 收回原模型两鬓向外扩张的体积，保留非对称发旋和耳环活动空间。
  float outerCurl=smoothstep(.146,.245,abs(position.x))*smoothstep(.665,.804,position.y);
  transformed.x+=sign(position.x)*(.003*side-.017*outerCurl)-.004*rise;
  // 在共同的绑定空间收拢左鬓发，耳垂到金环下缘留出摆动空间。
  float lockDepth=position.z+${seated?'0.620':'0.0'};
  // 分缝顺着右侧发束向后弯，局部降低前凸，留出主卷与侧卷之间的深色间隔。
  float partX=.053+.24*(position.y-.89);
  float partGroove=(1.-smoothstep(.004,.024,abs(position.x-partX)))
    *smoothstep(.865,.894,position.y)*(1.-smoothstep(.933,.963,position.y))
    *smoothstep(.125,.191,lockDepth);
  transformed.z-=.014*partGroove;
  transformed.x+=.006*partGroove;
  // 仅扩展左侧外层长卷，发根和耳环内侧空间保持原位。
  float leftWing=smoothstep(.138,.226,-position.x)*smoothstep(.708,.809,position.y)
    *(1.-smoothstep(.868,.936,position.y))*smoothstep(.022,.091,lockDepth);
  transformed.x-=.016*leftWing;
  // 原画刘海向外扫，带动露额轮廓，仅移动位于额骨前方的自由发梢。
  float fringeSweep=smoothstep(.169,.214,lockDepth)*smoothstep(.808,.839,position.y)
    *(1.-smoothstep(.889,.923,position.y))*(1.-smoothstep(.019,.059,abs(position.x+.033)));
  transformed.xy+=vec2(-.021,.001)*fringeSweep;
  // 右鬓压回颅骨方向，沿外侧卷束上缘过渡，内眼角、耳廓和金环位置固定。
  float templeCurl=smoothstep(.116,.177,position.x)*smoothstep(.769,.834,position.y)
    *(1.-smoothstep(.923,.977,position.y));
  transformed.x-=.014*templeCurl;
  // 只整理耳后向衣领坠落的末端，让末梢朝外回卷，避免压在耳廓和金环上。
  float rearCurlTail=smoothstep(.126,.174,position.x)*smoothstep(.563,.633,position.y)
    *(1.-smoothstep(.657,.743,position.y))*(1.-smoothstep(.035,.085,lockDepth));
  transformed+=vec3(.011,.024,-.008)*rearCurlTail;
  float tuckSide=smoothstep(.082,.113,-position.x)*smoothstep(.571,.666,position.y)
    *(1.-smoothstep(.731,.806,position.y));
  // 外层大卷保留原轮廓，靠耳的细束向后下方弯曲，辫根平滑接回肩线。
  tuckSide*=1.-smoothstep(.177,.238,-position.x);
  float earClearance=smoothstep(-.066,.094,lockDepth)*.079;
  // 两层发束在辫根前方共用退让曲面，避免金环往后摆时穿进原发帽。
  float hoopSweep=smoothstep(.083,.107,-position.x)*smoothstep(.608,.674,position.y)
    *(1.-smoothstep(.712,.759,position.y));
  float curlDepth=lockDepth-earClearance*tuckSide;
  transformed.z-=earClearance*tuckSide+.8*max(0.,curlDepth-.019)*hoopSweep;
  transformed.y+=.014*tuckSide*smoothstep(.06,.12,lockDepth);
`;}

// 沿肩面量取辫心，三股交替越过中线，束口向原有金属扣内收。
export function mountPlait(source: THREE.SkinnedMesh, seated:boolean,model:THREE.Object3D){
  const depth=seated?.620:0;
  const buckleHeight=.513;
  const spine=new THREE.CatmullRomCurve3([
    [-123,675,22],[-119,638,55],[-114,608,70],[-117,578,88],
    [-118,536,116],[-110,495,144],[-106,450,176],[-106,411,193]
  ].map(([x,y,z])=>new THREE.Vector3(x!*.001,y!*.001,z!*.001-depth)));
  const p=source.geometry.getAttribute('position'),ids=source.geometry.getAttribute('skinIndex'),weights=source.geometry.getAttribute('skinWeight');
  // 每个截面沿用最接近辫心的原网格权重，避免同一圈顶点被不同骨骼拉开。
  const samples=spine.getPoints(72);
  // 先按高度筛出肩前一小片网格，避免每一圈都遍历整个人物。
  const nearest=new Uint32Array(samples.length);
  const distance=new Float64Array(samples.length).fill(Infinity);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(x<-.18||x>-.05||y<.39||y>.701||z+depth<-.04||z+depth>.25)continue;
    for(let j=0;j<samples.length;j++){
      const v=samples[j]!,dy=y-v.y;
      if(Math.abs(dy)>.025)continue;
      const d=dy*dy+(x-v.x)**2+(z-v.z)**2;
      if(d<distance[j]!){distance[j]=d;nearest[j]=i}
    }
  }
  // 按实际曲线高度求扣带中心，扣带下的发束始终跟随同一关节。
  const buckle=samples.reduce((best,v,i)=>Math.abs(v.y-buckleHeight)<Math.abs(samples[best]!.y-buckleHeight)?i:best,0);
  const joint=nearest[buckle]!;
  // 触屏端与头发采用同一档位，减少截面采样并同步降低细束频率。
  const compact=window.matchMedia('(pointer: coarse)').matches;
  const slices=compact?18:36;
  const strands:THREE.BufferGeometry[]=[];
  for(let k=0;k<3;k++){
    // 交叉处深度交替，在发尾、发根及扣带下方缩小半径。
    const radii:number[]=[];
    const path=samples.map((v,i)=>{
      // 原画辫股交错的节距略有差异，保持固定扣带及蒙皮采样点。
      const a=i/72*14.0+k*2*Math.PI/3+.23*Math.sin(i*.18)+.055*Math.sin(i*.39+k);
      const r=THREE.MathUtils.smoothstep(Math.min(i,(72-i)*.72),0,12)*(.46+.54*THREE.MathUtils.smoothstep(Math.abs(v.y-buckleHeight),.004,.029));
      radii.push(.001+.0149*r*(1+.11*Math.cos(2*a+.4)+.035*Math.sin(i*.27+k)));
      return v.clone().add(new THREE.Vector3(.0175*r*Math.sin(a),.0012*r*Math.sin(a+k),.013*r*Math.sin(2*a)+.003*r-.017*(1-r)));
    });
    const curve=new THREE.CatmullRomCurve3(path);
    // 每股截面由不等宽的小束组成，沿发流缓慢扭转，直接沿用辫股的骨骼和绘制批次。
    const tube=new THREE.TubeGeometry(curve,72,1,slices,false);
    const tones:number[]=[];
    const pos=tube.getAttribute('position'),ix:number[]=[],wt:number[]=[];
    for(let j=0;j<=72;j++){
      const t=curve.getUtoTmapping(j/72,0)*72, s=Math.min(72,Math.round(t)), anchor=Math.abs(samples[s]!.y-buckleHeight)<.012?joint:nearest[s]!;
      // 路径按弧长重采样，截面半径在相邻控制点间插值，避免法线出现环形台阶。
      const low=Math.floor(t),high=Math.min(72,low+1);
      const radius=THREE.MathUtils.lerp(radii[low]!,radii[high]!,t-low);
      const center=curve.getPointAt(j/72);
      // 发扣和束绳下方压平细束，以免隆起部分穿过金属卷边。
      const lift=THREE.MathUtils.smoothstep(Math.abs(center.y-buckleHeight),.013,.031)
        *THREE.MathUtils.smoothstep(center.y,.456,.478);
      for(let b=0;b<=slices;b++){
        const n=j*(slices+1)+b;
        const angle=b*2*Math.PI/slices;
        const phase=angle+.08*Math.sin(3*angle+k)+.045*Math.sin(j*.21+k+angle);
        const lock=.62*Math.cos(phase*(compact?4:7)+k)+.38*Math.sin(phase*(compact?7:12)-k);
        const tone=1+lift*(.29*lock+.14*Math.sin(phase*9+j*.11));
        tones.push(tone,tone,tone);
        const v=new THREE.Vector3().fromBufferAttribute(pos,n).sub(center)
          .multiplyScalar(radius*(1+lift*(.066*lock+.023*Math.cos(phase*4)))).add(center);
        pos.setXYZ(n,v.x,v.y,v.z);
        for(let c=0;c<4;c++){ix.push(ids.getComponent(anchor,c));wt.push(weights.getComponent(anchor,c))}
      }
    }
    // 保留平行运输标架的径向法线，急弯处相邻内圈交叠也不会产生翻转的黑带。
    tube.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ix,4));
    tube.setAttribute('skinWeight',new THREE.Float32BufferAttribute(wt,4));
    tube.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    strands.push(tube);
  }
  const geo=mergeGeometries(strands);
  for(const g of strands)g.dispose();
  const mat=new THREE.MeshStandardMaterial({color:0x38160d,roughness:.78,vertexColors:true});
  // 发丝沿辫股走向分组，远景滤去高频细纹。
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 plaitUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplaitUv=uv;');
    shader.fragmentShader='varying vec2 plaitUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // 发丝沿截面错开，粗束和细丝分别滤波，防止缩小时出现栅栏纹。
      float a=plaitUv.y*6.283185;
      float u=a+.095*sin(a*3.+plaitUv.x*8.)+.028*sin(a*9.-plaitUv.x*17.);
      float freq=fwidth(u);
      float groups=sin(u*13.+.41*sin(u*23.))*(1.-smoothstep(.20,.45,freq));
      float fibers=cos(u*28.+.8*sin(u*13.))*(1.-smoothstep(.09,.19,freq));
      float thread=sin(u*97.)*(1.-smoothstep(.01,.032,freq));
      // 原画的辫股为深栗色，减少灰绿底色并加强顺发流的细丝。
      diffuseColor.rgb*=vec3(.74,.35,.23)*(.70+.10*groups+.26*fibers+.18*thread);
    `).replace('#include <opaque_fragment>',`
      // 从屏幕空间的纹理导数恢复蒙皮后的发流切线，让窄高光随转头滑过发束。
      vec3 strand=dFdx(vViewPosition)*dFdy(plaitUv.y)-dFdy(vViewPosition)*dFdx(plaitUv.y);
      strand*=inversesqrt(max(dot(strand,strand),1.e-18));
      vec3 ray=normalize(vViewPosition);
      vec3 halfLight=normalize(ray+normalize(vec3(-.48,.86,.48)));
      float tilt=dot(strand,halfLight);
      float sheen=exp(-26.*tilt*tilt)*max(0.,dot(normal,ray));
      // 发丝沿切线产生宽窄两层反光，暗部保留束间遮蔽，避免灯光把交界冲成一片。
      float ribbon=exp(-9.*(tilt+.22)*(tilt+.22))*max(0.,dot(normal,ray));
      outgoingLight*=.42+.39*vColor.r;
      outgoingLight+=vec3(.112,.032,.009)*(sheen+.39*ribbon)*(.55+.19*groups+.28*fibers+.13*thread)*vColor.r;
      #include <opaque_fragment>
    `);
  };
  const braid=new THREE.SkinnedMesh(geo,mat);
  braid.name='RoguePlait';
  braid.bindMode=source.bindMode;
  braid.bind(source.skeleton,source.bindMatrix);
  braid.frustumCulled=false;
  // 金扣与中段发束共用绑定点，两道卷边围住收紧的辫股。
  const bandGeo=new THREE.LatheGeometry([[19,-12],[23,-11],[23,-9],[21,-8],[21,8],[23,9],[23,11],[19,12],[19,-12]]
    .map(([r,h])=>new THREE.Vector2(r!*.001,h!*.001)),24);
  // 金箍随收束位置下移，沿同一条辫心曲线取横向和深度坐标。
  const buckleCenter=samples[buckle]!;
  bandGeo.scale(.95,1,.95).rotateX(-.44).translate(buckleCenter.x,buckleHeight,buckleCenter.z+.003);
  const bones:number[]=[],influence:number[]=[];
  for(let i=0;i<bandGeo.getAttribute('position').count;i++){
    for(let c=0;c<4;c++){bones.push(ids.getComponent(joint,c));influence.push(weights.getComponent(joint,c))}
  }
  bandGeo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  bandGeo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(influence,4));
  const brass=new THREE.MeshStandardMaterial({color:0xa76b2d,metalness:.72,roughness:.43});
  const band=new THREE.SkinnedMesh(bandGeo,brass);
  band.bindMode=source.bindMode;
  band.bind(source.skeleton,source.bindMatrix);
  band.frustumCulled=false;
  // 发尾三圈叠绕的酒红皮绳贴着原束带收口，压住末股并随胸前衣料移动。
  const wrapGeo=new THREE.LatheGeometry([[19,-19],[24,-18],[27,-15],[27,-11],[25,-8],
    [28,-6],[28,-2],[26,1],[28,4],[28,8],[25,11],[22,12],[19,10],[19,-19]]
    .map(([r,h])=>new THREE.Vector2(r!*.001,h!*.001)),32);
  wrapGeo.rotateX(-.31).translate(-.106,.438,.184-depth);
  const tieIndex=nearest[67]!,tieIds:number[]=[],tieWeights:number[]=[];
  for(let i=0;i<wrapGeo.getAttribute('position').count;i++){
    for(let c=0;c<4;c++){
      tieIds.push(ids.getComponent(tieIndex,c));
      tieWeights.push(weights.getComponent(tieIndex,c));
    }
  }
  wrapGeo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(tieIds,4));
  wrapGeo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(tieWeights,4));
  const tieMaterial=new THREE.MeshStandardMaterial({color:0x621c13,roughness:.51});
  const tie=new THREE.SkinnedMesh(wrapGeo,tieMaterial);
  tie.bindMode=source.bindMode;
  tie.bind(source.skeleton,source.bindMatrix);
  tie.frustumCulled=false;
  // 原画辫尾的两片酒红布从绳结下自然垂落，并共用绳结的蒙皮权重。
  const ribbonMaterial=new THREE.MeshStandardMaterial({color:0x861f19,roughness:.88,side:THREE.DoubleSide});
  const ribbons=[.123,.097].map((length,index)=>{
    const geometry=new THREE.PlaneGeometry(1,1,7,16);
    const positions=geometry.getAttribute('position');
    const ribbonIds:number[]=[],ribbonWeights:number[]=[];
    for(let i=0;i<positions.count;i++){
      const across=positions.getX(i);
      const down=.5-positions.getY(i);
      // 下端逐渐展开，错开的斜切布边和纵向折痕随绑带移动。
      const x=-.095+index*.008+.050*down-.014*down*down+across*(.010+.023*down);
      const y=.438-length*down+across*.031*down**4;
      const z=.207-depth+index*.005+.011*Math.sin(down*3.8)+.010*Math.sin(across*9.+down*3.)*down;
      positions.setXYZ(i,x,y,z);
      for(let c=0;c<4;c++){
        ribbonIds.push(ids.getComponent(tieIndex,c));
        ribbonWeights.push(weights.getComponent(tieIndex,c));
      }
    }
    geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ribbonIds,4));
    geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(ribbonWeights,4));
    geometry.computeVertexNormals();
    const ribbon=new THREE.SkinnedMesh(geometry,ribbonMaterial);
    ribbon.bindMode=source.bindMode;
    ribbon.bind(source.skeleton,source.bindMatrix);
    ribbon.frustumCulled=false;
    return ribbon;
  });
  // 金扣和发绳所在的高度区间使用恒定位移，避免金属件被拉弯。
  const offset=new THREE.Vector2();
  plaitOffsets.set(model,offset);
  for(const [part,section] of [[mat,0],[brass,1],[tieMaterial,2],[ribbonMaterial,2]] as const){
    const original=part.onBeforeCompile.bind(part);
    part.customProgramCacheKey=()=> 'rogue-plait-motion-'+section;
    part.onBeforeCompile=(shader,renderer)=>{
      original(shader,renderer);
      shader.uniforms.plaitOffset={value:offset};
      shader.vertexShader='uniform vec2 plaitOffset;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
        float plaitTravel=${section===1?'plaitOffset.x':section===2?'plaitOffset.y':
          'mix(plaitOffset.y,plaitOffset.x,smoothstep(.453,.499,position.y))*(1.-smoothstep(.546,.659,position.y))'};
        transformed.x+=plaitTravel;
        transformed.z+=.23*plaitTravel;
        #include <skinning_vertex>
      `);
    };
  }
  braid.add(band,tie,...ribbons);
  source.add(braid);
  return ()=>{if(plaitOffsets.get(model)===offset)plaitOffsets.delete(model);braid.removeFromParent();wrapGeo.dispose();tieMaterial.dispose();ribbons.forEach(ribbon=>ribbon.geometry.dispose());ribbonMaterial.dispose();bandGeo.dispose();brass.dispose();geo.dispose();mat.dispose()};
}
