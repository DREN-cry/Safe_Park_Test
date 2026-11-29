/** MODELO DEL ESTACIONAMIENTO (administrador): cifras del panel y ajustes generales. */
SP.models.Parking={
  stats:()=>SP.api('/admin/stats'),                                         // {inside,today,users,capacity,popup_seconds,recent}
  setCapacity:n=>SP.api('/admin/capacity','PUT',{capacity:n}),
  setPopupSeconds:n=>SP.api('/admin/popup-seconds','PUT',{seconds:n})
};
