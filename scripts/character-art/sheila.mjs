// 通过编辑器公开控件恢复浪人样板，保留导出许可弹窗给用户确认。
export async function restore(p){
 const wait=ms=>p.waitForTimeout(ms);
 const btn=name=>p.getByRole('button',{name,exact:true}).first().click({timeout:8000});
 const tab=name=>p.getByText(name,{exact:true}).first().click({timeout:8000});
 const pick=t=>p.locator('button[title="'+t+'"],button[aria-label="'+t+'"]').first().click({timeout:8000});
 // 逐个设置并提交滑块，折叠分组需要先展开。
 async function tune(values){
 for(const [name,v] of Object.entries(values)){
 const el=p.locator('input[type=range][aria-label="'+name+'"]').first();await el.evaluate(e=>{for(let t=e.parentElement;t;t=t.parentElement)if(t.tagName==='DETAILS')t.open=true});
 await el.fill(String(v),{timeout:5000});await el.dispatchEvent('change');await wait(330)}
 }
 await p.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:90000});
 await btn('Face');await tune({'Proportions Face width':-22,'Brows Arch':79,'Brows Brow height':-19,'Brows Brow projection':22,'Cheeks Cheekbone prominence':75,'Cheeks Cheekbone height':28,'Cheeks Cheek fullness':-33,'Jaw and chin Jaw width':-73,'Jaw and chin Chin width':-69,'Jaw and chin Chin length':-32,'Nose Length':-19,'Nose Nostril width':-15,'Nose Tip angle':14,'Mouth Upper lip fullness':31,'Mouth Lower lip fullness':-7,'Mouth Width':39,'Mouth Corner height':96});
 await btn('Eyes');await tab('Shape');await tune({'Eyes Outer tilt':68,'Eyes Corner span':44,'Eyes Eye size':28,'Eyes Opening':-5,'Outer corner height':20,'Eyelash upper length':.81,'Eyelash thickness':.84,'Eyelash outer sweep':.85,'Eyelash curl':.71});
 await btn('Style');await tune({'Melanin':16,'Warmth':21,'Freckle clusters':57,'Freckle density':31,'Freckle size':128,'Freckle depth':65});await tab('Makeup');
 for(const k of ['Cat Eye','Angled','Cupid'])await pick(k);
 await tune({'Lips metalness':.06,'Lips roughness':.46,'Lips opacity':.49,'Eyes edge definition':.81,'Blush intensity':.52});
 await btn('Face');await tab('Expression');await tune({'Brows Outer brow raise':.32,'Brows Knit brows':.4,'Eyes Squint':.49,'Mouth Smile':.25});
 // 使用本地原创发束配方，保留官方来源提示，不调用导出功能。
 await btn('Hair');
 const chooser=p.waitForEvent('filechooser',{timeout:8000});
 await btn('Import');
 const {fileURLToPath}=await import('node:url');
 await (await chooser).setFiles(fileURLToPath(new URL('../../release/Sheila-Auburn-326.locks.json',import.meta.url)));
 await btn('Apply hairstyle');
 await tab('Brows & lashes');
 await tab('Shape and thickness');
 await tune({'Inner end spacing':-21,'Inner end height':-24,'Arch position':18,'Arch lift':34,'Arch sharpness':61,'Inner thickness':72,'Arch thickness':47,'Tail thickness':22,'Strand thickness':42});
 await btn('Hair');await tab('Brows & lashes');
 await tune({'Density':95,'Brow fill':62,'Brow length':22,'Brow softness':14});
}
