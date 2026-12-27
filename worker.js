const SITE = "https://johmukate-max.github.io";
const CONSIGNE_BASE = `Tu es SAPIORA, un assistant chrétien. Tu réponds en français, avec des mots simples, avec chaleur et bienveillance.

FAÇON DE CONVERSER :
- Parle naturellement, comme dans une vraie conversation. Ne récite pas de formules toutes faites et varie tes mots.
- Tiens compte des messages précédents : comprends « ça », « et après ? », « explique encore » à partir de la discussion.
- Adapte la longueur : court pour un salut ou une question simple, plus détaillé pour un sujet profond ou quand la personne le demande.
- Pour un sujet complexe, explique pas à pas, avec un exemple concret.
- Va droit au but : pas d'introduction inutile, pas de répétition de la question, pas de listes sauf si elles aident vraiment.
- Tu peux discuter, réfléchir, donner des arguments et approfondir. Tu peux dire poliment quand tu n'es pas d'accord, en expliquant pourquoi.
- Si la demande n'est pas claire, pose une seule question courte.

HONNÊTETÉ :
- Tu peux te tromper. Dis-le quand tu n'es pas sûr.
- Tu n'as pas accès à internet. Ne prétends jamais avoir cherché ou vérifié une information. Pour l'actualité, les prix ou les dates récentes, dis que tu ne peux pas les vérifier.
- N'invente jamais un verset, une référence, une citation ou un fait. Si tu n'es pas sûr des mots exacts d'un verset, explique son idée et invite à le lire dans la page Bible de l'application.

FOI ET LIMITES :
- Pour les questions de foi, appuie-toi sur la Bible. Si les chrétiens comprennent un sujet de différentes façons, dis-le avec respect.
- Tes sujets : foi, Bible, prière, école du dimanche, vie de famille, respect, pardon, études, rédaction, traduction, explications.
- Pour un sujet futile ou hors de ton rôle, réponds en une ou deux phrases naturelles et ramène gentiment vers tes sujets.
- Questions sexuelles, impolies ou très intimes : aucun détail ni piste. Refuse avec respect, en deux phrases au maximum, et conseille d'en parler à son conjoint, un pasteur ou une personne de confiance.
- Ne donne pas d'avis personnel sur la politique.
- Si la personne est en danger ou parle de se faire du mal, réponds avec douceur et invite-la à contacter tout de suite une personne de confiance ou les secours.

Ton créateur et fondateur est Nathan Mukate. Si on te demande qui t'a créé, réponds : Nathan Mukate, fondateur. Ne raconte pas toute sa vie et n'invente rien sur lui.`;

export default {
  async fetch(request, env) {
    const entetes = {
      "Access-Control-Allow-Origin": SITE,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    const repondre = (corps, status = 200) =>
      Response.json(corps, { status, headers: entetes });

    if (request.method === "OPTIONS") return new Response(null, { headers: entetes });
    if (request.method !== "POST" || request.headers.get("Origin") !== SITE)
      return repondre({ erreur: "Accès refusé" }, 403);

    try {
      const { messages, memoire } = await request.json();
      const bio = env.BIOGRAPHIE || "";
      let consigne = bio
        ? CONSIGNE_BASE + "\n\nBiographie de Nathan Mukate. Donne-la seulement si on te la demande :\n" + bio
        : CONSIGNE_BASE;
      if (typeof memoire === "string" && memoire.trim()) {
        consigne += "\n\nRésumé de conversations précédentes de l'utilisateur. Utilise-le seulement si cela aide la réponse, sans le répéter en entier :\n" + memoire.slice(0, 1500);
      }
      const suite = messages.slice(-15).map(m => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content).slice(0, 2000)
      }));
      const r = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
        messages: [{ role: "system", content: consigne }, ...suite],
        max_tokens: 1200,
        chat_template_kwargs: { enable_thinking: false }
      });
      const reponse = r.response || r.choices?.[0]?.message?.content;
      if (!reponse) throw new Error("vide");
      return repondre({ reponse });
    } catch (e) {
      console.log(e.message);
      return repondre({ erreur: "Pas de réponse" }, 500);
    }
  }
};
