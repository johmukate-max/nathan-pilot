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
  style.textContent = "#voix{position:fixed;inset:0;z-index:20;background:#161616;color:#fff;display:none;flex-direction:column;align-items:center;padding:24px 16px;gap:14px}#voix.on{display:flex}#voix-rond{width:132px;height:132px;flex:none;border-radius:50%;border:3px solid #2F8BFF;background:#03080f;color:#2F8BFF;display:flex;align-items:center;justify-content:center;margin-top:12px}#voix[data-etat=ecoute] #voix-rond{animation:vp 1.4s ease-in-out infinite}#voix[data-etat=reflechit] #voix-rond{border-style:dashed;animation:vr 3s linear infinite}#voix[data-etat=parle] #voix-rond{background:#2F8BFF;color:#fff;animation:vp .8s ease-in-out infinite}@keyframes vp{50%{transform:scale(1.1);box-shadow:0 0 0 16px #2F8BFF22}}@keyframes vr{to{transform:rotate(360deg)}}#voix-etat{font-weight:bold;font-size:19px;text-align:center}#voix-texte{flex:1;width:100%;overflow-y:auto;white-space:pre-wrap;line-height:1.6;font-size:18px}#voix-texte small{font-size:15px}#voix-boutons{display:flex;gap:8px;width:100%}#voix-boutons button{flex:1;background:#1a1a1a;color:#fff;border:1px solid #3a3a3a;border-radius:16px;padding:14px 4px;font-size:16px}#voix-boutons button:disabled{opacity:.4}";
  document.head.appendChild(style);

  const micro = '<svg viewBox="0 0 24 24" width="60" height="60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const ecran = document.createElement("div");
  ecran.id = "voix";
  ecran.innerHTML = '<div id="voix-rond">' + micro + '</div><div id="voix-etat"></div><div id="voix-texte"><small></small><div></div></div><div id="voix-boutons"><button>✋ Interrompre</button><button>⏸ Pause</button><button>✖ Terminer</button></div>';
  document.body.appendChild(ecran);
  const etat = ecran.querySelector("#voix-etat");
  const dit = ecran.querySelector("#voix-texte small");
  const rep = ecran.querySelector("#voix-texte div");
  const [bCouper, bPause, bFin] = ecran.querySelectorAll("#voix-boutons button");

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
