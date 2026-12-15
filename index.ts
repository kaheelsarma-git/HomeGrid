import {LocalDemoDataProvider} from './localDemoDataProvider.ts';
export type DataProviderMode='local-demo'|'remote-api';
class RemoteApiDataProvider {
 readonly mode='remote-api' as const;
 readonly storageDescription='Server-managed data';
 async initialize(){}
 async request<T=unknown>(url:string,init?:RequestInit,token?:string|null):Promise<{ok:boolean;status:number;data:T}>{try{const headers=new Headers(init?.headers);if(init?.body)headers.set('Content-Type','application/json');if(token)headers.set('Authorization',`Bearer ${token}`);const response=await fetch((import.meta.env.VITE_API_BASE_URL||'')+url,{...init,headers});return {ok:response.ok,status:response.status,data:await response.json()};}catch{return {ok:false,status:503,data:{error:'Backend unavailable or returned invalid JSON.'} as T};}}
}
export function getHomeGridDataProvider(){return import.meta.env.VITE_HOMEGRID_DEMO_MODE==='false'?new RemoteApiDataProvider():new LocalDemoDataProvider();}
