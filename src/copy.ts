import {services,type SampleLog,type ServiceId} from './domain';
import type {Translate} from './route';

export const displayName=(id:ServiceId)=>services.find(s=>s.id===id)!.name;

export function logMessage(l:SampleLog,t:Translate){
  return {
    request:t('Solicitud de ejemplo completada.','Sample request completed.'),
    route:t('Ruta de ejemplo coincidente.','Sample route matched.'),
    task:t('Tarea de ejemplo en segundo plano completada.','Sample background task completed.'),
    released:t('Conexión de ejemplo liberada.','Sample connection released.'),
    metrics:t('Métricas de ejemplo recopiladas.','Sample metrics collected.'),
    delay:t('Retraso de cola de ejemplo registrado.','Sample queue delay recorded.'),
    scheduled:t('Tarea de ejemplo programada.','Sample task scheduled.'),
    connected:t('Conexión de ejemplo establecida.','Sample connection established.')
  }[l.key];
}

export function serviceRole(id:ServiceId,t:Translate){
  switch(id){
    case 'gateway':return t('Proxy inverso','Reverse proxy');
    case 'database':return t('Base de datos','Database');
    case 'monitor':return t('Observabilidad','Observability');
    case 'worker':return t('Tareas en segundo plano','Background jobs');
    default:return t('Aplicación de referencia','Reference application');
  }
}

export function serviceEnvironment(id:ServiceId,t:Translate){
  switch(id){
    case 'gateway':return t('demo / compartido','demo / shared');
    case 'database':
    case 'monitor':return t('demo / interno','demo / internal');
    default:return t('demo / aplicación','demo / application');
  }
}
