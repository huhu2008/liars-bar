/**
 * 旁白配音表（Qwen Audio 3.1 Flash，音色：闻怀之，讲故事语气）。
 * 由 scripts/gen-vo-qwen.py 生成，缺文件时 voice 层会自动退回 TTS。
 */

import encounters from './encounterLines.json';
import type {Night} from '../vault';
import { asset } from './assetPath';

const VO = asset('vo-qwen');
export const MAX_ROUND = 40;

export interface Cue {
  text: string;
  audio: string | null;
}

function cue(text: string, audio: string | null): Cue {
  return { text, audio };
}

/** 长局超过四十轮后播通用录音，轮次数字仍由桌面显示。 */
export function roundCue(n: number): Cue {
  return n >= 1 && n <= MAX_ROUND
    ? cue(`第 ${n} 轮。`, `${VO}/narrator_round_${n}.mp3`)
    : cue('下一轮，重新发牌。', `${VO}/narrator_round_next.mp3`);
}

// 新事件暂用文字及设备朗读，不向本地包请求不存在的录音。
const nightWords: Partial<Record<Night, string>> = {
  death:'死神降临。本轮大小王都不能替你作证。',
  twin:'真假难辨。这一轮有两个点数算真。',
  greed:'贪婪之夜。除非只剩一张，每手至少出两张。',
  blood:'血色赌局。骗过去赚筹码，被抓就得付钱。'
};

/** 旧事件保留已录制的旁白；白名单外的值不生成路径也不朗读。 */
export function encounterCue(id: string): Cue | null {
  if (Object.hasOwn(nightWords,id)) return {text:nightWords[id as Night]!,audio:null};
  if (!Object.prototype.hasOwnProperty.call(encounters,id)) return null;
  return cue(encounters[id as keyof typeof encounters], `${VO}/narrator_encounter_${id}.mp3`);
}

export function rankCue(rank: string): Cue {
  const ok = /^([2-9]|10|J|Q|K|A)$/.test(rank);
  return ok ? cue(`点数 ${rank}。`, `${VO}/narrator_rank_0_${rank}.mp3`) : cue(`点数 ${rank}。`, null);
}

export const NARRATOR_CUES = {
  truth: cue('是真的。', `${VO}/narrator_truth_0.mp3`),
  lie: cue('他撒谎了。', `${VO}/narrator_lie_0.mp3`),

  bang: cue('砰！', `${VO}/narrator_bang_0.mp3`),
  empty: cue('空枪。', `${VO}/narrator_empty_0.mp3`),
  timeoutChallenge: cue('超时，自动质疑。', `${VO}/narrator_timeout_challenge_0.mp3`),
  timeoutPlay: cue('超时，自动出牌。', `${VO}/narrator_timeout_play_0.mp3`),
  timeoutSkip: cue('手里没牌了，过。', `${VO}/narrator_timeout_skip_0.mp3`),
  seat: cue('坐下吧。牌已经洗好了。', `${VO}/narrator_seat_0.mp3`),
  voiceOn: cue('语音已开启。', `${VO}/narrator_voice_on_0.mp3`),
  voiceOff: cue('语音已关闭。', `${VO}/narrator_voice_off_0.mp3`),
};

/** 赢家播报：6 个角色名 + 「有人」 */
export function winnerCue(id: string | null, name: string): Cue {
  const key = id && ['fox', 'raven', 'boar', 'cat', 'mage', 'rogue'].includes(id) ? id : 'someone';
  return cue(`${name}，是最后一个活着的人。`, `${VO}/narrator_win_0_${key}.mp3`);
}

/** 翻牌结算的旁白：直接报出出牌人的名字，不用「他」指代 */
export const REVEAL_CUES: Record<string, { lie: Cue; truth: Cue }> = {
  mage: {
    lie: cue('老法师·奥登撒谎了。', `${VO}/narrator_lie_mage.mp3`),
    truth: cue('老法师·奥登说的是真的。', `${VO}/narrator_truth_mage.mp3`),
  },
  rogue: {
    lie: cue('浪人·希拉撒谎了。', `${VO}/narrator_lie_rogue.mp3`),
    truth: cue('浪人·希拉说的是真的。', `${VO}/narrator_truth_rogue.mp3`),
  },
  fox: {
    lie: cue('狡狐·维克斯撒谎了。', `${VO}/narrator_lie_fox.mp3`),
    truth: cue('狡狐·维克斯说的是真的。', `${VO}/narrator_truth_fox.mp3`),
  },
  raven: {
    lie: cue('鸦先生撒谎了。', `${VO}/narrator_lie_raven.mp3`),
    truth: cue('鸦先生说的是真的。', `${VO}/narrator_truth_raven.mp3`),
  },
  boar: {
    lie: cue('屠夫·大壮撒谎了。', `${VO}/narrator_lie_boar.mp3`),
    truth: cue('屠夫·大壮说的是真的。', `${VO}/narrator_truth_boar.mp3`),
  },
  cat: {
    lie: cue('小猫·米拉撒谎了。', `${VO}/narrator_lie_cat.mp3`),
    truth: cue('小猫·米拉说的是真的。', `${VO}/narrator_truth_cat.mp3`),
  },
};
