/* Envoie à l'IA le vrai texte Louis Segond et remplace les codes [[...]] par le texte exact. Ne modifie aucune donnée. */
(function () {
  const NOMS = "Genèse,Exode,Lévitique,Nombres,Deutéronome,Josué,Juges,Ruth,1 Samuel,2 Samuel,1 Rois,2 Rois,1 Chroniques,2 Chroniques,Esdras,Néhémie,Esther,Job,Psaumes,Proverbes,Ecclésiaste,Cantique des cantiques,Ésaïe,Jérémie,Lamentations,Ézéchiel,Daniel,Osée,Joël,Amos,Abdias,Jonas,Michée,Nahum,Habacuc,Sophonie,Aggée,Zacharie,Malachie,Matthieu,Marc,Luc,Jean,Actes,Romains,1 Corinthiens,2 Corinthiens,Galates,Éphésiens,Philippiens,Colossiens,1 Thessaloniciens,2 Thessaloniciens,1 Timothée,2 Timothée,Tite,Philémon,Hébreux,Jacques,1 Pierre,2 Pierre,1 Jean,2 Jean,3 Jean,Jude,Apocalypse".split(",");
  const simple = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const LIVRES = NOMS.map((n, i) => [simple(n), i]).concat([["psaume", 18]]).sort((a, b) => b[0].length - a[0].length);
  // Question qui renvoie au passage précédent, sans le nommer : « ce chapitre », « mot pour mot »…
  const RENVOI = /\b(ce|cet|le|la)\s+(chapitre|passage|verset|texte)\b|mot (pour|a) mot/;

  function lireBible() {
    return new Promise(ok => {
      try {
        const r = indexedDB.open("nathan-pilot-bible", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("textes");
        r.onerror = () => ok(null);
        r.onsuccess = () => {
          const g = r.result.transaction("textes").objectStore("textes").get("lsg");
          g.onsuccess = () => ok(g.result || null);
          g.onerror = () => ok(null);
        };
      } catch (e) { ok(null); }
    });
  }

  function trouver(texte) {
    let t = simple(texte).replace(/[–—]/g, "-");
    const refs = [];
    LIVRES.forEach(([nom, l]) => {
      const motif = new RegExp("(?<![a-z0-9])" + nom.replace(/ /g, "\\s*") +
        "\\s*(\\d+)(?:(?:\\s*(?:[:.,]|verset)\\s*|\\s+)(\\d+)(?:\\s*(?:-|a)\\s*(\\d+))?)?(?![a-z0-9])", "g");
      t = t.replace(motif, (tout, c, v, fin) => { refs.push([l, +c, +v || 0, +fin || 0]); return " "; });
    });
    return refs.slice(0, 4);
  }

  // La réponse dit « le livre des Juges… le chapitre 13 » sans écrire « Juges 13 » : on prend le premier livre cité et le premier chapitre
  function livreEtChapitre(texte) {
    const t = simple(texte);
    const chap = t.match(/chapitre\s+(\d+)/);
    if (!chap) return [];
    let premier = null;
    LIVRES.forEach(([nom, l]) => {
      const m = new RegExp("(?<![a-z0-9])" + nom.replace(/ /g, "\\s*") + "(?![a-z0-9])").exec(t);
      if (m && (premier === null || m.index < premier.index)) premier = { index: m.index, l };
    });
    return premier ? [[premier.l, +chap[1], 0, 0]] : [];
  }

  async function versets(messages) {
    const derniere = messages[messages.length - 1];
    const dernierUser = derniere && derniere.role === "user";
    let refs = dernierUser ? trouver(derniere.content) : [];
    if (!refs.length && dernierUser && RENVOI.test(simple(derniere.content))) {
      const reponses = messages.filter(m => m.role === "assistant").slice(-5).reverse();
      for (const r of reponses) {
        refs = trouver(r.content);
        if (!refs.length) refs = livreEtChapitre(r.content);
        if (refs.length) break;
      }
    }
    if (!refs.length) {
      const questions = messages.filter(m => m.role === "user").slice(-3).reverse();
      for (const q of questions) { refs = trouver(q.content); if (refs.length) break; }
    }
    if (!refs.length) return "";
    const bible = await lireBible();
    if (!bible) return "";
    return refs.map(([l, c, v, fin]) => {
      const chap = bible[l] && bible[l][c - 1];
      if (!chap || v > chap.length) return "";
      const debut = v || 1, dernier = v ? Math.min(Math.max(fin, v), chap.length) : chap.length;
      return NOMS[l] + " " + c + "\n" + chap.slice(debut - 1, dernier).map((x, i) => (debut + i) + ". " + x).join("\n");
    }).filter(Boolean).join("\n\n").slice(0, 4000);
  }

  // Remplace [[Psaumes 133:1]] par le texte exact de la Bible du téléphone
  async function completer(reponse) {
    const bible = await lireBible();
    return reponse.replace(/\[\[([^\]]+)\]\]/g, (tout, ref) => {
      const trouve = trouver(ref)[0];
      if (bible && trouve) {
        const [l, c, v, fin] = trouve;
        const chap = bible[l] && bible[l][c - 1];
        if (chap && v && v <= chap.length) {
          const dernier = Math.min(Math.max(fin, v), chap.length, v + 9);
          return "« " + chap.slice(v - 1, dernier).join(" ") + " »\n" +
            NOMS[l] + " " + c + ":" + v + (dernier > v ? "-" + dernier : "") + " (Louis Segond 1910)";
        }
      }
      return ref + " (texte à vérifier dans la Bible)";
    });
  }

  const envoi = window.fetch.bind(window);
  window.fetch = async function (url, options) {
    const versIA = url === "https://nathan-pilot.johmukate.workers.dev" && options && options.body;
    if (versIA) {
      try {
        const corps = JSON.parse(options.body);
        const texte = await versets(corps.messages);
        if (texte) options = Object.assign({}, options, { body: JSON.stringify(Object.assign(corps, { versets: texte })) });
      } catch (e) {}
    }
    const retour = await envoi(url, options);
    if (versIA) {
      try {
        const donnees = await retour.clone().json();
        if (donnees.reponse && donnees.reponse.includes("[[")) {
          donnees.reponse = await completer(donnees.reponse);
          return new Response(JSON.stringify(donnees), { status: retour.status, headers: { "Content-Type": "application/json" } });
        }
      } catch (e) {}
    }
    return retour;
  };
})();
