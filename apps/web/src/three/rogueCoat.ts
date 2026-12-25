import * as THREE from 'three';
import { asset } from '../data/assetPath';

// 从站姿原模型无光照烘焙的裁片。复用材质底色，不带环境光、阴影或表情。
let swatch: THREE.Texture | undefined;

/** 两个身体分件共用同一块布样，首次坐下时按需加载。 */
function clothMap() {
  if (!swatch) {
    swatch = new THREE.TextureLoader().load(asset('assets/models/characters/seated/rogue-tailoring.webp'));
    swatch.colorSpace = THREE.SRGBColorSpace;
    swatch.anisotropy = 4;
  }
  return swatch;
}

// 在绑定空间按胸、腰、肩分别放码，弯腰时图案跟着原有蒙皮走。
// 侧缝和背面保留原始 UV，前臂和指尖不会取到马甲纹样。
const tailoring = `
  vec3 cut = tailoringRest;
  float sideDist = abs(cut.x);
  float belt = 1. - smoothstep(.04,.41,cut.y);
  float halfWidth = .143 + .077 * smoothstep(.20,.49,cut.y);
  float torso = 1. - smoothstep(halfWidth-.013,halfWidth+.013,sideDist);
  float frontPanel = smoothstep(-.666,-.557,cut.z) * (1. - smoothstep(-.405,-.345,cut.z));
  float yPanel = smoothstep(-.062,.027,cut.y) * (1. - smoothstep(.568,.606,cut.y));
  float facing = torso * frontPanel * yPanel;
  vec2 pattern = vec2(cut.x * (1. + .087 * belt), cut.y + .078 * belt);
  // 袖山沿手臂外侧渐次偏移，袖筒弯曲处恢复原来的袖口。
  float cap = smoothstep(.13,.25,cut.y) * (1. - smoothstep(.48,.57,cut.y));
  float arm = (1. - torso) * cap * smoothstep(-.68,-.55,cut.z);
  pattern.x = mix(pattern.x, sign(cut.x) * (.21 + .64 * (sideDist - halfWidth)), 1. - torso);
  pattern.y = mix(pattern.y, cut.y + .021, 1. - torso);
  vec4 sampleCloth = texture2D(tailorMap, (pattern - vec2(-.45,.01)) / vec2(.9,.60));
  float coverage = smoothstep(.60, .97, sampleCloth.a) * clamp(facing + arm, 0., 1.);
  // 旧袖子的高亮已烘进底色，压低高亮后才让现场灯光重新照亮褶皱。
  float cuffZone = smoothstep(.207,.271,sideDist) * smoothstep(-.018,.057,cut.y) * (1.-smoothstep(.28,.4,cut.y));
  vec3 dye = diffuseColor.rgb;
  float grain = dot(dye,vec3(.299,.587,.114));
  vec3 linen = vec3(.255,.157,.083) * (.54 + .80 * smoothstep(.01,.39,grain));
  vec3 leather = vec3(.099,.042,.021) * (.65 + .67 * smoothstep(.0,.20,grain));
  dye = mix(dye, mix(linen, leather, smoothstep(.133,.174,cut.y)), .88 * cuffZone);
  // 袖口为一圈收紧的深皮革，窄金线沿同一个缝口收边。
  float seam = cut.y + .23 * (sideDist - .32);
  float binding = (1. - smoothstep(.011, .014, abs(seam - .062))) * cuffZone;
  float thread = (1. - smoothstep(.0007, .002, abs(abs(seam - .062) - .008)));
  dye = mix(dye, mix(leather, vec3(.38,.19,.045), thread), binding);
  // 手腕与膝面拆开后，膝面原 UV 里还有旧袖口颜色，沿裤缝恢复深棕皮革。
  float thigh = smoothstep(.10,.18,-cut.x) * smoothstep(-.44,-.30,cut.z) *
    (1. - smoothstep(-.12,-.06,cut.y)) * smoothstep(-.36,-.21,cut.y);
  float hide = .73 + .37 * smoothstep(.0,.16,grain) + .035 * sin(cut.z * 280.);
  dye = mix(dye, vec3(.088,.036,.017) * hide, thigh);
  // 左手已经独立建模。原裤腿上的烘焙手影按膝盖轮廓还原皮革色，保留袖口边缘。
  float lapZone = smoothstep(.135,.194,cut.x) * (1.-smoothstep(.34,.39,cut.x)) *
    (1.-smoothstep(-.005,.018,cut.y)) * smoothstep(-.305,-.222,cut.y) * smoothstep(-.245,-.15,cut.z);
  float contact = 1.-smoothstep(.037,.098,abs(cut.x-.248));
  dye = mix(dye, vec3(.088,.034,.016) * hide * (1.-.34*contact),lapZone);
  // 靠椅侧的外套开衩仍有旧袖口的浅色烘焙，按髋部深度修回内衬色。
  float hipLining=smoothstep(.14,.23,-cut.x)*smoothstep(-.69,-.48,cut.z)*
    (1.-smoothstep(-.012,.052,cut.y))*smoothstep(-.42,-.25,cut.y);
  dye=mix(dye,leather,hipLining);
  diffuseColor.rgb = mix(dye, sampleCloth.rgb * .49, coverage);
`;

/** 串接原有面部和衣物材质，保留原色图、法线、眼睛与阴影。 */
export function bindRogueTailoring(material: THREE.MeshStandardMaterial) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const map = clothMap();
  material.customProgramCacheKey = () => key + '-tailored';
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.tailorMap = { value: map };
    shader.vertexShader = 'varying vec3 tailoringRest;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ntailoringRest = position;');
    shader.fragmentShader = 'varying vec3 tailoringRest; uniform sampler2D tailorMap;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', '#include <map_fragment>\n' + tailoring);
  };
}
