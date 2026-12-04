/* Gardien, site vitrine. © 2026 itsj2D. Tous droits réservés.
   Aucun traceur, aucun cookie : le seul échange est la question posée à GitHub sur la dernière version.
   Un seul script pour les deux pages : la langue est lue dans <html lang>. */
(function () {
  'use strict';

  var DEPOT = 'itsj2D/gardien';
  var PAGE_VERSIONS = 'https://github.com/' + DEPOT + '/releases';
  var doc = document.documentElement;
  doc.classList.add('js');

  /* ---------- Textes, selon la langue de la page ---------- */
  var EN = /^en/i.test(doc.lang || '');
  var T = EN ? {
    site: 'https://itsj2d.github.io/gardien/en/',
    partage: 'Gardien, a watchful eye on my Mac',
    copie: 'Copied',
    lienCopie: 'Link copied',
    copieImpossible: 'Couldn’t copy: select the text',
    ficSha: 'its .sha256 file',
    format: 'en-US', ko: ' KB', mo: ' MB'
  } : {
    site: 'https://itsj2d.github.io/gardien/',
    partage: 'Gardien, pour garder mon Mac sous bonne garde',
    copie: 'Copié',
    lienCopie: 'Lien copié',
    copieImpossible: 'Copie impossible : sélectionnez le texte',
    ficSha: 'son fichier .sha256',
    format: 'fr-FR', ko: ' Ko', mo: ' Mo'
  };
  var URL_SITE = T.site;

  var $ = function (sel, racine) { return (racine || document).querySelector(sel); };
  var $$ = function (sel, racine) { return Array.prototype.slice.call((racine || document).querySelectorAll(sel)); };

  /* ---------- Message bref ---------- */
  var toast = $('.toast');
  var minuterieToast;
  function annoncer(texte) {
    if (!toast) return;
    toast.textContent = texte;
    toast.hidden = false;
    clearTimeout(minuterieToast);
    minuterieToast = setTimeout(function () { toast.hidden = true; }, 2200);
  }

  function copier(texte) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texte);
    return new Promise(function (ok, echec) {
      var zone = document.createElement('textarea');
      zone.value = texte;
      zone.setAttribute('readonly', '');
      zone.style.position = 'fixed';
      zone.style.opacity = '0';
      document.body.appendChild(zone);
      zone.select();
      try { document.execCommand('copy') ? ok() : echec(); } catch (e) { echec(e); }
      document.body.removeChild(zone);
    });
  }

  /* ---------- Français / anglais ----------
     Le choix est gardé (localStorage « langue ») : la page française n'envoie plus vers l'anglais
     si l'on a choisi le français. Les ancres ont un nom par langue : on garde la même section. */
  var VERS_EN = { haut: 'top', contenu: 'content', apercu: 'preview', fonctions: 'features', jamais: 'never',
                  installation: 'install', authenticite: 'authenticity', terminal: 'terminal', desinstaller: 'uninstall' };
  var VERS_FR = {};
  Object.keys(VERS_EN).forEach(function (k) { VERS_FR[VERS_EN[k]] = k; });
  var VERS_AUTRE = EN ? VERS_FR : VERS_EN;   // ancre d'ici -> ancre de l'autre page
  var DEPUIS_AUTRE = EN ? VERS_EN : VERS_FR; // ancre de l'autre page -> ancre d'ici
  var lireAncre = function () {
    try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; }
  };

  // arrivée avec l'ancre de l'autre langue (#fonctions sur la page anglaise, par exemple)
  var ancre = lireAncre();
  if (ancre && !document.getElementById(ancre) && DEPUIS_AUTRE[ancre]) {
    var cible = document.getElementById(DEPUIS_AUTRE[ancre]);
    if (cible) {
      if (history.replaceState) history.replaceState(null, '', '#' + DEPUIS_AUTRE[ancre]);
      cible.scrollIntoView();
    }
  }

  var liensLangue = $$('[data-langue]');
  function majLiensLangue() {
    var ici = lireAncre();
    var la = ici ? (VERS_AUTRE[ici] || ici) : '';
    liensLangue.forEach(function (a) {
      a.href = a.getAttribute('href').split('#')[0] + (la ? '#' + la : '');
    });
  }
  majLiensLangue();
  window.addEventListener('hashchange', majLiensLangue);
  liensLangue.forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('langue', a.getAttribute('data-langue')); } catch (e) {}
    });
  });

  /* ---------- Mac ou pas ? ---------- */
  var ua = navigator.userAgent || '';
  var estIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var estMac = /Macintosh|Mac OS X/.test(ua) && !estIOS;
  if (!estMac) {
    $$('.appel__mac').forEach(function (el) { el.hidden = true; });
    $$('.appel__ailleurs').forEach(function (el) { el.hidden = false; });
    var partager = $('[data-partager]');
    if (partager && navigator.share) {
      partager.hidden = false;
      partager.addEventListener('click', function () {
        navigator.share({ title: 'Gardien', text: T.partage, url: URL_SITE }).catch(function () {});
      });
    }
  }
  $$('[data-copier-lien]').forEach(function (bouton) {
    bouton.addEventListener('click', function () {
      copier(URL_SITE).then(function () { annoncer(T.lienCopie); }, function () { annoncer(URL_SITE); });
    });
  });

  /* ---------- Dernière version, chez GitHub (pré-versions comprises) ---------- */
  var fmtTaille = function (octets) {
    var nf = new Intl.NumberFormat(T.format, { maximumFractionDigits: 1 });
    return octets < 1e6 ? nf.format(Math.round(octets / 1e3)) + T.ko : nf.format(octets / 1e6) + T.mo;
  };

  function afficherVersion(v) {
    $$('[data-pkg]').forEach(function (a) { a.href = v.pkg; });
    $$('[data-sha]').forEach(function (a) { a.href = v.sha || PAGE_VERSIONS; });
    $$('[data-version]').forEach(function (el) { el.textContent = 'Version ' + v.version; });
    $$('[data-taille]').forEach(function (el) { el.textContent = v.taille ? fmtTaille(v.taille) : ''; });
    $$('[data-preliminaire]').forEach(function (el) { el.hidden = !v.preliminaire; });
    $$('[data-nom-pkg]').forEach(function (el) { el.textContent = v.nomPkg; });
    $$('[data-nom-sha]').forEach(function (el) { el.textContent = v.nomSha || T.ficSha; });
  }

  function lireVersion(liste) {
    for (var i = 0; i < liste.length; i++) {
      var r = liste[i];
      if (r.draft) continue;
      var pkg = null, sha = null;
      (r.assets || []).forEach(function (f) {
        if (/\.pkg$/.test(f.name)) pkg = f;
        if (/\.pkg\.sha256$/.test(f.name)) sha = f;
      });
      if (!pkg) continue;
      return {
        version: String(r.tag_name || '').replace(/^v/, ''),
        preliminaire: !!r.prerelease,
        pkg: pkg.browser_download_url, nomPkg: pkg.name, taille: pkg.size,
        sha: sha ? sha.browser_download_url : null, nomSha: sha ? sha.name : null
      };
    }
    return null;
  }

  var CLE = 'gardien-version';
  var enCache = null;
  try { enCache = JSON.parse(sessionStorage.getItem(CLE) || 'null'); } catch (e) {}
  if (enCache && Date.now() - enCache.quand < 10 * 60 * 1000) {
    afficherVersion(enCache.v);
  } else if (window.fetch) {
    fetch('https://api.github.com/repos/' + DEPOT + '/releases?per_page=10', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (rep) { if (!rep.ok) throw new Error(rep.status); return rep.json(); })
      .then(function (liste) {
        var v = lireVersion(liste);
        if (!v) return;
        afficherVersion(v);
        try { sessionStorage.setItem(CLE, JSON.stringify({ quand: Date.now(), v: v })); } catch (e) {}
      })
      .catch(function () { /* les liens mènent déjà à la page des versions */ });
  }

  /* ---------- Onglets de l'aperçu ---------- */
  var onglets = $$('.onglets [role="tab"]');
  function choisir(onglet, focus) {
    onglets.forEach(function (o) {
      var actif = o === onglet;
      o.setAttribute('aria-selected', actif ? 'true' : 'false');
      o.tabIndex = actif ? 0 : -1;
      var page = document.getElementById(o.getAttribute('aria-controls'));
      if (page) page.hidden = !actif;
    });
    if (focus) onglet.focus();
  }
  if (onglets.length) {
    choisir(onglets[0], false);
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { choisir(o, false); });
      o.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % onglets.length;
        if (e.key === 'ArrowLeft') j = (i - 1 + onglets.length) % onglets.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = onglets.length - 1;
        if (j !== null) { e.preventDefault(); choisir(onglets[j], true); }
      });
    });
  }

  /* ---------- Boutons « copier » des blocs de code ---------- */
  $$('.code__copier').forEach(function (bouton) {
    bouton.addEventListener('click', function () {
      var code = $('code', bouton.parentNode);
      copier(code.textContent).then(function () {
        bouton.classList.add('copie');
        annoncer(T.copie);
        setTimeout(function () { bouton.classList.remove('copie'); }, 1600);
      }, function () { annoncer(T.copieImpossible); });
    });
  });

  /* ---------- Apparition douce des blocs ---------- */
  var blocs = $$('.apparait');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    blocs.forEach(function (b) { obs.observe(b); });
  } else {
    blocs.forEach(function (b) { b.classList.add('visible'); });
  }
})();
