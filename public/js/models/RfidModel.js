/** MODELO DE TARJETAS RFID (administrador): listado, búsqueda de usuario, última lectura, asignación y baja. */
SP.models.Rfid={
  list:()=>SP.api('/admin/rfid'),
  lookup:matricula=>SP.api('/admin/rfid/lookup?matricula='+encodeURIComponent(matricula)),
  lastScan:()=>SP.api('/admin/rfid/last-scan'),                              // UID que acaba de leer el dispositivo
  assign:body=>SP.api('/admin/rfid/assign','POST',body),
  deactivate:id=>SP.api(`/admin/rfid/${id}/deactivate`,'POST')
};
