/* Sécurité SAPIORA : avertit si l'enregistrement échoue, et garde une copie des données illisibles. Ne supprime rien. */
(function () {
  // A. Avertir si l'enregistrement échoue
  let avertiEnregistrement = false;
  const enregistrer = Storage.prototype.setItem;
  Storage.prototype.setItem = function (cle, valeur) {
    try {
      return enregistrer.call(this, cle, valeur);
    } catch (e) {
      if (String(cle).startsWith("nathan-pilot-") && !avertiEnregistrement) {
        avertiEnregistrement = true;
        alert("Impossible d'enregistrer sur ce téléphone. Libérez de la place, puis réessayez.");
      }
      throw e;
    }
  };

  // B. Garder une copie des données illisibles, sans rien effacer
  const DONNEES = ["nathan-pilot-conversations", "nathan-pilot-favoris", "nathan-pilot-journal", "nathan-pilot-taches", "nathan-pilot-pilotage", "nathan-pilot-afaire"];
  const PREFIXE_COPIE = "nathan-pilot-sauvegarde-";

  function estLisible(texte) {
    try { JSON.parse(texte); return true; } catch (e) { return false; }
  }

  function copieDejaFaite(texte) {
    for (let i = 0; i < localStorage.length; i++) {
      const cle = localStorage.key(i);
      if (cle && cle.startsWith(PREFIXE_COPIE) && localStorage.getItem(cle) === texte) return true;
    }
    return false;
  }

  function sauvegarderIllisibles() {
    let copieCreee = false;
    DONNEES.forEach(cle => {
      let texte;
      try { texte = localStorage.getItem(cle); } catch (e) { return; }
      if (texte === null || estLisible(texte) || copieDejaFaite(texte)) return;
      try {
        localStorage.setItem(PREFIXE_COPIE + cle.replace("nathan-pilot-", "") + "-" + Date.now(), texte);
        copieCreee = true;
      } catch (e) {}
    });
    if (copieCreee) {
      alert("Une donnée de l'application n'a pas pu être lue. Une copie de secours a été gardée sur ce téléphone. Rien n'a été effacé.");
    }
  }

  sauvegarderIllisibles();
})();
