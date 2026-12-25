import { useRef, useState } from 'react';
import { exportBackup, maxBackupBytes, previewBackup, restoreBackup } from '../backup';
import { useGame } from '../store';
import { ModalDialog } from './ModalDialog';

/** 无效 JSON 和浏览器权限错误均不向玩家显示底层堆栈。 */
function explain(error:unknown){
  return error instanceof SyntaxError?'文件不是有效的 JSON。':error instanceof DOMException?'无法访问本地存储或文件。':
    error instanceof Error?error.message:'操作失败，请检查文件。';
}

/** 仅选角页可访问，离开时卸载待导入内容。 */
export function BackupPanel(){
  const menu=useGame(s=>s.screen==='select');
  const [open,setOpen]=useState(false);
  if(!menu)return null;
  return <>
    <button type="button" className="btn-ghost whitespace-nowrap" onClick={()=>setOpen(true)}>存档备份</button>
    {open&&<BackupDialog close={()=>setOpen(false)}/>}
  </>;
}

/** 文件留在本机，必须看过摘要并明确确认后才覆盖游戏存储。 */
function BackupDialog({close}:{close:()=>void}){
  const [pending,setPending]=useState<{text:string;info:ReturnType<typeof previewBackup>}|null>(null);
  const [notice,setNotice]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const ticket=useRef(0);
  /** 生成临时下载地址，稍后释放以兼容移动浏览器。 */
  function download(){
    try{
      const text=exportBackup();
      const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
      const link=document.createElement('a');
      link.href=url;link.download='liars-bar-'+Date.now()+'.json';link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setNotice('已请求下载。请妥善保管文件，续局中包含未公开的牌。');
    }catch(e){setNotice(explain(e))}
  }
  /** 连续选择文件时，仅最后一次读取可更新预览。 */
  async function choose(file:File|undefined){
    const current=++ticket.current;
    setConfirmed(false);setPending(null);setNotice('');
    if(!file)return;
    try{
      if(file.size>maxBackupBytes)throw Error('备份超过 8 MB。');
      const text=await file.text();
      if(current===ticket.current)setPending({text,info:previewBackup(text)});
    }catch(e){if(current===ticket.current)setNotice(explain(e))}
  }
  /** 全量替换后刷新，避免内存里的旧战绩、设置和收藏再次回写。 */
  function apply(){
    if(!pending||!confirmed)return;
    try{
      if(pending.info.resume&&!previewBackup(pending.text).resume){
        setConfirmed(false);setPending({text:pending.text,info:previewBackup(pending.text)});return;
      }
      restoreBackup(pending.text);window.location.reload();
    }catch(e){setNotice(explain(e));setConfirmed(false)}
  }
  const info=pending?.info;
  return <ModalDialog label="存档备份" className="fixed inset-0 grid place-items-center bg-black/75 p-3" onClose={close}>
    <section className="panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-brass-500/40 p-4 text-sm leading-relaxed text-amber-100">
      <header className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg text-brass-300">存档备份</h2>
        <button type="button" className="btn-ghost" onClick={close}>关闭</button></header>
      <p>备份本机战绩、收藏、回放、设置和有效续局。文件仅保存在你的设备上，续局自保存起 12 小时内有效。</p>
      <button type="button" className="btn-ghost my-3" onClick={download}>导出本机存档</button>
      <label className="block border-t border-brass-500/25 pt-3">选择备份文件（JSON，最多 8 MB）
        <input type="file" accept=".json,application/json" className="my-2 block w-full min-w-0 text-xs"
          onChange={e=>void choose(e.currentTarget.files?.[0])}/>
      </label>
      {info&&<div className="mt-3 space-y-2 rounded-lg bg-black/30 p-3">
        <p className="text-brass-300">备份于 {new Date(info.created).toLocaleString()} · {Object.keys(info.data).length} 项</p>
        <p>最近战绩 {info.records} 局 · 回放 {info.replays} 局 · 收藏片段 {info.clips} 个</p>
        <p>{info.skipped?'续局已过期，将跳过该局。':info.resume?'包含可继续的牌局。':'不含续局。'}</p>
        <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
          <span>我确认替换本机全部游戏存档。备份中缺少的项目也会被清除，完成后将刷新页面。</span></label>
        <button type="button" className="btn-ghost disabled:opacity-40" disabled={!confirmed} onClick={apply}>确认替换并刷新</button>
      </div>}
      {notice&&<p role="status" className="mt-3 text-brass-300">{notice}</p>}
    </section>
  </ModalDialog>;
}
