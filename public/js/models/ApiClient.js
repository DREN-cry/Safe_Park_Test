/**
 * MODELO BASE: cliente HTTP de la API de SAFEPARK (/api/...).
 * Es la ÚNICA puerta de salida hacia el servidor; los demás modelos lo usan. Lanza un Error con el mensaje del
 * servidor (y sus campos `fields`, `code`, etc. adjuntos) cuando la respuesta no es exitosa.
 */
SP.api=async(path,method='GET',body)=>{
  const r=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(d.error||'Error del servidor'),d);
  return d};
/** Arma una cadena de consulta ignorando valores indefinidos o nulos. */
SP.query=o=>new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null)).toString();
