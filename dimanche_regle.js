// ══ DIMANCHE GAGNANT — règle commune (espace étudiant + page administrateur) — 29/11/2026 ══
// • Lots en jeu = présents éligibles DE TOUTE LA JOURNÉE (dès l'ouverture, même sortis depuis) ÷ fraction (1/3),
//   plafonné au total des lots (58) : venir tôt et nombreux fait grossir la cagnotte.
// • Éligibles : sans abonnement Résidanat en cours. Pour JOUER (17 h – 18 h), il faut être encore sur place (non sorti).
// • Gros lots (Flexi 7, Flexi 14, Mois) : nombre = arrondi(3 × lots en jeu ÷ total), minimum 1,
//   débloqués du moins cher au plus cher. Le reste : 2 h / journées / semaines au prorata (méthode de Hamilton).
// • (30/11) Tous les lots débloqués sont en jeu dès 17 h (plus de libération progressive, qui pénalisait les premiers joueurs).
// • Chance de gagner = lots encore disponibles ÷ joueurs possibles restants (sur place, pas encore joué) — max 100 %.
window.HippoDG = (function(){
  const CFG_DEF = { actif:true, fraction:3, debut:17, fin:18, max:{ h2:25, jr:25, sem:5, f7:1, f14:1, mois:1 } };
  const LOTS = {
    h2:   { nom:'2 heures offertes',                     sym:'⏱️' },
    jr:   { nom:'Journée offerte',                       sym:'☀️', variante:true, variantes:['JC','DJ','SOIR'] },   // (29/11) + soirée
    sem:  { nom:'Semaine à −50 %',                       sym:'📅', variante:true },
    f7:   { nom:'Flexi 7 à −40 %',                       sym:'⭐' },
    f14:  { nom:'Flexi 14 à −40 %',                      sym:'🌟' },
    mois: { nom:'Mois JC à −30 % + fidélité doublée',    sym:'👑' }
  };
  const PETITS = ['h2','jr','sem'], GROS = ['f7','f14','mois'], TOUS = PETITS.concat(GROS);
  const NOM_V = { JC:'JC', DJ:'DJ', SOIR:'Soirée' };
  const nomLot = (cat, v)=> (cat==='cafe' ? '☕ Café offert par Hippie (au choix)' : cat==='jr' && v==='SOIR' ? 'Soirée offerte' : (LOTS[cat] ? LOTS[cat].nom : cat) + (v ? ' ('+(NOM_V[v]||v)+')' : ''));
  // (01/12/2026) AMBASSADEUR : un lot non utilisé peut être offert, une seule fois, à un ami qui ne connaît pas encore Hippo.
  // Quand l'ami l'utilise (nouvelle fiche créée depuis la date du lot), l'ambassadeur reçoit un café au choix (lot « cafe »),
  // puis 10 % du 1er abonnement longue durée de l'ami en fidélité (plafond 10 DT), versés par l'application.
  const PARRAIN = { taux:0.10, plafond:10 };
  const peutOffrir = l=>!!(l && !l.utilise && !l.offert && !l.ami && l.cat && l.cat!=='cafe' && LOTS[l.cat]);
  // Nouveau client : fiche créée le jour du lot ou après (les fiches anciennes ou sans date sont refusées)
  const estNouveauClient = (fiche, dateLot)=>{ const d = String((fiche||{}).dateInscription||'').slice(0,10); return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= String(dateLot||'').slice(0,10); };
  const bonusParrain = montant=>Math.min(PARRAIN.plafond, Math.round((Number(montant)||0) * PARRAIN.taux * 1000) / 1000);

  function cfg(c){
    c = c || {}; const m = Object.assign({}, CFG_DEF.max, c.max || {});
    TOUS.forEach(k=>{ m[k] = Math.max(0, Math.floor(Number(m[k]) || 0)); });
    return { actif: c.actif !== false, fraction: Math.max(1, Number(c.fraction) || CFG_DEF.fraction),
             debut: Number(c.debut != null ? c.debut : CFG_DEF.debut), fin: Number(c.fin != null ? c.fin : CFG_DEF.fin), max: m, rejeu: c.rejeu || '' };
  }
  // Nombre de lots de chaque catégorie pour P présents éligibles
  function alloc(P, c){
    c = cfg(c); const total = TOUS.reduce((s,k)=>s + c.max[k], 0), caps = {};
    TOUS.forEach(k=>caps[k] = 0);
    const N = Math.min(total, Math.floor((Number(P) || 0) / c.fraction));
    if(N <= 0) return { N:0, caps };
    const gros = GROS.filter(k=>c.max[k] > 0);
    let G = gros.length ? Math.min(gros.length, Math.max(1, Math.round(gros.length * N / total))) : 0;
    G = Math.min(G, N);
    gros.slice(0, G).forEach(k=>caps[k] = 1);
    const R = N - G, poids = PETITS.reduce((s,k)=>s + c.max[k], 0);
    if(R > 0 && poids > 0){
      const q = {}; PETITS.forEach(k=>{ q[k] = R * c.max[k] / poids; caps[k] = Math.min(c.max[k], Math.floor(q[k])); });
      let reste = R - PETITS.reduce((s,k)=>s + caps[k], 0);
      const ordre = PETITS.slice().sort((a,b)=>(q[b]-Math.floor(q[b])) - (q[a]-Math.floor(q[a])) || PETITS.indexOf(a) - PETITS.indexOf(b));
      while(reste > 0){ let mis = false; for(const k of ordre){ if(reste > 0 && caps[k] < c.max[k]){ caps[k]++; reste--; mis = true; } } if(!mis) break; }
    }
    return { N, caps };
  }
  // Petits lots libérés au fil de l'heure (10 min d'avance au départ) ; gros lots disponibles dès qu'ils sont débloqués
  function libere(caps, minutes, c){
    const r = {}; TOUS.forEach(k=>{ r[k] = caps[k] || 0; });   // (30/11) tout est en jeu dès l'ouverture de la machine
    return r;
  }
  function dispo(rel, gagnes){ const d = {}; TOUS.forEach(k=>d[k] = Math.max(0, (rel[k] || 0) - ((gagnes || {})[k] || 0))); return d; }
  // N° éligibles du jour (pour le calcul des lots : toute la journée, sortis compris)
  function eligibles(presents, sorties, abos, date){
    return surPlace(presents, null, abos, date);
  }
  // N° qui peuvent jouer : présents, non sortis, hors Résidanat
  function surPlace(presents, sorties, abos, date){
    const resid = new Set(Object.values(abos || {}).filter(a=>a && !a.cloture && /^RESID_/.test(String(a.formule || '')) && a.dateDebut <= date && a.dateFin >= date).map(a=>Number(a.num)));
    return Object.keys(presents || {}).map(Number).filter(n=>n && !(sorties && sorties[n]) && !resid.has(n));
  }
  function estResidActif(abos, n, date){
    return Object.values(abos || {}).some(a=>a && Number(a.num) === Number(n) && !a.cloture && /^RESID_/.test(String(a.formule || '')) && a.dateDebut <= date && a.dateFin >= date);
  }
  // Tirage pour un joueur. etat = { gagnes:{cat:n}, joueurs:{num:…} } ; P = éligibles
  function tirage(etat, P, minutes, c, rnd, possibles){
    rnd = rnd || Math.random; c = cfg(c);
    const { caps } = alloc(P, c), d = dispo(libere(caps, minutes, c), (etat || {}).gagnes);
    const totalDispo = TOUS.reduce((s,k)=>s + d[k], 0);
    const J = (etat || {}).joueurs || {}, js = Object.values(J);
    // joueurs possibles restants : sur place et pas encore joué (+ perdants en seconde chance)
    let restants;
    if(Array.isArray(possibles)) restants = possibles.filter(n=>!J[n] || (c.rejeu && J[n].res === 'perdu' && !J[n].rejoue)).length;
    else restants = P - js.length + (c.rejeu ? js.filter(j=>j && j.res === 'perdu' && !j.rejoue).length : 0);
    restants = Math.max(1, restants);
    const p = Math.min(1, totalDispo / restants);
    if(totalDispo <= 0 || rnd() >= p) return { res:'perdu', p };
    let x = rnd() * totalDispo, cat = TOUS.find(k=>(x -= d[k]) < 0) || TOUS.find(k=>d[k] > 0);
    const vs = LOTS[cat].variantes || ['JC','DJ'];
    const v = LOTS[cat].variante ? vs[Math.min(vs.length-1, Math.floor(rnd() * vs.length))] : '';
    return { res:cat, v, p };
  }
  // Fenêtre horaire (heure locale de Tunis attendue sur l'appareil)
  function fenetre(now, c){
    c = cfg(c); const d = new Date(now), dim = d.getDay() === 0, h = d.getHours() + d.getMinutes() / 60;
    return { dimanche:dim, ouverte: dim && h >= c.debut && h < c.fin, avant: dim && h < c.debut, apres: dim && h >= c.fin,
             minutes: Math.max(0, (h - c.debut) * 60) };
  }
  function code(){ const a = 'ACDEFHJKMNPRTUVWXY3479'; let s = 'DG-'; for(let i=0;i<5;i++) s += a[Math.floor(Math.random()*a.length)]; return s; }
  const dateLoc = now=>{ const d = new Date(now), p = n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };
  // Seconde chance exceptionnelle (config.rejeu = date du jour) pour un joueur qui a perdu une seule fois
  const peutRejouer = (c, j, date)=>!!(c && c.rejeu === date && j && j.res === 'perdu' && !j.rejoue);
  return { PARRAIN, peutOffrir, estNouveauClient, bonusParrain, surPlace, NOM_V, peutRejouer, CFG_DEF, LOTS, PETITS, GROS, TOUS, nomLot, cfg, alloc, libere, dispo, eligibles, estResidActif, tirage, fenetre, code, dateLoc };
})();
