// 在真实 Chrome 音频时钟上检查六名角色，不向项目插入运行时测试开关。
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const frames = JSON.parse(await readFile('apps/web/src/audio/speechFrames.json', 'utf8'));
const names = (await readdir('apps/web/public/vo-qwen')).filter(name => /^(fox|raven|boar|cat|mage|rogue)_.*\.mp3$/.test(name));
assert.deepEqual(Object.keys(frames.tracks).sort(), names.map(name => name.slice(0, -4)).sort());
for (const name of names) {
  const bytes = Buffer.from(frames.tracks[name.slice(0, -4)], 'base64');
  assert.ok(bytes.some(n => n >> 4), name + ' 缺少开口帧');
}
console.log('录音与口型轨道一一对应', names.length);

const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.GAME_URL || 'http://localhost:5183/');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry => entry.name.includes('/src/audio/voice.ts')));
  // 使用正在运行的模块实例，避免开发服务器热更新后重复创建语音会话。
  const result = await page.evaluate(async () => {
    /** 动态导入当前浏览器实际使用的模块。 */
    const moduleOf = path => import(performance.getEntriesByType('resource').find(entry => entry.name.includes(path)).name);
    const { voice, sampleSpeech, setVoiceMasterVolume, NARRATOR } = await moduleOf('/src/audio/voice.ts');
    const { setTableSettingsOpen } = await moduleOf('/src/gameClock.ts');
    const { CHARACTERS, findAudioFor } = await moduleOf('/src/data/characters.ts');
    const records = [];
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    voice.stop();
    voice.setEnabled(true);
    setVoiceMasterVolume(1);
    for (const c of CHARACTERS) {
      // 逐句核对质疑音频，播放每人的首句，核对开口、停顿、跨座隔离和变速。
      c.lines.challenge.forEach((text, i) => {
        if (!findAudioFor(c, text)?.endsWith('/' + c.id + '_challenge_' + i + '.mp3')) throw Error(text);
      });
      const text = c.lines.challenge[0];
      const speaker = { name: c.name, pitch: 1, rate: 1 };
      const record = { id: c.id, start: 0, end: 0, peak: 0, anticipation: 0, min: 1, round: 0, frames: 0 };
      voice.setSpeed(c.id === 'raven' ? .7 : 1.5);
      const play = voice.speakAudio(text, speaker, findAudioFor(c, text), {
        onStart() { record.start++; },
        onEnd() { record.end++; },
      });
      const deadline = performance.now() + 8000;
      while (!record.end && performance.now() < deadline) {
        const speech = sampleSpeech(c.species);
        if (speech && record.start) {
          // 录音尚在静音段时，头肩可提前准备。验证预读信号与当前口型确实分开。
          record.anticipation = Math.max(record.anticipation, speech.emphasis - speech.open);
          record.frames++;
          record.peak = Math.max(record.peak, speech.open);
          record.min = Math.min(record.min, speech.open);
          record.round = Math.max(record.round, speech.round);
          if (sampleSpeech(c.species === 'fox' ? 'cat' : 'fox')) throw Error('台词串到其他角色');
          if (c.id === 'fox' && record.frames === 6) {
            const el = voice.audio;
            setTableSettingsOpen(true);
            const at = el.currentTime;
            await wait(140);
            if (!el.paused || Math.abs(el.currentTime - at) > .02) throw Error('暂停漂移');
            if (!sampleSpeech(c.species).interrupted || sampleSpeech(c.species).emphasis !== 0) throw Error('暂停仍触发重音');
            setTableSettingsOpen(false);
            setVoiceMasterVolume(0);
            if (!sampleSpeech(c.species).interrupted || sampleSpeech(c.species).emphasis !== 0) throw Error('静音仍触发重音');
            if (sampleSpeech(c.species).open !== 0) throw Error('静音仍在开口');
            setVoiceMasterVolume(1);
            // 音频恢复后，即使本帧音强为零，也要允许角色自然换气。
            if (!el.paused && el.readyState >= 2 && sampleSpeech(c.species).interrupted) throw Error('恢复后仍标记中断');
          }
        }
        await wait(10);
      }
      if (!record.end) throw Error('播放超时');
      await play;
      if (sampleSpeech(c.species)) throw Error('结束后轨道未清');
      if (!(record.anticipation > .1)) throw Error(c.id + ' 缺少头肩预备重音');
      records.push(record);
    }
    // 排队中的角色在旁白结束前不能开口，停止后也不能再次启动。
    const actor = CHARACTERS[0];
    let started = false;
    const intro = voice.speakAudio('旁白', NARRATOR, '/vo-qwen/narrator_timeout_challenge_0.mp3');
    const queued = voice.speakAudio('排队', actor, findAudioFor(actor, actor.lines.challenge[0]), {
      onStart() { started = true; },
    });
    await wait(90);
    if (sampleSpeech(actor.species)) throw Error('旁白串到角色');
    voice.stop();
    await Promise.all([intro, queued]);
    if (started || voice.audio) throw Error('停止未清除排队');
    return records;
  });
  console.table(result);
  assert.equal(result.length, 6);
  for (const row of result) {
    assert.equal(row.start, 1);
    assert.equal(row.end, 1);
    assert.ok(row.peak > .4 && row.min < .1 && row.round > 0 && row.frames > 4, row.id);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
