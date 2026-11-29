/** VISTA: formulario de nueva contraseña (se llega desde el enlace del correo: #/reset/<token>). */
SP.views.Reset={render:()=>SP.components.AuthLayout.page(`<h3>Nueva contraseña</h3><form id="f">${SP.components.Fields.input('password','Nueva contraseña','password','required minlength=8')}<button class="pri btn" type="submit">Guardar</button></form>`)};
