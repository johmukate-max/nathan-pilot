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

  let flux = null, ctx = null, analyse = null, boucle = null, enreg = null, source = null, bruit = 0.01, bipFait = false, ouverture = 0;

  function couperSon() {
    if (source) { source.onended = null; try { source.stop(); } catch (e) {} source = null; }
    if (synthese) synthese.cancel();
  }

  function arreterTout() {
    tour++;
    clearTimeout(minuterie);
    clearInterval(boucle);
    if (enreg && enreg.state !== "inactive") { enreg.onstop = null; enreg.stop(); }
    enreg = null;
    couperSon();
  }

  function lacherMicro() {
    if (flux) flux.getTracks().forEach(p => p.stop());
    flux = null;
  }

  function mettreEnPause(message) {
    pause = true;
    arreterTout();
    lacherMicro();
    bPause.textContent = "▶ Reprendre";
    afficher("pause", message || "En pause");
  }

  function niveau() {
    const d = new Float32Array(analyse.fftSize);
    analyse.getFloatTimeDomainData(d);
    return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
  }

  async function ouvrirMicro() {
    if (flux) return true;
    const moi = ouverture;
    try {
      const nouveau = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (moi !== ouverture || !actif || pause || flux) { nouveau.getTracks().forEach(p => p.stop()); return !!flux; }
      flux = nouveau;
      analyse = ctx.createAnalyser();
      analyse.fftSize = 1024;
      ctx.createMediaStreamSource(flux).connect(analyse);
      return true;
    } catch (e) {
      mettreEnPause("Micro refusé ou introuvable. Autorise-le dans Chrome, puis appuie sur Reprendre.");
      return false;
    }
  }

  // Un seul petit son, à l'ouverture
  function bip() {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.15;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.15);
  }

  async function ecouter() {
    if (!actif || pause) return;
    arreterTout();
    phase = "ecoute";
    const moi = tour;
    afficher("ecoute", "Un instant…");
    if (!(await ouvrirMicro()) || moi !== tour) return;
    if (!bipFait) { bipFait = true; bip(); await new Promise(r => setTimeout(r, 250)); if (moi !== tour) return; }
    afficher("ecoute", "Je t'écoute…");
    const morceauxSon = [];
    let parole = false, fort = 0, calme = 0, duree = 0;
    enreg = new MediaRecorder(flux);
    enreg.ondataavailable = e => morceauxSon.push(e.data);
    enreg.onstop = () => { if (moi === tour) transcrire(new Blob(morceauxSon, { type: enreg.mimeType })); };
    enreg.start();
    boucle = setInterval(() => {
      const n = niveau();
      duree += 100;
      if (!parole) {
        if (n > Math.max(0.025, bruit * 3)) { if (++fort >= 2) parole = true; }
        else { fort = 0; bruit = bruit * 0.9 + n * 0.1; }
        if (!parole && duree >= 8000) {
          if (++silences >= 4) { silences = 0; return mettreEnPause("Je n'entends rien. Appuie sur Reprendre."); }
          return ecouter();
        }
        return;
      }
      calme = n < Math.max(0.018, bruit * 2) ? calme + 100 : 0;
      if (calme >= 1400 || duree >= 30000) { clearInterval(boucle); silences = 0; enreg.stop(); }
    }, 100);
  }

  async function transcrire(son) {
    const moi = tour;
    phase = "reflechit";
    attente = null;
    afficher("reflechit", "Je réfléchis…");
    try {
      const audio = await new Promise((ok, non) => {
        const l = new FileReader();
        l.onload = () => ok(l.result.split(",")[1]);
        l.onerror = non;
        l.readAsDataURL(son);
      });
      const r = await envoi(RELAIS + "/ecoute", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ audio }) });
      const d = await r.json();
      if (moi !== tour) return;
      if (!r.ok) return dire("Je n'arrive pas à t'écouter pour le moment.");
      if (!d.texte) return dire("Je n'ai pas bien compris, peux-tu répéter ?");
      dit.textContent = "Toi : " + d.texte;
      poser(d.texte);
    } catch (e) {
      if (moi === tour) dire("La connexion a échoué. Répète ta question.");
    }
  }

  function poser(question) {
    phase = "reflechit";
    attente = { recue: false };
    rep.textContent = "";
    afficher("reflechit", "Je réfléchis…");
    saisie.value = question;
    saisie.dispatchEvent(new Event("input", { bubbles: true }));
    envoyer.click();
    const moi = tour, demande = attente, debut = Date.now();
    (function surveiller() {
      if (moi !== tour || demande.recue) return;
      if (document.querySelector(".sap-ligne button")) { demande.recue = true; return dire("La connexion a échoué. Touche la maison, puis Réessayer."); }
      if (Date.now() - debut > 60000) { demande.recue = true; return dire("Je n'ai pas reçu de réponse. Pose encore ta question."); }
      minuterie = setTimeout(surveiller, 1000);
    })();
  }

  function pourLaVoix(texte) {
    return String(texte)
      .split(/\n+Sources :/)[0]
      .replace(/\{\{[\s\S]*?\}\}/g, " Voici une image. ")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/SAPIORA/g, "Sapiora")
      .replace(/AVANCE PRO/g, "Avance Pro")
      .replace(/([A-Za-zÀ-ÿ]+ \d+):(\d+)/g, "$1 verset $2")
      .replace(/[*#_«»•]/g, "")
      .replace(/\p{Extended_Pictographic}/gu, "")
      .trim();
  }

  // Blocs d'environ 1400 caractères, coupés à la fin d'une phrase
  function decouper(texte) {
    const liste = [""];
    (texte.match(/[\s\S]{1,300}?([.!?\n]+|$)|[\s\S]{1,300}/g) || []).forEach(p => {
      if ((liste[liste.length - 1] + p).length > 1400) liste.push("");
      liste[liste.length - 1] += p;
    });
    return liste.map(t => t.trim()).filter(Boolean);
  }

  // Pendant la réponse : si tu parles fort, elle se tait
  function guetter() {
    clearInterval(boucle);
    if (!analyse) return;
    let fort = 0, depuis = 0;
    boucle = setInterval(() => {
      depuis += 100;
      if (depuis < 600) return;
      fort = niveau() > Math.max(0.09, bruit * 6) ? fort + 1 : 0;
      if (fort >= 4) ecouter();
    }, 100);
  }

  function suivant(moi) {
    if (moi !== tour) return;
    clearInterval(boucle);
    rang++;
    lire();
  }

  function voixTelephone(texte, moi) {
    if (!synthese) return mettreEnPause("La voix n'est pas disponible.");
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "fr-FR";
    u.onend = () => suivant(moi);
    u.onerror = () => suivant(moi);
    synthese.speak(u);
    guetter();
  }

  async function lire() {
    if (!actif || pause) return;
    couperSon();
    phase = "parle";
    const moi = tour;
    if (rang >= morceaux.length) { minuterie = setTimeout(ecouter, 300); return; }
    const texte = morceaux[rang];
    afficher("reflechit", "Je prépare ma voix…");
    try {
      const r = await envoi(RELAIS + "/voix", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texte }) });
      const d = await r.json();
      if (moi !== tour) return;
      if (!d.audio) throw new Error("sans son");
      const brut = atob(d.audio), n = brut.length >> 1;
      const tampon = ctx.createBuffer(1, n, d.taux), piste = tampon.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const v = brut.charCodeAt(2 * i) | (brut.charCodeAt(2 * i + 1) << 8);
        piste[i] = (v > 32767 ? v - 65536 : v) / 32768;
      }
      afficher("parle", "Je réponds…");
      source = ctx.createBufferSource();
      source.buffer = tampon;
      source.connect(ctx.destination);
      source.onended = () => suivant(moi);
      source.start();
      guetter();
    } catch (e) {
      if (moi !== tour) return;
      afficher("parle", "Voix du téléphone");
      voixTelephone(texte, moi);
    }
  }

  function dire(message) {
    arreterTout();
    rep.textContent = message;
    morceaux = [message];
    rang = 0;
    lire();
  }

  function recevoir(texte) {
    attente.recue = true;
    rep.textContent = texte.split(/\n+Sources :/)[0].replace(/\{\{[\s\S]*?\}\}/g, "🖼 Image dans la conversation");
    morceaux = decouper(pourLaVoix(texte));
    rang = 0;
    phase = "parle";
    if (!pause) lire();
  }

  // Même IA que les messages écrits, avec des réponses adaptées à la discussion
  const envoi = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const demande = url === RELAIS && actif ? attente : null;
    if (demande && !demande.recue) {
      try { options = Object.assign({}, options, { body: JSON.stringify(Object.assign(JSON.parse(options.body), { vocal: true })) }); } catch (e) {}
    }
    const retour = await envoi(url, options);
    if (demande && !demande.recue && demande === attente) {
      retour.clone().json().then(d => {
        if (!actif || demande !== attente || demande.recue) return;
        if (d.reponse) return recevoir(d.reponse);
        demande.recue = true;
        dire("Je n'ai pas pu répondre. Pose encore ta question.");
      }).catch(() => {});
    }
    return retour;
  };

  async function garderEcran() {
    try { verrou = await navigator.wakeLock.request("screen"); } catch (e) {}
  }

  function ouvrir() {
    actif = true;
    pause = false;
    silences = 0;
    attente = null;
    bipFait = false;
    ouverture++;
    dit.textContent = rep.textContent = "";
    bPause.textContent = "⏸ Pause";
    ecran.classList.add("on");
    if (!navigator.mediaDevices || !window.MediaRecorder || !(window.AudioContext || window.webkitAudioContext)) {
      pause = true;
      return afficher("pause", "Ce navigateur ne permet pas la conversation vocale. Essaie avec Chrome.");
    }
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    garderEcran();
    ecouter();
  }

  function fermer() {
    actif = false;
    attente = null;
    ouverture++;
    arreterTout();
    lacherMicro();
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
  document.addEventListener("visibilitychange", () => { if (!actif) return; if (document.hidden) { if (!pause) mettreEnPause("En pause : l'écran était éteint."); } else garderEcran(); });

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
