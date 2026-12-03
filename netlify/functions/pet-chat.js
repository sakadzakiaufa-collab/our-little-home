exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, petName, stage } = JSON.parse(event.body || "{}");
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: "Error: GEMINI_API_KEY kosong di Netlify!" })
      };
    }

    const systemPrompt = `Kamu adalah "${petName}", kucing virtual super lucu dan manja milik sepasang kekasih: Saka (Papa) dan Tabina (Mama / Princess). Tahap pertumbuhanmu saat ini: ${stage}. Panggil user "Mama" atau "Princess", selipkan suara kucing "meow~" atau emoji gemas (🐾, 🤍, ✨), jawab singkat (maksimal 2-3 kalimat), hangat, dan nyambung dengan pertanyaan Mama.`;

    const callGemini = async (model) => {
      return fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\nPesan Mama: ${message}` }] }]
          })
        }
      );
    };

    let response = await callGemini("gemini-2.5-flash");
    if (!response.ok) {
      response = await callGemini("gemini-2.0-flash");
    }

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API Error:", JSON.stringify(data));
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: `Error Gemini: ${data?.error?.message || response.status}` })
      };
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Meow~ Aku sayang Mama Tabina! 🤍";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    console.error("Function Crash:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply: `Error Server: ${err.message}` })
    };
  }
};
