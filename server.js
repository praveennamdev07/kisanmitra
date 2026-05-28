// =============================================
//  KisanMitra – Backend Server
//  Groq (AI) + Tavily (Real-time Web Search)
// =============================================

const express = require("express");
const cors    = require("cors");
const fetch   = require("node-fetch");
require("dotenv").config();

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "KisanMitra server running 🌾" });
});

// ── Helper: Search web with Tavily ────────────
async function searchWeb(query) {
  try {
    const tavilyKey = process.env.TAVILY_API_KEY;
    if (!tavilyKey) return null;

    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: tavilyKey,
        query: query + " India 2025 2026",
        search_depth: "basic",
        max_results: 4,
        include_answer: true,
      }),
    });

    const data = await res.json();
    if (!res.ok) return null;

    // Build a compact context string from results
    let context = "";
    if (data.answer) {
      context += `Summary: ${data.answer}\n\n`;
    }
    if (data.results && data.results.length > 0) {
      data.results.slice(0, 3).forEach((r, i) => {
        context += `Source ${i + 1} (${r.url}):\n${r.content?.slice(0, 400)}\n\n`;
      });
    }
    return context || null;
  } catch (err) {
    console.error("Tavily search error:", err.message);
    return null;
  }
}

// ── Helper: Decide if query needs web search ──
function needsWebSearch(userMessage) {
  const keywords = [
    "msp", "price", "rate", "today", "current", "latest", "2024", "2025", "2026",
    "market", "mandi", "scheme", "yojana", "pm-kisan", "subsidy", "loan",
    "weather", "forecast", "rain", "monsoon", "news", "update", "now",
    "this year", "this season", "government", "policy", "notification"
  ];
  const msg = userMessage.toLowerCase();
  return keywords.some(k => msg.includes(k));
}

// ── Main API Route ────────────────────────────
app.post("/api/claude", async (req, res) => {
  try {
    const groqKey = process.env.GROQ_API_KEY;
    if (!groqKey) {
      return res.status(500).json({ error: "GROQ_API_KEY not set in .env file" });
    }

    const { system, messages, max_tokens } = req.body;

    // Get the latest user message
    const lastUserMsg = [...messages].reverse().find(m => m.role === "user");
    const userText = lastUserMsg?.content || "";

    // Search the web if query needs real-time data
    let webContext = null;
    if (needsWebSearch(userText)) {
      console.log(`🔍 Searching web for: "${userText}"`);
      webContext = await searchWeb(userText);
      if (webContext) {
        console.log("✅ Web search successful");
      }
    }

    // Build system prompt — inject web results if available
    let finalSystem = system || `You are KisanMitra, an expert AI farming assistant for Indian farmers. 
You have deep knowledge of Indian agriculture, crops, soil, fertilizers, irrigation, 
government schemes (PM-KISAN, PMFBY, KCC etc.), and market prices.
Always give practical, actionable advice. Use simple language.
When giving prices or rates, mention the unit (per quintal, per kg etc.).
Always respond in the same language the farmer uses (Hindi or English).`;

    if (webContext) {
      finalSystem += `\n\n=== REAL-TIME WEB SEARCH RESULTS ===
The following is current information retrieved from the web RIGHT NOW.
Use this data to give accurate, up-to-date answers. Always prefer this over your training data for current prices, schemes, and news.

${webContext}
=== END OF WEB RESULTS ===

Important: Cite that information is "as per latest available data" when using web results.`;
    }

    // Build Groq messages
    const groqMessages = [{ role: "system", content: finalSystem }];
    for (const msg of messages) {
      groqMessages.push({ role: msg.role, content: msg.content });
    }

    // Call Groq
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": "Bearer " + groqKey,
      },
      body: JSON.stringify({
        model:       "llama-3.3-70b-versatile",
        messages:    groqMessages,
        max_tokens:  max_tokens || 1000,
        temperature: 0.7,
      }),
    });

    const data = await groqRes.json();

    if (!groqRes.ok) {
      console.error("Groq API error:", data);
      return res.status(groqRes.status).json({ error: data.error?.message || "Groq API error" });
    }

    const text = data.choices?.[0]?.message?.content || "No response received.";

    // Return Claude-style response so script.js works unchanged
    res.json({
      content: [{ type: "text", text: text }]
    });

  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Server error: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n🌾 KisanMitra server running at http://localhost:${PORT}`);
  console.log(`   Real-time search: ${process.env.TAVILY_API_KEY ? "✅ Enabled" : "❌ No TAVILY_API_KEY"}`);
  console.log(`   Open http://localhost:${PORT} in your browser\n`);
});
