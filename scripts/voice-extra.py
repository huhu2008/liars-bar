"""仅增量合成剧情与点名配音，沿用项目千问音色，禁止覆盖原片。"""
import asyncio,ast,json,re,runpy,subprocess,math,array,os
from pathlib import Path
q=runpy.run_path(str(Path(__file__).with_name('gen-vo-qwen.py')))
web=q['ROOT']/'apps/web'
src=web/'src'
out=q['OUT']
names=dict(re.findall(r"    id: '(\w+)',[\s\S]*?\n    name: '([^']+)'",(src/'data/characters.ts').read_text()))
def rows(path):
    """只解析三列固定文案，避免复制两份故事源。"""
    return {k:ast.literal_eval(v) for k,v in re.findall(r'^  (\w+): *(\[.*\]),$',(src/path).read_text(),re.M)}
stories=rows('journey.ts')
talk=rows('data/tableTalk.ts')
jobs=[]
def add(id,actor,hero,kind,text):
    """将录音清单与运行时字幕逐条绑定。"""
    jobs.append(dict(id=id,actor=actor,hero=hero,kind=kind,text=text))
for hero,name in names.items():
    for i in range(2):
        add(f'narrator_story{i+1}_{hero}','narrator',hero,'story'+str(i+1),stories[hero][i])
    add(hero+'_hidden',hero,hero,'hidden',stories[hero][2])
    for i,kind in enumerate(['entry','exit']):
        add(hero+'_'+kind,hero,hero,kind,talk[hero][i])
    for target,label in names.items():
        if hero!=target:
            add(hero+'_grudge_'+target,hero,hero,'grudge',label+'，'+talk[hero][2])
    if hero in ('mage','rogue'):
        for kind,line in [('lie','撒谎了。'),('truth','说的是真的。'),('win','，是最后一个活着的人。')]:
            add('narrator_'+('win_0' if kind=='win' else kind)+'_'+hero,'narrator',hero,kind,name+line)
# 关系回应按角色独立录制，六段尾声仍由原酒馆旁白讲述。
bonds=json.loads((src/'data/bondLines.json').read_text())
for hero,items in bonds.items():
    for kind,line in items.items():
        actor='narrator' if kind=='epilogue' else hero
        add(f'{actor}_bond_{hero}_{kind}',actor,hero,kind,line)
# 每对角色三次交锋，每段两句。独立编号，新增故事不能改变已解锁的录音编号。
pairs=json.loads((src/'data/pairLines.json').read_text())
assert len({frozenset((a,b)) for a,b,_,_ in pairs})==15
for a,b,title,chapters in pairs:
    assert a in names and b in names and a!=b and len(chapters)==3
    for i,lines in enumerate(chapters):
        assert len(lines)==2
        for actor,line in zip([a,b],lines):
            add(f'{actor}_pair_{a}_{b}_{i+1}',actor,actor,'pair',line)
for key,line in json.loads((src/'data/encounterLines.json').read_text()).items():
    add('narrator_encounter_'+key,'narrator','narrator','encounter',line)
# 超长对局用统一报幕，精确轮次始终保留在牌桌和回放中。
for n in range(21,41):
    add(f'narrator_round_{n}','narrator','narrator','round',f'第 {n} 轮。')
add('narrator_round_next','narrator','narrator','round','下一轮，重新发牌。')
assert len(set(j['id'] for j in jobs))==225
(src/'data/extraVoice.ts').write_text('// 由 scripts/voice-extra.py 从角色与剧情原文生成。\nexport const extraVoices = [\n'+''.join('  '+json.dumps(j,ensure_ascii=False)+',\n' for j in jobs)+'];\n')
levels=dict(fox=-20.7,raven=-20.3,boar=-20,cat=-23.25,mage=-21.15,rogue=-22.85,narrator=-20.05)
async def record(job):
    """先校验 PCM，再按同角色旧片响度校正，预留峰值余量。"""
    dst=out/(job['id']+'.mp3')
    if dst.exists(): return
    actor=job['actor']
    cfg=q['VOICE_MAP'][actor].copy()
    mood={'pair':'像在酒桌边压低声音说话，节奏自然紧凑。','encounter':'简洁报幕，沉着，有悬念。','round':'简洁陈述轮次，不拖长停顿。','regular':'像跟熟客开玩笑，随意亲切。','bluff':'有些得意，带着一点笑意。','doubt':'调侃老对手。','rival':'轻声挑衅，不要喊。','friend':'像跟相识多年的知己说话，温和。','toast':'和老朋友碰杯，真诚亲切。','exit':'声音逐渐轻下来，像在告别。','grudge':'点名后停顿，压着火气，质问对方。','entry':'像在迎接老对手，带着挑衅。','hidden':'像对熟人说一个秘密。'}.get(job['kind'],'低缓自然地讲故事。')
    cfg['instruction']=cfg.get('instruction','')+mood
    pcm=await asyncio.wait_for(q['synth'](q['read_key'](),job['text'],cfg),50)
    data=array.array('h',pcm)
    assert len(data)>6000 and max(data)>100
    gain=min(29000/max(map(abs,data)),32768*10**(levels[actor]/20)/math.sqrt(sum(x*x for x in data)/len(data)))
    pcm=array.array('h',(round(x*gain) for x in data)).tobytes()
    tmp=dst.with_suffix('.partial')
    q['pcm_to_mp3'](pcm,tmp.with_suffix('.partial.mp3'))
    os.replace(tmp.with_suffix('.partial.mp3'),dst)
    print(job['id'],len(data)/24000,flush=True)
async def main():
    """先单条探测，再双路补录，服务报错时立即停止。"""
    missing=[j for j in jobs if not (out/(j['id']+'.mp3')).exists()]
    if missing: await record(missing[0])
    for i in range(1,len(missing),2):
        await asyncio.gather(*(record(j) for j in missing[i:i+2]))
if __name__=='__main__': asyncio.run(main())

def measure(path):
    """完整解码一次以获得有效时长，并排除全静音或损坏文件。"""
    raw=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(path),'-ac','1','-ar','22050','-f','s16le','-'])
    audio=array.array('h',raw)
    assert len(audio)>1000 and max(audio)>100,path
    return path.stem,round(len(audio)/22050,3)

def refresh():
    """由实存文件生成试听时长、口型和数量，保留音效统计。"""
    from concurrent.futures import ThreadPoolExecutor
    files=sorted(out.glob('*.mp3'))
    with ThreadPoolExecutor(max_workers=5) as pool:
        values=dict(pool.map(measure,files))
    assert all(j['id'] in values for j in jobs)
    path=src/'audio/durations.json'
    data=json.loads(path.read_text())
    data['voice']=values
    path.write_text(json.dumps(data,ensure_ascii=False,indent=0)+'\n')
    runpy.run_path(str(Path(__file__).with_name('analyze-voice.py')),run_name='__main__')
    print('完整解码',len(values),'新增',len(jobs))
if __name__=='__main__': refresh()
