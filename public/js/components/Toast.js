/** COMPONENTE: aviso flotante temporal (éxito o error) en la esquina inferior derecha. */
SP.components.Toast={show(msg,ok=true){
  const t=document.createElement('div');t.className='toast '+(ok?'ok':'bad');t.textContent=msg;document.body.append(t);
  setTimeout(()=>t.remove(),SP.config.TOAST_MS)}};
