/* Sécurité SAPIORA : affiche un avertissement une fois si l'enregistrement échoue. Ne supprime rien. */
(function () {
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
})();
