"""从现有六人配音离线提取下颌开合与圆唇程度。运行需 FFmpeg 和 NumPy。"""
import base64
import hashlib
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import subprocess

import numpy as np

WEB = Path(__file__).resolve().parents[1] / 'apps' / 'web'
VOICES = WEB / 'public' / 'vo-qwen'
CAST = ('fox', 'raven', 'boar', 'cat', 'mage', 'rogue')
RATE = 16000
HOP = 320  # 每 20 毫秒采样一次，解码后不裁掉前导静音。


# 对照原声声谱逐段标注双唇接触区间（秒）。鼻音有持续低频，单靠音量会误张嘴。
CLOSURES = {
    'fox_pair_fox_raven_2': ('48bab007e6f393fa', [(1.685, 1.745)]),  # 没
    'fox_pair_fox_boar_1': ('ba8ef033c8c2d21f', [(1.61, 1.65)]),  # 枚
    'fox_pair_fox_boar_2': ('99f5370aa559b3ce', [(2.06, 2.09)]),  # 吗
    'boar_pair_fox_boar_2': ('f96b1bcdf3706731', [(1.52, 1.55)]),  # 巴
    'fox_pair_fox_cat_1': ('10a4c35d521f3965', [(1.95, 1.995)]),  # 么
    'cat_pair_fox_cat_1': ('915cade0b7a9193b', [(1.23, 1.27)]),  # 吧
    'cat_pair_fox_cat_2': ('b3700734b468e176', [(1.465, 1.51)]),  # 牌
    'cat_pair_fox_cat_3': ('2b4a0336c031d1de', [(0.55, 0.593)]),  # 票
    'fox_pair_fox_mage_2': ('16363989dc5b6720', [(0.325, 0.375)]),  # 表
    'fox_pair_fox_mage_3': ('23504ce2f6eb2a17', [(2.095, 2.14)]),  # 吗
    'fox_pair_fox_rogue_2': ('f611f4085b6407d2', [(1.97, 2.015)]),  # 兵
    'rogue_pair_fox_rogue_3': ('580dd8373d97b76b', [(1.29, 1.345)]),  # 马
    'boar_pair_raven_boar_3': ('1da0d2dee760869c', [(0.19, 0.24)]),  # 不
    'mage_pair_raven_mage_1': ('c96269264df0bd7a', [(0.255, 0.3)]),  # 比
    'mage_pair_raven_mage_2': ('dea861826c419586', [(1.795, 1.845)]),  # 不
    'rogue_pair_raven_rogue_1': ('5cc2f066600e09f8', [(0.835, 0.882), (1.31, 1.39)]),  # 不、门
    'rogue_pair_raven_rogue_3': ('ab9cf28b21cfaf98', [(2.295, 2.345), (2.94, 3.035)]),  # 没、名
    'cat_pair_boar_cat_1': ('1e0a95e496283bd6', [(0.47, 0.52)]),  # 不
    'boar_pair_boar_cat_2': ('345253934bcc3301', [(0.19, 0.23)]),  # 么
    'cat_pair_boar_cat_2': ('964b8a46baefd191', [(0.095, 0.145), (1.995, 2.05)]),  # 门、没
    'mage_pair_boar_mage_2': ('e2cfec34c0ab91c1', [(0.705, 0.78)]),  # 明
    'mage_pair_boar_mage_3': ('e4888255d076d9d4', [(1.3, 1.34)]),  # 明
    'boar_pair_boar_rogue_1': ('f62209f58f37920d', [(0.86, 0.94)]),  # 磨
    'rogue_pair_boar_rogue_1': ('4060edd2090cb86e', [(0.385, 0.425)]),  # 把
    'rogue_pair_boar_rogue_2': ('6d1a02b77972824f', [(1.205, 1.275)]),  # 没
    'boar_pair_boar_rogue_3': ('d0b6cabe7e3c78f1', [(0.625, 0.68)]),  # 吧
    'mage_pair_cat_mage_1': ('648b8a8be6b6038e', [(1.43, 1.48)]),  # 片
    'rogue_pair_cat_rogue_3': ('b445d1ea7246a541', [(0.505, 0.545), (1.665, 1.725)]),  # 买、们
    'rogue_pair_mage_rogue_1': ('34837e2d5f5349e7', [(0.625, 0.67)]),  # 没
    'cat_pair_raven_cat_3': ('7a9efccf6ffae5cc', [(.275, .315), (.465, .515)]),  # 等爸爸
    'fox_pair_fox_rogue_1': ('080a0531e885a358', [(.075, .175)]),  # 门外
    'mage_pair_fox_mage_1': ('0c24e1c25f7eafa4', [(.410, .465), (1.420, 1.505), (1.995, 2.185)]),  # 表、每、慢
    'rogue_pair_fox_rogue_1': ('9e62341c9345c3c2', [(.035, .085), (1.305, 1.355)]),  # 别、把
    'boar_pair_raven_boar_2': ('e9c856c95ac6f0fa', [(.375, .475), (2.055, 2.105)]),  # 面、没
}


def close_lips(path, jaw, rounded):
    """双唇渐合，爆破后迅速释放。两侧保留短过渡，避免逐帧硬切。"""
    # 如果重新配音，拒绝把旧时间码套到不同的音频上。
    key = path.stem
    if key not in CLOSURES:
        return
    checksum, contacts = CLOSURES[key]
    if not hashlib.sha256(path.read_bytes()).hexdigest().startswith(checksum):
        raise ValueError(f'{key} 配音已更新，请复核闭唇区间')
    times = np.arange(len(jaw)) * HOP / RATE
    for start, end in contacts:
        if not 0 <= start < end <= times[-1]:
            raise ValueError(key)
        # 预留两帧给游戏内下颌阻尼，补偿短促爆破音接触时仍未闭拢的延迟。
        weight = np.clip(np.maximum((start - .04 - times) / .032, (times - end) / .025), 0, 1)
        weight = weight ** 2 * (3 - 2 * weight)
        jaw *= weight
        rounded *= weight


def analyse(path):
    """以 40 毫秒汉宁窗测响度和频带比例，中心对齐每一帧的媒体时间。"""
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'])
    audio = np.frombuffer(raw, dtype='<f4')
    if not audio.size or not np.isfinite(audio).all():
        raise ValueError(path)
    samples = np.pad(audio, HOP)
    frames = np.lib.stride_tricks.sliding_window_view(samples, 2 * HOP)[::HOP]
    spectrum = np.abs(np.fft.rfft(frames * np.hanning(2 * HOP))) ** 2
    freq = np.fft.rfftfreq(2 * HOP, 1 / RATE)

    def power(lo, hi):
        """按频段累加能量，忽略低频底噪。"""
        return spectrum[:, (freq >= lo) & (freq < hi)].sum(axis=1)

    low, mid, high = power(75, 900), power(900, 2400), power(2400, 7000)
    # 齿音能量高但开口小；按每句自身响度归一化，避免角色音量影响幅度。
    volume = np.sqrt(low + mid + .12 * high)
    peak = np.percentile(volume, 97)
    if peak <= 0:
        raise ValueError(path)
    db = 20 * np.log10(np.maximum(volume / peak, 1e-7))
    jaw = np.clip((db + 34) / 34, 0, 1) ** 1.35
    # 低频占优时略收圆，擦音时放松，静音必须完全归零。
    rounded = np.clip((low / (low + mid + high + 1e-8) - .35) * 1.65, 0, 1)
    rounded *= np.minimum(jaw * 3, 1)
    close_lips(path, jaw, rounded)
    # 高低半字节分别编码开合和圆唇，浏览器只解当前台词。
    packed = (np.rint(jaw * 15).astype('uint8') << 4) | np.rint(rounded * 15).astype('uint8')
    return path.stem, base64.b64encode(packed).decode('ascii')


def verify_contacts(tracks):
    """校验最终量化数据，防止录音缺失、标注重叠或下一音节被压掉。"""
    for key, (_, contacts) in CLOSURES.items():
        samples = np.frombuffer(base64.b64decode(tracks[key]), dtype=np.uint8)
        times = np.arange(len(samples)) * HOP / RATE
        previous = -1
        for start, end in contacts:
            held = samples[(times >= start) & (times <= end)]
            released = samples[(times > end) & (times <= end + .22)] >> 4
            if start <= previous or not held.size or held.any():
                raise ValueError(f'{key} 在 {start} 秒没有独立闭唇')
            if not released.size or released.max() < 3:
                raise ValueError(f'{key} 在 {end} 秒后未重新开口')
            previous = end


def main():
    """按文件名稳定输出，旁白不参与角色口型。"""
    files = sorted(p for role in CAST for p in VOICES.glob(role + '_*.mp3'))
    if any(not any(p.name.startswith(role + '_') for p in files) for role in CAST):
        raise ValueError('缺少角色配音')
    with ThreadPoolExecutor(max_workers=6) as pool:
        tracks = dict(pool.map(analyse, files))
    verify_contacts(tracks)
    output = WEB / 'src' / 'audio' / 'speechFrames.json'
    output.write_text(json.dumps({'fps': RATE // HOP, 'tracks': tracks}, indent=2) + '\n')
    print(f'{len(tracks)} 条角色配音，{output.stat().st_size} 字节')


if __name__ == '__main__':
    main()
