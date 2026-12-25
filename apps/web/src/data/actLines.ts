import type { Act } from '@liars/engine';
import { voicePath, type VoiceId } from '../audio/manifest';
import { asset } from './assetPath';
import { CHARACTERS, type LineNode } from './characters';

type Cue = { text: string; audio: string | null };
type Dialogue = {
  play: Record<Exclude<Act, 'silent'>, Cue>;
  doubt: Record<Act, Cue>;
  pass: Record<Act, Cue>;
};

/** 复用角色原句时直接引用台词库，不维护第二份字幕。 */
function original(id: VoiceId, node: LineNode, index = 0): Cue {
  const text = CHARACTERS.find(c => c.id === id)!.lines[node][index];
  return { text, audio: asset(voicePath(id, node, index)) };
}

/** 短句由 scripts/act-voice.py 从原角色同一句千问录音中按自然停顿截取。 */
function short(id: VoiceId, clip: string, text: string): Cue {
  return { text, audio: asset('vo-qwen/' + id + '_act_' + clip + '.mp3') };
}

// 演法只决定表演风格。回应依据已选择的公开动作，不引用出牌者的真实牌面。
const dialogue: Record<VoiceId, Dialogue> = {
  fox: {
    play: { taunt: original('fox','play',2), plead: original('fox','grudge',1), calm: original('fox','signature') },
    doubt: { taunt: original('fox','challenge',2), plead: original('fox','challenge'), calm: original('fox','challenge',1), silent: short('fox','see','看牌。') },
    pass: { taunt: short('fox','agree','行啊。'), plead: short('fox','fine','好吧好吧。'), calm: short('fox','ok','行吧。'), silent: short('fox','wait','都别急着表态。') },
  },
  raven: {
    play: { taunt: original('raven','cornered',1), plead: original('raven','truth',1), calm: original('raven','play',1) },
    doubt: { taunt: original('raven','challenge'), plead: original('raven','challenge',1), calm: short('raven','look','看。'), silent: original('raven','challenge') },
    pass: { taunt: original('raven','empty',1), plead: original('raven','lie'), calm: short('raven','note','我记下了。'), silent: short('raven','patience','总会有人先沉不住气。') },
  },
  boar: {
    play: { taunt: original('boar','cornered'), plead: short('boar','soft','谁也别欺负俺。'), calm: original('boar','signature') },
    doubt: { taunt: original('boar','challenge',1), plead: original('boar','challenge'), calm: short('boar','no','俺不信！'), silent: short('boar','open','翻！') },
    pass: { taunt: short('boar','sigh','哎呀。'), plead: short('boar','kind','俺真不想跟你抢这个。'), calm: short('boar','go','继续继续。'), silent: original('boar','witness',1) },
  },
  cat: {
    play: { taunt: short('cat','guess','要不要猜猜？'), plead: original('cat','grudge'), calm: original('cat','truth') },
    doubt: { taunt: original('cat','challenge',1), plead: short('cat','lie','你在骗人。'), calm: original('cat','challenge'), silent: original('cat','signature') },
    pass: { taunt: original('cat','witness',1), plead: short('cat','relax','别紧张嘛。'), calm: short('cat','change','要不要聊点别的？'), silent: original('cat','witness') },
  },
  mage: {
    play: { taunt: original('mage','cornered'), plead: original('mage','grudge'), calm: original('mage','play',2) },
    doubt: { taunt: original('mage','challenge',2), plead: original('mage','challenge'), calm: original('mage','challenge',1), silent: original('mage','cornered',1) },
    pass: { taunt: original('mage','witness',1), plead: short('mage','fine','好。'), calm: original('mage','grudge',1), silent: original('mage','witness',1) },
  },
  rogue: {
    play: { taunt: original('rogue','cornered',1), plead: short('rogue','next','下一个别是我。'), calm: original('rogue','truth',1) },
    doubt: { taunt: original('rogue','challenge',2), plead: original('rogue','challenge'), calm: original('rogue','challenge',1), silent: original('rogue','cornered') },
    pass: { taunt: original('rogue','grudge',1), plead: original('rogue','lie'), calm: short('rogue','hurry','别磨蹭。'), silent: short('rogue','go','行吧，来。') },
  },
};

/** 沉默时连字幕也留空，避免语音引擎朗读舞台提示。 */
export function actCue(id: string, act: Act): Cue {
  if (act === 'silent' || !Object.hasOwn(dialogue,id)) return { text: '', audio: null };
  return dialogue[id as VoiceId].play[act];
}

/** 下家放过和质疑使用两组独立回应，未知旧角色不会借用其他人的音色。 */
export function replyCue(id: string, act: Act, challenge: boolean): Cue {
  if (!Object.hasOwn(dialogue,id)) return { text: '', audio: null };
  const lines = dialogue[id as VoiceId];
  return (challenge ? lines.doubt : lines.pass)[act];
}
