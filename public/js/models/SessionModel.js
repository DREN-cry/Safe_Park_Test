/**
 * MODELO DE SESIÓN: guarda al usuario autenticado (SP.models.Session.user) tal como lo devuelve /api/me:
 * datos personales, vehículos (cada uno con `inside`: dentro/fuera) y foto. `null` = no hay sesión.
 */
SP.models.Session={
  user:null,
  /** Consulta al servidor; si no hay sesión válida deja user=null (no lanza). */
  async load(){try{await this.refresh()}catch{this.user=null}return this.user},
  /** Igual que load() pero lanza el error (para refrescos periódicos que deben ignorarse si fallan). */
  async refresh(){this.user=await SP.api('/me');return this.user}
};
