/**
 * COMPONENTE: tabla, paginador e insignias reutilizables.
 *  table(cols, rows, vacio): cols = [[encabezado, (fila, índice) => html], ...]
 *  pager(total, limite, pagina): botones con data-p que el controlador intercepta.
 */
SP.components.Table=(()=>{
const badge=(text,color)=>`<span class="b ${color}">${text}</span>`;          // color: g (verde) y (amarillo) r (rojo) n (neutro)
const movement=r=>badge(r.tipo==='entrada'?'Entrada':'Salida',r.tipo==='entrada'?'g':'y');
const table=(cols,rows,empty='Sin resultados')=>rows.length
  ?`<div class="tw"><table><thead><tr>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr>${cols.map(c=>`<td>${c[1](r,i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  :`<div class="empty">${empty}</div>`;
const pager=(total,limit,page)=>{const n=Math.max(1,Math.ceil(total/limit));
  return`<div class="pg"><button data-p="${page-1}" ${page<2?'disabled':''}>←</button><span>Página ${page} de ${n} · ${total} resultados</span><button data-p="${page+1}" ${page>=n?'disabled':''}>→</button></div>`};
return{badge,movement,table,pager}})();
