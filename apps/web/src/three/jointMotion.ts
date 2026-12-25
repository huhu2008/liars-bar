import * as THREE from 'three';

// 只处理身体关节，握点、牌面和松指轨道使用模型原始时序。
const joint = /(?:arm|spine|shoulder|head|neck|root|wrist|pivot).*\.quaternion$/i;

/** 低速轨道保留原曲线，避免细小的呼吸或抬腕被额外放大。 */
function hasFastTurn(track: THREE.KeyframeTrack) {
  const previous = new THREE.Quaternion().fromArray(track.values);
  const current = new THREE.Quaternion();
  for (let i = 1; i < track.times.length; i++) {
    current.fromArray(track.values, i * 4);
    if (previous.angleTo(current) > THREE.MathUtils.degToRad(95) * (track.times[i] - track.times[i - 1])) return true;
    previous.copy(current);
  }
  return false;
}

/** 以球面插值对相邻姿势做对称加权，提前起势并逐渐制动。 */
function softenJoint(track: THREE.KeyframeTrack, duration: number, radius: number, release?: number) {
  const steps = Math.ceil(duration * 60);
  const times = new Float32Array(steps + 1);
  const values = new Float32Array(times.length * 4);
  const original = new THREE.QuaternionLinearInterpolant(track.times, track.values, 4);
  const sample = new THREE.Quaternion();
  const pose = new THREE.Quaternion();
  const source = new THREE.Quaternion();
  const first = new THREE.Quaternion().fromArray(original.evaluate(0));
  const last = new THREE.Quaternion().fromArray(original.evaluate(duration));
  for (let i = 0; i <= steps; i++) {
    const t = duration * i / steps;
    times[i] = t;
    source.fromArray(original.evaluate(t));
    pose.copy(source);
    let sum = 1;
    // 从中心向两侧取样，四元数符号翻转时也走最短弧。
    for (let k = 1; k <= 12; k++) {
      const offset = radius * k / 12;
      const weight = Math.exp(-3 * (k / 12) ** 2);
      for (const at of [t - offset, t + offset]) {
        sum += weight;
        sample.fromArray(original.evaluate(at));
        pose.slerp(sample, weight / sum);
      }
    }
    // 首尾向固定端点缓入缓出，避免最后两帧又跳回原本的急转轨道。
    pose.slerp(first, 1 - THREE.MathUtils.smoothstep(t, 0, radius));
    pose.slerp(last, 1 - THREE.MathUtils.smoothstep(duration - t, 0, radius));
    if (release !== undefined) {
      // 离手附近仍由原动作驱动，保持牌和手指的对齐。
      pose.slerp(source, 1 - THREE.MathUtils.smoothstep(Math.abs(t - release), .035, radius));
    }
    pose.toArray(values, i * 4);
  }
  return new THREE.QuaternionKeyframeTrack(track.name, times, values);
}

/** 狐狸上背只有起止两个阶跃键。借用相邻脊柱的倾倒进度，保留原关节轴和末姿。 */
function followFoxSpine(clip:THREE.AnimationClip){
  const upper=clip.tracks.find(t=>t.name==='mixamorigSpine2.quaternion');
  const lower=clip.tracks.find(t=>t.name==='mixamorigSpine1.quaternion');
  // 新模型若已有连续动作，直接使用原片段。
  if(!upper||!lower||upper.getInterpolation()!==THREE.InterpolateDiscrete||upper.times.length!==2||
    lower.getInterpolation()!==THREE.InterpolateLinear||lower.times.length<3)return clip;
  const start=new THREE.Quaternion().fromArray(upper.values).normalize();
  const end=new THREE.Quaternion().fromArray(upper.values,4).normalize();
  const base=new THREE.Quaternion().fromArray(lower.values).normalize();
  const sample=new THREE.Quaternion();
  const span=base.angleTo(sample.fromArray(lower.values,lower.values.length-4).normalize());
  if(span<.001)return clip;
  const values=new Float32Array(lower.times.length*4);
  for(let i=0;i<lower.times.length;i++){
    const progress=base.angleTo(sample.fromArray(lower.values,i*4).normalize())/span;
    // 起势时胸腔稍晚于腰部，落稳时跟上下背的小幅回弹。
    const phase=progress-.24*progress*(1-progress);
    sample.slerpQuaternions(start,end,phase).toArray(values,i*4);
  }
  const continuous=new THREE.QuaternionKeyframeTrack(upper.name,lower.times.slice(),values);
  return new THREE.AnimationClip(clip.name,clip.duration,clip.tracks.map(t=>t===upper?continuous:t),clip.blendMode);
}

/** 每个坐姿实例只在装载时处理动作，避免在逐帧渲染里重采样。 */
export function smoothBodyClips(clips: THREE.AnimationClip[], species: string, release: number) {
  return clips.map(clip => {
    if(species==='fox'&&clip.name==='eliminated')return followFoxSpine(clip);
    // 浪人倒下中途根骨在一帧内倾斜 12 度。仅分散这段躯干冲量，保留头部、发饰和手部时序。
    const collapse=species==='rogue'&&clip.name==='eliminated';
    if (!collapse && clip.name !== 'play' && clip.name !== 'challenge') return clip;
    const play = clip.name === 'play';
    const radius = play ? .135 : species === 'boar' ? .34 : .18;
    const tracks = clip.tracks.map(track => {
      if(collapse && track.name!=='root.quaternion')return track;
      if (!joint.test(track.name) || track.times.length < 3 || track.getInterpolation() !== THREE.InterpolateLinear || !hasFastTurn(track)) return track;
      return softenJoint(track, clip.duration, radius, play ? release : undefined);
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
  });
}
