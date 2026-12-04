/* auth.js — Usuarios y sesión en localStorage.
   Para usar un backend real, sustituye los métodos de `api` por fetch(). */
const api={
  users(){try{return JSON.parse(localStorage.getItem('users')||'[]')}catch(e){return[]}},
  save(u){try{localStorage.setItem('users',JSON.stringify(u))}catch(e){}},
  session(){try{return JSON.parse(localStorage.getItem('session')||'null')}catch(e){return null}},
  setSession(s){try{s?localStorage.setItem('session',JSON.stringify(s)):localStorage.removeItem('session')}catch(e){}},
  async hash(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')},
  async register(name,email,pass){const u=this.users();if(u.some(x=>x.email===email))throw 'Ese correo ya está registrado';u.push({name,email,h:await this.hash(pass)});this.save(u)},
  async login(email,pass){const x=this.users().find(x=>x.email===email);if(!x||x.h!==await this.hash(pass))throw 'Correo o contraseña incorrectos';const s={name:x.name,email:x.email};this.setSession(s);return s}
};
