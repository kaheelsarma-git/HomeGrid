import {decodeToken,type AuthenticatedRequest,type Reply} from './localAuth.ts';
type Handler=(req:AuthenticatedRequest,res:Reply,next:()=>void)=>unknown;
export class LocalRouter {
 private routes:{method:string;path:string;handlers:Handler[]}[]=[];
 get(path:string,...handlers:Handler[]){this.routes.push({method:'GET',path,handlers});}
 post(path:string,...handlers:Handler[]){this.routes.push({method:'POST',path,handlers});}
 async request<T>(url:string,init?:RequestInit,token?:string|null):Promise<{ok:boolean;status:number;data:T}>{
  let status=200; let data:unknown; const res:Reply={status(n){status=n;return this;},json(value){data=value;}};
  try {const parts=new URL(url,'https://demo.invalid').pathname.split('/');
   for(const route of this.routes){const pattern=route.path.split('/'); if(route.method!==(init?.method||'GET').toUpperCase()||pattern.length!==parts.length)continue;
    const params:Record<string,string>={}; if(!pattern.every((p,i)=>p.startsWith(':')?(params[p.slice(1)]=decodeURIComponent(parts[i]),true):p===parts[i]))continue;
    const req:AuthenticatedRequest={params,body:init?.body?JSON.parse(String(init.body)):{},user:decodeToken(token)};
    for(const handler of route.handlers){let next=false;await handler(req,res,()=>{next=true;});if(!next)break;}
    return {ok:status<400,status,data:structuredClone(data) as T};
   } status=404;data={error:'API endpoint not found.'};
  }catch(e){status=500;data={error:e instanceof Error?e.message:'Demo request failed.'};}
  return {ok:false,status,data:data as T};
 }
}
