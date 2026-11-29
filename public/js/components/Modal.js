/** COMPONENTE: ventana modal (<dialog>) con botón Cerrar. open(html) devuelve el <dialog> para enlazar eventos. */
SP.components.Modal={open(html){
  const d=document.createElement('dialog');
  d.innerHTML=html+'<p><button class="btn" onclick="this.closest(\'dialog\').close()">Cerrar</button></p>';
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d}};
