import {mountHumanMouth,rogueUpperLip} from './humanMouth';
import {mountFoxMouth} from './foxMouth';
import {mountBoarMouth} from './boarMouth';
import {mountCatMouth} from './catMouth';
import { makeBlinkTiming } from './blinkTiming';
import { mountMandible } from './ravenMandible';
import { sampleSpeech } from '../audio/voice';
import { createMuscles, mageFrown } from './facialMuscles';
import { createEyeRig, rogueCornea, socketSlopes } from './eyeRig';
import * as THREE from 'three';

type Point = [number, number, number];

interface Features {
  material: string;
  eyes: [Point, Point];
  // 眼裂半宽、半高与两侧外眼角斜率，单位是各 GLB 的绑定空间。
  shape: [number, number, number, number];
  iris: number;
  white: number;
  lid: number;
  period: number;
  speed: number;
  // 下颌中心、受力半径和最大开口幅度均使用绑定空间。
  jaw: [Point, Point, number];
  movement: string;
}

// 取自坐姿 v5 原网格。眼眶随原蒙皮运动，镜片、帽檐和长喙保留原有遮挡。
const features: Record<string, Features> = {
  fox: {
    jaw: [[0,.64,.409],[.09,.055,.095],.011],
    material: 'Fox fur, eyes and muzzle', eyes: [[-.072,.7765,.321],[.0666,.7666,.33]],
    shape: [.025,.0072,.33,.30], iris: 0xbe7423, white: 0xbca993, lid: 0x9d593e, period: 4.1, speed: 24,
    movement: `
      float ear = smoothstep(.855,.984,position.y) * smoothstep(.05,.11,abs(position.x));
      transformed.x += sign(position.x) * .018 * ear * twitch;
      // 紧张时耳尖向后收，得意时抬起靠镜片一侧的嘴角。
      transformed.z -= ear * (.024 * twitch + .044 * strain);
      transformed.x -= sign(position.x) * .021 * ear * strain;`,
  },
  cat: {
    jaw: [[0,.47,.347],[.1,.065,.081],.013],
    material: 'cat-reference-surface', eyes: [[-.147,.632,.314],[.1305,.632,.313]],
    shape: [.073,.052,.075,.075], iris: 0xc28b39, white: 0x705536, lid: 0x977152, period: 3.05, speed: 35,
    movement: `
      float ear = smoothstep(.755,.995,position.y) * smoothstep(.09,.22,abs(position.x));
      transformed.x += sign(position.x) * .033 * ear * twitch;
      // 原眼眶是低面数烘焙壳，以实际球面为准向内收口，避免碎三角盖住角膜。
      bool outerEye=position.x>-.00825;
      vec3 orbit=position-(outerEye?eyeB:eyeA);
      vec2 lidPoint=orbit.xy/.073;
      float dome=.073*(dot(lidPoint,outerEye?vec2(-.12,-.12):vec2(.09,-.10))-.225*dot(lidPoint,lidPoint)+.018);
      lidPoint.y=(lidPoint.y-lidPoint.x*(outerEye?eyeShape.w:-eyeShape.z))*(eyeShape.x/eyeShape.y);
      float eyeMask=(1.-smoothstep(.89,1.10,length(lidPoint)))*(1.-smoothstep(.023,.043,abs(orbit.z)));
      transformed.z-=max(0.,orbit.z-dome)*eyeMask;
      // 压耳与竖耳沿耳根渐变，兜帽和脸颊不随耳尖整体移动。
      transformed.y += ear * (.024 * easeFace - .046 * strain - .018 * abs(twitch));
      transformed.z -= .066 * ear * strain;
      transformed.x += sign(position.x) * ear * (.043 * strain - .024 * easeFace);`,
  },
  boar: {
    jaw: [[0,.673,.222],[.142,.08,.135],.013],
    material: 'boar-reference-surface', eyes: [[-.0805,.87967,.0885],[.08983,.875,.075]],
    shape: [.020,.0082,.19,.12], iris: 0xad6d39, white: 0x966e51, lid: 0x70402e, period: 4.9, speed: 18,
    movement: `
      // 鼻盘在鼻梁前逐渐收窄，保持口缝和两侧獠牙的绑定位置。
      float pad = smoothstep(.176,.259,position.z) * smoothstep(.696,.748,position.y)
                * (1.-smoothstep(.815,.88,position.y)) * (1.-smoothstep(.095,.138,abs(position.x)));
      transformed.x -= .115 * position.x * pad;
      transformed.y -= .09 * (position.y-.762) * pad;
      transformed.x += sign(position.x) * .006 * (response + lipShape.y) * region(vec3(0,.77,.27),vec3(.1,.069,.07));
      transformed.y -= .009 * response * region(vec3(0,.921,.087),vec3(.15,.048,.08));
      // 两片鼻翼分开扩张，鼻梁与獠牙保持稳定。
      float wing = region(vec3(.041,.771,.276),vec3(.046,.043,.054))
                 + region(vec3(-.048,.773,.276),vec3(.046,.043,.054));
      float snort = expression.z + .21*lipShape.y;
      transformed.x += sign(position.x) * .010 * snort * wing;
      transformed.y += .005 * snort * wing;
      transformed.z += .004 * snort * wing;`,
  },
  raven: {
    jaw: [[-.039,.609,.285],[.043,.044,.093],.006],
    material: 'Material_0', eyes: [[-.07967,.716,.1595],[-.00208,.7119,.154]],
    shape: [.0122,.0048,.31,.28], iris: 0xc4ae73, white: 0x625747, lid: 0x231c1b, period: 5.1, speed: 20,
    movement: 'transformed.y -= .003 * response * region(vec3(-.041,.724,.151),vec3(.082,.016,.028));',
  },
  mage: {
    jaw: [[.002,.661,.119],[.048,.04,.059],.006],
    material: 'mage-reference-detail', eyes: [[-.0371,.7565,.0983],[.028,.7565,.107]],
    shape: [.0113,.0037,.04,.075], iris: 0xbb8240, white: 0xb79a74, lid: 0x995f40, period: 5.7, speed: 15,
    movement: `
      ${mageFrown}
      // 胡须下面保留唇珠和下唇的体积，口缝向里收，嘴角继续固定在原来的笑弧上。
      float upperRoll=1.-smoothstep(.0008,.0046,abs(lipV-.0034));
      float lowerRoll=1.-smoothstep(.0007,.0058,abs(lipV+.0046));
      float cleft=1.-smoothstep(0.,.0029,abs(lipV));
      transformed.z+=lipSpan*(.0013*upperRoll+.002*lowerRoll-.0015*cleft);
      transformed.y-=.19*aperture*lowerRoll;
      // 法师眉骨陡峭，沿眼眶各自的斜面收进角膜下方的皮肤，保留鼻梁和眼尾。
      vec3 orbit = position - socket;
      vec2 slope = socket.x==eyeA.x ? socketSlope.xy : socketSlope.zw;
      float shell = orbit.z-dot(slope,orbit.xy);
      float rim = length(orbit.xy/eyeShape.xy);
      float recess = (1.-smoothstep(.64,1.45,rim))*(1.-smoothstep(.006,.014,abs(shell)));
      transformed.z -= recess*clamp(shell+.0025,0.,.005);
      float cheek = region(vec3(.037,.686,.119),vec3(.034,.035,.055))
                  + region(vec3(-.034,.686,.119),vec3(.034,.035,.055));
      transformed.y += .005 * cheek * easeFace * lipRest;`,
  },
  rogue: {
    jaw: [[.002,.686,-.441],[.06,.041,.057],.008],
    material: 'rogue-reference-detail', eyes: [[-.0451,.78658,-.46487],[.05193,.79068,-.46126]],
    // 对齐原画泪点与外眼角高度差，眼窝退让和角膜共用左右坡度。
    shape: [.0255,.0141,.211,.222], iris: 0x785129, white: 0xb2978b, lid: 0xae6038, period: 3.65, speed: 29,
    movement: `
      // 原皮肤在虹膜中心向前突出，按同一眼眶的坡度和弧面为角膜让出空间。
      bool rightEye = position.x > 0.;
      vec3 localEye = position - (rightEye ? eyeB : eyeA);
      vec2 uvEye = localEye.xy / eyeShape.x;
      float socketZ = dot(uvEye, rightEye ? socketSlope.zw : socketSlope.xy);
      // 按角膜椭球的实际弓高退让眼窝，保持眼角与活动睑缘贴合。
      float eyeRadius=${rogueCornea.radius};
      float sag=dot(uvEye,uvEye)/(eyeRadius+sqrt(max(0.,eyeRadius*eyeRadius-dot(uvEye,uvEye))));
      float cap=eyeShape.x*(socketZ-${rogueCornea.depth}*sag-.052);
      uvEye.y = (uvEye.y - uvEye.x * (rightEye ? eyeShape.w : -eyeShape.z)) * (eyeShape.x/eyeShape.y);
      float shape = (1. - smoothstep(.80,1.48,length(uvEye))) * (1. - smoothstep(.015,.026,abs(localEye.z)));
      transformed.z -= max(.0,localEye.z-cap) * shape;
      transformed+=rogueSculpt(position);
      // 静息嘴角向外上方轻提，发音时还原原有唇缝与牙弓配合。
      float smileSide=sign(position.x-.0034);
      // 发音时保留嘴角的肌肉张力，避免音节之间笑容反复塌下。
      float smileCorner=region(vec3(.0034+.030*smileSide,.705,-.443),vec3(.032,.021,.033))*mix(.39,1.,lipRest);
      // 以鼻下中线为轴延展唇角，固定门齿前的中央区域。开口时保留牙弓两侧的遮挡。
      float lipSide=position.x-.0034;
      float cornerBand=region(vec3(.0034+.029*sign(lipSide),.7046,-.451),vec3(.031,.024,.043));
      // 闭嘴时控制口角横向伸展，发音时回到牙弓配合的基准。
      float closedLip=lipRest*(1.-smoothstep(.001,.003,articulation.x));
      // 按瞳距还原闭唇宽度，左侧口角多展开少许，唇珠留在鼻轴上。
      float closedCornerWidth=mix(.004,.007,smoothstep(-.014,.014,lipSide));
      transformed.x+=mix(.0055,closedCornerWidth,closedLip)*smoothstep(.016,.030,abs(lipSide))*sign(lipSide)*cornerBand;
      // 静息时收平中段唇缝，笑意集中在两个口角，发音时恢复牙弓基准。
      float tipLift=smoothstep(.015,.035,abs(lipSide));
      float cornerRise=mix(.0049,.0058,closedLip);
      transformed.xy+=vec2(.001*smileSide,cornerRise)*smileCorner*tipLift;
      // 原画在眼距对齐后唇线稍低，静息时下移唇部中心，张嘴时与牙弓回到同一基准。
      float restingLipCenter=region(vec3(.0034,.703,-.44),vec3(.041,.025,.041));
      transformed.y-=.0003*closedLip*restingLipCenter;
      // 下唇中央向唇缝收拢，保留两侧弧度，开口时解除静息修形。
      transformed.y+=.0010*closedLip*restingLipCenter*(1.-smoothstep(.694,.704,position.y));
      // 按原画对齐静息唇缝的倾斜，靠近嘴角逐渐校正，中央唇珠保持在鼻下。
      float restLipSlope=clamp(lipSide/.032,-1.,1.);
      float restLipWidth=1.-smoothstep(.032,.043,abs(lipSide));
      float restLipHeight=1.-smoothstep(.011,.023,abs(position.y-.7046));
      float restLipDepth=1.-smoothstep(.014,.030,abs(position.z+.441));
      transformed.y+=.0010*closedLip*restLipSlope*restLipWidth*restLipHeight*restLipDepth;
      // 只整体平移合唇时的中心，让唇珠靠近鼻轴，两侧保持同一高度基准。
      transformed.x+=.0024*closedLip*restingLipCenter;
      // 笑肌从口角向颧骨传递牵引，张口时面颊随下颌轻微内收。
      float cornerLift = position.x < .0034 ? lipPull.x : lipPull.y;
      // 静息合唇时两侧沿同一肌肉张力收拢，真正在说话时保留各自的表情幅度。
      cornerLift=mix(cornerLift,.5*(lipPull.x+lipPull.y),closedLip);
      float cheekBand = region(vec3(.0034+sign(position.x-.0034)*.042,.726,-.454),vec3(.024,.032,.035));
      transformed.y += .0038 * cornerLift * cheekBand;
      transformed.z += .0026 * cornerLift * cheekBand;
      // 口轮匝肌收圆时口角内收，颊部由平滑过的发音幅度牵动，避免随每个音节急跳。
      float buccal=region(vec3(.0034+sign(lipSide)*.048,.707,-.466),vec3(.035,.041,.047));
      float purse=max(0.,lipShape.x);
      float spreadMouth=max(0.,-lipShape.x);
      transformed.y-=.0024*lipShape.y*buccal;
      transformed.x+=sign(lipSide)*(.009*spreadMouth-.012*purse)*buccal;
      transformed.z+=(.007*purse-.0021*lipShape.y)*buccal;
      float lips = region(vec3(.002,.705,-.438),vec3(.047,.026,.036));
      transformed.y -= .27 * (position.y - .705) * lips * response;
      // 抿嘴只收紧唇缝两侧，发音时让位给实时口型。
      transformed.y -= .34 * (position.y - .705) * lips * strain * lipRest;
      transformed.z -= .0022 * lips * strain * lipRest;`,
  },
};

// 只有身体与面部分材质的角色需要单独处理外套。其余服装和面部共用底色图。
const coats: Record<string, string> = {
  fox: 'Baked', rogue: 'rogue-reference-surface', mage: 'mage-reference-surface',
};

// 位移和受光共用同一套静态脸型参数，避免鼻翼展开后仍沿旧曲面反光。
const rogueShapeShader=`
  float sculptRegion(vec3 p,vec3 center,vec3 radius){
    vec3 d=(p-center)/radius;
    return 1.-smoothstep(.04,1.,dot(d,d));
  }
  vec3 rogueSculpt(vec3 position){
      vec3 transformed=vec3(0.);
      // 按坐姿原画的眼距归一化下颌宽度，颧弓向外展开，颏部在嘴角以下逐渐收尖。
      float jawX=position.x-.002;
      float jawFront=smoothstep(-.552,-.494,position.z)*(1.-smoothstep(.076,.108,abs(jawX)));
      float jawSide=smoothstep(.027,.059,abs(jawX))*(1.-smoothstep(.705,.779,position.y));
      float chinPad=sculptRegion(position,vec3(.002,.654,-.463),vec3(.049,.043,.074));
      float jawArc=smoothstep(.642,.733,position.y);
      float malarSide=smoothstep(.032,.064,abs(jawX))*smoothstep(.719,.753,position.y)*(1.-smoothstep(.756,.787,position.y));
      // 由颧弓过渡到较窄的下颌角，保留贴近耳根的蒙皮区域。
      transformed.x+=sign(jawX)*jawFront*(-.0014*jawSide*jawArc+.0061*malarSide);
      // 颏部至下颌角保持连续弧线，避免把靠近耳侧的轮廓横向拉成方角。
      // 面颊从颧弓下缘饱满地过渡到下颌，侧面向前隆起，避开耳垂和口角。
      float cheekRound=sculptRegion(position,vec3(.002+sign(jawX)*.060,.740,-.483),vec3(.052,.072,.079));
      float lowerArc=smoothstep(.638,.689,position.y)*(1.-smoothstep(.694,.753,position.y));
      float jawRound=lowerArc*smoothstep(.019,.055,abs(jawX))*jawFront;
      // 下颌角向两侧展开，填平颧弓下方的凹陷，避开嘴唇中部。
      transformed.x+=sign(jawX)*(.0017*cheekRound+.0023*jawRound);
      transformed.z+=.0056*cheekRound+.0006*jawRound+.0028*malarSide*jawFront;
      // 颊肉集中在口角外侧，轻微向外和向前展开，唇部和下巴边界保持原有圆度。
      float lowerCheek=sculptRegion(position,vec3(.002+sign(jawX)*.061,.714,-.486),vec3(.037,.049,.066));
      transformed.x+=sign(jawX)*.0037*lowerCheek;
      transformed.z+=.0050*lowerCheek;
      transformed.y-=.0027*jawFront*jawSide*(1.-smoothstep(.035,.067,abs(jawX)));
      // 下唇以下把颏底拉成圆弧，下颌向耳前渐收，侧面保留唇颏沟。
      float chinBase=smoothstep(.610,.647,position.y)*(1.-smoothstep(.663,.697,position.y))
        *(1.-smoothstep(.028,.080,abs(jawX)))*jawFront;
      // 沿整个下颌连续调整高度，避免局部拉动颌角产生凹口。
      float chinSlope=smoothstep(.009,.071,abs(jawX));
      float jawCurve=smoothstep(.602,.648,position.y)*(1.-smoothstep(.676,.721,position.y))*jawFront;
      transformed.y+=(.0016+.003*chinSlope)*jawCurve;
      // 沿颏底中央延长下巴，向两侧平滑归零，避免形成尖角。
      transformed.y-=.0008*chinBase*(1.-smoothstep(.006,.035,abs(jawX)));
      transformed.x+=.103*jawX*chinBase;
      // 收住颏尖前端，让下唇下方的凹面平滑过渡到颏底。
      float chinCurve=smoothstep(.643,.674,position.y);
      transformed.z+=(.003*chinCurve-.0045*(1.-chinCurve))*chinPad;
      // 眉头靠近眼窝，保留外侧眉峰，眼睑边缘不参与眉骨位移。
      // 眉间保留鼻根原有坡度，眉骨位移向眼窝和前额分散，避免压成一条横棱。
      float bridge=1.-smoothstep(.001,.020,abs(position.x-.0034));
      float browBand=smoothstep(.793-.013*bridge,.835,position.y)*(1.-smoothstep(.839,.868,position.y))
        *(1.-.40*bridge)
        *smoothstep(.108,.148,position.z+.620)*(1.-smoothstep(.056,.083,abs(position.x)));
      // 眉头从鼻梁向下内收，眉峰在外眼角内侧抬起，尾端向太阳穴折回。
      float browDistance=abs(position.x-.0034);
      // 眉峰从眉弓中段向眼尾延伸，内侧略低，外端向太阳穴收尖。
      float browPeak=smoothstep(.023,.066,browDistance)*(1.-smoothstep(.066,.085,browDistance));
      transformed.x+=sign(position.x-.0034)*.006*browPeak*browBand;
      // 眉头内侧的旧纹理向上折起，沿额骨压低内缘，避开鼻根与睑缘。
      float browStart=sculptRegion(position,vec3(.016,.831,-.441),vec3(.020,.027,.032));
      // 眉头的尖角向眉体内侧卷收，位移沿眉弓连续衰减。
      float innerTuft=browStart*(1.-smoothstep(.010,.026,browDistance));
      transformed.y-=.0012*browStart+.0012*innerTuft;
      transformed.x+=.15*(position.y-.826)*innerTuft;
      transformed.x+=.0027*browStart;
      // 眉头下缘沿眉弓过渡，压低向上翘起的眉尖，眉尾保持原有厚度。
      transformed.y+=.045*(position.y-.828)*browBand*(1.-smoothstep(.024,.044,browDistance));
      float browRoot=1.-smoothstep(.024,.055,browDistance);
      // 略抬眉头，使原画的自信目光保留柔和眉峰。
      transformed.y-=(.0108+.0032*browRoot-.0004*browPeak)*browBand;
      // 鼻翼向两边展开，鼻尖微微下移，鼻根和上唇维持原位。
      float ala=sculptRegion(position,vec3(.002,.744,-.428),vec3(.025,.016,.030));
      // 按眼距恢复鼻翼宽度，保留鼻孔内壁与鼻梁中轴。
      transformed.x+=.29*(position.x-.002)*ala;
      transformed.y+=.0015*ala;
      transformed.z-=.002*ala;
      // 鼻尖圆顶从鼻背过渡到鼻小柱，两侧鼻翼只在外缘抬起，避免整片向前突出。
      // 圆顶从中心连续衰减至两翼，避免平顶与陡边相接形成横向折痕。
      vec3 dome=(position-vec3(.001,.747,-.417))/vec3(.015,.014,.027);
      float tip=exp(-dot(dome,dome));
      float wing=sculptRegion(position,vec3(.001+sign(position.x-.001)*.014,.741,-.431),vec3(.009,.009,.014));
      // 保留鼻尖中央的圆弧，在较宽范围内收住鼻翼根部的突变。
      // 鼻翼外缘略向前，鼻尖与鼻翼之间留出鼻翼沟。
      // 鼻背下段整体回收，鼻尖保留小圆顶，过渡区延伸到两侧鼻翼根部。
      vec3 lowerBridge=(position-vec3(.001,.753,-.420))/vec3(.023,.024,.043);
      transformed.z+=.0024*tip+.0012*wing-.0058*exp(-dot(lowerBridge,lowerBridge));
      transformed.y-=.0019*tip;
      // 从两眼中点向鼻尖渐进校正鼻轴，鼻翼随鼻头下移，人中和眼窝边缘固定。
      float dorsum=sculptRegion(position,vec3(.001,.763,-.435),vec3(.020,.052,.052));
      float axisWeight=dorsum+ala*(1.-dorsum);
      // 双眼对齐后，鼻尖应落在原画鼻轴上；向鼻根平缓归零。
      transformed.x+=.0017*axisWeight+.0026*ala;
      transformed.y+=.0015*axisWeight-.0004*dorsum;
      // 鼻背上半部保留原画的连续坡度，靠近鼻尖之前逐渐卸去前凸。
      float bridgeRise=smoothstep(.749,.788,position.y);
      transformed.z+=mix(-.0015,.0014,bridgeRise)*dorsum;
      // 人中向下延伸，牙弓与唇线同步下移，鼻翼和颏尖不动。
      float mouthBase=smoothstep(.655,.691,position.y)*(1.-smoothstep(.714,.734,position.y))
        *(1.-smoothstep(.03,.063,abs(position.x-.0034)))*smoothstep(-.49,-.464,position.z);
      // 还原原画较短的鼻唇间距，牙弓同步在 mountHumanMouth 上移六毫米。
      transformed.y-=.0022*mouthBase;
      // 上唇两侧唇峰与下唇中央分别隆起，唇缝和牙弓位置保持一致。
      float lipX=position.x-.0034;
      float lipY=position.y-.7046;
      float lipBody=(1.-smoothstep(.015,.032,abs(lipX)))*smoothstep(-.469,-.449,position.z);
      // 唇珠到两翼保持连续弧面，隆起在唇缝处渐隐以保留开口空间。
      float upperPad=exp(-pow(abs(abs(lipX)-.0074)/.012,2.)-pow(abs(lipY-.007)/.0055,2.))
        *smoothstep(-.001,.004,lipY);
      // 下唇宽度沿唇珠向两侧缓慢收束，中心避开牙弓所需的唇缝。
      float lowerPad=exp(-pow(abs(lipX)/.021,2.)-pow(abs(lipY+.008)/.0068,2.))
        *(1.-smoothstep(-.005,-.001,lipY));
      // 嘴角连同附近面颊向内收，中央开口保留原牙弓间隙。
      float commissure=sculptRegion(vec3(abs(lipX),lipY,position.z),vec3(.038,.006,-.461),vec3(.021,.021,.042));
      transformed.x-=sign(lipX)*.0023*commissure;
      transformed.y+=.0001*lipBody*upperPad;
      // 唇颏沟在下唇后方形成浅弧，向下巴和嘴角平滑衰减，避免下唇投出硬折痕。
      vec3 grooveOffset=(position-vec3(.0034,.683,-.451))/vec3(.028,.014,.042);
      float groovePad=exp(-dot(grooveOffset,grooveOffset))*(1.-smoothstep(.689,.700,position.y));
      transformed.z+=lipBody*(.0024*upperPad+.0038*lowerPad)+.0036*groovePad;
      return transformed;
  }
`;

const vertexHeader = `
  varying vec3 restFace;
  uniform vec4 faceBeat;
  uniform vec2 lipShape;
  uniform vec2 browLift, lipPull, cheekLift;
  uniform vec4 eyeShape, socketSlope;
  uniform float standShift;
  vec3 faceCoord;
  uniform vec3 jawCenter, jawRadius, articulation;
  uniform vec3 expression;
  uniform vec3 eyeA, eyeB;
  uniform float swallow;
  // 绑定空间里的椭球衰减在接缝两侧连续，避免牵动远侧头发。
  float region(vec3 center, vec3 radius) {
    vec3 delta = (faceCoord - center) / radius;
    return 1.0 - smoothstep(.04, 1.0, dot(delta, delta));
  }
`;

const fragmentHeader = `
  varying vec3 restFace;
  uniform vec3 eyeA, eyeB, irisTint, scleraTint, lidTint;
  uniform float lensPass;
  uniform vec2 eyeClosure;
  uniform vec4 eyeShape, faceBeat;
  uniform vec2 irisOffset;
  uniform vec3 articulation;
  uniform float lidCoverage, fittedEye, lowerLid;
`;

// 按模型口线采样点构造上下唇间距，两个嘴角固定。绑定空间使侧脸也随骨骼变形。
function lipContour(species: string, point: string) {
  const cat = species === 'cat';
  if (species==='mage'||species==='boar') return `
    vec3 mouthLocal = ${point} - ${species==='mage'?'vec3(-.003,.6818,.113)':'vec3(.004,.7056,.245)'};
    float lipU = clamp(mouthLocal.x / ${species==='mage'?'.023':'.061'}, -1., 1.);
    float lipV = mouthLocal.y - ${species==='mage'?'(.002*lipU*lipU+.0018*lipU)':'(.006*lipU*lipU)'};
    float lipSpan = (1.-lipU*lipU)*(1.-smoothstep(.019,.035,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `;
  if (species==='fox') return `
    vec3 mouthLocal = ${point} - vec3(.001,.6428,.424);
    float lipU = clamp(mouthLocal.x / .023, -1., 1.);
    float lipV = mouthLocal.y - (.0014*lipU*lipU-.0021*sin(3.14*lipU));
    float lipSpan = (1.-lipU*lipU)*(1.-smoothstep(.019,.032,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `;
  if (!cat && species !== 'rogue') return '';
  return `
    vec3 mouthLocal = ${point} - ${cat ? 'vec3(-.006,.508,.359)' : 'vec3(.0034,.7046,-.438)'};
    float lipU = clamp(mouthLocal.x / ${cat ? '.045' : '.027'}, -1., 1.);
    float lipV = mouthLocal.y - ${cat ? '(-.020 * (sqrt(lipU*lipU+.012)-.062))' : '(.0028 * lipU * lipU)'};
    float lipSpan = (1. - lipU * lipU) * (1. - smoothstep(.018,.032,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `;
}

// 在原眼眶表面重建虹膜、上眼皮和角膜高光。眼皮先盖住虹膜，高光同样受遮挡。
const eyeSurface = `
  bool isRight = restFace.x > (eyeA.x + eyeB.x) * .5;
  float lidBeat = isRight ? eyeClosure.y : eyeClosure.x;
  vec3 eyeDelta = restFace - (isRight ? eyeB : eyeA);
  vec2 eyeUV = eyeDelta.xy / eyeShape.xy;
  eyeUV.y -= eyeDelta.x * (isRight ? eyeShape.w : -eyeShape.z) / eyeShape.y;
  float depthMask = 1.0 - smoothstep(.88, 1.34, abs(eyeDelta.z) / eyeShape.x);
  // 狐狸内侧镜框比眼睑向前突出，闭眼时按绑定深度保留金属边，避免眼皮染到镜框上。
  if (lowerLid > 0. && isRight) {
    float innerFrame = (1.-smoothstep(.041,.048,restFace.x))*smoothstep(.338,.344,restFace.z);
    depthMask *= 1.-innerFrame;
  }
  // 狐狸镜片下缘的原画眼白偏低，合眼时连同下眼缘一起遮住。
  float reach = lowerLid * smoothstep(.14, .94, lidBeat) * (isRight ? 1. : .32);
  vec2 lidUV = vec2(eyeUV.x, eyeUV.y < 0. ? eyeUV.y / (1. + reach) : eyeUV.y);
  float rim = dot(lidUV, lidUV);
  float litFace = max(0.0, 1.0 - length(eyeDelta / (eyeShape.x * vec3(3.6,4.0,2.7))));
  vec3 eyeLight = diffuseColor.rgb * litFace * .135;
  float gloss = 0.0;
  float covered = 0.0;
  vec3 closedTint = vec3(0.0);
  if (rim < 2.1 && depthMask > .0) {
    float arch = sqrt(max(0., 1.0 - eyeUV.x * eyeUV.x));
    float upper = arch * (1. - 1.20 * lidBeat);
    float lower = arch * (-1. + .80 * lidBeat);
    float openEye = smoothstep(-.095, .11, min(upper-eyeUV.y, eyeUV.y-lower)) * (1.0 - smoothstep(.89, .996, lidBeat));
    vec2 irisUV = (eyeUV - irisOffset) * vec2(1., eyeShape.y / eyeShape.x);
    irisUV.y += irisUV.x * (isRight ? eyeShape.w : -eyeShape.z);
    float radius = length(irisUV);
    float iris = 1. - smoothstep(.61,.73,radius);
    vec3 pigment = irisTint * mix(.93,.24,smoothstep(.37,.68,radius));
    pigment *= 1. - .95 * (1. - smoothstep(.32,.39,radius));
    vec3 cornea = mix(mix(scleraTint,pigment,iris), lidTint * .25, fittedEye) * (.84 - .57 * smoothstep(-.52,.61,eyeUV.y));
    float highlight = 1. - smoothstep(.027,.096,length(irisUV - vec2(-.135,.08)));
    // 闭眼时眼皮要覆盖原画眼白边界，尤其是斜侧可见的外眼角。
    float lidReach = lidBeat * lidCoverage;
    float edge = 1. - smoothstep(.64 + .46 * lidReach,1.30 + .73 * lidReach,rim);
    // 立体眼睑自带睫毛，底层只为没有眼球组件的角色绘制闭合线。
    float lash = (1. - fittedEye) * (1. - smoothstep(.04,.23,abs(eyeUV.y-upper)));
    vec3 lid = lidTint * (.54 + .21 * eyeUV.y) * (1. - .8 * lash);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(lid,cornea,openEye), depthMask * edge);
    // 合眼时，抑制原眼白及原角膜高光透过眼皮的亮斑。
    covered = (1. - openEye) * edge * depthMask;
    closedTint = lid;
    gloss = openEye * depthMask * edge * (1. - fittedEye);
    eyeLight *= 1.0 - covered;
    eyeLight += gloss * (cornea * faceBeat.w + vec3(1.,.9,.73) * highlight * .68);
  }
`;

/** 一次表情的起势、停留与回落共用连续曲线，按对局秒数采样。 */
function pulse(time: number, start: number, peak: number, hold: number, end: number) {
  return THREE.MathUtils.smoothstep(time, start, peak) * (1 - THREE.MathUtils.smoothstep(time, hold, end));
}

/** 只替换当前实例的面部材质，避免另一座位或选角预览共享表情。 */
export function makeFaceMotion(model: THREE.Object3D, species: string, seated=true) {
  // 浪人预览的整头比坐姿在 Z 轴前移 .620。只归一化计算空间，禁止改动源网格。
  const roguePreview=species==='rogue'&&!seated;
  const shift=roguePreview?.620:0;
  const muscles=createMuscles(species);
  const profile = features[species];
  const lipShape = new THREE.Vector2();
  const articulation = new THREE.Vector3();
  const offset = new THREE.Vector2();
  // 独立于语音振幅，分别表示紧张、自信与鼻翼呼吸。
  const expression = new THREE.Vector3();
  const swallow = {value:0};
  const beat = new THREE.Vector4(0, 0, 0, species === 'raven' ? .66 : species === 'mage' ? .58 : species === 'boar' ? .42 : .23);
  const materials: { mesh: THREE.Mesh; original: THREE.MeshStandardMaterial; local: THREE.MeshStandardMaterial }[] = [];
  let surface: THREE.SkinnedMesh | undefined;
  model.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!profile || !mesh.isMesh || Array.isArray(mesh.material)) return;
    const isCoat = !roguePreview && mesh.material.name === coats[species];
    if (!isCoat && mesh.material.name !== (roguePreview ? coats.rogue : profile.material)) return;
    const original = mesh.material as THREE.MeshStandardMaterial;
    const local = original.clone();
    // 布料降低塑胶高光，适度恢复原法线图的绒毛、胡须及衣料起伏。
    if (local.normalMap) local.normalScale.multiplyScalar(1.14);
    materials.push({ mesh, original, local });
    mesh.material = local;
    // 以各角色下颌高度为基准，衣褶随原骨骼一起变形，肩头以下平滑过渡回袖子。
    const cloth = isCoat || !coats[species];
    const folds = cloth ? `
      vec2 seam = vec2(abs(position.x),position.y-${profile.jaw[0][1].toFixed(4)});
      float shoulder = (1.-smoothstep(.03,.17,abs(seam.y+.135))) *
        smoothstep(.075,.155,seam.x)*(1.-smoothstep(.225,.36,seam.x));
      float crease = sin(98.*(seam.y+.41*seam.x)+1.8*tailoring.x);
      transformed += normal*(shoulder*crease*(.0012+.001*tailoring.x));
      transformed.y += shoulder*.004*tailoring.x;
    ` : '';
    if (isCoat) {
      local.roughness = Math.max(local.roughness, .74);
      local.customProgramCacheKey=()=> 'table-coat-'+species;
      local.onBeforeCompile=shader=>{
        shader.uniforms.tailoring={value:expression};
        shader.vertexShader='uniform vec3 tailoring;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+folds);
      };
      return;
    }
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) surface = mesh as THREE.SkinnedMesh;
    local.customProgramCacheKey = () => 'performing-face-v17-' + (mouth ? 'oral-' : '') + species + (seated ? '-seat' : '-stand');
    // 在蒙皮前记录原表面坐标，灯光和虹膜材质沿用 Three 的色彩与雾效管线。
    local.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        ...muscles.uniforms, eyeClosure:{value:muscles.lids}, standShift:{value:shift},
        jawCenter: { value: new THREE.Vector3(...profile.jaw[0]) },
        jawRadius: { value: new THREE.Vector3(...profile.jaw[1]) },
        swallow, articulation: { value: articulation }, lipShape: { value: lipShape }, expression: { value: expression },
        fittedEye: { value: eyes ? 1 : 0 }, lensPass: polish,
        eyeA: { value: new THREE.Vector3(...profile.eyes[0]) }, eyeB: { value: new THREE.Vector3(...profile.eyes[1]) },
        socketSlope: { value: socketSlopes(species) },
        eyeShape: { value: new THREE.Vector4(...profile.shape) }, irisTint: { value: new THREE.Color(profile.iris) },
        scleraTint: { value: new THREE.Color(profile.white) }, lidTint: { value: new THREE.Color(profile.lid) },
        // 猫眼比例大，保留周围原毛色，只有人类和狭长眼裂需压住眼角的烘焙亮部。
        lowerLid: { value: species === 'fox' ? .94 : 0 },
        // 浪人的立体睑缘已遮住眼白，缩小底色范围，保留眉骨和眼窝的原生明暗。
        lidCoverage: { value: species === 'cat' ? .19 : species === 'rogue' ? .32 : 1 },
        faceBeat: { value: beat }, irisOffset: { value: offset },
      });
      shader.uniforms.tailoring={value:expression};
      const separateLips=species!=='raven' && species!=='cat';
      // 以实际唇缝为铰接上限。上唇轻抬，下唇随颌骨打开，鼻尖不能跟着落下。
      const hinge=species==='rogue' ? `
        // 以耳前颌关节为支点，颏尖沿弧线后收，靠近关节的下颌角只轻微下移。
        float mandible=1.-smoothstep(-.012,.007,lipV);
        float facePlane=smoothstep(-.564,-.497,position.z)*(1.-smoothstep(.073,.094,abs(position.x-.002)));
        float jawMask=mandible*facePlane*smoothstep(.599,.646,position.y);
        vec2 lever=position.yz-vec2(.715,-.563);
        float turnAngle=articulation.x/.125;
        vec2 rotated=mat2(cos(turnAngle),sin(turnAngle),-sin(turnAngle),cos(turnAngle))*lever;
        transformed.yz+=(rotated-lever)*jawMask;
        jaw=0.;
      ` : species==='cat' ? `
        // 猫的鼻下唇沟较长，张口时须垫托住上唇，下颌从两侧向中心逐渐打开。
        float chin=1.-smoothstep(-.014,.009,lipV);
        jaw*=chin*(.84+.34*lipSpan);
      ` : separateLips ? `
        float lowerHalf=1.-smoothstep(-.006,.006,lipV);
        float underLip=1.-smoothstep(.004,.026,lipV);
        jaw *= underLip * (.18+.78*lowerHalf);
      ` : '';
      const deformation=folds+'\nrestFace = position;\nfloat response = faceBeat.y;\n' +
        // 软组织按距离衰减，下巴略向后收，保持牙齿与上唇位置稳定。
        lipContour(species, 'position') +
        'float jaw = articulation.x * region(jawCenter, jawRadius);\n' + hinge +
        'transformed.yz -= vec2(jaw, jaw * .24);\n' +
        // 频带变化只牵动口周。喙的宽度固定，避免出现橡胶般的伸缩。
        'float muzzle = region(jawCenter + vec3(0., .41 * jawRadius.y, 0.), jawRadius * vec3(1., .69, .88));\n' +
        'transformed.x -= (position.x - jawCenter.x) * muzzle * lipShape.x;\n' +
        'transformed.z += jawRadius.z * muzzle * lipShape.x * .39;\n' +
        (species === 'cat' || separateLips ? `
          float fold = 1. - smoothstep(.002, ${species === 'cat' ? '.023' : '.012'}, abs(lipV));
          transformed.y += aperture * fold * ${separateLips?'(.22*smoothstep(-.003,.003,lipV)-.065)':'(.30*smoothstep(-.006,.006,lipV)-.12)'};
          transformed.z -= aperture * fold * .26;
        ` : '') +
        `
          float twitch = position.x < 0. ? articulation.y : articulation.z;
          float strain = expression.x;
          float easeFace = expression.y;
          float lipRest = 1. - smoothstep(.04,.82,lipShape.y);
          // 喉结先上提再退回，控制在原下颌下方；不改变张嘴幅度和喙的长度。
          float throat = region(jawCenter - jawRadius * vec3(0.,.87,.48),jawRadius * vec3(.78,.79,1.18));
          transformed.y += jawRadius.y * .086 * swallow * throat * lipRest;
          transformed.z += jawRadius.z * .032 * swallow * throat * lipRest;
          // 取眼眶而非模型原点作左右分界，兼容鸦先生偏轴的长喙。
          vec3 socket = position.x < .5*(eyeA.x+eyeB.x) ? eyeA : eyeB;
          float span = max(.025,eyeB.x-eyeA.x);
          float arch = region(socket+vec3(0.,span*.31,0.),span*vec3(.38,.19,.42));
          ${muscles.shader || 'transformed.y += span * arch * (.027*easeFace*(socket.x==eyeA.x?1.:.33)-.021*strain);'}
        ` + profile.movement;
      // 源位置仅在表达式中映射一次，位移仍由原始骨架和蒙皮计算。
      shader.vertexShader = 'uniform vec3 tailoring;\n'+vertexHeader + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfaceCoord=position-vec3(0.,0.,standShift);\n'+deformation.replace(/\bposition\b/g,'faceCoord'));
      if(species==='rogue'){
        // 在皮肤局部用位移场的三个偏导构造余子式矩阵，将原法线变换至新曲面。
        shader.vertexShader=rogueShapeShader+shader.vertexShader.replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          vec3 bindPoint=position-vec3(0.,0.,standShift);
          if(bindPoint.y>.618&&bindPoint.y<.87&&abs(bindPoint.x)<.112&&bindPoint.z>-.555){
            const float h=.0006;
            vec3 dx=vec3(h,0.,0.),dy=vec3(0.,h,0.),dz=vec3(0.,0.,h);
            // 归一化差分步长，避免移动端叉乘后出现极小值。
            vec3 tx=vec3(1.,0.,0.)+(rogueSculpt(bindPoint+dx)-rogueSculpt(bindPoint-dx))/(2.*h);
            vec3 ty=vec3(0.,1.,0.)+(rogueSculpt(bindPoint+dy)-rogueSculpt(bindPoint-dy))/(2.*h);
            vec3 tz=vec3(0.,0.,1.)+(rogueSculpt(bindPoint+dz)-rogueSculpt(bindPoint-dz))/(2.*h);
            objectNormal=normalize(mat3(cross(ty,tz),cross(tz,tx),cross(tx,ty))*objectNormal);
          }
        `);
      }
      // 肤色按绑定空间取样，减弱硬反光；唇峰与颧骨保留不同粗糙度。
      const skin = species === 'rogue' ? `
        // 原图烘焙的上眼线不会跟随眨眼。将其融入暖色眼窝，保留外眼角的上挑轮廓。
        // 眼影顺着上睑弧度收窄，在眉头下方渐隐，避免两侧出现平直色块。
        float archU=eyeUV.x*(isRight?1.:-1.);
        float archV=eyeUV.y+.66*archU*archU;
        float lidBlend=depthMask*(1.-smoothstep(.76,1.44,abs(archU)))
          *smoothstep(.32,.92,archV)*(1.-smoothstep(1.72,3.55,archV));
        vec3 lidMid=mix(vec3(.192,.064,.032),vec3(.408,.177,.083),smoothstep(.67,2.86,archV));
        diffuseColor.rgb=mix(diffuseColor.rgb,lidMid,.82*lidBlend);
        // 眉弓下沿比上睑更高，按原眉峰的弧线衔接被烘焙发影遮住的皮肤。
        float browSlope=smoothstep(.021,.055,abs(restFace.x-.0034));
        float browBase=mix(.811,.829,browSlope);
        float innerBrow=smoothstep(.008,.03,abs(restFace.x-.0034))
          *(1.-smoothstep(.058,.079,abs(restFace.x-.0034)));
        float browPlane=smoothstep(.791,.807,restFace.y)
          *(1.-smoothstep(browBase-.006,browBase+.004,restFace.y))
          *innerBrow*smoothstep(-.497,-.469,restFace.z);
        vec3 bridgeTone=mix(lidMid,vec3(.243,.086,.042),smoothstep(1.45,3.32,archV));
        diffuseColor.rgb=mix(diffuseColor.rgb,bridgeTone,browPlane*(isRight?.47:.89));
        // 只在额头上方逐步压低油亮反射，保留面部与耳饰原高光。
        float hairTop = smoothstep(.853,.88,restFace.y);
        // 活动唇线两侧用细腻哑光，只有下唇中央保留小范围湿润反光。
        float wetLip=exp(-pow(abs(mouthLocal.x)/.008,2.)-pow(abs(lipV+.007)/.003,2.));
        roughnessFactor=mix(roughnessFactor,.82-.22*wetLip,vermilion);
        roughnessFactor = mix(roughnessFactor,max(.82,roughnessFactor),hairTop);
        vec3 cheek = (restFace - vec3(.001,.759,-.451)) / vec3(.116,.135,.068);
        float skinMask = 1. - smoothstep(.64,1.06,dot(cheek,cheek));
        float lipMask = lipSpan * (1. - smoothstep(.005,.013,abs(lipV)));
        roughnessFactor = mix(roughnessFactor,.78,skinMask * .78);
        roughnessFactor = mix(roughnessFactor,.55,lipMask);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04,1.02,1.14)+vec3(.045,.009,.015), lipMask);
      ` : '';
      const bounce = species === 'fox' ? `
        // 烘焙镜片有一处纯白圆斑，限制在镜片内部，压低上睑球状反光，保留镜框及眼白。
        vec3 lensLocal = restFace-eyeB;
        float glass = (1.-smoothstep(.029,.042,length(lensLocal.xy))) * (1.-smoothstep(.033,.065,abs(lensLocal.z)));
        float upperLid = smoothstep(.005,.019,lensLocal.y-lensLocal.x*eyeShape.w) * glass;
        vec3 lidLight = outgoingLight / (vec3(1.)+.64*outgoingLight);
        outgoingLight = mix(outgoingLight,lidLight*vec3(.93,.77,.68),upperLid);
      ` : species === 'rogue' ? `
        // 压缩下唇朝上折面过强的直射光。用动态唇缝隔开牙齿，保留中央湿润的小亮点。
        float lowerVermilion=vermilion*(1.-smoothstep(-.003,-.0004,lipV+aperture));
        vec3 lipDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
        vec3 lipShine=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        float lipIrradiance=lipDiffuse.r/max(.025,diffuseColor.r);
        vec3 satin=lipDiffuse/(1.+.72*lipIrradiance)+lipShine*(.12+.56*wetLip);
        outgoingLight=mix(outgoingLight,satin,lowerVermilion);
        // 唇弓朝上部分保留柔和的漫反射，避免鼻下出现白线。
        float bowSurface=vermilion*smoothstep(.0001,.002,lipV);
        outgoingLight=mix(outgoingLight,lipDiffuse/(1.+.49*lipIrradiance)+.12*lipShine,bowSurface);
        // 眼眶凹处以暖色漫反射衔接活动眼睑，收掉贴图里固定不动的亮边。
        float orbitRadius=length(eyeUV*vec2(.92,.72));
        float orbitFade=depthMask*(1.-smoothstep(1.10,2.02,orbitRadius));
        float orbitalRim=orbitFade*smoothstep(.60,1.04,orbitRadius);
        vec3 ambientSkin=vec3(.208,.073,.032)*(.87+.21*clamp(-eyeUV.y,-1.,1.));
        outgoingLight=mix(outgoingLight,ambientSkin,.42*orbitalRim);
        // 金绿环境光只在发顶收敛，发色仍取自原贴图。
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(.84,.66,.59), hairTop);
        // 额头和鼻梁保留烛光过渡，压缩最亮处，避免正面出现大片发白高光。
        float forehead=smoothstep(.8,.828,restFace.y)*(1.-smoothstep(.85,.877,restFace.y));
        outgoingLight/=1.+.24*forehead*skinMask*max(0.,outgoingLight.r-.42);
        vec3 fill = diffuseColor.rgb * vec3(.38,.30,.24);
        outgoingLight = mix(outgoingLight, .87 * outgoingLight + fill, skinMask);
      ` : '';
      shader.fragmentShader = (species==='rogue'?rogueUpperLip:'') + fragmentHeader + shader.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + eyeSurface +
          lipContour(species, 'restFace') +
          (species==='rogue'?`
            // 绑定空间中的唇峰与嘴角随皮肤一起移动，跨 UV 岛仍保持连续。
            float lateralLip=abs(mouthLocal.x);
            // 上缘随发音收放，人中着色使用同一条曲线。
            float lipTop=rogueLipEdge(mouthLocal.x,articulation.x);
            // 合唇时上下唇红向同一口角收尖，开口后恢复发音边缘。
            float restingCorner=(1.-smoothstep(.001,.005,articulation.x))*smoothstep(.018,.030,lateralLip);
            float edgeY=mouthLocal.y-lipTop;
            float pixelLip=clamp(.45*fwidth(edgeY),.00032,.0018);
            float margin=1.-smoothstep(.0014,.0043,abs(edgeY));
            float faceSide=smoothstep(-.019,.018,mouthLocal.x);
            float pigmentGate=(1.-smoothstep(.024,.031,lateralLip))*(1.-smoothstep(.018,.034,abs(mouthLocal.z)));
            // 取原纹理两侧色阶，保留人中亮部和唇红两侧的阴影。
            vec3 skinTone=mix(vec3(.32,.119,.061),vec3(.54,.248,.139),faceSide);
            vec3 lipstick=mix(vec3(.145,.027,.018),vec3(.252,.046,.030),faceSide);
            float skinEdge=smoothstep(-.00112-pixelLip,.0011+pixelLip,edgeY);
            vec3 boundary=mix(lipstick,skinTone,skinEdge)*diffuse;
            diffuseColor.rgb=mix(diffuseColor.rgb,boundary,margin*pigmentGate*.38);
            // 按原画保留下唇中央的圆弧，向两侧嘴角更早变薄。
            float lipBottom=-.0131+.0124*smoothstep(.002,.031,lateralLip)+.0021*restingCorner;
            // 下唇边缘向颏沟自然过渡，消除旧贴图在右下方留下的偏斜三角阴影。
            float lowerLipGroove=lipBottom-lipV;
            float chinBlend=smoothstep(-.001,.003,lowerLipGroove)*(1.-smoothstep(.004,.012,lowerLipGroove))
              *(1.-smoothstep(.014,.025,lateralLip))*pigmentGate;
            vec3 chinColor=skinTone*(.78+.20*smoothstep(.001,.011,lowerLipGroove));
            diffuseColor.rgb=mix(diffuseColor.rgb,chinColor*diffuse,.73*chinBlend);
            // 下唇中央用窄而连续的唇红边缘，近嘴角保留柔和过渡。
            float lowerEdgeWidth=mix(.0010,.0020,smoothstep(.012,.026,lateralLip));
            lowerEdgeWidth=max(lowerEdgeWidth,.55*fwidth(lowerLipGroove));
            float vermilion=pigmentGate*(1.-skinEdge)
              *(1.-smoothstep(-lowerEdgeWidth,lowerEdgeWidth,lowerLipGroove));
            float lipGrain=sin(1540.*mouthLocal.x+1.4*sin(lipV*326.))*(1.-smoothstep(.0006,.002,fwidth(mouthLocal.x)));
            float lowerSheen=1.-smoothstep(.001,.0058,abs(lipV+.0068));
            // 上唇为暖棕红，唇珠下方形成软暗线，下唇中央的亮面向两侧渐隐。
            float centerLip=1.-smoothstep(.004,.022,lateralLip);
            float upperLip=smoothstep(-.002,.001,lipV);
            float meeting=1.-smoothstep(.0002,.0018+pixelLip,abs(lipV));
            vec3 rosewood=mix(vec3(.390,.068,.041),vec3(.260,.055,.033),upperLip);
            rosewood*=.87+.14*faceSide+.11*centerLip;
            // 唇红边缘透出底色，减轻唇线在侧光下的硬边。
            rosewood*=1.-.67*meeting;
            rosewood=mix(rosewood,skinTone,.12*smoothstep(-.003,.0004,edgeY));
            rosewood+=vec3(.038,.015,.009)*lowerSheen*centerLip;
            diffuseColor.rgb=mix(diffuseColor.rgb,rosewood*diffuse*(1.+.041*lipGrain),vermilion*.98);
            // 嘴角从唇缝渐细到酒窝，消除两端旧纹理里的三角亮斑。
            float curl=smoothstep(.024,.034,lateralLip);
            // 延续开口边缘的同一条唇缝，仅在牙弓以外提起末端。
            float creaseY=lipV-.0028*smoothstep(.026,.037,lateralLip);
            float seamWidth=mix(.0018,.0010,curl);
            float line=1.-smoothstep(.0001,seamWidth+pixelLip,abs(creaseY));
            float corner=smoothstep(.023,.030,lateralLip)*(1.-smoothstep(.032,.038,lateralLip))*
              (1.-smoothstep(.0025,.006,abs(creaseY)))*(1.-smoothstep(.018,.038,abs(mouthLocal.z)));
            float dimple=exp(-dot(vec2(lateralLip-.032,creaseY),vec2(lateralLip-.032,creaseY))*58000.);
            // 口角阴影限于唇缝一侧，向脸颊淡出。
            vec3 cheekTone=skinTone*(.98-.12*dimple);
            vec3 lipSeam=mix(cheekTone,lipstick*.19,line*(1.-smoothstep(.030,.038,lateralLip)));
            diffuseColor.rgb=mix(diffuseColor.rgb,lipSeam*diffuse,corner*.93);

          `:'') +
          (species==='mage'?`
            // 按口缝位置滤掉原画烘进嘴唇的深色胡茬，唇线两端与现有皮肤自然衔接。
            float lipBand=(1.-smoothstep(.003,.008,abs(lipV)))*(1.-smoothstep(.016,.025,abs(mouthLocal.x)))
              *(1.-smoothstep(.015,.031,abs(mouthLocal.z)));
            float wetLip=1.-smoothstep(.0003,.0027,abs(lipV+.0036));
            float furrow=1.-smoothstep(.0001,.0013,abs(lipV));
            float creases=sin(1730.*mouthLocal.x+sin(lipV*370.))*(1.-smoothstep(.0003,.0014,fwidth(mouthLocal.x)));
            vec3 mutedLip=vec3(.222,.059,.033)*(.82+.32*wetLip+.052*creases)*(1.-.79*furrow);
            diffuseColor.rgb=mix(diffuseColor.rgb,mutedLip,lipBand*(.68+.21*furrow));
          `:'')+
          (species === 'cat' || separateLips ? `
            // 只在上下唇分开时压暗内侧褶皱，闭嘴时完全保留原画颜色。
            float gap = abs(lipV + .065 * aperture);
            float shade = (1. - smoothstep(.10 * aperture, .26 * aperture + .00065, gap)) *
              smoothstep(0.,.002,aperture);
            ${(species==='mage'||species==='rogue')&&mouth ? `
            // 上唇仅在发音时让出牙弓，斜视时收窄深度，保留嘴角与胡髭遮挡。
            gl_FragDepth=gl_FragCoord.z;
            float lipEdge=min(.12*aperture-lipV,lipV+.34*aperture);
            float softness=clamp(.48*fwidth(lipV),.00026,.0012);
            if(aperture>.002&&lipEdge>.28*softness){
              float backZ=vViewPosition.z+mix(.002,.023,smoothstep(.48,.86,muzzleFacing));
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
              shade=1.;
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.003,.004),shade);
            ` : species==='fox'&&mouth ? `
            // 上缘沿用狐狸的偏斜口线，仅在实际打开的唇缝中露出牙弓和舌尖。
            float foxRim=min(.14*aperture-lipV,lipV+.44*aperture);
            float aa=clamp(.52*fwidth(lipV),.00035,.0013);
            // 口缝后保留暗色深度，斜看时不让白衬衣或外侧颊毛透进口腔。
            gl_FragDepth=gl_FragCoord.z;
            if(aperture>.002&&foxRim>aa*.38){
              // 沿视线穿过细长吻部时，能看到的口腔深度随转头缩短。
              float backZ=vViewPosition.z+mix(.003,.034,smoothstep(.69,.94,muzzleFacing));
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
              shade=1.;
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.005,.004),shade);
            ` : species==='boar'&&mouth ? `
            // 上唇紧贴鼻盘，主要向下打开口缝，两侧渐收至獠牙内侧。
            float rimDistance=min(.135*aperture-lipV,lipV+.77*aperture);
            float softness=clamp(fwidth(lipV)*.58,.00055,.002);
            float innerWall=smoothstep(.20,.70,abs(lipU));
            // 在口缝后方保留暗色咽壁的深度。斜视穿过牙弓时仍会被咽壁遮挡。
            gl_FragDepth=gl_FragCoord.z;
            if(aperture>.0015&&rimDistance>softness*.45+aperture*.50*innerWall){
              float backZ=vViewPosition.z+.125;
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
            }
            float boarRim=smoothstep(-softness,softness,rimDistance)*smoothstep(.0006,.003,aperture);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.004,.003),boarRim);
            ` : separateLips ? `
            // 暗部随实际开口改变，舌面与上排门齿只有发音张开时才局部可见。
            float inside = lipV/max(.0001,aperture);
            float tongue = (1.-smoothstep(-.26,-.12,inside))*(1.-smoothstep(.4,.86,abs(lipU)));
            vec3 cavity = vec3(.017,.004,.003)+tongue*vec3(.083,.017,.014);
            ${species==='rogue'||species==='mage'?`
            // 上门牙以鼻中线为基准。轻启嘴唇时先露暗部，再逐渐看到牙冠和唇下阴影。
            float lateral=abs(lipU+.012);
            float toothPos=lateral*3.22;
            float joint=abs(fract(toothPos+.5)-.5);
            float pixel=max(.001,fwidth(toothPos));
            float notch=1.-smoothstep(.005,.075+pixel*.45,joint);
            float edge=.012+.105*lateral*lateral+.025*notch+.018*smoothstep(.88,1.1,toothPos);
            float softness=clamp(.52*fwidth(inside),.023,.12);
            float crown=smoothstep(edge-softness,edge+softness,inside)*(1.-smoothstep(.072,.164,inside));
            float reveal=smoothstep(${species==='mage'?'.004,.0078':'.0048,.0105'},aperture)*(1.-smoothstep(.33,.72,lateral));
            float enamel=(1.-.37*notch)*(1.-.48*lateral)*(1.-smoothstep(.28,.95,pixel));
            cavity+=${species==='mage'?'vec3(.185,.125,.073)':'vec3(.225,.172,.135)'}*reveal*crown*enamel;
            `:`
            float showTeeth = smoothstep(.0034,.008,aperture) * (1.-smoothstep(.41,.78,abs(lipU)));
            float incisors = smoothstep(.035,.083,inside)*(1.-smoothstep(.14,.18,inside));
            cavity += vec3(.39,.292,.207) * showTeeth * incisors * .29;
            `}
            diffuseColor.rgb=mix(diffuseColor.rgb,cavity,shade);
            ` : `
            // 上缘沿用双瓣口线，下缘为圆弧。舌面只在重读时从下唇后露出。
            float halfWidth=sqrt(lipU*lipU+.012)-.07;
            float opening=aperture*(1.32-.98*halfWidth)*(1.-smoothstep(.67,1.,halfWidth));
            float aa=clamp(.68*fwidth(lipV),.0011,.0032);
            float lowerRim=lipV+opening*.82;
            float upperRim=.12*opening-lipV;
            float visible=smoothstep(.0006,.004,opening);
            float inner=smoothstep(-aa,aa,min(lowerRim,upperRim))*visible;
            // 有完整头骨时让口缝透出真实舌面，边缘仍保留唇部的柔和暗部。
            ${mouth?`
            if(opening>.0016&&min(lowerRim,upperRim)>aa*.45) discard;
            vec3 velvet=vec3(.015,.003,.003);
            `:`
            float rose=smoothstep(.005,.016,opening)*(1.-smoothstep(.26,.7,halfWidth));
            float tip=1.-smoothstep(.125,.30,lowerRim/max(opening,.0005)+.3*halfWidth*halfWidth);
            vec3 velvet=vec3(.012,.002,.003)+vec3(.17,.035,.039)*rose*tip;
            `}
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,inner);
            `}
          ` : ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .78, .35 * litFace), .47, gloss);' + skin)
        .replace('#include <opaque_fragment>', bounce + (species==='mage'||species==='rogue'?'':`
          // 暖色逆光仅扫过动物头部轮廓，避开眼球与下方服装。
          float fiberRim = pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
          float head = smoothstep(${(profile.jaw[0][1]-.05).toFixed(3)},${profile.jaw[0][1].toFixed(3)},restFace.y);
          outgoingLight += vec3(.15,.087,.038)*fiberRim*head*(1.-gloss)*clamp(.44+.5*normal.y-.32*normal.x,0.,1.);
        `) + 'outgoingLight = mix(outgoingLight, closedTint * vec3(1.25, .94, .85), covered * (.19 + .74 * lidCoverage));\n#include <opaque_fragment>')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += eyeLight;' + (species === 'fox' ? `
          // 镜面斜线只在单片眼镜的玻璃区域滑过。
          vec3 localLens = restFace - vec3(.0666,.7666,.33);
          float lensMask = (1.-smoothstep(.044,.052,length(localLens.xy))) * smoothstep(-.018,.004,localLens.z);
          totalEmissiveRadiance += vec3(1.2,.86,.41) * lensMask *
            (1.-smoothstep(.001,.012,abs(localLens.x-.42*localLens.y-.09*lensPass)));
        ` : ''));
      if(species!=='cat'&&mouth){
        // 从实际透视矩阵读取深度系数，选角和牌桌的近远裁面可以不同。
        const varying='varying vec2 mouthProjection;\n'+(species!=='boar'?'varying float muzzleFacing;\n':'');
        shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nmouthProjection=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]);'+(species!=='boar'?`
          // 使用头部蒙皮后的朝向，侧座、转头和镜头移动共用同一遮挡计算。
          vec3 muzzleAxis=mat3(modelViewMatrix)*mat3(skinMatrix)*vec3(0.,0.,1.);
          muzzleFacing=dot(normalize(muzzleAxis),normalize(-mvPosition.xyz));
          `:''));

        shader.fragmentShader=varying+shader.fragmentShader;
      }
    };
  });
  const mouth=surface&&species==='cat'?mountCatMouth(surface,articulation,lipShape)
    :surface&&species==='fox'?mountFoxMouth(surface,articulation,lipShape)
    :surface&&(species==='rogue'||species==='mage')?mountHumanMouth(surface,species==='mage',shift,articulation,lipShape)
    :surface&&species==='boar'?mountBoarMouth(surface,articulation,lipShape):undefined;
  const polish = { value: -1 };
  const eyes = surface ? createEyeRig(surface, species, profile, beat, shift) : undefined;
  const bill=surface&&species==='raven'?mountMandible(surface):undefined;
  let clock = 0;
  let lastAlert = false;
  let speech = 0;
  const phaseSeed = Math.random() * Math.PI * 2;
  // 以角色自己的动画时间安排短暂停留，暂停期间不跳转，也不消耗对局随机数。
  let fixationAt = .35 + phaseSeed * .17;
  let fixationIndex = 0;
  let fixationX = 0;
  let fixationY = 0;
  let responseTime = 10;
  const aimOffset=new THREE.Vector2();
  let inward=0;
  const naturalBlink = makeBlinkTiming(species,profile.period,phaseSeed);
  /** 正常对白和遗言共用同一录音时钟。收势后减小开口幅度，不再牵动眉眼和肩背。 */
  function articulate(signal:ReturnType<typeof sampleSpeech>, speaking:boolean, realDelta:number, intensity:number){
      // 录音游标使用真实秒数，暂停与倍速由播放器管理。仅系统朗读缺少可读音轨。
      const syllable = clock * 23 + phaseSeed;
      const open = intensity*(signal?.open ?? (speaking ? .48 + .29 * Math.sin(syllable) + .16 * Math.sin(syllable * .64) : 0));
      const elapsed = Math.min(.08, realDelta);
      speech = THREE.MathUtils.damp(speech, open, open > speech ? 52 : 38, elapsed);
      // 下喙跟随当前发声，舌尖提前准备下一音节。
      bill?.speak(speech,(signal?.prepare??0)*intensity,elapsed);
      articulation.x = bill ? 0 : profile.jaw[2] * (speech < .008 ? 0 : speech * 1.42);
      // 双唇先为下一音节收圆或展开，下颌仍跟随当前发声。乌鸦只转动下喙。
      const shape = signal ? intensity*(.44 * (signal.round - .36) * signal.open + .56 * signal.prepare) : .08 * speech;
      const rounding = species === 'raven' ? 0 : shape * .27;
      lipShape.x = THREE.MathUtils.damp(lipShape.x, rounding, 26, elapsed);
      // 眉、鼻翼与嘴角稍后响应重音，停顿时平缓归位。
      lipShape.y = THREE.MathUtils.damp(lipShape.y, speech, 9, elapsed);
      mouth?.update(elapsed);
  }
  return {
    locate:eyes?.locate,
    /** 在倒下时从当前表情收势。眼睑只合不张，已开始的眨眼不会被切回睁眼。 */
    settle(dt:number,time:number,speaking:boolean,realDelta:number){
      if(dt<=0)return;
      const closed=THREE.MathUtils.smootherstep(time,0,species==='cat'?.26:species==='mage'?.46:.36);
      const fade=Math.exp(-10*dt);
      muscles.lids.x=Math.max(muscles.lids.x,closed);
      muscles.lids.y=Math.max(muscles.lids.y,closed);
      beat.x=Math.max(beat.x,closed);
      beat.y*=fade;beat.z*=fade;
      // 停止主动扫视、抽鼻和耳动，保留最后的目光方向直到完全遮住角膜。
      expression.multiplyScalar(fade);
      swallow.value*=fade;
      muscles.uniforms.browLift.value.multiplyScalar(fade);
      muscles.uniforms.lipPull.value.multiplyScalar(fade);
      muscles.uniforms.cheekLift.value.multiplyScalar(fade);
      articulation.y*=fade;
      articulation.z*=fade;
      // 没有本人录音时不模拟说话，避免旁白或无声字幕让已经倒下的角色张嘴。
      articulate(speaking?sampleSpeech(species):null,false,realDelta,.56);
      eyes?.look(offset,0,-1,muscles.lids,inward,0,realDelta);
    },
    /** 扫视先于头部，闭眼快于睁眼，停表与角色主动画共用对局步长。 */
    update(dt: number, yaw: number, down: number, alert: boolean, speaking = false, realDelta = dt,
      emotion = 0, variant = 0, onset = 0, accent = 0, sweep = -1, twitch = 0, gulp = 0, speakerEye?:THREE.Vector3, focusWeight=0, cardCenter?:THREE.Vector3, study=0, impact:'hit'|'recover'|null=null, impactAge=0, recoilBlink=0) {
      swallow.value=gulp;
      clock += dt;
      const alertStart=alert&&!lastAlert;
      if(alertStart) responseTime=0;
      lastAlert=alert;
      responseTime+=dt;
      // 同一帧只取一次音轨，眼睑和口型使用相同的播放游标。
      const signal = speaking ? sampleSpeech(species) : null;
      const response = THREE.MathUtils.smoothstep(responseTime, 0, .18) * (1 - THREE.MathUtils.smoothstep(responseTime, .45, 1.06));
      // 眼神先动，肌肉稍后跟上，强度过零时两种表情自然交接。
      const value = THREE.MathUtils.clamp(emotion, -1, 1);
      const strain = Math.max(0, -value), confidence = Math.max(0, value);
      const t = onset - (variant ? .045 : 0);
      const steadyGaze=species==='raven'&&confidence>.24&&t<1.25;
      // 旁观者闭眼时推迟下一次自然眨眼，避免紧接着再眨一次。
      const blink=Math.max(recoilBlink,naturalBlink(clock,dt,speaking,signal?.open??speech,alertStart,steadyGaze||recoilBlink>0,impact,impactAge));
      const side = variant ? -1 : 1;
      expression.x = THREE.MathUtils.damp(expression.x, strain, 14, dt);
      expression.y = THREE.MathUtils.damp(expression.y, confidence, 10, dt);
      // 上游情绪有起势和衰减。自然眨眼要闭合，不能将半强度紧张直接映射成半闭眼。
      const blinkWeight = THREE.MathUtils.smoothstep(strain, .06, .32);
      let squint = 0, glanceX = 0, glanceY = 0;
      switch (species) {
        case 'fox':
          // 两次短扫错开方向，眯眼时仍能看清镜片后的瞳孔。
          glanceX = side * strain * (.24 * pulse(t, 0, .064, .18, .29) - .18 * pulse(t, .28, .36, .46, .63));
          squint = .29 * expression.y;
          break;
        case 'raven':
          // 紧张时短促侧目，自信时保持注视，暂缓无关的自然眨眼。
          glanceX = side * strain * .3 * pulse(t, 0, .052, .23, .36);
          glanceY = .09 * expression.y;
          squint = .39 * response * (1 - .75 * expression.y);
          break;
        case 'boar':
          // 鼻翼抽动两次，轻哼仅在起势时呼气一次，不改变配音口型。
          expression.z = strain * (pulse(t, .02, .115, .15, .25) + .77 * pulse(t, .27, .35, .39, .51))
            + confidence * pulse(t, .09, .26, .34, .62);
          // 安静时同样有细小鼻息，避免整张脸只有瞳孔在动。
          expression.z += .108 * (.5+.5*Math.sin(2.51*clock+phaseSeed));
          squint = .16 * expression.z;
          break;
        case 'cat':
          // 耳尖向后压时快速眨眼，第二种反应多一次短眨。
          squint = blinkWeight * Math.max(pulse(t, .12, .175, .204, .28), variant ? pulse(t, .30, .36, .39, .47) : 0);
          glanceY = .15 * expression.y;
          break;
        case 'mage':
          // 皱眉后慢慢闭眼，再从眼睑下方看向牌桌。
          squint = Math.max(blinkWeight * pulse(t, .10, .34, .46, .78), .15 * expression.y);
          break;
        case 'rogue':
          glanceY = -.38 * strain * pulse(t, .025, .16, .45, .74);
          glanceX = side * .1 * confidence * pulse(t, .10, .24, .46, .74);
          break;
      }
      // 不同眼型只压低一小段上睑，吞咽带一次短眯，瞳孔仍可见。
      const brace=species==='cat'?.10:species==='raven'?.22:.16;
      beat.x = Math.max(blink, squint, expression.x * brace + .19 * gulp);
      beat.y = response;
      beat.z = response * Math.sin(responseTime * 23);
      articulate(signal,speaking,realDelta,1);
      // 双耳错时响应，静止时仅有间歇性的短促耳动。
      const earPhase = clock * 1.32 + phaseSeed;
      articulation.y = .48 * Math.max(0, yaw) + beat.z + .48 * Math.pow(Math.max(0, Math.sin(earPhase)), 38);
      articulation.z = .48 * Math.max(0, -yaw) + response * Math.sin(responseTime * 19) * .64 + .53 * Math.pow(Math.max(0, Math.cos(earPhase * .81)), 44);
      const glance = species === 'rogue' ? .08 * response * Math.sign(yaw) : 0;
      // 注视对手时视线在双眼和嘴角之间短移，间隔独立于眨眼，避免按固定节拍来回摆动。
      if (clock >= fixationAt) {
        const angle = phaseSeed + ++fixationIndex * 2.39996;
        const mouth = Math.sin(angle * 1.73) > .56;
        fixationX = Math.cos(angle) * (mouth ? .021 : .056);
        fixationY = mouth ? -.073 : .024 * Math.sin(angle);
        fixationAt = clock + profile.period * (.205 + .092 * Math.cos(angle * .61));
      }
      // 明确转头、读牌和表演时交还视线控制权，沿用眼球阻尼平滑过渡。
      const hold = (1 - THREE.MathUtils.smoothstep(Math.abs(yaw), .06, .24))
        * (1 - THREE.MathUtils.clamp(down, 0, 1)) * (1 - THREE.MathUtils.clamp(response, 0, 1));
      // 目光在转头后落到对方眼位。没有眼位时沿用座位角度，低头看牌时逐渐释放。
      const aim=speakerEye && speakerEye.lengthSq()>.01 && eyes?.aim(speakerEye,aimOffset)
        ? focusWeight*(1-THREE.MathUtils.clamp(down,0,1)):0;
      const speakerTurn=aim*(eyes?.convergence??0);
      // 希拉空闲时视线偶尔落向邻座。读牌和对话以实际目标为准，停顿期间不累计偏移。
      const sideLook=species==='rogue' ? .115*hold*THREE.MathUtils.smoothstep(Math.abs(fixationX),.029,.052)*Math.sign(fixationX) : 0;
      const horizontal=THREE.MathUtils.lerp(.51*yaw+sideLook,aimOffset.x,aim);
      const vertical=THREE.MathUtils.lerp(.10,aimOffset.y,aim);
      // 近距离读牌时按眼眶局部坐标计算剩余转角，抬头后交回原有听牌目标。
      const reading=study>0 && cardCenter && eyes?.aim(cardCenter,aimOffset,true) ? study : 0;
      // 焦点由发言人转到手牌时连续改变会聚角，失去目标后自然回到远视。
      const targetTurn=THREE.MathUtils.lerp(speakerTurn,eyes?.convergence??0,reading);
      inward=THREE.MathUtils.damp(inward,targetTurn,profile.speed*.74,dt);
      const lookX=THREE.MathUtils.lerp(horizontal,aimOffset.x,reading);
      const lookY=THREE.MathUtils.lerp(vertical-.55*THREE.MathUtils.clamp(down,0,1),aimOffset.y,reading);
      offset.x = THREE.MathUtils.damp(offset.x, THREE.MathUtils.clamp(lookX + glance + glanceX + hold * fixationX, -.31, .31), profile.speed, dt);
      // 宽檐下收住点头幅度，由眼球补足看向手牌的俯角。
      const lowerLimit=-.47-(species==='raven' ? .29 : species==='mage' ? .18 : 0)*reading;
      offset.y = THREE.MathUtils.damp(offset.y, THREE.MathUtils.clamp(lookY + glanceY + hold * fixationY, lowerLimit, .26), profile.speed, dt);
      if (species === 'cat') {
        articulation.y += twitch;
        articulation.z -= twitch * .72;
      }
      polish.value = sweep;
      muscles.step(dt,clock,blink,Math.max(squint,expression.x*brace+.19*gulp),response,expression.x,expression.y,lipShape.y,yaw,signal&&!signal.interrupted?signal.emphasis:null);
      const eyeAccent=species==='cat'?Math.min(1,accent+.062+.085*strain+.038*Math.sin(clock*1.42+phaseSeed)):accent;
      eyes?.look(offset, eyeAccent, sweep, muscles.lids, inward, reading, dt);
      // 头肩直接使用录音预备重音，嘴角和面肌继续跟随当下发音。无录音时保持原有包络。
      // 空值通知身体退出重音，零值依然允许句内换气。无预录音轨时沿用口型估计。
      return signal?.interrupted ? null : signal?.emphasis ?? lipShape.y;
    },
    /** 释放实例材质，恢复加载器共享的原始引用。 */
    dispose() {
      mouth?.dispose();
      bill?.dispose();
      eyes?.dispose();
      for (const { mesh, local, original } of materials) {
        if (mesh.material === local) mesh.material = original;
        local.dispose();
      }
    },
  };
}
