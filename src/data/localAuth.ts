import type { UserRole } from '../types/homegrid.ts';
export interface RegisteredCredential { id:string; name:string; email:string; role:UserRole; passwordHash:string; linkedCustomerId?:string; linkedWorkerId?:string; }
export interface DemoUser extends Omit<RegisteredCredential,'passwordHash'> { linkedBusinessId?:string; isDemoAccount:boolean; exp:number; }
export interface AuthenticatedRequest { user?:DemoUser; body:any; params:Record<string,string>; }
export type Reply = { status(n:number):Reply; json(data:unknown):void };
// Simulation only. Never use real passwords or personal information here.
async function digest(password:string,salt:string) { const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']); const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256); return Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''); }
export async function hashPasswordScrypt(password:string) { const salt=crypto.randomUUID();return salt+':'+await digest(password,salt); }
export async function verifyPasswordScrypt(password:string, stored:string) { const [salt,hash]=stored.split(':');return !!hash&&await digest(password,salt)===hash; }
export function signAuthToken(user:Omit<DemoUser,'exp'>) { return encodeURIComponent(JSON.stringify({...user,exp:Date.now()+43200000})); }
export function decodeToken(token?:string|null):DemoUser|undefined { try { const u=JSON.parse(decodeURIComponent(token||'')); return u.exp>Date.now()?u:undefined; } catch { return undefined; } }
export function requireAuth(req:AuthenticatedRequest,res:Reply,next:()=>void) { if(!req.user) {res.status(401).json({error:'Sign in to a demo account.'});return;} next(); }
export function requireRole(...roles:UserRole[]) { return (req:AuthenticatedRequest,res:Reply,next:()=>void)=>{if(!req.user||!roles.includes(req.user.role)){res.status(403).json({error:'Forbidden.'});return;}next();}; }
