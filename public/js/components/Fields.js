/**
 * COMPONENTE: campos de formulario reutilizables (HTML). Cada campo incluye un <small data-e="nombre"> donde
 * utils/forms.js muestra el error del servidor para ese campo.
 *  input / select      → campos genéricos
 *  vehicle(datos)      → bloque de datos de la motocicleta (registro y configuración)
 *  photo(urlActual)    → selector de fotografía; la lógica de subir/cámara está en controllers/PhotoController.js
 */
SP.components.Fields=(()=>{
const {h}=SP.utils;
const input=(n,l,t='text',x='')=>`<div class="fld"><label>${l}</label><input name="${n}" type="${t}" ${x}><small class="err" data-e="${n}"></small></div>`;
const select=(n,l,o,x='')=>`<div class="fld"><label>${l}</label><select name="${n}" ${x}>${o}</select><small class="err" data-e="${n}"></small></div>`;
const vehicle=(x={})=>input('placa','Matrícula vehicular (opcional)','text',`value="${h(x.placa)}" pattern="[A-Za-z0-9\\-]{4,10}"`)+'<div class="g2">'+input('marca','Marca','text',`value="${h(x.marca)}" required`)+input('modelo','Modelo','text',`value="${h(x.modelo)}" required`)+input('color','Color principal','text',`value="${h(x.color)}" required`)+input('cilindraje','Cilindraje (cc)','number',`value="${h(x.cilindraje)}" min=20 max=2000 required`)+'</div>'+`<div class="fld"><label>Accesorios o características distintivas</label><textarea name="accesorios" maxlength="200" rows="2">${h(x.accesorios)}</textarea></div>`;
const photo=(url='')=>`<div class="fld ph"><label>Fotografía personal</label><div class="row" style="justify-content:flex-start"><span class="av lg" data-pv>${url?`<img src="${url}" alt="">`:'<b>📷</b>'}</span><div><button type="button" class="ph-up">Subir imagen</button> <button type="button" class="ph-cam">Tomar foto</button><input type="file" class="ph-file" accept="image/jpeg,image/png,image/webp" hidden><br><small>JPG, PNG o WebP · máx. 5 MB · rostro visible y de frente</small></div></div><input type="hidden" name="foto"><small class="err" data-e="foto"></small></div>`;
return{input,select,vehicle,photo}})();
