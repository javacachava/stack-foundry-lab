import {CircleCheck,TriangleAlert} from 'lucide-react';
import {eventsFor,services,type ServiceId} from './domain';
import {ServiceMark} from './brand';
import {serviceEnvironment,serviceRole} from './copy';
import {PageHead,type ViewProps} from './shared';

export function Services({t,openLogs}:ViewProps&{openLogs:(id:ServiceId)=>void}){
  return <section>
    <PageHead title={t('La capa de servicios.','The service layer.')} intro={t('Un inventario ficticio para explorar la interfaz.','A fictional inventory for exploring the interface.')}>
      <span className="tag">{t('Estados y valores simulados','Simulated states and values')}</span>
    </PageHead>
    <div className="panel list-panel">
      <div className="panel-head">
        <h2>{t('Servicios de ejemplo','Sample services')}</h2>
        <p className="panel-note">{t('Cada servicio conserva su color en los registros y en la topología.','Each service keeps its colour in the logs and in the topology.')}</p>
      </div>
      <div className="service-list">
        {services.map(s=>{
          const ev=eventsFor(s.id);
          return <article className="service-row" data-service={s.id} key={s.id}>
            <ServiceMark id={s.id}/>
            <div className="service-main"><h3>{s.name}</h3><small>{serviceRole(s.id,t)}</small></div>
            <div className="service-meta">
              <span className="service-environment">{serviceEnvironment(s.id,t)}</span>
              <span className="service-state"><CircleCheck size={16} aria-hidden="true"/>{t('Ejemplo: listo','Sample: ready')}</span>
              <span className="service-events">
                <strong>{ev.total}</strong>
                <span>{t(ev.total===1?'evento en 24 h':'eventos en 24 h',ev.total===1?'event in 24 h':'events in 24 h')}</span>
                {ev.warn>0&&<span className="log-level warn"><TriangleAlert size={13} aria-hidden="true"/>{t(ev.warn===1?'1 aviso':`${ev.warn} avisos`,ev.warn===1?'1 warning':`${ev.warn} warnings`)}</span>}
              </span>
            </div>
            <button type="button" className="service-action" aria-label={t(`Ver registros de ejemplo de ${s.name}`,`View sample logs for ${s.name}`)} onClick={()=>openLogs(s.id)}>{t('Ver registros de ejemplo','View sample logs')}</button>
          </article>;
        })}
      </div>
    </div>
  </section>;
}
