import {useState,type PointerEvent} from 'react';
import {ChevronDown} from 'lucide-react';
import {chartPoints,periodMinutes,plot,scalePoints,scaleY,scales,type Period} from './domain';
import type {Translate} from './route';

const axisLabels:Record<Period,[string,string]>={'1h':['−60 min','−30 min'],'6h':['−6 h','−3 h'],'24h':['−24 h','−12 h']};

function agoLabel(minutes:number,t:Translate){
  if(minutes<1)return t('ahora','now');
  if(minutes<60)return t(`hace ${Math.round(minutes)} min`,`${Math.round(minutes)} min ago`);
  return t(`hace ${Math.round(minutes/60)} h`,`${Math.round(minutes/60)} h ago`);
}

type ChartProps={name:'cpu'|'request';values:number[];period:Period;t:Translate};

/** Time series with a fixed, labelled axis. Pointer users get a read-out; everyone gets the summary and the table. */
export function Chart({name,values,period,t}:ChartProps){
  const [hover,setHover]=useState<number|null>(null);
  const unit=name==='cpu'?'%':'ms',scale=scales[name],prefix=name==='cpu'?'cpu':'request';
  const title=name==='cpu'?t('Uso de CPU','CPU utilization'):t('Duración de solicitudes','Request duration');
  const last=values.length-1,points=chartPoints(values,scale.max);
  const at=(i:number)=>({left:`${(i/last)*100}%`,top:`${(scaleY(values[i],scale.max)/plot.height)*100}%`});
  const range=`${Math.min(...values)}–${Math.max(...values)} ${unit}`;
  const description=t(`Muestras ficticias de ${period}: ${values.join(', ')} ${unit}.`,`Fictional ${period} samples: ${values.join(', ')} ${unit}.`);
  const move=(e:PointerEvent<HTMLDivElement>)=>{
    const box=e.currentTarget.getBoundingClientRect();
    const x=Math.min(Math.max((e.clientX-box.left)/box.width,0),1);
    setHover(Math.round(x*last));
  };
  return <article className="chart-panel" data-series={name}>
    <div className="panel-head">
      <h3><span className="swatch" aria-hidden="true"/>{title}</h3>
      <span className="tag">{t('Datos de ejemplo','Sample data')}</span>
    </div>
    <div className="plot-wrap">
      <ul className="y-axis" aria-hidden="true">{scale.ticks.map(v=><li key={v} style={{top:`${(scaleY(v,scale.max)/plot.height)*100}%`}}>{v}</li>)}</ul>
      <div className="plot" onPointerMove={move} onPointerDown={move} onPointerLeave={()=>setHover(null)}>
        <div className="plot-clip" key={`clip-${period}`}>
          <svg className="chart" viewBox={`0 0 ${plot.width} ${plot.height}`} preserveAspectRatio="none" role="img" aria-labelledby={`${prefix}-title ${prefix}-desc`}>
            <title id={`${prefix}-title`}>{title}, {t('datos ficticios','fictional data')}</title>
            <desc id={`${prefix}-desc`}>{description}</desc>
            <defs><linearGradient id={`${prefix}-fill`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".38"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
            {scale.ticks.map(v=><line className={v===0?'grid base':'grid'} key={v} x1="0" x2={plot.width} y1={scaleY(v,scale.max)} y2={scaleY(v,scale.max)}/>)}
            <polygon className="chart-area" points={`0,${plot.height} ${points} ${plot.width},${plot.height}`} fill={`url(#${prefix}-fill)`}/>
            <polyline className="chart-line" points={points}/>
          </svg>
        </div>
        <span className="end-dot" key={`dot-${period}`} style={at(last)} aria-hidden="true"/>
        {hover!==null&&<>
          <span className="cursor" style={{left:at(hover).left}} aria-hidden="true"/>
          <span className="hover-dot" style={at(hover)} aria-hidden="true"/>
          <span className={`tip${hover<2?' start':hover>last-2?' end':''}`} style={at(hover)} aria-hidden="true">
            <strong>{values[hover]}<small>{` ${unit}`}</small></strong>
            <span>{agoLabel((periodMinutes[period]*(last-hover))/last,t)}</span>
          </span>
        </>}
      </div>
      <div className="x-axis" aria-hidden="true"><span>{axisLabels[period][0]}</span><span>{axisLabels[period][1]}</span><span>{t('ahora','now')}</span></div>
    </div>
    <p className="chart-summary">{t(`Muestras ficticias de ${period}: ${range}, final ${values[last]} ${unit}.`,`Fictional ${period} samples: ${range}, final ${values[last]} ${unit}.`)}</p>
    <details className="chart-details">
      <summary><ChevronDown size={16} aria-hidden="true"/>{name==='cpu'?t('Ver datos de CPU de ejemplo','View sample CPU data'):t('Ver datos de duración de solicitudes','View sample request duration data')}</summary>
      <table>
        <caption>{t(`Muestras ficticias de ${title.toLowerCase()} para ${period} (${unit})`,`Fictional ${title.toLowerCase()} samples for ${period} (${unit})`)}</caption>
        <thead><tr><th scope="col">{t('Muestra','Sample')}</th><th scope="col">{title} ({unit})</th></tr></thead>
        <tbody>{values.map((v,i)=><tr key={i}><th scope="row">{String(i+1).padStart(2,'0')}</th><td>{v}</td></tr>)}</tbody>
      </table>
    </details>
  </article>;
}

/** Small trend line for a KPI tile, drawn on the same 0-max scale as the full chart. */
export function Spark({values,max}:{values:number[];max:number}){
  const pts=scalePoints(values,120,40,max,4).join(' ');
  return <svg className="spark" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <polygon className="spark-area" points={`0,40 ${pts} 120,40`}/>
    <polyline className="spark-line" points={pts}/>
  </svg>;
}

/** Segmented usage bar; the number next to it carries the value for assistive technology. */
export function Gauge({value}:{value:number}){
  return <div className="gauge" aria-hidden="true"><span style={{width:`${value}%`}}/></div>;
}
