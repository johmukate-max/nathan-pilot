/* SAPIORA : mode vocal, à la place du bouton +. Utilise la même IA que l'écrit. Ne modifie aucune donnée. */
(function () {
  const RELAIS = "https://nathan-pilot.johmukate.workers.dev";
  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synthese = window.speechSynthesis;
  const pied = document.querySelector("footer");
  const saisie = document.getElementById("saisie");
  const envoyer = document.getElementById("envoyer");
  if (!pied || !saisie || !envoyer) return;

  const style = document.createElement("style");
  style.textContent = "#voix{position:fixed;inset:0;z-index:20;background:radial-gradient(circle at 50% 30%,#06260f,#000 65%);color:#fff;display:none;flex-direction:column;gap:10px;padding:10px}#voix.on{display:flex}#voix button{font:inherit;color:#fff;background:none;border:0;padding:0}#voix-haut{display:flex;align-items:center;gap:10px;border-bottom:2px solid #1eff50;border-radius:0 0 24px 24px;padding:4px 8px 10px}#voix-haut img{width:48px;height:48px;border-radius:50%}#voix-haut div{flex:1;font-weight:bold;font-size:22px;line-height:1.2}#voix-haut small{display:block;font-size:12px;font-weight:400;font-style:italic}#voix-haut button{font-size:24px!important;width:36px;height:40px}#voix-centre{position:relative;display:flex;justify-content:center;padding:14px 0;min-height:200px;flex:none}#voix #voix-rond{width:180px;height:180px;border-radius:50%;border:4px solid #1eff50;box-shadow:0 0 18px #1eff50;overflow:hidden;background:#000;opacity:1}#voix-rond img{width:100%;height:100%;object-fit:cover}#voix #voix-pause{position:absolute;right:2px;top:70px;width:74px;height:74px;border-radius:50%;border:2px solid #1eff50;font-size:13px;line-height:1.5;word-spacing:60px}#voix[data-etat=ecoute] #voix-rond{animation:vp 1.4s ease-in-out infinite}#voix[data-etat=reflechit] #voix-rond{border-style:dashed;animation:vp 2.4s linear infinite}#voix[data-etat=parle] #voix-rond{animation:vp .8s ease-in-out infinite}@keyframes vp{50%{transform:scale(1.05);box-shadow:0 0 36px #1eff50}}.voix-cadre{border:1px solid #1eff50;border-radius:22px;padding:10px 14px;background:#000a;flex:none}#voix-titre{text-align:center}#voix-etat{font-weight:bold;font-size:20px}#voix-sous{font-size:14px;display:none}#voix[data-etat=ecoute] #voix-sous{display:block}#voix[data-etat=parle] #voix-sous{display:block;font-size:0}#voix[data-etat=parle] #voix-sous:after{content:'Touche le logo pour m’interrompre';font-size:14px}#voix-conseil{font-size:14px}#voix-conseil b{display:block;color:#1eff50}#voix:has(#voix-texte small:not(:empty)) #voix-conseil,#voix:has(#voix-texte div:not(:empty)) #voix-conseil{display:none}#voix-texte{flex:1;min-height:0;overflow-y:auto;white-space:pre-wrap;line-height:1.6;font-size:17px;padding:0 6px}#voix-texte small{color:#1eff50;font-size:15px}#voix-bas{display:flex;justify-content:space-around;border-top:2px solid #1eff50;border-radius:24px 24px 0 0;padding-top:10px}#voix-bas button{width:60px;height:42px}#voix-bas svg{width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#voix-bas #voix-fin svg{stroke:#1eff50}";
  document.head.appendChild(style);

  const micro = '<svg viewBox="0 0 24 24" width="60" height="60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const ecran = document.createElement("div");
  ecran.id = "voix";
  ecran.innerHTML = '<div id="voix-haut"><img src="sapiora.png" alt=""><div>SAPIORA<small>Votre assistant intelligent</small></div><button class="voix-menu" aria-label="Paramètres">⚙</button><button class="voix-menu" aria-label="Menu">⋮</button></div><div id="voix-centre"><button id="voix-rond" aria-label="Interrompre"><img src="sapiora.png" alt="SAPIORA"></button><button id="voix-pause">⏸ Pause</button></div><div id="voix-titre" class="voix-cadre"><div id="voix-etat"></div><div id="voix-sous">Parlez maintenant, je comprends !</div></div><div id="voix-conseil" class="voix-cadre"><b>💡 Conseil utile :</b>Posez-moi une question, demandez un conseil ou discutez librement.</div><div id="voix-texte"><small></small><div></div></div><div id="voix-bas"><button id="voix-fin" aria-label="Terminer"><svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9h-5v-5h-6v5H4z"/></svg></button><button id="voix-bible" aria-label="Bible"><svg viewBox="0 0 24 24"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/></svg></button><button id="voix-pensee" aria-label="Pensée du jour"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg></button><button class="voix-menu" aria-label="Menu"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg></button></div>';
  document.body.appendChild(ecran);
  const etat = ecran.querySelector("#voix-etat");
  const dit = ecran.querySelector("#voix-texte small");
  const rep = ecran.querySelector("#voix-texte div");
  const bCouper = ecran.querySelector("#voix-rond");
  const bPause = ecran.querySelector("#voix-pause");
  const bFin = ecran.querySelector("#voix-fin");

  let actif = false, pause = false, reco = null, phase = "ecoute";
  let morceaux = [], rang = 0, tour = 0, attente = null, silences = 0, minuterie = null, guet = null, verrou = null, incompris = 0;

  function afficher(nom, texte) {
    ecran.dataset.etat = nom;
    etat.textContent = texte;
    bCouper.disabled = nom !== "parle";
  }

  function arreterReco() {
    if (reco) { reco.onend = reco.onresult = reco.onerror = null; reco.abort(); reco = null; }
  }

  function arreterTout() {
    tour++;
    clearTimeout(minuterie);
    clearTimeout(guet);
    arreterReco();
    if (synthese) synthese.cancel();
  }

  function mettreEnPause(message) {
    pause = true;
    arreterTout();
    bPause.textContent = "▶ Reprendre";
    afficher("pause", message || "En pause");
  }

  const mots = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z0-9]{2,}/g) || [];
  const STOP = /^\s*(stop|arr[eê]te|attends|tais[- ]toi|silence)[\s.!]*$/i;

  // Vrai si le micro entend seulement la voix de SAPIORA
  function echo(texte) {
    if (STOP.test(texte)) return false;
    const entendus = mots(texte);
    if (entendus.length < 2) return true;
    const lus = new Set(mots(morceaux.join(" ")));
    return entendus.filter(m => lus.has(m)).length / entendus.length >= 0.6;
  }

  function dire(message) {
    arreterTout();
    attente = null;
    rep.textContent = message;
    morceaux = decouper(message);
    rang = 0;
    lire();
  }

  // pendantLecture : le micro guette pour que la personne puisse couper SAPIORA
  function lancerReco(pendantLecture) {
    if (!actif || pause) return;
    arreterReco();
    let final = "", erreur = "", entendu = false, coupe = !pendantLecture;
    reco = new Reco();
    reco.lang = "fr-FR";
    reco.interimResults = true;
    reco.onresult = e => {
      let texte = "", fini = "";
      for (const r of e.results) {
        texte += r[0].transcript;
        if (r.isFinal) fini = texte;
      }
      if (!coupe) {
        if (echo(texte)) return;
        coupe = true;
        tour++;
        clearTimeout(minuterie);
        synthese.cancel();
        phase = "ecoute";
        afficher("ecoute", "Je t'écoute…");
      }
      entendu = true;
      final = fini;
      dit.textContent = "Toi : " + texte;
    };
    reco.onerror = e => { erreur = e.error; };
    reco.onend = () => {
      reco = null;
      if (erreur === "not-allowed" || erreur === "service-not-allowed") return mettreEnPause("Micro refusé. Autorise le micro dans Chrome, puis appuie sur Reprendre.");
      if (!coupe) {
        if (phase === "parle" && !pause) guet = setTimeout(() => lancerReco(true), 600);
        return;
      }
      if (erreur === "network") return mettreEnPause("Pas d'Internet pour la reconnaissance vocale.");
      if (erreur === "audio-capture") return mettreEnPause("Micro introuvable.");
      if (STOP.test(final)) return ecouter();
      if (final.trim()) { silences = incompris = 0; return poser(final.trim()); }
      if (entendu) {
        if (++incompris >= 3) { incompris = 0; return mettreEnPause("Je ne comprends pas bien. Appuie sur Reprendre."); }
        return dire("Je n'ai pas bien compris. Peux-tu répéter ?");
      }
      if (++silences >= 4) { silences = 0; return mettreEnPause("Je n'entends rien. Appuie sur Reprendre."); }
      minuterie = setTimeout(ecouter, 400);
    };
    try { reco.start(); } catch (e) { if (!pendantLecture) mettreEnPause("Le micro n'a pas démarré. Appuie sur Reprendre."); }
  }

  function ecouter() {
    if (!actif || pause) return;
    arreterTout();
    phase = "ecoute";
    afficher("ecoute", "Je t'écoute…");
    lancerReco(false);
  }

  function poser(question) {
    arreterTout();
    phase = "reflechit";
    attente = { recue: false, partie: false };
    rep.textContent = "";
    afficher("reflechit", "Je réfléchis…");
    saisie.value = question;
    saisie.dispatchEvent(new Event("input", { bubbles: true }));
    envoyer.click();
    const moi = tour, demande = attente, debut = Date.now();
    (function surveiller() {
      if (moi !== tour || demande.recue) return;
      const boutons = document.querySelectorAll(".sap-ligne button");
      if (boutons.length) {
        boutons[boutons.length - 1].click();
        return dire("La connexion a échoué. Répète ta question, s'il te plaît.");
      }
      const duree = Date.now() - debut;
      if (!demande.partie && duree > 6000) return dire("Ta question n'est pas partie. Peux-tu répéter ?");
      if (duree > 95000) return dire("Je n'ai pas reçu de réponse. Peux-tu répéter ?");
      minuterie = setTimeout(surveiller, 1000);
    })();
  }

  function pourLaVoix(texte) {
    return String(texte)
      .split(/\n+Sources :/)[0]
      .replace(/\{\{[\s\S]*?\}\}/g, " Voici une image. ")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/([A-Za-zÀ-ÿ]+ \d+):(\d+)/g, "$1 verset $2")
      .replace(/[*#_«»•]/g, "")
      .replace(/\p{Extended_Pictographic}/gu, "")
      .trim();
  }

  function decouper(texte) {
    const liste = [];
    (texte.match(/[^.!?;\n]+[.!?;]*/g) || []).forEach(p => {
      (p.trim().match(/.{1,180}(\s|$)|.{1,180}/g) || []).forEach(m => liste.push(m.trim()));
    });
    return liste;
  }

  function lire() {
    if (!actif || pause) return;
    phase = "parle";
    afficher("parle", "Je réponds…");
    if (!reco) { clearTimeout(guet); guet = setTimeout(() => lancerReco(true), 600); }
    const moi = tour;
    if (rang >= morceaux.length) { clearTimeout(guet); minuterie = setTimeout(ecouter, 500); return; }
    const u = new SpeechSynthesisUtterance(morceaux[rang]);
    u.lang = "fr-FR";
    const voix = synthese.getVoices().filter(v => v.lang.replace("_", "-").startsWith("fr"));
    if (voix.length) u.voice = voix.find(v => v.lang.replace("_", "-") === "fr-FR") || voix[0];
    u.onend = () => { if (moi === tour) { rang++; lire(); } };
    u.onerror = () => { if (moi === tour) mettreEnPause("La voix du téléphone n'a pas fonctionné."); };
    synthese.speak(u);
  }

  function recevoir(texte) {
    attente.recue = true;
    rep.textContent = texte.split(/\n+Sources :/)[0].replace(/\{\{[\s\S]*?\}\}/g, "🖼 Image dans la conversation");
    morceaux = decouper(pourLaVoix(texte));
    rang = 0;
    phase = "parle";
    if (!pause) lire();
  }

  // Lit la réponse donnée par la même IA que les messages écrits
  const envoi = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const demande = url === RELAIS && actif ? attente : null;
    if (demande) demande.partie = true;
    const retour = await envoi(url, options);
    if (demande && !demande.recue && demande === attente) {
      retour.clone().json().then(d => { if (actif && demande === attente && d.reponse) recevoir(d.reponse); }).catch(() => {});
    }
    return retour;
  };

  async function ouvrir() {
    actif = true;
    pause = false;
    silences = 0;
    attente = null;
    dit.textContent = rep.textContent = "";
    bPause.textContent = "⏸ Pause";
    ecran.classList.add("on");
    if (!Reco || !synthese) {
      pause = true;
      bPause.disabled = true;
      return afficher("pause", "Ce navigateur ne permet pas la conversation vocale. Essaie avec Chrome.");
    }
    synthese.speak(new SpeechSynthesisUtterance(" "));
    ecouter();
    try { verrou = await navigator.wakeLock.request("screen"); } catch (e) {}
  }

  function fermer() {
    actif = false;
    attente = null;
    arreterTout();
    ecran.classList.remove("on");
    if (verrou) { verrou.release().catch(() => {}); verrou = null; }
  }

  bCouper.onclick = () => ecouter();
  bPause.onclick = () => {
    if (!pause) return mettreEnPause();
    pause = false;
    bPause.textContent = "⏸ Pause";
    if (phase === "parle" && rang < morceaux.length) lire();
    else if (phase === "reflechit") afficher("reflechit", "Je réfléchis…");
    else ecouter();
  };
  bFin.onclick = fermer;
  const toucher = id => { fermer(); const b = document.getElementById(id); if (b) b.click(); };
  ecran.querySelectorAll(".voix-menu").forEach(b => { b.onclick = () => toucher("menu"); });
  ecran.querySelector("#voix-bible").onclick = () => { fermer(); location.href = "bible.html"; };
  ecran.querySelector("#voix-pensee").onclick = () => toucher("n4");
  document.addEventListener("visibilitychange", () => { if (document.hidden && actif && !pause) mettreEnPause(); });

  const bouton = document.createElement("button");
  bouton.className = "rond";
  bouton.setAttribute("aria-label", "Mode vocal");
  bouton.style.cssText = "display:flex;color:#2F8BFF;border:2px solid #2F8BFF";
  bouton.innerHTML = '<svg viewBox="0 0 24 24" style="stroke:#2F8BFF;stroke-width:2.5"><path d="M4 10v4M8 6v12M12 3v18M16 6v12M20 10v4"/></svg>';
  bouton.onclick = ouvrir;
  const plus = document.getElementById("nouveau");
  if (plus) plus.style.setProperty("display", "none", "important");
  pied.insertBefore(bouton, pied.firstChild);
})();
