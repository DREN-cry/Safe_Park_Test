/**
 * CONTROLADOR: fotografía de perfil (registro y configuración).
 * init(formulario) activa los botones "Subir imagen" y "Tomar foto" del campo creado por Fields.photo().
 * La imagen se valida (tipo y tamaño), se recorta a cuadrado, se reduce a 600 px y se convierte a JPEG antes de
 * guardarla en el campo oculto name="foto" (data-URL). El servidor la vuelve a validar. Requiere HTTPS o localhost para la cámara.
 */
SP.controllers.Photo=(()=>{
/** Recorta al centro, reduce y re-codifica a JPEG: baja el peso y elimina metadatos/EXIF. */
async function toJpeg(src){
  const bmp=src instanceof Blob?await createImageBitmap(src).catch(()=>{throw new Error('No se pudo leer la imagen')}):src,
    w=bmp.videoWidth||bmp.width,hh=bmp.videoHeight||bmp.height,s=Math.min(w,hh),c=document.createElement('canvas');
  c.width=c.height=600;c.getContext('2d').drawImage(bmp,(w-s)/2,(hh-s)/2,s,s,0,0,600,600);return c.toDataURL('image/jpeg',.85)}
/** Abre la cámara en un modal; al capturar entrega el <video> a cb (que lo convierte con toJpeg). */
async function camera(cb){
  const {Toast,Modal}=SP.components;
  if(!navigator.mediaDevices?.getUserMedia)return Toast.show('La cámara requiere HTTPS o localhost. Usa "Subir imagen".',false);
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}})}catch{return Toast.show('No se pudo acceder a la cámara. Revisa los permisos.',false)}
  const m=Modal.open('<h3>Tomar fotografía</h3><video autoplay playsinline muted style="width:100%;border-radius:14px;transform:scaleX(-1)"></video><p><button class="btn" id="sn">📸 Capturar</button></p>'),vd=m.querySelector('video');
  vd.srcObject=stream;m.addEventListener('close',()=>stream.getTracks().forEach(t=>t.stop()));   // apaga la cámara al cerrar
  m.querySelector('#sn').onclick=()=>{cb(vd);m.close()}}
function init(root){
  const fi=root.querySelector('.ph-file'),hidden=root.querySelector('[name=foto]'),preview=root.querySelector('[data-pv]'),err=root.querySelector('[data-e=foto]');
  const set=async src=>{try{const u=await toJpeg(src);hidden.value=u;preview.innerHTML=`<img src="${u}" alt="Vista previa">`;err.textContent=''}catch(e){err.textContent=e.message}};
  root.querySelector('.ph-up').onclick=()=>fi.click();
  fi.onchange=()=>{const f=fi.files[0];if(!f)return;
    if(!SP.config.PHOTO_TYPES.includes(f.type))return err.textContent='Formato no permitido. Usa JPG, PNG o WebP.';
    if(f.size>SP.config.PHOTO_MAX_MB*1048576)return err.textContent=`La imagen supera ${SP.config.PHOTO_MAX_MB} MB.`;set(f)};
  root.querySelector('.ph-cam').onclick=()=>camera(set)}
return{init}})();
