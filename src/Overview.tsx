import {average,data,filterLogs,scales,services} from './domain';
import {Level,ServiceDot,ServiceMark} from './brand';
import {Chart,Gauge,Spark} from './charts';
import {displayName,logMessage} from './copy';
import {PageHead,PeriodSelect,type ViewProps} from './shared';

export function Overview({t,route,go,openLogs}:ViewProps&{openLogs:()=>void}){
  const d=data[route.period];
  const recent=filterLogs(route.period,'all','all','',l=>logMessage(l,t)).slice(0,4);
  return <section>
    <PageHead title={t('Infraestructura a la vista.','Infrastructure in view.')} intro={t('Un espacio de observación para un entorno de ejemplo.','An observation space for a sample environment.')}>
      <PeriodSelect id="period" value={route.period} onChange={period=>go({period})} t={t}/>
    </PageHead>
    <h2 className="sr-only">{t('Instantánea del entorno','Environment snapshot')}</h2>
    <div className="metrics">
      <article className="metric" data-kind="services">
        <span className="metric-label"><span className="swatch" aria-hidden="true"/>{t('Servicios','Services')}</span>
        <strong className="metric-value">{services.length}</strong>
        <p className="metric-note">{t('Servicios en el conjunto de ejemplo','Services in example set')}</p>
        <div className="mark-row" aria-hidden="true">{services.map(s=><ServiceMark key={s.id} id={s.id} size="sm"/>)}</div>
      </article>
      <article className="metric" data-kind="cpu">
        <span className="metric-label"><span className="swatch" aria-hidden="true"/>{t('Uso de CPU','CPU utilization')}</span>
        <strong className="metric-value">{average(d.cpu)}<small>%</small></strong>
        <p className="metric-note">{t('Promedio de ejemplo','Sample average')}</p>
        <Spark values={d.cpu} max={scales.cpu.max}/>
      </article>
      <article className="metric" data-kind="memory">
        <span className="metric-label"><span className="swatch" aria-hidden="true"/>{t('Memoria usada','Memory used')}</span>
        <strong className="metric-value">{d.memory}<small>%</small></strong>
        <p className="metric-note">{t('Asignación de ejemplo','Sample allocation')}</p>
        <Gauge value={d.memory}/>
      </article>
      <article className="metric" data-kind="request">
        <span className="metric-label"><span className="swatch" aria-hidden="true"/>{t('Duración media','Average duration')}</span>
        <strong className="metric-value">{average(d.req)}<small>ms</small></strong>
        <p className="metric-note">{t('Solicitudes de ejemplo','Sample requests')}</p>
        <Spark values={d.req} max={scales.request.max}/>
      </article>
    </div>
    <div className="section-head">
      <h2>{t('Patrones en el tiempo','Patterns over time')}</h2>
      <p>{t('Los valores ilustrativos cambian según el intervalo elegido.','Illustrative values change with the selected range.')}</p>
    </div>
    <div className="charts">
      <Chart name="cpu" values={d.cpu} period={route.period} t={t}/>
      <Chart name="request" values={d.req} period={route.period} t={t}/>
    </div>
    <section className="panel recent" aria-labelledby="recent-title">
      <div className="panel-head">
        <h2 id="recent-title">{t('Eventos recientes','Recent events')}</h2>
        <button type="button" className="text-button" onClick={openLogs}>{t('Ver todos los registros','View all logs')}</button>
      </div>
      <ul className="recent-list">
        {recent.map(l=><li className="recent-row" key={`${l.service}-${l.age}`}>
          <span className="log-time">{t(`Hace ${l.age} min*`,`${l.age}m ago*`)}</span>
          <strong className="log-service"><ServiceDot id={l.service}/>{displayName(l.service)}</strong>
          <Level level={l.level}/>
          <span className="log-message">{logMessage(l,t)}</span>
        </li>)}
      </ul>
      <p className="sample-time-note">{t('* Relativo a la instantánea de ejemplo; no es en vivo.','* Relative to the sample snapshot; not live.')}</p>
    </section>
  </section>;
}
