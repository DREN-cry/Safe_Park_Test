/** MODELO DE CUENTA PROPIA: perfil, vehículo y fotografía del usuario autenticado. */
SP.models.Account={
  updateProfile:b=>SP.api('/account/profile','PUT',b),
  updateVehicle:(id,b)=>SP.api('/account/vehicle/'+id,'PUT',b),
  updatePhoto:foto=>SP.api('/account/photo','PUT',{foto})
};
