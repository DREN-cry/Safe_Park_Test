/** MODELO DE USUARIOS REGISTRADOS (administrador): consulta con filtros y activación de cuentas. */
SP.models.Users={
  list:f=>SP.api('/admin/users?'+SP.query(f)),                               // f = {q, programa, card, page}
  setActive:(id,active)=>SP.api(`/admin/users/${id}/active`,'PUT',{active})
};
