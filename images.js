/* Images de SAPIORA : remplace {{IMAGE: description}} par une image. Ne modifie aucune donnée existante. */
(function () {
  const RELAIS = "https://nathan-pilot.johmukate.workers.dev/image";
  const MOTIF = /\{\{\s*IMAGE\s*:\s*([^{}]+?)\s*\}\}/i;
  const enCours = {};

  // Les images sont gardées dans un espace séparé du téléphone
  function base(mode, action) {
    return new Promise(ok => {
      try {
        const r = indexedDB.open("sapiora-images", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("images");
        r.onerror = () => ok(null);
        r.onsuccess = () => {
          const q = action(r.result.transaction("images", mode).objectStore("images"));
          q.onsuccess = () => ok(q.result || null);
          q.onerror = () => ok(null);
        };
      } catch (e) { ok(null); }
    });
  }

  function creer(description) {
    if (!enCours[description]) {
      enCours[description] = fetch(RELAIS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: description })
      }).then(r => r.json()).then(d => {
        if (!d.image) throw new Error(d.erreur || "Image impossible");
        const source = "data:image/jpeg;base64," + d.image;
        base("readwrite", s => s.put(source, description));
        return source;
      }).finally(() => { delete enCours[description]; });
    }
    return enCours[description];
  }

  function bouton(texte, action) {
    const b = document.createElement("button");
    b.className = "etoile";
    b.style.display = "inline-block";
    b.style.marginRight = "8px";
    b.textContent = texte;
    b.onclick = action;
    return b;
  }

  async function montrer(cadre, description, nouvelle) {
    cadre.textContent = "Création de l'image…";
    try {
      const source = (!nouvelle && await base("readonly", s => s.get(description))) || await creer(description);
      const img = document.createElement("img");
      img.src = source;
      img.alt = "Image créée par SAPIORA";
      img.style.cssText = "display:block;width:100%;max-width:420px;border-radius:16px";
      const note = document.createElement("small");
      note.textContent = "Représentation artistique créée par IA";
      cadre.textContent = "";
      cadre.append(img, note,
        bouton("⬇ Télécharger", () => {
          const a = document.createElement("a");
          a.href = source;
          a.download = "sapiora-" + Date.now() + ".jpg";
          document.body.appendChild(a);
          a.click();
          a.remove();
        }),
        bouton("↻ Nouvelle version", () => montrer(cadre, description, true)));
    } catch (e) {
      cadre.textContent = e.message + " ";
      cadre.append(bouton("Réessayer", () => montrer(cadre, description, nouvelle)));
    }
  }

  function chercher() {
    document.querySelectorAll(".m.ia, .carte .r").forEach(bulle => {
      let noeud = Array.from(bulle.childNodes).find(n => n.nodeType === 3 && MOTIF.test(n.nodeValue));
      while (noeud) {
        const m = MOTIF.exec(noeud.nodeValue);
        const suite = noeud.splitText(m.index);
        suite.nodeValue = suite.nodeValue.slice(m[0].length);
        const cadre = document.createElement("div");
        bulle.insertBefore(cadre, suite);
        montrer(cadre, m[1].slice(0, 1000), false);
        noeud = MOTIF.test(suite.nodeValue) ? suite : null;
      }
    });
  }

  const fil = document.getElementById("fil");
  if (fil) {
    new MutationObserver(chercher).observe(fil, { childList: true, subtree: true });
    chercher();
  }
})();
