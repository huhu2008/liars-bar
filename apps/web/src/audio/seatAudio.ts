/** 每个座位一个声像总线，镜头转动时正在播的配音和动作声同步移动。 */
const buses = new Map<number, StereoPannerNode>();
const levels=new Map<number,GainNode>();
const attenuation=new Map<number,number>();
const positions = new Map<number, number>();

/** 右轴点积表示横向投影，始终保留另一只耳朵的声音，避免转头时突然消声。 */
export function updateSeatPan(seat: number, rightProjection: number, distance=3) {
  // 近座保留原音量，远座只轻微衰减，读牌信息不被背景声淹没。
  const volume=Math.min(1,Math.max(.78,1-(distance-3)*.084));
  if(Math.abs((attenuation.get(seat)??2)-volume)>.004){
    attenuation.set(seat,volume);
    const gain=levels.get(seat);
    if(gain) gain.gain.setTargetAtTime(volume,gain.context.currentTime,.07);
  }
  const value = Math.max(-.78, Math.min(.78, rightProjection * .94));
  if (Math.abs((positions.get(seat) ?? 2) - value) < .008) return;
  positions.set(seat, value);
  const node = buses.get(seat);
  if (node) node.pan.setTargetAtTime(value, node.context.currentTime, .045);
}

/** 旁白、本人及不支持声像节点的浏览器使用中置直达声。 */
export function seatOutput(context: AudioContext, seat?: number): AudioNode {
  if (seat == null || seat === 0 || !context.createStereoPanner) return context.destination;
  let node = buses.get(seat);
  if (!node || node.context !== context) {
    node = context.createStereoPanner();
    node.pan.value = positions.get(seat) ?? 0;
    const level=context.createGain();
    level.gain.value=attenuation.get(seat)??1;
    levels.set(seat,level);
    node.connect(level).connect(context.destination);
    buses.set(seat, node);
  }
  return node;
}

/** 浏览器语音合成不经过媒体图。只有已解锁的同源录音使用空间声。 */
export function routeVoice(el: HTMLAudioElement, context: AudioContext | null, seat?: number) {
  if (!seat || !context || context.state !== 'running' || new URL(el.src).origin !== location.origin) return;
  try {
    const output = seatOutput(context, seat);
    const source = context.createMediaElementSource(el);
    source.connect(output);
    return source;
  } catch { /* 浏览器不允许媒体接入时保留原生播放。 */ }
}
