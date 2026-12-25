import { useCallback, useEffect, useRef, useState } from 'react';
import { voice } from '../audio';
import { useGame } from '../store';

/** 试听仅属于当前页面，避免占用牌桌的台词队列。调用方传入已解析的资源地址。 */
export function usePreview(isVoice: boolean) {
  const volume = useGame(s => s.volume);
  const voiceOn = useGame(s => s.voiceOn);
  const muted = !volume || (isVoice && !voiceOn);
  const [playing, setPlaying] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  /** 切换、停止和关闭页面均取消旧音频的更新，避免迟到的事件抢占新播放。 */
  const stop = useCallback(() => {
    const old = audio.current;
    audio.current = null;
    if (old) {
      old.onended = old.onerror = old.ontimeupdate = null;
      old.pause();
    }
    setPlaying(null);
    setProgress(0);
    setFailed(false);
  }, []);

  // 关闭面板或离开网页后不再继续朗读。
  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, [stop]);

  // 试听跟随主音量，语音关闭时仍允许单独听音效。
  useEffect(() => {
    if (muted) stop();
    else if (audio.current) audio.current.volume = .9 * volume;
  }, [muted, volume, stop]);

  /** 同一条再点停止。浏览器拒绝播放时保留重试入口。 */
  function play({key,src}:{key:string;src:string}) {
    stop();
    if (muted || playing === key) return;
    voice.stop();
    const el = new Audio(src);
    audio.current = el;
    el.volume = .9 * volume;
    el.ontimeupdate = () => {
      if (el.duration > 0 && audio.current === el) setProgress(el.currentTime / el.duration);
    };
    el.onended = stop;
    const fail = () => {
      if (audio.current !== el) return;
      stop();
      setFailed(true);
    };
    el.onerror = fail;
    setPlaying(key);
    void el.play().catch(fail);
  }

  const notice = !volume ? '请先调高主音量' : muted ? '请先在设置中开启语音' : failed ? '播放失败，请重试' : '';
  return { play, playing, progress, stop, muted, notice };
}
