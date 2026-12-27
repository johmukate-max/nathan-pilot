/* Identité SAPIORA : nom, logo et bleu. Ne touche ni aux données ni à l'IA. */
(function () {
  const LOGO = "sapiora.png";
  const style = document.createElement("style");
  style.textContent =
    ".logo-sapiora{width:100%;height:100%;border-radius:50%;display:block;object-fit:cover}" +
    "header .logo{border-color:#017EFD!important;overflow:hidden;padding:0}" +
    "#tiroir h2 .logo-sapiora{width:56px;height:56px;margin:0 auto 6px}" +
    "#tiroir button.actif,#envoyer,.btn-bleu,.bouton-principal,.bouton-petit,.bouton-choix.actif,.segment button.actif{background:#017EFD!important;border-color:#017EFD!important;color:#fff!important}" +
    ".m.moi{background:#0b1f3a!important;border-color:#017EFD!important}" +
    "#bas button,.rapide,.mis-acts button,.connect .voir,.info-bleue b{color:#017EFD!important}" +
    ".rapide,.etoile,footer,.info-bleue,.connect .ic{border-color:#017EFD!important}";
  document.head.appendChild(style);

  function image() {
    const i = document.createElement("img");
    i.className = "logo-sapiora";
    i.src = LOGO;
    i.alt = "Logo SAPIORA";
    return i;
  }

  const rond = document.querySelector("header .logo");
  if (rond && !rond.querySelector(".logo-sapiora")) rond.replaceChildren(image());

  const titre = document.querySelector("#tiroir h2");
  if (titre && !titre.querySelector(".logo-sapiora")) {
    titre.childNodes.forEach(n => {
      if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace("✝️", "");
    });
    titre.prepend(image());
  }

  function renommer() {
    if (document.title.includes("Nathan Pilot")) document.title = document.title.replace(/Nathan Pilot/g, "SAPIORA");
    const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = marche.nextNode())) {
      const p = n.parentElement;
      if (!p || p.closest("script,style,textarea,.m,.ligne") || p.closest(".carte")?.querySelector(".suppr-fav")) continue;
      if (n.nodeValue.includes("Nathan Pilot")) n.nodeValue = n.nodeValue.replace(/Nathan Pilot/g, "SAPIORA");
    }
  }
  renommer();
  new MutationObserver(renommer).observe(document.body, { childList: true, subtree: true });
})();if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");document.head.appendChild(Object.assign(document.createElement("script"), { src: "bible-ia.js" }));document.head.appendChild(Object.assign(document.createElement("script"), { src: "securite.js" }));
