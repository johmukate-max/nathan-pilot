/* SAPIORA : ligne « Recherche en cours » et bouton « Réessayer ». Ne modifie aucune donnée. */
(function () {
  const RELAIS = "https://nathan-pilot.johmukate.workers.dev";
  const MOTS_ACTU = /aujourd.?hui|actualit|\bnouvelles\b|en ce moment|cette semaine|récemment|dernières? infos?/i;

  const style = document.createElement("style");
  style.textContent = ".sap-ligne{flex:none;border:1px solid #2F8BFF;border-radius:16px;padding:12px 16px;color:#2F8BFF;background:#101820;font-weight:bold;line-height:1.5}.sap-attente{animation:sap 1.4s ease-in-out infinite}@keyframes sap{50%{opacity:.45}}.sap-ligne button{margin:10px 10px 0 0;background:#1a1a1a;color:#fff;border:1px solid #3a3a3a;border-radius:16px;padding:10px 16px;font-size:16px}";
  document.head.appendChild(style);

  const envoi = window.fetch.bind(window);

  async function essayer(url, options) {
    const reglages = Object.assign({}, options);
    delete reglages.signal;
    if (window.AbortSignal && AbortSignal.timeout) reglages.signal = AbortSignal.timeout(90000);
    try {
      const retour = await envoi(url, reglages);
      const donnees = await retour.clone().json();
      if (retour.ok && donnees.reponse) return { retour };
      return { retour, message: donnees.erreur || "Pas de réponse" };
    } catch (erreur) {
      return { erreur, message: "La connexion a échoué" };
    }
  }

  // Attend le choix de la personne : true = réessayer, false = annuler
  function demander(ligne, fil, message) {
    return new Promise(choisir => {
      const guetteur = new MutationObserver(() => { if (!ligne.isConnected) finir(false); });
      function finir(choix) { guetteur.disconnect(); choisir(choix); }
      ligne.className = "sap-ligne";
      ligne.textContent = "⚠️ " + message;
      ligne.appendChild(document.createElement("br"));
      [["🔄 Réessayer", true], ["Annuler", false]].forEach(([texte, choix]) => {
        const b = document.createElement("button");
        b.textContent = texte;
        b.onclick = () => finir(choix);
        ligne.appendChild(b);
      });
      fil.appendChild(ligne);
      fil.scrollTop = fil.scrollHeight;
      guetteur.observe(fil, { childList: true });
    });
  }

  window.fetch = async function (url, options) {
    const fil = document.getElementById("fil");
    if (url !== RELAIS || !options || !options.body || !fil) return envoi(url, options);
    let recherche = false;
    try {
      const messages = JSON.parse(options.body).messages;
      recherche = MOTS_ACTU.test(messages[messages.length - 1].content);
    } catch (e) {}
    const ligne = document.createElement("div");
    while (true) {
      if (recherche) {
        ligne.className = "sap-ligne sap-attente";
        ligne.textContent = "🔎 Recherche sur internet en cours…";
        // Laisse l'application afficher la question avant la ligne
        setTimeout(() => {
          if (ligne.classList.contains("sap-attente")) {
            fil.appendChild(ligne);
            fil.scrollTop = fil.scrollHeight;
          }
        }, 50);
      } else {
        ligne.remove();
      }
      const resultat = await essayer(url, options);
      ligne.classList.remove("sap-attente");
      if (!resultat.message || !(await demander(ligne, fil, resultat.message))) {
        ligne.remove();
        if (resultat.erreur) throw resultat.erreur;
        return resultat.retour;
      }
    }
  };
})();
