/** MODELO DE HISTORIAL DE MOVIMIENTOS. El servidor limita al estudiante a sus propios registros. */
SP.models.History={
  list:f=>SP.api('/history?'+SP.query(f)),                                   // f = {q, vehicle_id, from, to, tipo, page, limit}
  /** Descarga el reporte PDF (solo administrador). tipo: 'day' (value AAAA-MM-DD) o 'month' (value AAAA-MM); sin value usa hoy / el mes actual. */
  async downloadReport(tipo,value){
    const r=await fetch('/api/history/report/'+tipo+(value?'?'+SP.query(tipo==='day'?{date:value}:{month:value}):''));
    if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.error||'No se pudo generar el reporte')}
    const name=((r.headers.get('Content-Disposition')||'').match(/filename="([^"]+)"/)||[])[1]||'SafePark_Reporte.pdf';
    const url=URL.createObjectURL(await r.blob()),a=Object.assign(document.createElement('a'),{href:url,download:name});
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
    return name}};