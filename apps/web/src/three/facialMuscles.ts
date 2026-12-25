import {MathUtils, Vector2} from 'three';

// 嘴角是唇缝的两端，狐狸取上翘的口吻折线。不要把眼距比例直接套在人脸和兽脸上。
type Pair = [[number, number, number],[number, number, number]];
interface Fit { corners: Pair; radius: [number,number,number]; travel: number; brow: number; }
const anchors:Record<string,Fit>={
  fox:{corners:[[-.063,.690,.374],[.066,.683,.375]],radius:[.052,.037,.061],travel:.010,brow:.0105},
  mage:{corners:[[-.021,.682,.11],[.022,.686,.111]],radius:[.021,.017,.022],travel:.003,brow:.0045},
  boar:{corners:[[-.056,.71,.236],[.058,.712,.225]],radius:[.046,.028,.049],travel:.008,brow:.008},
  cat:{corners:[[-.052,.485,.362],[.038,.485,.361]],radius:[.041,.037,.044],travel:.008,brow:.009},
  raven:{corners:[[-.073,.663,.133],[-.008,.663,.133]],radius:[.022,.027,.019],travel:.002,brow:.0025},
  rogue:{corners:[[-.026,.707,-.449],[.029,.707,-.451]],radius:[.023,.019,.032],travel:.0046,brow:.0058},
};

// 根据各角色真实眉峰高度、前后偏移落在毛发和眉毛上。
const ridge:Record<string,string>={
  fox:'.386,.018',rogue:'.352,.018',mage:'.305,.31',
  cat:'.266,.078',boar:'.225,.15',raven:'.127,.01',
};
// 法师的外层眉毛和面部使用同样的眼距与位移参数。
export const mageArch=browMotion(ridge.mage!,anchors.mage!.brow);

// 法师眉头与眉毛同用这段内收形变，避免说话时眉毛滞留原位。
export const mageFrown=`      transformed.y += .004 * (response - .65 * lipShape.y) * region(vec3(-.044,.776,.111),vec3(.044,.016,.038));
      // 眉头向鼻梁靠拢，笑意从胡须两侧的颊肉带起。
      float innerBrow = region(vec3(.001,.778,.109),vec3(.06,.019,.045));
      transformed.x -= position.x * .115 * innerBrow * strain;
      transformed.y -= .005 * innerBrow * strain;
`;

/** 皮肤和毛发共用眉弓衰减，保留两侧独立的提眉幅度。 */
function browMotion(ridge:string,travel:number){
  return `      // 眉头到眉峰的弧线有轻微内收，眼皮和眉弓各自独立。
      vec3 browCenter = socket + span*vec3(.025*sideSign,${ridge});
      float browArch = region(browCenter, span*vec3(.436,.216,.36));
      float inner = region(browCenter-vec3(.19*sideSign*span,0.,0.),span*vec3(.236,.17,.265));
      transformed.y += ${travel} * (lift * browArch - .35*strain*inner);
      transformed.x -= .019 * span * inner * strain * sideSign;
`;
}

/** 以三组左右独立的肌肉量驱动同一块原始皮肤，动画状态不写入加载器缓存。 */
export function createMuscles(species:string){
  const fit=anchors[species];
  const brow=new Vector2(),smile=new Vector2(),cheek=new Vector2();
  const lids=new Vector2();
  const phase=Math.random()*Math.PI*2;
  // 浪人的提眉按短句触发，重音之间先放松，避免逐个音节抽动。
  const rogue=species==='rogue';
  let accentAge=Infinity,pauseAge=Infinity,armed=true,stress=0;
  const fox=species==='fox';
  // 变形中心和位移按绑定空间编入着色器，避免每帧传输整张脸的顶点。
  const shader=fit?`
    if (faceCoord.y > jawCenter.y - jawRadius.y && faceCoord.y < eyeA.y + span*.95) {
      float sideSign = socket.x==eyeA.x ? -1. : 1.;
      vec2 pick = sideSign < 0. ? vec2(1.,0.) : vec2(0.,1.);
      float lift = dot(pick,browLift);
      float pull = dot(pick,lipPull);
      float puff = dot(pick,cheekLift);
      ${browMotion(ridge[species]!,fit.brow)}
      // 在下眼缘之外隆起颊肉，避免挤穿眼球和单片眼镜。
      vec3 pad = socket + span*vec3(.04*sideSign,-.257,.024);
      float malar = region(pad,span*vec3(.355,.224,.42));
      transformed.yz += span * vec2(.025,.018) * malar * puff;
      // 局部抬升嘴角而下颌保持居中，发音时优先保留唇缝。
      vec3 commissure = sideSign<0. ? vec3(${fit.corners[0].join(',')}) : vec3(${fit.corners[1].join(',')});
      float smileMask = region(commissure,vec3(${fit.radius.join(',')}));
      transformed += vec3(.35*sideSign,1.,-.22)*${fit.travel}*smileMask*pull;
    }
  `:'';
  return {
    shader,lids,
    uniforms:{browLift:{value:brow},lipPull:{value:smile},cheekLift:{value:cheek}},
    /** 双眼共享闭合峰值，开眼时左右稍微错拍。发音时抑制嘴角额外位移。 */
    step(dt:number,clock:number,blink:number,squint:number,alert:number,strain:number,ease:number,voice:number,yaw:number,preview:number|null=null){
      // 使用音轨提前量带动眉峰，当前发音只驱动颧肌；音轨中断后平缓卸力。
      let arch=0,settle=0;
      if(rogue&&dt>0){
        accentAge+=dt;
        pauseAge=preview===null||preview<.17?pauseAge+dt:0;
        if(pauseAge>.085)armed=true;
        if(preview!==null&&armed&&preview>.39&&accentAge>.55){
          accentAge=0;armed=false;stress=.68+.32*preview;
        }
        // 音轨消失时撤销未触发的后续动作，让现有阻尼从当前姿势归位。
        if(preview===null){stress=0;armed=true;accentAge=Infinity}
        const rise=MathUtils.smoothstep(accentAge,0,.124);
        const release=MathUtils.smoothstep(accentAge,.18,.56);
        arch=stress*rise*(1-release);
        settle=stress*MathUtils.smoothstep(accentAge,.16,.38)*(1-MathUtils.smoothstep(accentAge,.45,.8));
      }
      const bias=Math.tanh(yaw*2.4);
      const soft=Math.sin(clock*1.37+phase);
      const life=Math.sin(clock*.81+phase)*.5+.5;
      for(let i=0;i<2;i++){
        const side=i?1:-1;
        const lead=(1+side*(fox?-.49:.36))*.67;
        const cue=alert*(.54+.39*side*bias);
        // 右眉先挑起，另一侧只做轻微回应；紧张时降低笑意。
        const raise=cue+lead*(.80*ease+(rogue?.10:.32)*voice)-strain*.6+soft*side*.046
          +arch*(i?.68:.22)*(1-.67*strain);
        const smileAmount=(lead*(ease*.91+cue*.41)+.052*life-.38*strain+settle*(i?.37:.09)*(1-strain))*(1-.75*Math.min(1,voice));
        const lift=.68*ease+.33*cue+.24*voice+.34*strain+settle*(i?.23:.08);
        // 肌肉分别追随目光、语音和情绪，避免嘴角、颧骨及眉峰同时启停。
        brow.setComponent(i,MathUtils.damp(brow.getComponent(i),MathUtils.clamp(raise,-.75,1),i?12:15,dt));
        cheek.setComponent(i,MathUtils.damp(cheek.getComponent(i),Math.min(1,lift),9,dt));
        smile.setComponent(i,MathUtils.damp(smile.getComponent(i),MathUtils.clamp(smileAmount,-.6,1),i?11:9,dt));
        const delayed=blink+side*.105*blink*(1-blink);
        lids.setComponent(i,MathUtils.clamp(Math.max(delayed,squint+.058*cheek.getComponent(i)+.024*life*lead),0,1));
      }
    },
  };
}
