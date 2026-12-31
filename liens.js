/* Sources de SAPIORA : transforme la liste « Sources : » en cartes cliquables avec logo. Ne modifie aucune donnée. */
(function () {
  const DEBUT = /\n*Sources :\n\n/;

  function element(balise, style, texte) {
    const e = document.createElement(balise);
    e.style.cssText = style;
    if (texte) e.textContent = texte;
    return e;
  }

  function lire(bloc) {
    const lignes = bloc.split("\n").map(l => l.trim()).filter(Boolean);
    const lien = lignes.find(l => /^https?:\/\/\S+$/.test(l));
    if (!lien || !lignes[0].startsWith("•")) return null;
    const ligneSite = lignes.find(l => l.startsWith("Site : "));
    const meta = lignes.slice(1).find(l => l !== lien && l !== ligneSite) || "Wikipédia";
    let domaine = "";
    try {
      const d = new URL(ligneSite ? ligneSite.slice(7) : lien).hostname;
      if (d !== "news.google.com") domaine = d;
    } catch (e) {}
    return { titre: lignes[0].slice(1).trim(), meta, lien, domaine };
  }

  function carte(s) {
    const a = element("a", "display:flex;gap:12px;align-items:flex-start;white-space:normal;text-decoration:none;color:#fff;border:1px solid #3a3a3a;border-radius:16px;padding:12px;margin-top:10px;line-height:1.4");
    a.href = s.lien;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    const logo = element("span", "width:32px;height:32px;flex:none;border-radius:50%;background:#1f1f1f;display:flex;align-items:center;justify-content:center;overflow:hidden;font-weight:bold", s.meta.charAt(0).toUpperCase());
    if (s.domaine) {
      const img = element("img", "width:32px;height:32px");
      img.alt = "";
      img.onload = () => { logo.textContent = ""; logo.appendChild(img); };
      img.src = "https://www.google.com/s2/favicons?sz=64&domain=" + encodeURIComponent(s.domaine);
    }
    const texte = element("span", "flex:1;min-width:0");
    texte.append(element("span", "display:block;font-size:.85em", s.titre),
      element("span", "display:block;color:#bdbdbd;font-size:.7em;margin-top:4px", s.meta));
    a.append(logo, texte);
    return a;
  }

  function chercher() {
    document.querySelectorAll(".m.ia, .carte .r").forEach(bulle => {
      const noeud = Array.from(bulle.childNodes).find(n => n.nodeType === 3 && DEBUT.test(n.nodeValue));
      if (!noeud) return;
      const m = DEBUT.exec(noeud.nodeValue);
      const sources = noeud.nodeValue.slice(m.index + m[0].length).split(/\n\n+/).map(lire);
      if (!sources.length || sources.includes(null)) return;
      noeud.nodeValue = noeud.nodeValue.slice(0, m.index);
      const zone = element("div", "margin-top:14px");
      zone.appendChild(element("b", "display:block", "Sources"));
      sources.forEach(s => zone.appendChild(carte(s)));
      bulle.insertBefore(zone, noeud.nextSibling);
    });
  }

  const fil = document.getElementById("fil");
  if (fil) {
    new MutationObserver(chercher).observe(fil, { childList: true, subtree: true });
    chercher();
  }
})();
