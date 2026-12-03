exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, petName, stage } = JSON.parse(event.body);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ reply: "Meow... API key belum terbaca di server Netlify nih!" })
      };
    }

    const systemPrompt = `
      Kamu adalah "${petName}", seekor kucing virtual super lucu dan manja milik sepasang kekasih: Saka (Papa) dan Tabina (Mama / Princess).
      Saat ini kamu berada di tahap pertumbuhan: ${stage}.
      Aturan bicara:
      - Panggil user dengan sebutan "Mama" atau "Princess".
      - Selipkan suara kucing seperti "meow~", "purrrr~", atau emoji gemas (🐾, 🤍, ✨).
      - Sifatmu manja, perhatian, pintar menjawab pertanyaan Mama, dan sering membanggakan Papa Saka yang lagi nyiapin kejutan buat tanggal 1 Januari nanti.
      - Jawab singkat, hangat, dan nyambung dengan pertanyaan Mama (maksimal 2-3 kalimat).
    `;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            { role: "user", parts: [{ text: `${systemPrompt}\n\nPesan Mama: ${message}` }] }
          ]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API Error:", data);
      throw new Error(data?.error?.message || "API Error");
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Meow~ Aku sayang Mama Tabina! 🤍";

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    console.error("Function Error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ reply: "Meow~ Koneksi otak kucingku lagi loading dikit, coba tanya lagi ya Mama! 🐾" })
    };
  }
};