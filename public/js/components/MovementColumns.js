/** COMPONENTE: columnas estándar de una tabla de movimientos (foto, usuario, matrícula, vehículo, tipo, fecha, hora). */
SP.components.movementColumns=()=>{
  const {h,dateTime}=SP.utils,{avatar,Table}=SP.components;
  return[['',r=>avatar(r.user_id,r.nombre,r.pv,'sm')],['Usuario',r=>h(r.nombre)],['Matrícula',r=>h(r.matricula)],
    ['Vehículo',r=>h(r.placa||r.vehiculo||'—')],['Movimiento',Table.movement],['Fecha',r=>dateTime(r.at)[0]],['Hora',r=>dateTime(r.at)[1]]]};
