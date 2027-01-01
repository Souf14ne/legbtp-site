/* Règles de saisie du formulaire de devis (fonctions pures, testées par tests/unit/rules.test.mjs).
   Ce fichier est placé en tête de app.js par build.py. */
var LEGRULES=(function(){
 const telInfo=v=>{v=v.trim();if(!v)return{e:'req_tel'};if(/[^\d\s.\-()+]/.test(v)||/.\+/.test(v))return{e:'tel_chars'};
  let d=v.replace(/\D/g,'');const intl=v.startsWith('+')||d.startsWith('00');if(d.startsWith('00'))d=d.slice(2);
  if(intl&&!d.startsWith('212')){if(d.length<8)return{e:'tel_intl'};if(d.length>15)return{e:'tel_long',n:d.length-15};return{ok:'+'+d}}
  let n=intl?d.slice(3):d;if(intl&&n.startsWith('0'))n=n.slice(1);if(!intl){if(!n.startsWith('0'))return n.length>=9&&/^[5-7]/.test(n)?{e:'tel_short',n:1}:{e:'tel_prefix'};n=n.slice(1)}
  if(n&&!/^[5-7]/.test(n))return{e:'tel_prefix'};if(n.length<9)return{e:'tel_short',n:9-n.length};if(n.length>9)return{e:'tel_long',n:n.length-9};return{ok:'+212'+n}};
 const fmtTel=v=>{const d=v.replace(/\D/g,'');if(v.trim().startsWith('+212')){const n=d.slice(3).replace(/^0/,'');return ('+212 '+[n.slice(0,1),n.slice(1,3),n.slice(3,5),n.slice(5,7),n.slice(7,9),n.slice(9)].filter(Boolean).join(' ')).trim()}
  if(v.trim().startsWith('+')||d.startsWith('00'))return v;return d.replace(/(\d{2})(?=\d)/g,'$1 ').trim()};
 const RE_MAIL=/^(?!.*\.\.)[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
 const DOM=['gmail.com','hotmail.com','hotmail.fr','outlook.com','outlook.fr','yahoo.com','yahoo.fr','live.fr','live.com','icloud.com','menara.ma'];
 const lev=(a,b)=>{const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let k=1;k<=b.length;k++){const t=m[k];m[k]=Math.min(m[k]+1,m[k-1]+1,p+(a[i-1]===b[k-1]?0:1));p=t}}return m[b.length]};
 const suggest=v=>{const [u,dm]=v.split('@');if(!dm||DOM.includes(dm))return'';let best='',bd=3;for(const x of DOM){const s=lev(dm,x);if(s<bd){bd=s;best=x}}return best&&bd<=2?u+'@'+best:''};
 const NAME=/^[\p{L}\p{M}][\p{L}\p{M}' ’.\-]*$/u;
 /* fiche de satisfaction : référence de rapport acceptée, et réponse à traiter vite (note de 3 ou moins, rapport en retard, rappel demandé) */
 const REF=/^[\p{L}\p{N} ._\/-]{1,40}$/u;
 const toCall=d=>+d.note<=3||d.delai==='Non'||!!d.rappel;
 return {telInfo,fmtTel,RE_MAIL,DOM,lev,suggest,NAME,REF,toCall};
})();
if(typeof module!=='undefined')module.exports=LEGRULES;
