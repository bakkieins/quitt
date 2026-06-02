// src/components/LogoUpload.jsx
// ─── Logo-Upload Komponente ───────────────────────────────────────────────────
// Nimmt ein Bild, konvertiert es zu Base64, zeigt Preview.
// Base64 wird im Profil gespeichert (Supabase: profiles.logo_base64)
// und in jedem PDF als Logo eingebettet.
//
// Props:
//   logoBase64  — aktuelles Logo als data-URL oder null
//   onChange    — (base64String | null) => void
//   isDE        — boolean

import { useRef } from 'react';

const MAX_SIZE_KB = 200;           // Größere Logos verlangsamen PDF-Generierung
const TARGET_PX   = 120;          // Logo wird auf max 120px skaliert

const C = {
  border:  '#E4E4DF',
  muted:   '#78786E',
  accent:  '#1D4ED8',
  danger:  '#DC2626',
  dangerBorder: '#FCA5A5',
  surface: '#FFFFFF',
  bg:      '#F7F7F5',
};

async function resizeAndConvert(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_SIZE_KB * 1024 * 5) {
      reject(new Error('Datei zu groß (max 1 MB)'));
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const img = new window.Image();
      img.onload = () => {
        const scale  = Math.min(1, TARGET_PX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width  = Math.round(img.width  * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Bild konnte nicht geladen werden'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden'));
    reader.readAsDataURL(file);
  });
}

export default function LogoUpload({ logoBase64, onChange, isDE }) {
  const fileRef = useRef(null);

  const handleFile = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await resizeAndConvert(file);
      onChange(base64);
    } catch (err) {
      alert(err.message);
    }
    e.target.value = '';
  };

  const s = {
    wrap:    { marginBottom:14 },
    label:   { display:'block', fontSize:13, fontWeight:500, color:C.muted, marginBottom:6 },
    area:    { border:`2px dashed ${C.border}`, borderRadius:10, padding:'16px', textAlign:'center', cursor:'pointer', color:C.muted, fontSize:13, background:C.bg },
    preview: { display:'flex', alignItems:'center', gap:12, padding:'10px 12px', border:`1px solid ${C.border}`, borderRadius:10, background:C.surface },
    img:     { width:48, height:48, objectFit:'contain', borderRadius:6, border:`1px solid ${C.border}` },
    removeBtn:{ background:'none', border:`1px solid ${C.dangerBorder}`, borderRadius:6, padding:'4px 10px', fontSize:12, color:C.danger, cursor:'pointer', fontFamily:'inherit' },
    changeBtn:{ background:'none', border:`1px solid ${C.border}`, borderRadius:6, padding:'4px 10px', fontSize:12, color:C.muted, cursor:'pointer', fontFamily:'inherit' },
  };

  return (
    <div style={s.wrap}>
      <label style={s.label}>Logo {isDE ? '(optional, wird im PDF angezeigt)' : '(optional, shown in PDF)'}</label>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{display:'none'}} onChange={handleFile}/>

      {logoBase64 ? (
        <div style={s.preview}>
          <img src={logoBase64} alt="Logo" style={s.img}/>
          <div style={{flex:1,fontSize:13,color:C.muted}}>{isDE ? 'Logo geladen ✓' : 'Logo loaded ✓'}</div>
          <button style={s.changeBtn} onClick={() => fileRef.current?.click()}>{isDE ? 'Ändern' : 'Change'}</button>
          <button style={s.removeBtn} onClick={() => onChange(null)}>{isDE ? 'Entfernen' : 'Remove'}</button>
        </div>
      ) : (
        <div style={s.area} onClick={() => fileRef.current?.click()}>
          <div style={{fontSize:24,marginBottom:4}}>🖼</div>
          <div>{isDE ? 'Logo hochladen' : 'Upload logo'}</div>
          <div style={{fontSize:11,marginTop:3}}>PNG, JPG, SVG · wird automatisch skaliert</div>
        </div>
      )}
    </div>
  );
}
