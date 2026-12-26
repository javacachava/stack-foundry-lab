import type {ReactNode} from 'react';
import {periodSchema,type Period} from './domain';
import type {Route,Translate} from './route';

export type ViewProps={t:Translate;route:Route;go:(next:Partial<Route>)=>void};

export function PageHead({title,intro,children}:{title:string;intro:string;children?:ReactNode}){
  return <div className="page-head">
    <div><h1>{title}</h1><p className="intro">{intro}</p></div>
    {children}
  </div>;
}

export function PeriodSelect({id,value,onChange,t}:{id:string;value:Period;onChange:(p:Period)=>void;t:Translate}){
  return <label className="field period-field" htmlFor={id}>
    <span>{t('Intervalo','Time range')}</span>
    <select id={id} value={value} onChange={e=>{const p=periodSchema.safeParse(e.target.value);if(p.success)onChange(p.data)}}>
      <option value="1h">{t('Última hora','Last 1 hour')}</option>
      <option value="6h">{t('Últimas 6 horas','Last 6 hours')}</option>
      <option value="24h">{t('Últimas 24 horas','Last 24 hours')}</option>
    </select>
  </label>;
}
