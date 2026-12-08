/* Original vector artwork. Rebuild the bundled PNGs with the supplied sharp runtime. */
const fs = require('fs');
const path = require('path');
const sharp = require(require.resolve('sharp', { paths: [process.argv[2]] }));
const out = path.join(__dirname, '../entry/src/main/resources/base/media');
fs.mkdirSync(out, { recursive: true });
const art = path.join(__dirname, '../design');
fs.mkdirSync(art, { recursive: true });
let seed = 42;
const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const starfield = Array.from({ length: 245 }, () => {
  const x = random() * 1200, y = random() * 950, r = .45 + random() * 1.7;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${random() > .65 ? '#9bc6e5' : '#e6f2f8'}" opacity="${.2 + random() * .65}"/>`;
}).join('');
const p = (x, y, z = 0) => [600 + .9 * (x - y), 445 + .43 * (x + y) - z];
const pts = a => a.map(q => p(...q).join(',')).join(' ');
const poly = (a, fill, stroke = 'none', w = 1) => `<polygon points="${pts(a)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (a, b, color, width = 2) => `<line x1="${p(...a)[0]}" y1="${p(...a)[1]}" x2="${p(...b)[0]}" y2="${p(...b)[1]}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const box = (x, y, z, w, d, h, top, front, side) =>
  poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]], top) +
  poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]], front) +
  poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]], side);
function plant(x, y, scale = 1) {
  const [cx, cy] = p(x, y, 0);
  return `<g transform="translate(${cx} ${cy}) scale(${scale})"><ellipse cy="5" rx="33" ry="13" fill="#07151d" opacity=".3"/><path d="M-23-39 L-17 0 Q0 14 17 0 L23-39Z" fill="url(#pot)"/><ellipse cy="-39" rx="23" ry="10" fill="#e4c5a1"/><ellipse cy="-39" rx="19" ry="7" fill="#34322a"/><path d="M0-40 Q-5-80 0-110 M0-60 Q-22-75-27-92 M0-75 Q20-85 26-105" stroke="#8bc1a0" stroke-width="3" fill="none"/><path d="M0-66 Q-47-59-42-95 Q-8-101 0-66" fill="#559d80"/><path d="M0-82 Q42-69 44-107 Q13-113 0-82" fill="#88c3a0"/><path d="M0-100 Q-24-125-5-146 Q20-125 0-100" fill="#b0d9af"/><path d="M-23-81 Q-49-92-51-119 Q-22-117-23-81" fill="#70b28e"/><path d="M23-94 Q49-91 52-126 Q24-125 23-94" fill="#4c957a"/></g>`;
}
function astronaut(x, y) {
  const [cx,cy] = p(x,y);
  return `<g transform="translate(${cx} ${cy})"><ellipse cx="6" cy="9" rx="42" ry="13" fill="#071924" opacity=".4"/><rect x="-27" y="-87" width="55" height="61" rx="20" fill="#dce5df"/><rect x="-34" y="-87" width="14" height="44" rx="7" fill="#a7b6b4"/><path d="M-20-41 L-21 0 Q-11 10-1 0 L3-40 M9-41 L14-1 Q25 8 32-3 L26-46" fill="#e9ece2"/><path d="M-24-4 Q-10-2-3 3 L-4 10 L-29 7Z M15 0 L34-3 L41 6 L16 11Z" fill="#849d9c"/><path d="M-22-80 Q-43-75-46-53 Q-42-42-34-47 L-20-63 M23-79 Q42-69 49-79 L55-97 Q52-106 45-103 L38-89 L22-93" fill="#e7eae1"/><rect x="-14" y="-75" width="31" height="23" rx="7" fill="#618d92"/><rect x="-8" y="-69" width="7" height="4" rx="1" fill="#abe7c4"/><circle cx="9" cy="-66" r="3" fill="#f3b582"/><circle cx="1" cy="-112" r="38" fill="#edf0e5"/><circle cx="3" cy="-112" r="29" fill="#344a53"/><path d="M-17-128 Q9-145 25-115 Q4-124-15-113Z" fill="#80b9bf" opacity=".65"/><path d="M-14-130 Q0-138 14-128" fill="none" stroke="#c9f1e5" stroke-width="4" stroke-linecap="round"/><rect x="-17" y="-88" width="37" height="7" rx="3" fill="#b3c0b9"/><circle cx="-32" cy="-111" r="6" fill="#f7b984"/></g>`;
}
let room = '';
// Floating foundation, warm timber decking and sculpted exterior.
room += `<ellipse cx="640" cy="822" rx="335" ry="40" fill="#4c8fa2" opacity=".06" filter="url(#blur)"/>`;
room += box(-9,-9,-29,438,328,29,'#9bbab9','#506b77','#385461');
room += poly([[0,0,0],[420,0,0],[420,310,0],[0,310,0]],'url(#floor)');
for(let y=18;y<310;y+=24) room += line([0,y,1],[420,y,1],'#8b8978',1);
for(let x=45;x<420;x+=80) for(let y=18;y<310;y+=48) room+=line([x,y,1],[x,y+24,1],'#9b927b',1);
room += poly([[-9,-9,-5],[-9,310,-5],[-9,310,233],[-9,-9,233]],'#667f87');
room += poly([[0,0,0],[0,310,0],[0,310,220],[0,0,220]],'url(#leftwall)');
room += poly([[0,0,0],[420,0,0],[420,0,220],[0,0,220]],'url(#rightwall)');
room += box(-8,-8,220,437,12,13,'#c3d4ce','#789392','#4d6974');
room += box(-8,0,220,12,319,13,'#ccdad2','#8ca5a1','#607f85');
room += line([9,11,205],[412,11,205],'#ffe2a5',5);
room += line([10,10,205],[10,294,205],'#ffdf9e',5);
room += line([8,304,4],[8,304,207],'#b2ccc5',9);
room += line([412,8,3],[412,8,207],'#b6d0ca',9);
// Broad observation window, with miniature Earth beyond it.
room += `<g transform="matrix(.9 .43 0 -1 600 445)"><rect x="135" y="70" width="245" height="126" rx="48" fill="#b3c7c6"/><rect x="142" y="77" width="231" height="112" rx="42" fill="#172e42"/><clipPath id="port"><rect x="148" y="83" width="219" height="100" rx="37"/></clipPath><g clip-path="url(#port)"><rect x="146" y="81" width="225" height="105" fill="url(#window)"/><circle cx="288" cy="106" r="64" fill="url(#earth)"/><path d="M242 90 Q254 119 280 103 L298 114 L306 139 L324 134 L334 155 Q286 178 252 143Z" fill="#8dc5aa"/><path d="M235 104 Q271 120 311 103 M244 130 Q289 145 336 123 M251 83 Q293 98 333 80" stroke="#e2f7ed" stroke-width="5" opacity=".65" fill="none"/><circle cx="183" cy="143" r="1.8" fill="#e8f6e8"/><circle cx="215" cy="162" r="1.4" fill="#cbe5eb"/></g><path d="M157 169 Q216 190 270 174" stroke="#e0f5eb" opacity=".3" stroke-width="4" fill="none"/></g>`;
// Wall insets and glowing life-support panel on the left wall.
room += `<g transform="matrix(-.9 .43 0 -1 600 445)"><rect x="27" y="67" width="82" height="112" rx="13" fill="#1c3d49"/><rect x="35" y="75" width="66" height="96" rx="8" fill="#264f58"/><path d="M48 94 H88 M48 101 H77" stroke="#a1d8c4" stroke-width="4"/><circle cx="68" cy="133" r="20" stroke="#75cfb7" stroke-width="5" fill="none"/><path d="M63 133 L68 143 L77 123" stroke="#d1f3df" stroke-width="3" fill="none"/><rect x="153" y="150" width="77" height="32" rx="6" fill="#789591"/><path d="M163 160 H218 M163 166 H218 M163 172 H218" stroke="#c5d5c7" stroke-width="2"/></g>`;
// Raised sleeping nook.
room += box(18,128,0,116,146,28,'#657f84','#49616e','#344d5e');
room += box(23,135,28,106,130,18,'#ddd2ae','#c4b895','#ada78d');
room += box(26,168,46,100,92,10,'#cd966e','#af7658','#9e7058');
room += box(31,141,47,88,23,12,'#f2e7ca','#d7cfb6','#b7b9a7');
for (let y=177;y<256;y+=12) room+=line([28,y,57],[123,y,57],'#e6b88b',1.5);
room += box(24,275,0,114,11,21,'#8ba3a1','#78938f','#5c7a80');
// Corner workstation, dual monitors and suspended stool.
room += box(238,19,0,140,62,63,'#c8d4c3','#799794','#527880');
room += box(230,15,63,157,74,9,'#e0ddc1','#a8b5a5','#819b98');
room += box(247,22,73,64,6,49,'#365b69','#3a5a65','#233f50');
room += poly([[251,29,80],[307,29,80],[307,29,117],[251,29,117]],'#162f45');
room += line([256,30,89],[268,30,102],'#9ee4cc',3);room+=line([268,30,102],[276,30,96],'#9ee4cc',3);room+=line([276,30,96],[299,30,110],'#9ee4cc',3);
room += box(320,23,73,48,6,42,'#416570','#324b59','#203b4e');
room += poly([[324,30,79],[364,30,79],[364,30,110],[324,30,110]],'#7cbfb4');
room += box(266,51,73,60,20,2,'#7f9995','#697e7a','#506d70');
for(let y=55;y<69;y+=4) room+=line([270,y,76],[321,y,76],'#c5d7c6',1);
room += box(284,106,0,44,39,39,'#c4936f','#a47458','#865d4b');
room += box(279,101,39,54,49,13,'#e9b98b','#c2926a','#ac7f5a');
// Low central rug, lounge table, books, tea and star map.
room += poly([[153,126,1],[278,126,1],[278,272,1],[153,272,1]],'#567b7a');
room += poly([[160,134,2],[271,134,2],[271,264,2],[160,264,2]],'#668d84');
room += box(166,153,0,73,64,34,'#d9c5a0','#b29b7e','#9c8d76');
room += box(161,148,34,83,74,7,'#f0dfbb','#bca98a','#a1947d');
room += box(173,164,41,31,24,5,'#587f91','#405b76','#344e69');
room += box(177,167,46,30,24,4,'#dba380','#b57f65','#97614f');
const cup=p(222,184,48);room+=`<ellipse cx="${cup[0]}" cy="${cup[1]+6}" rx="8" ry="4" fill="#b5b59b"/><rect x="${cup[0]-6}" y="${cup[1]-9}" width="12" height="14" rx="4" fill="#e1edcf"/><ellipse cx="${cup[0]}" cy="${cup[1]-8}" rx="6" ry="3" fill="#816c57"/><path d="M${cup[0]+7} ${cup[1]-5}q10 1 3 8" stroke="#dce9c9" stroke-width="3" fill="none"/>`;
room += plant(43,81,.72);room+=plant(375,247,.88);room+=plant(332,61,.36);
// Soft light on the floor and small floating assistant drone.
room+=`<ellipse cx="705" cy="651" rx="150" ry="55" fill="#ffe5a3" opacity=".06"/>`;
room += astronaut(330,184);
room += `<g transform="translate(414 474)"><ellipse cy="29" rx="18" ry="5" fill="#070f1c" opacity=".15"/><ellipse rx="28" ry="23" fill="#e0e9de"/><rect x="-19" y="-11" width="39" height="20" rx="10" fill="#294953"/><circle cx="-8" cy="-1" r="3" fill="#a1ecd6"/><circle cx="9" cy="-1" r="3" fill="#a1ecd6"/><path d="M-11 26 L0 34 L11 26" fill="#73d5bf" opacity=".5"/><circle cx="21" cy="-18" r="5" fill="#eab68b"/></g>`;
// Exterior landing step, signal beacons and solar array.
room += box(279,310,-17,103,43,13,'#97b2af','#496a77','#355363');
room += line([292,348,-4],[367,348,-4],'#a2e9d0',4);
room += box(439,30,-6,113,191,6,'#355b76','#243b56','#1a2e46');
for(let x=445;x<550;x+=26)room+=line([x,34,1],[x,216,1],'#77acc1',1);
for(let y=36;y<221;y+=30)room+=line([441,y,1],[549,y,1],'#77acc1',1);
room += line([420,70,-8],[441,70,-8],'#8faaa9',7);room+=line([420,177,-8],[441,177,-8],'#8faaa9',7);
const defs=`<defs>
<radialGradient id="bg"><stop stop-color="#183a50"/><stop offset=".6" stop-color="#0c1d31"/><stop offset="1" stop-color="#080f1c"/></radialGradient>
<radialGradient id="nebula"><stop stop-color="#598489" stop-opacity=".3"/><stop offset="1" stop-color="#294e70" stop-opacity="0"/></radialGradient>
<radialGradient id="earth" cx=".3" cy=".2"><stop stop-color="#a5e4df"/><stop offset=".45" stop-color="#4b98b4"/><stop offset="1" stop-color="#244c73"/></radialGradient>
<linearGradient id="leftwall" x2="1" y2="1"><stop stop-color="#769e9b"/><stop offset="1" stop-color="#aac2ae"/></linearGradient>
<linearGradient id="rightwall" x2="0" y2="1"><stop stop-color="#b2c7b1"/><stop offset="1" stop-color="#688c88"/></linearGradient>
<linearGradient id="floor" x2="1" y2="1"><stop stop-color="#c6b894"/><stop offset="1" stop-color="#a29477"/></linearGradient>
<linearGradient id="window" x2="1" y2="1"><stop stop-color="#345b76"/><stop offset="1" stop-color="#11263f"/></linearGradient>
<linearGradient id="pot" x2="1"><stop stop-color="#be8968"/><stop offset="1" stop-color="#e3b18a"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="18"/></filter>
</defs>`;
const scene=(night=false)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="960" viewBox="0 0 1200 960">${defs}<rect width="1200" height="960" fill="url(#bg)"/><ellipse cx="340" cy="330" rx="650" ry="400" fill="url(#nebula)" transform="rotate(-25 340 330)"/>${starfield}<g opacity=".35" fill="none" stroke="#739db3"><ellipse cx="600" cy="495" rx="550" ry="225" transform="rotate(-15 600 495)" stroke-dasharray="3 14"/><ellipse cx="600" cy="495" rx="580" ry="250" transform="rotate(-15 600 495)" opacity=".25"/></g><circle cx="1020" cy="155" r="116" fill="#4d90a2" opacity=".14" filter="url(#blur)"/><circle cx="1020" cy="155" r="93" fill="url(#earth)"/><path d="M958 101 Q980 99 992 123 L1015 122 L1031 148 L1021 173 L1044 187 L1051 221 Q999 241 966 202 L977 181 L955 165Z M1042 85 L1073 102 L1086 141 L1074 153 L1056 137 L1040 118Z" fill="#78b7a6"/><path d="M944 133 Q1007 168 1095 134 M956 178 Q1017 204 1086 175 M974 95 Q1026 120 1081 103" stroke="#d0eee4" stroke-width="7" fill="none" opacity=".43"/><path d="M1059 75 A93 93 0 0 1 1058 236 A110 110 0 0 0 1059 75" fill="#0a1930" opacity=".6"/><g transform="translate(178 208) rotate(-25)"><rect x="-8" y="-12" width="24" height="24" rx="5" fill="#b8c9c9"/><rect x="-57" y="-16" width="39" height="31" fill="#395e7e" stroke="#85a9b9"/><rect x="26" y="-16" width="39" height="31" fill="#395e7e" stroke="#85a9b9"/><path d="M4-12 V-35 L15-42" stroke="#b0c5c5" stroke-width="3" fill="none"/><circle cx="16" cy="-43" r="3" fill="#e2b889"/></g><path d="M171 95 L287 68" stroke="#b8e9e1" stroke-width="2" opacity=".5"/><circle cx="171" cy="95" r="3" fill="#e9f5e7"/>${room}${night?'<rect width="1200" height="960" fill="#101738" opacity=".26"/><ellipse cx="675" cy="600" rx="160" ry="80" fill="#ffd8a0" opacity=".08"/>':''}</svg>`;

// Exploration assets keep the original room coordinates, but separate the movable
// resident from the background. Each planet has its own surface, sky and window.
function planetArtwork(type, cx, cy, radius, suffix) {
  const palettes = {
    earth: ['#D5F7ED', '#5EA7BF', '#193E67', '#83DACA'],
    moon: ['#F0EADB', '#AFB9C5', '#46506C', '#BEC5EC'],
    mars: ['#FFD0A0', '#CD7955', '#6A3444', '#E9A278'],
    saturn: ['#FFF0C2', '#C5AC78', '#66526D', '#D7C097']
  };
  const c=palettes[type], key=`planet-${suffix}`;
  let surface='';
  if(type==='earth') {
    surface=`<path d="M-82-49 Q-53-73-34-53 L-15-44 L-23-23 L-1-10 L-6 16 L-23 29 L-29 59 L-48 45 L-54 19 L-73 6 L-61-12 L-82-26Z M21-78 L54-64 L74-40 L60-19 L38-27 L24-10 L42 12 L61 17 L67 42 L42 64 L24 45 L14 22 L-1 13 L6-17 L19-34 L10-52Z M65 54 L82 58 L77 74 L57 77Z" fill="#8FC6AE"/><path d="M-90-34 Q-45-8 0-28 T89-32 M-83 11 Q-25 40 29 17 T91 5 M-56-71 Q-15-58 12-65 T69-64 M-63 65 Q-17 80 27 68" fill="none" stroke="#E7F7ED" stroke-width="9" opacity=".6" stroke-linecap="round"/><path d="M-28-97 Q10-105 39-91 L28-84 L0-89Z" fill="#F4F9EE"/>`;
  } else if(type==='moon') {
    surface=`<path d="M-69-52 Q-26-78 6-50 Q30-24 9 1 Q-8 27-42 10 Q-80-2-69-52Z M38 6 Q77-17 90 22 Q81 62 41 63 Q18 40 38 6Z" fill="#7D879A" opacity=".37"/>`;
    for(const [x,y,r] of [[-46,-39,19],[-18,12,14],[37,-48,23],[51,37,20],[-48,56,12],[6,-71,9],[5,58,8],[76,-7,8],[-76,9,8],[13,-17,7]]) {
      surface+=`<ellipse cx="${x+2}" cy="${y+3}" rx="${r}" ry="${r*.82}" fill="#747D93" opacity=".65"/><ellipse cx="${x-1}" cy="${y-1}" rx="${r}" ry="${r*.82}" fill="#BFC6CF"/><ellipse cx="${x+2}" cy="${y+2}" rx="${r*.72}" ry="${r*.59}" fill="#919AAD"/><path d="M${x-r*.65} ${y-r*.25} Q${x} ${y-r*.95} ${x+r*.6} ${y-r*.2}" stroke="#E9E9DD" stroke-width="3" fill="none" opacity=".6"/>`;
    }
  } else if(type==='mars') {
    surface=`<path d="M-97-9 Q-61-40-18-24 T85-38 L97-8 Q54 7 21-1 Q-24 21-66 6Z" fill="#B45D49"/><path d="M-80 16 Q-43-10-8 12 L14 3 L33 17 L62 11 L82 27 L59 34 L32 28 L8 35 L-18 24 L-44 35Z" fill="#723D40" opacity=".9"/><path d="M-78 10 Q-47-4-14 14 L10 8 L33 22 L62 17" fill="none" stroke="#E8A875" stroke-width="5"/><path d="M-91-55 Q-44-76-4-54 T76-60 M-81 54 Q-35 34 3 54 T84 49" fill="none" stroke="#E6A373" stroke-width="13" opacity=".48"/><ellipse cx="-37" cy="-30" rx="12" ry="9" fill="#8D4941" opacity=".75"/><ellipse cx="-40" cy="-33" rx="8" ry="5" fill="#D59368"/><ellipse cx="52" cy="48" rx="15" ry="10" fill="#935147" opacity=".55"/><path d="M-33-94 Q3-109 39-92 L26-82 L-7-87Z" fill="#F2DCC3"/>`;
  } else {
    surface=`<path d="M-110-66 Q-1-49 110-69 M-112-36 Q0-19 112-42 M-115-6 Q0 14 115-10 M-110 27 Q0 47 110 21 M-100 57 Q0 75 100 51" fill="none" stroke="#997F69" stroke-width="14" opacity=".6"/><path d="M-105-49 Q0-34 105-52 M-109 9 Q0 30 109 4 M-89 70 Q0 87 89 64" fill="none" stroke="#F4DFAC" stroke-width="7" opacity=".6"/><ellipse cx="-32" cy="-11" rx="18" ry="7" fill="#E4C594" opacity=".6"/>`;
  }
  const ringsBack=type==='saturn'?`<g transform="rotate(-23)"><ellipse rx="157" ry="43" fill="none" stroke="#9D8A83" stroke-width="25" opacity=".55"/><ellipse rx="158" ry="43" fill="none" stroke="#EDD9B0" stroke-width="10"/><ellipse rx="181" ry="51" fill="none" stroke="#BDAA98" stroke-width="4" opacity=".65"/></g>`:'';
  const ringsFront=type==='saturn'?`<g transform="rotate(-23)"><path d="M-157 0 A157 43 0 0 0 157 0" fill="none" stroke="#A08C79" stroke-width="26"/><path d="M-157 0 A157 43 0 0 0 157 0" fill="none" stroke="#EBD8B2" stroke-width="13"/><path d="M-174 0 A174 49 0 0 0 174 0" fill="none" stroke="#B9A7A0" stroke-width="4" opacity=".8"/></g>`:'';
  return `<g transform="translate(${cx} ${cy}) scale(${radius/100})"><defs><radialGradient id="${key}" cx=".28" cy=".23" r=".85"><stop stop-color="${c[0]}"/><stop offset=".48" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient><clipPath id="${key}-clip"><circle r="100"/></clipPath></defs>${ringsBack}<circle r="108" fill="${c[3]}" opacity=".06"/><circle r="101" fill="${c[3]}" opacity=".3"/><circle r="100" fill="url(#${key})"/><g clip-path="url(#${key}-clip)">${surface}<path d="M44-94 Q125-19 43 96 Q154 24 44-94Z" fill="#141D35" opacity=".42"/></g>${ringsFront}</g>`;
}
function explorationScene(type) {
  const skies={earth:['#1C4559','#10273B','#080F1C','#76B0AB','#264F77'],moon:['#333756','#171F37','#0D1021','#8D82B7','#3A467A'],mars:['#563441','#2B2134','#140F20','#D38A76','#693D69'],saturn:['#493E52','#29243E','#100E20','#C4A782','#665A99']};
  const c=skies[type];
  let themedDefs=defs.replace('#183a50',c[0]).replace('#0c1d31',c[1]).replace('#080f1c',c[2])
    .replace('#598489',c[3]).replace('#294e70',c[4]);
  let cabin=room.replace(astronaut(330,184),'');
  cabin=cabin.replace(/<circle cx="288" cy="106" r="64"[\s\S]*?(?=<circle cx="183" cy="143")/,
    planetArtwork(type,type==='saturn'?278:288,115,type==='saturn'?49:64,`${type}-window`));
  // Avoid stacking the resident's old floor shadow in the clean background.
  const ringOrbit=`<g fill="none" stroke="${c[3]}" opacity=".22"><ellipse cx="603" cy="498" rx="550" ry="225" transform="rotate(-15 603 498)" stroke-dasharray="3 14"/><ellipse cx="603" cy="498" rx="581" ry="253" transform="rotate(-15 603 498)" opacity=".35"/></g>`;
  const satellite=`<g transform="translate(178 208) rotate(-25)"><rect x="-8" y="-12" width="24" height="24" rx="5" fill="#B8C9C9"/><rect x="-57" y="-16" width="39" height="31" fill="#395E7E" stroke="#85A9B9"/><rect x="26" y="-16" width="39" height="31" fill="#395E7E" stroke="#85A9B9"/><path d="M4-12V-35L15-42" stroke="#B0C5C5" stroke-width="3" fill="none"/><circle cx="16" cy="-43" r="3" fill="#E2B889"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="960" viewBox="0 0 1200 960">${themedDefs}<rect width="1200" height="960" fill="url(#bg)"/><ellipse cx="340" cy="330" rx="650" ry="400" fill="url(#nebula)" transform="rotate(-25 340 330)"/><ellipse cx="985" cy="640" rx="540" ry="380" fill="url(#nebula)" opacity=".32"/>${starfield}${ringOrbit}<circle cx="1020" cy="155" r="122" fill="${c[3]}" opacity=".13" filter="url(#blur)"/>${planetArtwork(type,1020,157,type==='saturn'?78:94,`${type}-outside`)}${satellite}<path d="M171 95L287 68" stroke="${c[3]}" stroke-width="2" opacity=".65"/><circle cx="171" cy="95" r="3" fill="#E9F5E7"/>${cabin}</svg>`;
}
function astronautSprite(pose) {
  let body=astronaut(0,0).replace(/^<g transform="translate\([^)]*\)">/,'').replace(/<\/g>$/,'')
    .replace(/<ellipse cx="6" cy="9"[^>]*\/>/,'');
  const oldLegs='<path d="M-20-41 L-21 0 Q-11 10-1 0 L3-40 M9-41 L14-1 Q25 8 32-3 L26-46" fill="#e9ece2"/><path d="M-24-4 Q-10-2-3 3 L-4 10 L-29 7Z M15 0 L34-3 L41 6 L16 11Z" fill="#849d9c"/>';
  const oldArms='<path d="M-22-80 Q-43-75-46-53 Q-42-42-34-47 L-20-63 M23-79 Q42-69 49-79 L55-97 Q52-106 45-103 L38-89 L22-93" fill="#e7eae1"/>';
  if(pose==='walk') {
    body=body.replace(oldLegs,'<path d="M-20-42 L-32-11 Q-36-4-22 0 L-6-10 L5-40 M8-42 L22-21 L27 0 Q37 6 44-4 L38-29 L26-46" fill="#E9ECE2"/><path d="M-34-11L-20-5L-15 5L-42 2L-44-4Z M26-4L45-7L52 3L29 10Z" fill="#849D9C"/>');
    body=body.replace(oldArms,'<path d="M-22-80Q-42-69-35-44Q-31-35-23-42L-19-65 M24-81Q42-82 48-66L57-55Q56-46 47-49L33-63L20-66" fill="#E7EAE1"/>');
  } else if(pose==='wave') {
    body=body.replace(oldArms,'<path d="M-22-80Q-43-75-46-53Q-42-42-34-47L-20-63 M23-82Q41-82 44-105L43-125Q49-136 57-126L60-104Q59-72 35-63L22-69" fill="#E7EAE1"/><path d="M46-129L45-140M51-132L53-144M56-128L62-137" fill="none" stroke="#E7EAE1" stroke-width="6" stroke-linecap="round"/>');
  } else {
    body=body.replace(oldArms,'<path d="M-22-80Q-43-75-46-53Q-42-42-34-47L-20-63 M23-81Q42-76 43-53Q39-42 31-49L22-65" fill="#E7EAE1"/>');
  }
  // Shared contract: 144x192 px, ground contact centred at (72,190).
  // Walk uses a 1.1px vertical correction for its raised stepping boot.
  const residentX=pose==='walk'?67.6:65.4, residentY=pose==='walk'?179:177.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="192" viewBox="0 0 144 192"><ellipse cx="72" cy="190.5" rx="36" ry="1.5" fill="#061722" opacity=".22"/><g transform="translate(${residentX} ${residentY}) scale(1.1)">${body}</g></svg>`;
}
const icons={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
 devices:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 rules:'<path d="M7 4v6m0 4v6m10-16v10m0 4v2M3 10h8m2 8h8"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="16" r="2"/>',
 log:'<path d="M6 3h11l3 3v15H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z M6 3v18m4-13h6m-6 4h6m-6 4h4"/>',
 oxygen:'<path d="M12 3v9m0 0C7 5 3 7 3 13s6 8 9 4m0-5c5-7 9-5 9 1s-6 8-9 4"/>',
 climate:'<path d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z M12 9v8m6-11h3m-3 4h2"/>',
 lights:'<path d="M8 15a7 7 0 1 1 8 0v3H8Zm1 6h6m-3-13v5M4 3 2 1m18 2 2-2"/>',
 garden:'<path d="M5 20C3 6 9 2 21 3c1 13-6 18-14 14m-2 3L16 9m-6 6v-5m0 5h5"/>',
 shield:'<path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6Z m-5 9 3 3 7-7"/>',
 solar:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 battery:'<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M23 10v4M6 10v4m4-4v4m4-4v4"/>',
 moon:'<path d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 play:'<path d="m8 4 13 8-13 8Z"/>',
 pause:'<path d="M8 4v16M16 4v16"/>',
 flask:'<path d="M8 2h8m-6 0v7l-6 11a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V2M7 15h10"/>',
 bell:'<path d="M4 17h16l-2-4V9a6 6 0 0 0-12 0v4Zm6 4h4"/>',
 chevron:'<path d="m5 9 7 7 7-7"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
 orbit:'<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-35 12 12)"/><path d="M10 8h3"/>',
 droplet:'<path d="M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z M9 15a3 3 0 0 0 3 3"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8Z"/>',
 reset:'<path d="M3 10a9 9 0 1 1 0 5M3 4v6h6"/>',
 exit:'<path d="M10 3H4v18h6m4-14 5 5-5 5m-6-5h14"/>'
};
(async()=>{
 for (const night of [false,true]) {
   const svg=scene(night);const name=night?'cabin_night':'cabin_day';
   fs.writeFileSync(path.join(art,name+'.svg'),svg);
   await sharp(Buffer.from(svg)).png().toFile(path.join(out,name+'.png'));
 }
 const variants=['earth','moon','mars','saturn'];
 const contact=[];
 for(const type of variants) {
   const svg=explorationScene(type), name=`cabin_explore_${type}`;
   fs.writeFileSync(path.join(art,name+'.svg'),svg);
   const image=await sharp(Buffer.from(svg)).png().toBuffer();
   await sharp(image).toFile(path.join(out,name+'.png'));
   contact.push({input:await sharp(image).resize(600,480).toBuffer(),left:(contact.length%2)*600,top:Math.floor(contact.length/2)*480});
 }
 for(const pose of ['idle','walk','wave']) {
   const svg=astronautSprite(pose), name=`astronaut_${pose}`;
   fs.writeFileSync(path.join(art,name+'.svg'),svg);
   await sharp(Buffer.from(svg)).png().toFile(path.join(out,name+'.png'));
 }
 await sharp({create:{width:1200,height:960,channels:4,background:'#0B1420'}}).composite(contact).png().toFile(path.join(art,'exploration-contact.png'));
 const stars=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="960">${defs}<rect width="1200" height="960" fill="url(#bg)"/>${starfield}</svg>`;
 await sharp(Buffer.from(stars)).png().toFile(path.join(out,'starfield.png'));
 for (const [name,body] of Object.entries(icons)) {
  fs.writeFileSync(path.join(out,'ic_'+name+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d7e7e3" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`);
 }
 const icon=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="60" fill="#102a39"/><circle cx="128" cy="128" r="54" fill="#a3dfca"/><ellipse cx="128" cy="128" rx="103" ry="32" transform="rotate(-33 128 128)" fill="none" stroke="#f1bd8d" stroke-width="13"/><path d="M115 102h18m-28 18h46" stroke="#4e8e89" stroke-width="6" stroke-linecap="round"/><circle cx="207" cy="66" r="9" fill="#e9ecce"/></svg>`;
 await sharp(Buffer.from(icon)).png().toFile(path.join(out,'stellar_icon.png'));
 console.log('Original cabin illustrations, four exploration worlds, three transparent astronaut poses and 27 icons created.');
})();
