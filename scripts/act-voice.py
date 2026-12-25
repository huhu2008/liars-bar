"""从游戏已有的六人录音抽取完整短句。仅在静音间隔切分，不拼字或使用云端服务。"""
from pathlib import Path
import importlib.util
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1] / 'apps/web'
VOICES = ROOT / 'public/vo-qwen'
# 时间以百分之一秒表示，起止点选在相邻句的自然停顿内。
CUTS = {
    'fox_act_agree': ('fox_grudge_0', 229, 326),       # 行啊。
    'fox_act_fine': ('fox_lie_0', 0, 72),             # 好吧好吧。
    'fox_act_ok': ('fox_cornered_0', 0, 62),           # 行吧。
    'fox_act_see': ('fox_cornered_0', 64, 126),        # 看牌。
    'fox_act_wait': ('fox_round_1_A', 99, 230),        # 都别急着表态。
    'raven_act_note': ('raven_witness_1', 0, 106),     # 我记下了。
    'raven_act_patience': ('raven_tension_0', 116, 336), # 总会有人先沉不住气。
    'raven_act_look': ('raven_cornered_1', 0, 56),     # 看。
    'boar_act_soft': ('boar_round_1_A', 88, 218),      # 谁也别欺负俺。
    'boar_act_no': ('boar_challenge_1', 0, 80),        # 俺不信！
    'boar_act_open': ('boar_challenge_1', 81, 133),    # 翻！
    'boar_act_go': ('boar_empty_1', 100, 246),         # 继续继续。
    'boar_act_kind': ('boar_duel_1', 133, 430),        # 俺真不想跟你抢这个。
    'boar_act_sigh': ('boar_cornered_1', 0, 70),       # 哎呀。
    'cat_act_guess': ('cat_lastCard_0', 84, 174),      # 要不要猜猜？
    'cat_act_lie': ('cat_challenge_0', 0, 88),         # 你在骗人。
    'cat_act_relax': ('cat_duel_1', 0, 155),          # 别紧张嘛。
    'cat_act_change': ('cat_duel_0', 193, 410),        # 要不要聊点别的？
    'mage_act_fine': ('mage_cornered_1', 98, 171),     # 好。
    'rogue_act_next': ('rogue_witness_1', 103, 222),   # 下一个别是我。
    'rogue_act_hurry': ('rogue_round_1_Q', 99, 201),   # 别磨蹭。
    'rogue_act_go': ('rogue_round_0_Q', 98, 262),      # 行吧，来。
}


def main():
    """保留原录音，生成有淡入淡出的短句，并将新口型轨道合入原清单。"""
    spec = importlib.util.spec_from_file_location('voice_frames', Path(__file__).with_name('analyze-voice.py'))
    frames = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(frames)
    output = ROOT / 'src/audio/speechFrames.json'
    data = json.loads(output.read_text())
    for name, (source, start, end) in CUTS.items():
        path = VOICES / (name + '.mp3')
        # 只在静音端点使用 10 毫秒淡变，保留每位角色已有的响度和语速。
        filters = f'atrim=start={start/100}:end={end/100},asetpts=PTS-STARTPTS,afade=in:d=0.01,afade=out:st={(end-start-1)/100}:d=0.01'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(VOICES / (source + '.mp3')),
                        '-af', filters, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '96k',
                        str(path)], check=True)
        key, encoded = frames.analyse(path)
        data['tracks'][key] = encoded
    data['tracks'] = dict(sorted(data['tracks'].items()))
    output.write_text(json.dumps(data, indent=2) + '\n')
    print('已生成短句', len(CUTS), '总录音',len(list(VOICES.glob('*.mp3'))), '总口型',len(data['tracks']))


if __name__ == '__main__':
    main()
