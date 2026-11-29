/**
 * VISTA: registro de cuenta. render(tipo) con tipo 'student' (estudiante/docente + moto + foto) o 'admin'.
 * Los campos salen de components/Fields.js. Eventos y envío: controllers/AuthController.js (showRegister).
 * Los inputs con atributo data-digits solo aceptan números (al escribir y al pegar) y muestran un mensaje
 * debajo del campo. El texto del mensaje de formato incorrecto sale de data-msg.
 * Opcionales: data-min / data-max validan el rango numérico; su mensaje sale de data-msg-range.
 * Los inputs con data-start="letter" o data-start="digit" exigen que el primer carácter sea una letra
 * o un número. Mensaje: data-msg-start. Hoy solo se usa en el correo del administrador.
 */
(function(){
  if(window.__spDigitsFilter)return;
  window.__spDigitsFilter=true;

  // Estilos del mensaje (autocontenidos)
  const st=document.createElement('style');
  st.textContent='.sp-err{display:block;color:#fca5a5;font-size:.8rem;margin-top:4px;line-height:1.3}'+
    'input.sp-bad{border-color:#f87171!important;box-shadow:0 0 0 2px rgba(248,113,113,.25)}';
  document.head.appendChild(st);

  const timers=new WeakMap();

  function box(input){
    let m=input.nextElementSibling;
    if(!m||!m.classList.contains('sp-err')){
      m=document.createElement('span');
      m.className='sp-err';
      m.setAttribute('role','alert');
      input.insertAdjacentElement('afterend',m);
    }
    return m;
  }
  function show(input,text,autoHide){
    const m=box(input);
    m.textContent=text;
    input.classList.add('sp-bad');
    clearTimeout(timers.get(input));
    if(autoHide){
      timers.set(input,setTimeout(()=>clear(input),2500));
    }
  }
  function clear(input){
    const m=input.nextElementSibling;
    if(m&&m.classList.contains('sp-err'))m.remove();
    input.classList.remove('sp-bad');
  }

  // Revisa el rango numérico (data-min / data-max). Devuelve el mensaje de error o ''
  function rangeMsg(t){
    if(!t.value)return '';
    const n=Number(t.value);
    const min=t.dataset.min!==undefined?Number(t.dataset.min):null;
    const max=t.dataset.max!==undefined?Number(t.dataset.max):null;
    if((min!==null&&n<min)||(max!==null&&n>max)){
      return t.dataset.msgRange||('El valor debe estar entre '+(min!==null?min:0)+' y '+(max!==null?max:'∞')+'.');
    }
    return '';
  }

  // Revisa el primer carácter (data-start="letter" | "digit"). Devuelve el mensaje de error o ''
  function startMsg(t){
    const v=t.value;
    if(!v)return '';
    const c=v.charAt(0);
    if(t.dataset.start==='letter'&&!/[A-Za-zÁÉÍÓÚÜáéíóúüÑñ]/.test(c)){
      return t.dataset.msgStart||'El correo debe iniciar con letras, no con números.';
    }
    if(t.dataset.start==='digit'&&!/\d/.test(c)){
      return t.dataset.msgStart||'El correo debe iniciar con números.';
    }
    return '';
  }

  // Al escribir o pegar: quita lo que no sea dígito, avisa y revisa el rango
  document.addEventListener('input',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-digits]'))return;
    t.setCustomValidity('');
    const limpio=t.value.replace(/\D/g,'');
    const cambio=limpio!==t.value;
    if(cambio)t.value=limpio;
    const rm=rangeMsg(t);
    if(rm){
      t.setCustomValidity(rm);
      show(t,rm,false);
    }else if(cambio){
      show(t,'Solo se permiten números.',true);
    }else if(t.checkValidity()){
      clear(t);
    }
  });

  // Al salir del campo: revisa el formato completo
  document.addEventListener('focusout',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-digits]'))return;
    if(t.value&&!t.checkValidity()){
      show(t,rangeMsg(t)||t.dataset.msg||'Solo se permiten números.',false);
    }
  });

  // Al enviar el formulario: muestra el mensaje en cada campo inválido
  document.addEventListener('invalid',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-digits]'))return;
    const vacio=!t.value;
    const texto=vacio?'Este campo es obligatorio.':(rangeMsg(t)||t.dataset.msg||'Solo se permiten números.');
    t.setCustomValidity(texto);
    show(t,texto,false);
  },true);

  // ---- Validación del inicio del correo (data-start) ----
  document.addEventListener('input',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-start]'))return;
    t.setCustomValidity('');
    const m=startMsg(t);
    if(m){
      t.setCustomValidity(m);
      show(t,m,false);
    }else{
      clear(t);
    }
  });

  document.addEventListener('focusout',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-start]'))return;
    const m=startMsg(t);
    if(m){
      t.setCustomValidity(m);
      show(t,m,false);
    }
  });

  document.addEventListener('invalid',e=>{
    const t=e.target;
    if(!t||!t.matches||!t.matches('[data-start]'))return;
    show(t,t.value?(startMsg(t)||t.validationMessage):'Este campo es obligatorio.',false);
  },true);
})();

SP.views.Register={render(type){
  const {input,select,vehicle,photo}=SP.components.Fields,admin=type==='admin';
  return SP.components.AuthLayout.page(`<div class="seg"><button data-t="student" class="${admin?'':'on'}">Estudiante / Docente</button><button data-t="admin" class="${admin?'on':''}">Administrador</button></div><form id="f">
<div class="g2">${input('nombres','Nombre(s)','text','required')}${input('ap_paterno','Apellido paterno','text','required')}${input('ap_materno','Apellido materno','text','required')}
${admin?input('employee_id','ID de empleado','text','required inputmode="numeric" data-digits pattern="\\d{1,5}" maxlength="5" data-min="1" data-max="12000" data-msg="El ID de empleado debe tener máximo 5 dígitos, solo números." data-msg-range="El ID de empleado debe estar entre 1 y 12000."')+input('tipo_personal','Tipo de personal','text','required')+input('email','Correo institucional (@utvm.edu.mx)','email','required pattern=".+@utvm\\.edu\\.mx" data-start="letter" data-msg-start="El correo del personal debe iniciar con letras (tu nombre), no con números."'):input('matricula','Matrícula escolar','text','required inputmode="numeric" data-digits pattern="\\d{5,15}" maxlength="15" data-msg="La matrícula debe tener de 5 a 15 dígitos, solo números."')+select('programa','Programa educativo','<option value="">Selecciona…</option>'+SP.config.PROGRAMS.map(p=>`<option>${p}</option>`).join(''),'required')+input('email','Correo electrónico','email','required')}
${input('telefono','Teléfono (10 dígitos)','tel','required inputmode="numeric" data-digits pattern="\\d{10}" maxlength="10" data-msg="El teléfono debe tener exactamente 10 dígitos."')}</div>
${admin?'':photo()+'<h3>Datos de la motocicleta</h3>'+vehicle()}<div class="g2">${input('password','Contraseña','password','required minlength=8 autocomplete=new-password')}${input('password2','Confirmar contraseña','password','required autocomplete=new-password')}</div><small>Mínimo 8 caracteres con letras y números.</small>
<button class="pri btn" type="submit">Crear cuenta</button></form><p><a href="#/login">← Volver al inicio de sesión</a></p>`,'wide','reg')}};