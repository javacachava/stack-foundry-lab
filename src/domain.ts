import {z} from 'zod';
export const periodSchema=z.enum(['1h','6h','24h']);export type Period=z.infer<typeof periodSchema>;
export const viewSchema=z.enum(['overview','services','logs','infrastructure']);export type View=z.infer<typeof viewSchema>;
export const serviceSchema=z.enum(['gateway','app','worker','database','monitor']);export type ServiceId=z.infer<typeof serviceSchema>;
export const periodMinutes:Record<Period,number>={'1h':60,'6h':360,'24h':1440};
export const services=[{id:'gateway',name:'edge gateway'},{id:'app',name:'app atlas'},{id:'worker',name:'app ember'},{id:'database',name:'data store'},{id:'monitor',name:'metrics collector'}] as const;
export const data:Record<Period,{cpu:number[];req:number[];memory:number}>={
 '1h':{cpu:[22,26,24,32,28,37,31,29,35,30,33,29],req:[40,45,42,54,46,61,52,57,49,56,59,53],memory:43},
 '6h':{cpu:[29,24,31,26,35,38,30,33,26,37,32,35],req:[54,43,52,48,68,61,55,65,51,67,62,58],memory:47},
 '24h':{cpu:[18,22,28,24,21,33,41,35,28,36,31,34],req:[34,41,48,37,44,59,69,62,52,70,60,63],memory:51}
};
export const logs=[{age:7,service:'app',level:'INFO',key:'request'},{age:18,service:'gateway',level:'INFO',key:'route'},{age:43,service:'worker',level:'INFO',key:'task'},{age:85,service:'database',level:'INFO',key:'released'},{age:180,service:'monitor',level:'INFO',key:'metrics'},{age:325,service:'app',level:'WARN',key:'delay'},{age:510,service:'gateway',level:'INFO',key:'route'},{age:900,service:'worker',level:'INFO',key:'scheduled'},{age:1320,service:'database',level:'INFO',key:'connected'}] as const;
export type SampleLog=typeof logs[number];
export function filterLogs(period:Period,service:ServiceId|'all',level:'INFO'|'WARN'|'all',term:string,message:(log:SampleLog)=>string){const minutes=periodMinutes[period],q=term.trim().toLocaleLowerCase();return logs.filter(l=>l.age<=minutes&&(service==='all'||l.service===service)&&(level==='all'||l.level===level)&&`${message(l)} ${l.level} ${l.service} ${services.find(s=>s.id===l.service)?.name}`.toLocaleLowerCase().includes(q))}
export function average(values:number[]){return Math.round(values.reduce((sum,n)=>sum+n,0)/values.length)}
/** Fixed axis per metric so a period change moves the line, not the scale. */
export const scales={cpu:{max:50,ticks:[0,10,20,30,40,50]},request:{max:80,ticks:[0,20,40,60,80]}} as const;
export const plot={width:600,height:200,pad:8} as const;
const round=(n:number)=>Math.round(n*10)/10;
export function scaleY(value:number,max:number,height:number=plot.height,pad:number=plot.pad){return round(height-pad-(value/max)*(height-2*pad))}
export function scalePoints(values:number[],width:number,height:number,max:number,pad=0){return values.map((v,i)=>`${round(i*width/(values.length-1))},${scaleY(v,max,height,pad)}`)}
export function chartPoints(values:number[],max=100){return scalePoints(values,plot.width,plot.height,max,plot.pad).join(' ')}
/** Events a service has in the whole sample set (24 h), and how many of them are warnings. */
export function eventsFor(id:ServiceId){const own=logs.filter(l=>l.service===id);return {total:own.length,warn:own.filter(l=>l.level==='WARN').length}}
