import type {SessionUser} from '../context/HomeGridContext.tsx';
type Session={token:string;user:SessionUser};
export function loadSavedDemoSession():Session|null {try{return JSON.parse(localStorage.getItem('hg_demo_session_v1')||'null');}catch{return null;}}
export function saveDemoSession(session:Session|null){try{if(session)localStorage.setItem('hg_demo_session_v1',JSON.stringify(session));else localStorage.removeItem('hg_demo_session_v1');}catch{}}
