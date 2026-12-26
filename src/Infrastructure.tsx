import {ServiceMark} from './brand';
import type {ServiceId} from './domain';
import {PageHead,type ViewProps} from './shared';

function Node({id,kind,name,note}:{id:ServiceId;kind:string;name:string;note:string}){
  return <div className="topo-node" data-service={id}>
    <ServiceMark id={id}/>
    <div><span className="topo-kind">{kind}</span><strong>{name}</strong><small>{note}</small></div>
  </div>;
}

function Flow({label,arrow=true}:{label?:string;arrow?:boolean}){
  return <div className={`topo-link${arrow?' arrow':''}`} aria-hidden="true">{label&&<span>{label}</span>}</div>;
}

export function Infrastructure({t,go}:ViewProps){
  const label=t('Topología conceptual: la entrada se conecta a la aplicación; esta se conecta a la base de datos y al proceso de trabajo; el monitor observa el sistema.','Conceptual topology: the gateway connects to the application; the application connects to the database and worker; the monitor observes the system.');
  return <section>
    <PageHead title={t('Una imagen conectada.','A connected picture.')} intro={t('Una disposición ilustrativa de un sistema de ejemplo.','An illustrative layout of a sample system.')}>
      <span className="tag">{t('Diagrama conceptual','Conceptual diagram')}</span>
    </PageHead>
    <div className="panel list-panel topology-panel">
      <div className="panel-head">
        <h2>{t('Resumen de infraestructura','Infrastructure overview')}</h2>
        <p className="panel-note">{t('Diagrama estático, sin estado en vivo','Static diagram, no live status')}</p>
      </div>
      <p className="topology-intro">{t('Un flujo conceptual desde la entrada, a través de la aplicación, hasta los servicios de apoyo.','A conceptual flow from entry through the application to supporting services.')}</p>
      <div className="topology" role="img" aria-label={label}>
        <div className="topo-flow">
          <div className="topo-main">
            <Node id="gateway" kind={t('Entrada','Entry')} name="Gateway" note={t('Capa de entrada','Entry layer')}/>
            <Flow label={t('solicitudes','requests')}/>
            <Node id="app" kind={t('Aplicación','Application')} name="App" note={t('Servicio de ejemplo','Sample service')}/>
            <Flow arrow={false}/>
          </div>
          <div className="topo-branch">
            <div className="topo-branch-row"><Flow label={t('consultas','queries')}/><Node id="database" kind={t('Datos','Data')} name={t('Base de datos','Database')} note={t('Capa de datos','Data layer')}/></div>
            <div className="topo-branch-row"><Flow label={t('tareas','tasks')}/><Node id="worker" kind={t('Trabajos','Jobs')} name="Worker" note={t('Tareas en segundo plano','Background tasks')}/></div>
          </div>
        </div>
        <div className="topo-drops" aria-hidden="true"><span/><span/><span/></div>
        <div className="topo-monitor" data-service="monitor">
          <ServiceMark id="monitor"/>
          <div><span className="topo-kind">{t('Observa todo el sistema','Observes the whole system')}</span><strong>Monitor</strong><small>{t('Capa de observabilidad, ilustrativa','Observability layer, illustrative')}</small></div>
        </div>
      </div>
      <div className="diagram-foot">
        <span>{t('Solo conceptual','Concept only')}</span>
        <button type="button" className="text-button" onClick={()=>go({view:'services'})}>{t('Ver servicios de ejemplo','View sample services')}</button>
      </div>
    </div>
  </section>;
}
