import {useCallback,useEffect,useState} from 'react';
import {Info,LayoutDashboard,Network,ScrollText,Server} from 'lucide-react';
import type {ServiceId,View} from './domain';
import {fromHash,toHash,type LevelFilter,type Route,type Translate} from './route';
import {Overview} from './Overview';
import {Services} from './Services';
import {Logs} from './Logs';
import {Infrastructure} from './Infrastructure';

const navViews:View[]=['overview','services','logs','infrastructure'];
const icons=[LayoutDashboard,Server,ScrollText,Network];

export function App(){
  const [route,setRoute]=useState(fromHash);
  const [service,setService]=useState<ServiceId|'all'>('all');
  const [level,setLevel]=useState<LevelFilter>('all');
  const [term,setTerm]=useState('');
  const [expanded,setExpanded]=useState<number|null>(null);
  const en=route.locale==='en';
  const t=useCallback<Translate>((es,english)=>en?english:es,[en]);
  const labels:Record<View,string>={overview:t('Resumen','Overview'),services:t('Servicios','Services'),logs:t('Registros','Logs'),infrastructure:t('Infraestructura','Infrastructure')};

  const go=(next:Partial<Route>)=>{
    const nextRoute={...route,...next};
    history.pushState(null,'',toHash(nextRoute));
    setRoute(nextRoute);
  };
  useEffect(()=>{
    const handler=()=>setRoute(fromHash());
    window.addEventListener('hashchange',handler);
    return()=>window.removeEventListener('hashchange',handler);
  },[]);
  useEffect(()=>{
    document.documentElement.lang=route.locale;
    document.title=en?'Stack Foundry Lab — infrastructure study':'Stack Foundry Lab — estudio de infraestructura';
  },[route.locale,en]);

  const clearFilters=()=>{setService('all');setLevel('all');setTerm('');setExpanded(null)};
  /** Opening the logs from another view resets the filters and moves focus to where the person will act next. */
  const openLogs=(id:ServiceId|'all',focus:'search'|'main')=>{
    setService(id);setLevel('all');setTerm('');setExpanded(null);
    go({view:'logs'});
    requestAnimationFrame(()=>document.getElementById(focus==='search'?'log-search':'main')?.focus());
  };
  const props={t,route,go};

  return <>
    <a className="skip-link" href="#main">{t('Saltar al contenido','Skip to content')}</a>
    <div className="review-bar" role="region" aria-label={t('Aviso de revisión local','Local review notice')}>
      <p><span className="pulse" aria-hidden="true"/>{t('Revisión local con datos sintéticos','Local review with synthetic data')}</p>
      <div className="review-actions">
        <button type="button" onClick={()=>go({locale:en?'es':'en'})} aria-label={en?'ES: Leer en español':'EN: Read in English'}>{en?'ES':'EN'}</button>
        {import.meta.env.DEV&&<a href={`https://oliverascencio.com/${en?'en/':''}work/stack-foundry-lab/`}>{t('Caso del portafolio','Portfolio case')}</a>}
      </div>
    </div>
    <header className="app-header">
      <a className="brand" href={toHash({...route,view:'overview'})} onClick={e=>{e.preventDefault();go({view:'overview'})}}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="36" height="36"/>
        <span><strong>Stack Foundry</strong><small>{t('Laboratorio de observabilidad','Observability lab')}</small></span>
      </a>
      <nav className="main-nav" aria-label={t('Navegación principal','Main navigation')}>
        {navViews.map((view,i)=>{
          const Icon=icons[i];
          return <button type="button" className="tab" aria-current={route.view===view?'page':undefined} onClick={()=>go({view})} key={view}>
            <Icon size={19} aria-hidden="true"/><span>{labels[view]}</span>
          </button>;
        })}
      </nav>
      <span className="env-chip"><span className="pulse" aria-hidden="true"/>{t('Entorno de ejemplo','Sample environment')}</span>
    </header>
    <main className="workspace" id="main" tabIndex={-1}>
      <div className="notice">
        <Info size={18} aria-hidden="true"/>
        <p><strong>{t('Telemetría ilustrativa.','Illustrative telemetry.')}</strong> {t('Todos los servicios, métricas y registros son ficticios. Esta vista no tiene conexión en vivo.','All services, metrics and logs are fictional. This view has no live connection.')}</p>
      </div>
      <div className="view" key={route.view}>
        {route.view==='overview'&&<Overview {...props} openLogs={()=>openLogs('all','main')}/>}
        {route.view==='services'&&<Services {...props} openLogs={id=>openLogs(id,'search')}/>}
        {route.view==='logs'&&<Logs {...props} service={service} level={level} term={term} expanded={expanded} setService={setService} setLevel={setLevel} setTerm={setTerm} setExpanded={setExpanded} clear={()=>{clearFilters();document.getElementById('log-search')?.focus()}}/>}
        {route.view==='infrastructure'&&<Infrastructure {...props}/>}
      </div>
    </main>
    <footer className="footer">
      <span>Stack Foundry Lab, {t('estudio de infraestructura','infrastructure study')}</span>
      <span>{t('Revisión local, sin conexión activa','Local review, no active connection')}</span>
    </footer>
  </>;
}
