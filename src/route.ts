import {periodSchema,viewSchema,type Period,type View} from './domain';

export type Locale='es'|'en';
export type Route={locale:Locale;period:Period;view:View};
export type Translate=(es:string,en:string)=>string;
export type LevelFilter='INFO'|'WARN'|'all';

/** The URL hash is the only persisted state: language, view and time range. Anything invalid falls back safely. */
export function fromHash():Route{
  const p=new URLSearchParams(location.hash.slice(1));
  return {
    locale:p.get('lang')==='en'?'en':'es',
    view:viewSchema.safeParse(p.get('view')).data??'overview',
    period:periodSchema.safeParse(p.get('period')).data??'1h'
  };
}

export const toHash=(r:Route)=>`#lang=${r.locale}&view=${r.view}&period=${r.period}`;
