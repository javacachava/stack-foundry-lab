import {filterLogs,periodMinutes,services,type Period,type SampleLog,type ServiceId} from './domain';
import {Level,ServiceDot} from './brand';
import {displayName,logMessage} from './copy';
import {PageHead,PeriodSelect,type ViewProps} from './shared';
import type {LevelFilter,Translate} from './route';

type LogsProps=ViewProps&{
  service:ServiceId|'all';level:LevelFilter;term:string;expanded:number|null;
  setService:(v:ServiceId|'all')=>void;setLevel:(v:LevelFilter)=>void;setTerm:(v:string)=>void;setExpanded:(v:number|null)=>void;
  clear:()=>void;
};

/** Where each visible event sits inside the chosen range. Decorative: the list below says the same in words. */
function Timeline({items,period,t}:{items:readonly SampleLog[];period:Period;t:Translate}){
  const minutes=periodMinutes[period],start={'1h':'−60 min','6h':'−6 h','24h':'−24 h'}[period];
  return <div className="timeline" aria-hidden="true">
    <div className="tl-track">
      {items.map(l=><span className="tl-mark" data-service={l.service} data-level={l.level} key={`${l.service}-${l.age}`} style={{left:`${(1-l.age/minutes)*100}%`}}/>)}
    </div>
    <div className="tl-axis"><span>{start}</span><span>{t('ahora','now')}</span></div>
  </div>;
}

export function Logs({t,route,go,service,level,term,expanded,setService,setLevel,setTerm,setExpanded,clear}:LogsProps){
  const visible=filterLogs(route.period,service,level,term,l=>logMessage(l,t));
  const count=visible.length;
  return <section>
    <PageHead title={t('Sigue las señales.','Follow the signals.')} intro={t('Busca y filtra un conjunto de eventos ficticios de servicios.','Search and filter fictional service events.')}>
      <span className="tag">{t('Registros sintéticos','Synthetic logs')}</span>
    </PageHead>
    <div className="panel list-panel logs-panel">
      <div className="panel-head">
        <h2>{t('Registros de ejemplo','Sample logs')}</h2>
        <p className="panel-note">{t('Solo ejemplos locales','Local examples only')}</p>
      </div>
      <div className="log-tools">
        <PeriodSelect id="log-period" value={route.period} onChange={period=>go({period})} t={t}/>
        <label className="field"><span>{t('Servicio','Service')}</span>
          <select value={service} onChange={e=>setService(e.target.value as ServiceId|'all')}>
            <option value="all">{t('Todos los servicios','All services')}</option>
            {services.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="field"><span>{t('Nivel','Level')}</span>
          <select value={level} onChange={e=>setLevel(e.target.value as LevelFilter)}>
            <option value="all">{t('Todos los niveles','All levels')}</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
          </select>
        </label>
        <label className="field log-search-label"><span>{t('Buscar eventos','Search events')}</span>
          <input id="log-search" type="search" placeholder={t('Buscar mensaje o servicio','Search message or service')} value={term} onChange={e=>setTerm(e.target.value)}/>
        </label>
      </div>
      <Timeline items={visible} period={route.period} t={t}/>
      <div className="log-result-bar">
        <span role="status">{count} {t(count===1?'entrada de ejemplo':'entradas de ejemplo',count===1?'sample entry':'sample entries')}</span>
        <button type="button" className="text-button" disabled={service==='all'&&level==='all'&&!term} onClick={clear}>{t('Limpiar filtros','Clear filters')}</button>
      </div>
      <div className="log-columns" aria-hidden="true"><span>{t('Tiempo','Time')}</span><span>{t('Servicio','Service')}</span><span>{t('Nivel','Level')}</span><span>{t('Mensaje','Message')}</span></div>
      <div className="logs-list">
        {count?visible.map(l=><article className="log-row" key={`${l.service}-${l.age}`}>
          <span className="log-time">{t(`Hace ${l.age} min*`,`${l.age}m ago*`)}</span>
          <strong className="log-service"><ServiceDot id={l.service}/>{displayName(l.service)}</strong>
          <Level level={l.level}/>
          <span className="log-message">{logMessage(l,t)}</span>
          <button type="button" className="log-detail-button" aria-expanded={expanded===l.age} onClick={()=>setExpanded(expanded===l.age?null:l.age)}>{expanded===l.age?t('Ocultar contexto','Hide context'):t('Ver contexto','View context')}</button>
          {expanded===l.age&&<p className="log-detail-copy">{t(`Evento sintético de ${displayName(l.service)}, nivel ${l.level}, situado ${l.age} minutos antes de la instantánea. No representa actividad real.`,`Synthetic ${l.level} event from ${displayName(l.service)}, ${l.age} minutes before the snapshot. It does not represent real activity.`)}</p>}
        </article>):<p className="empty-state">{t('Ningún registro de ejemplo coincide con estos filtros.','No sample logs match these filters.')}</p>}
      </div>
      <p className="sample-time-note">{t('* Relativo a la instantánea de ejemplo; no es en vivo.','* Relative to the sample snapshot; not live.')}</p>
    </div>
  </section>;
}
