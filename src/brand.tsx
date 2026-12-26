import {TriangleAlert} from 'lucide-react';
import type {ServiceId} from './domain';

const letters:Record<ServiceId,string>={gateway:'G',app:'A',worker:'W',database:'D',monitor:'M'};

/** A service is always drawn with the same colour and letter, so the log table and the diagram read as one system. */
export function ServiceMark({id,size='md'}:{id:ServiceId;size?:'sm'|'md'}){
  return <span className={`mark ${size}`} data-service={id} aria-hidden="true">{letters[id]}</span>;
}

export function ServiceDot({id}:{id:ServiceId}){
  return <span className="dot" data-service={id} aria-hidden="true"/>;
}

/** WARN carries an icon and the word, never colour alone. */
export function Level({level}:{level:'INFO'|'WARN'}){
  return <span className={`log-level ${level.toLowerCase()}`}>{level==='WARN'&&<TriangleAlert size={13} aria-hidden="true"/>}{level}</span>;
}
