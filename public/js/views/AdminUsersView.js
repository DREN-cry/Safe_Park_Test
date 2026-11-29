/**
 * VISTA: usuarios registrados (administrador). Tres piezas:
 *  page()        → título y filtros (ids q, pr, cd) + contenedor #t de la tabla
 *  table(d,pag)  → tabla paginada (cada botón "Detalle" lleva data-d = índice de la fila)
 *  detail(u)     → contenido del modal con datos, vehículos y acciones (#tg activa/desactiva)
 */
SP.views.Users={
  page:()=>`<h2>Usuarios registrados</h2><div class="glass pad filters"><input id="q" placeholder="Nombre, matrícula, correo o matrícula vehicular…"><select id="pr"><option value="">Todos los programas</option>${SP.config.PROGRAMS.map(p=>`<option>${p}</option>`).join('')}</select><select id="cd"><option value="">Cualquier tarjeta</option><option value="active">Con tarjeta activa</option><option value="none">Sin tarjeta</option></select></div><div class="glass pad" id="t"></div>`,
  table(d,page){
    const {h}=SP.utils,{Table,avatar}=SP.components,{badge}=Table;
    return Table.table([['Nombre',u=>avatar(u.id,u.nombres+' '+u.ap_paterno,u.pv,'sm')+' '+h(`${u.nombres} ${u.ap_paterno} ${u.ap_materno}`)],['Matrícula',u=>h(u.matricula)],['Programa',u=>h(u.programa)],['Correo',u=>h(u.email)],['Vehículo',u=>u.vehicles.map(x=>h(x.placa||`${x.marca} ${x.modelo}`)).join(', ')||'—'],['Cuenta',u=>u.active?(u.verified?badge('Verificada','g'):badge('Sin verificar','y')):badge('Inactiva','r')],['Tarjeta',u=>u.cards?badge('Activa','g'):badge('Pendiente','n')],['',(u,i)=>`<button class="sm" data-d="${i}">Detalle</button>`]],d.rows,'No se encontraron usuarios')+Table.pager(d.total,d.limit,page)},
  detail(u){
    const {h}=SP.utils;
    return`<div class="row" style="justify-content:flex-start">${SP.components.avatar(u.id,u.nombres+' '+u.ap_paterno,u.pv,'lg')}<h3>${h(u.nombres+' '+u.ap_paterno+' '+u.ap_materno)}</h3></div><p>Matrícula: <b>${h(u.matricula)}</b> · ${h(u.programa)}<br>${h(u.email)} · Tel. ${h(u.telefono)}</p><h4>Vehículos</h4>${u.vehicles.length?u.vehicles.map(x=>`<p>${h(x.marca)} ${h(x.modelo)} · ${h(x.color)} · ${h(x.cilindraje)} cc · Placa: ${h(x.placa||'—')}<br><small>${h(x.accesorios||'Sin accesorios registrados')}</small></p>`).join(''):'<p class="muted">Sin vehículos</p>'}<p><a class="btn" href="#/history?q=${encodeURIComponent(u.matricula)}" onclick="this.closest('dialog').close()">Ver historial</a> <button class="btn" id="tg">${u.active?'Desactivar cuenta':'Reactivar cuenta'}</button></p>`}};
