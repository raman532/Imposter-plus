// Shared SVG building blocks for the Imposter+ icon. Coordinates are on a 1024 canvas.
const C = { bg0:'#2c2457', bg1:'#14102a', lav:'#f4f0ff', muted:'#6b6390', yel:'#ffcf4a', ink:'#14102a', pink:'#ff6b8b', teal:'#4ae0c2' };

function bust(cx, headY, r, fill) {
  // head + domed shoulders, cropped by the canvas bottom
  const sw = r*1.62, top = headY + r*1.18, bottom = 1700, ry = sw*0.85;
  return `<circle cx="${cx}" cy="${headY}" r="${r}" fill="${fill}"/>
  <path d="M${cx-sw} ${bottom} V${top+ry} A${sw} ${ry} 0 0 1 ${cx+sw} ${top+ry} V${bottom} Z" fill="${fill}"/>`;
}

function mask(cx, cy, r, mono) {
  // domino mask across the head with shifty eyes glancing left
  const w = r*1.04, h = r*0.42;
  const eye = (ex) => mono
    ? `<ellipse cx="${ex}" cy="${cy+2}" rx="${r*0.24}" ry="${r*0.15}" fill="#fff"/>`
    : `<ellipse cx="${ex}" cy="${cy+2}" rx="${r*0.24}" ry="${r*0.15}" fill="${C.lav}"/>
       <circle cx="${ex - r*0.11}" cy="${cy+4}" r="${r*0.095}" fill="${C.ink}"/>`;
  return `<path d="M${cx-w} ${cy-h*0.55}
      Q${cx-w*0.5} ${cy-h*1.25} ${cx} ${cy-h*0.6}
      Q${cx+w*0.5} ${cy-h*1.25} ${cx+w} ${cy-h*0.55}
      Q${cx+w*1.05} ${cy+h*0.9} ${cx+w*0.45} ${cy+h*0.95}
      Q${cx+w*0.12} ${cy+h} ${cx} ${cy+h*0.45}
      Q${cx-w*0.12} ${cy+h} ${cx-w*0.45} ${cy+h*0.95}
      Q${cx-w*1.05} ${cy+h*0.9} ${cx-w} ${cy-h*0.55} Z" fill="${mono?'#000':C.ink}"/>
    ${eye(cx - w*0.47)}${eye(cx + w*0.47)}`;
}

function plus(cx, cy, s, fill) {
  const t = s*0.44;
  return `<rect x="${cx-s}" y="${cy-t/2}" width="${s*2}" height="${t}" rx="${t/2}" fill="${fill}"/>
          <rect x="${cx-t/2}" y="${cy-s}" width="${t}" height="${s*2}" rx="${t/2}" fill="${fill}"/>`;
}

// figures; mono = single-colour silhouette for Android themed icons (mask eyes + gaps cut out)
function figures({ mono=false } = {}) {
  if (mono) {
    return `<mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
        <rect width="1024" height="1024" fill="#fff"/>
        <g stroke="#000" stroke-width="36" fill="#000">${bust(512, 470, 145, '#000')}</g>
      </mask>
      <g mask="url(#cut)">${bust(250, 560, 100, '#fff')}${bust(774, 560, 100, '#fff')}</g>
      <mask id="eyes" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
        <rect width="1024" height="1024" fill="#fff"/>${mask(512, 460, 145, true)}
      </mask>
      <g mask="url(#eyes)">${bust(512, 470, 145, '#fff')}</g>
      ${plus(800, 230, 70, '#fff')}`;
  }
  return `
    ${bust(250, 560, 100, C.muted)}
    ${bust(774, 560, 100, C.muted)}
    <g filter="url(#sh)">${bust(512, 470, 145, C.yel)}</g>
    ${mask(512, 460, 145, false)}
    ${plus(800, 230, 70, C.pink)}`;
}

const defs = `<defs>
  <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${C.bg0}"/><stop offset="1" stop-color="${C.bg1}"/></radialGradient>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="26" flood-color="#000" flood-opacity="0.55"/></filter>
  <clipPath id="clip"><rect width="1024" height="1024"/></clipPath>
</defs>`;

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${defs}<g clip-path="url(#clip)">${body}</g></svg>`;
const bgRect = `<rect width="1024" height="1024" fill="url(#bg)"/>`;
// content shrunk to fit Android's 66% safe circle, centred
const safe = (inner) => `<g transform="translate(512 540) scale(0.62) translate(-512 -560)">${inner}</g>`;

module.exports = {
  icon: svg(bgRect + figures()),
  androidBg: svg(bgRect),
  androidFg: svg(safe(figures())),
  androidMono: svg(safe(figures({ mono:true }))),
};
