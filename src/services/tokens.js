/** Tokens de un solo uso (verificar correo, cambiar correo, recuperar contraseña). En BD solo se guarda su hash. */
const crypto=require('crypto'),{db}=require('../db'),{sha}=require('../lib/util');
exports.mkToken=async(uid,purpose,data=null)=>{const t=crypto.randomBytes(32).toString('hex');
  await db.run('DELETE FROM tokens WHERE user_id=? AND purpose=?',[uid,purpose]);   // un token vigente por propósito
  await db.run('INSERT INTO tokens(user_id,hash,purpose,data,expires) VALUES(?,?,?,?,?)',[uid,sha(t),purpose,data,Date.now()+864e5]);return t};
exports.useToken=async(t,p)=>{const r=await db.get('SELECT * FROM tokens WHERE hash=? AND purpose=?',[sha(String(t||'')),p]);if(!r)return null;
  await db.run('DELETE FROM tokens WHERE id=?',[r.id]);return Number(r.expires)>Date.now()?r:null};  // se consume aunque haya vencido