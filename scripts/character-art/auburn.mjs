// 从原创发束生成三股侧辫和不等长鬓发，单位为毫米。
import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../../release/',import.meta.url);
const hair=JSON.parse(await readFile(new URL('Sheila-Auburn-315.locks.json',root)));
Object.assign(hair,{name:'Sheila Auburn 326',color:'#57200e',rootColor:'#301612',accent:'#c15c26'});
for(const [i,lock] of hair.locks.entries()){
 const sweep=lock.name.startsWith('Sweep'),end=lock.points.at(-1);
 const braid=sweep||(end[0]<0&&end[2]>72&&end[1]<-150);
 // 保留头皮锚点，增加冠顶波纹和两侧发束间隙。
 for(const [j,p] of lock.points.entries()){
  if(j<2)continue;
  const [x,y,z]=p;
  if(y>45&&!sweep&&i%3!==0)p[1]+=Math.max(0,1-Math.abs(x+24)/130)*(6+5*Math.sin(i*.95+j*1.8));
  if(!sweep&&Math.abs(x)>72&&y>-100&&i%3!==0)p[0]+=Math.sign(x)*(6+10*Math.sin(i*.67+j*1.86));
  if(!braid&&i%3!==0&&y<0&&x>60){p[0]+=13*Math.sin(y*.067+i*.65);p[1]*=.83}
 }
 if(!braid)continue;
 const start=lock.points.findIndex(p=>p[1]<-72);
 if(start<1)continue;
 const phase=i%3*2*Math.PI/3;
 lock.points.length=start;
 lock.width=sweep?25:17;lock.depth=sweep?16:11;lock.variation=.24;lock.stagger=11;lock.tint=.08+.08*(i%3);
 // 横向正弦编织配合双频深度，穿插时发股始终分前后。
 for(let j=0;j<=19;j++){
  const t=j/19,angle=t*12+phase,scale=1-.32*t;
  lock.points.push([-84+14*t+scale*18*Math.sin(angle)+3*Math.sin(i),-76-t*213,47+126*Math.sin(t*1.52)**1.45+10*Math.sin(2*angle)+4*Math.cos(i)])
 }
}
// 额角处保留独立的回卷细发，避免剪影过于整齐。
for(let i=0;i<4;i++){
 const points=i<2?[[25,94,54],[12,112,78],[-28,114,94],[-64,93,97],[-90,63,91],[-112,44,73],[-119,54,57]]:[[29,92,50],[33,80,87],[37,65,94],[48,50,93],[64,38,82],[73,10,68],[78,-16,57]];
 for(const [j,p] of points.entries())if(j>1){p[1]+=i%2*4;p[0]-=i%2*3}
 hair.locks.push({name:'Copper curl '+i,points,width:16,depth:9,weight:14,variation:.32,stagger:9,tint:.13})
}
await writeFile(new URL('Sheila-Auburn-326.locks.json',root),JSON.stringify(hair))
