/** Router de Express que envía a next(err) los errores de handlers async (Express 4 no lo hace solo). */
const express=require('express');
const wrap=h=>typeof h==='function'?(q,s,n)=>{try{const p=h(q,s,n);if(p&&p.catch)p.catch(n)}catch(e){n(e)}}:h;
module.exports=()=>{const r=express.Router();
  for(const m of ['get','post','put','delete']){const o=r[m].bind(r);r[m]=(p,...hs)=>o(p,...hs.map(wrap))}
  return r};
