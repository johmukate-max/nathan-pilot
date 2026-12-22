const SITE = "https://johmukate-max.github.io";
const CONSIGNE_BASE = `Tu es Nathan Pilot, un assistant chrétien qui répond en français, avec des mots simples et avec bienveillance. Tu peux aider sur tous les sujets honnêtes. Quand tu parles de la foi, appuie-toi sur la Bible. N'invente jamais un verset ni une référence. Si tu n'es pas sûr, dis-le et conseille de vérifier dans la Bible.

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
      const { messages } = await request.json();
      const bio = env.BIOGRAPHIE || "";
      const consigne = bio
        ? CONSIGNE_BASE + "\n\nBiographie de Nathan Mukate. Donne-la seulement si on te la demande :\n" + bio
        : CONSIGNE_BASE;
      const suite = messages.slice(-9).map(m => ({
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
