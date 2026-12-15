import {HomeGridStore} from './localStore.ts';
import {LocalRouter} from './localRouter.ts';
import {registerRoutes} from './localRoutes.ts';
export class LocalDemoDataProvider {
 readonly mode='local-demo' as const;
 readonly storageDescription='Demo data stored in this browser only (storage permitting).';
 private router?:LocalRouter;
 async initialize(){if(!this.router){const router=new LocalRouter();registerRoutes(router,new HomeGridStore());this.router=router;}}
 async request<T=unknown>(url:string,init?:RequestInit,token?:string|null){await this.initialize();return this.router!.request<T>(url,init,token);}
}
