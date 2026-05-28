/* =============================================
   KisanMitra – Smart Crop Advisory System
   JavaScript Logic File
   ============================================= */

// =============================================
// PAGE NAVIGATION
// =============================================

/**
 * Shows the selected page and highlights the matching nav button.
 * @param {string} name - Page name: 'home' | 'advisory' | 'disease' | 'market' | 'chat'
 */
function showPage(name) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));

  // Remove active class from all nav buttons
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));

  // Show target page
  document.getElementById("page-" + name).classList.add("active");

  // Highlight matching nav button
  const navLabels = {
    home: "Home",
    advisory: "Crop Advisory",
    disease: "Disease Check",
    market: "Market",
    chat: "AI Chat",
  };
  document.querySelectorAll(".nav-btn").forEach((b) => {
    if (b.textContent.trim() === navLabels[name]) b.classList.add("active");
  });

  window.scrollTo(0, 0);
}

// =============================================
// CLAUDE API HELPER
// =============================================

/**
 * Calls Claude API with a system prompt and user prompt.
 * @param {string} systemPrompt - Instructions for the AI's role/behaviour
 * @param {string} userPrompt  - The actual user query
 * @returns {Promise<string>}  - AI response text
 */
async function callClaude(systemPrompt, userPrompt) {
  // Calls your local Express proxy (server.js) — API key stays on the server!
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!response.ok) {
    throw new Error("API error: " + response.status);
  }

  const data = await response.json();
  return data.content[0].text;
}

// =============================================
// TEXT FORMATTER
// =============================================

/**
 * Converts simple markdown-like syntax to HTML for display.
 * Handles: bold (**text**), headings (#), and bullet lists (-).
 * @param {string} text - Raw AI response text
 * @returns {string}    - Formatted HTML string
 */
function formatText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")         // Bold
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")                   // H3
    .replace(/^## (.+)$/gm, "<h3>$1</h3>")                    // H2 → h3
    .replace(/^# (.+)$/gm, "<h3>$1</h3>")                     // H1 → h3
    .replace(/^- (.+)$/gm, "<li>$1</li>")                     // List items
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => "<ul>" + m + "</ul>")  // Wrap lists
    .replace(/\n\n/g, "<br><br>")                              // Double newline
    .replace(/\n/g, "<br>");                                   // Single newline
}

// =============================================
// CROP ADVISORY MODULE
// =============================================

/**
 * Reads form inputs and generates an AI-powered crop advisory report.
 */
async function getAdvisory() {
  // Read form values
  const state   = document.getElementById("state").value;
  const season  = document.getElementById("season").value;
  const soil    = document.getElementById("soil").value;
  const land    = document.getElementById("land").value;
  const water   = document.getElementById("water").value;
  const current = document.getElementById("current_crop").value;
  const extra   = document.getElementById("extra_info").value;

  // Basic validation
  if (!state || !season || !soil) {
    alert("Please fill State, Season, and Soil Type at minimum.");
    return;
  }

  // UI elements
  const loading = document.getElementById("advisory-loading");
  const output  = document.getElementById("advisory-output");
  const textEl  = document.getElementById("advisory-text");
  const meta    = document.getElementById("advisory-meta");

  // Show loader, hide previous output
  loading.classList.add("visible");
  output.classList.remove("visible");

  const systemPrompt = `You are KisanMitra, an expert agricultural advisor for Indian small and marginal farmers. 
You provide practical, actionable, and culturally appropriate crop advice. 
Always recommend 3-4 suitable crops with specific Indian varieties. 
Format your response with clear sections using ** for bold headers. 
Be concise and farmer-friendly.`;

  const userPrompt = `Give a detailed crop advisory for:
State: ${state}
Season: ${season}
Soil Type: ${soil}
Land Area: ${land || "Not specified"} acres
Water Source: ${water || "Not specified"}
Current/Previous Crop: ${current || "None mentioned"}
Additional Info: ${extra || "None"}

Include:
1. Top 3-4 recommended crops (with specific Indian varieties)
2. Sowing/planting schedule
3. Key inputs needed (seeds, fertilizer, irrigation)
4. Expected yield and income estimate per acre
5. Important precautions for this season
6. One crop to avoid and why`;

  try {
    const result = await callClaude(systemPrompt, userPrompt);
    meta.textContent = `${season} advisory for ${state} — ${soil}`;
    textEl.innerHTML = formatText(result);
    output.classList.add("visible");
  } catch (err) {
    console.error("Advisory error:", err);
    textEl.innerHTML =
      '<strong style="color:#dc2626">Error:</strong> Could not fetch advisory. Please check your API connection and try again.';
    output.classList.add("visible");
  } finally {
    loading.classList.remove("visible");
  }
}

// =============================================
// DISEASE DETECTION MODULE
// =============================================

// Holds base64 image data if user uploads a photo
let uploadedImageData = null;

/**
 * Handles image file selection via the file input element.
 * @param {Event} event - File input change event
 */
function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (ev) {
    const preview = document.getElementById("preview-img");
    preview.src = ev.target.result;
    preview.style.display = "block";
    // Strip the "data:image/...;base64," prefix
    uploadedImageData = ev.target.result.split(",")[1];
  };
  reader.readAsDataURL(file);
}

/** Drag-over handler: prevents default and shows dragover style */
function dragOver(event) {
  event.preventDefault();
  document.getElementById("upload-zone").classList.add("dragover");
}

/** Drag-leave handler: removes dragover style */
function dragLeave(event) {
  document.getElementById("upload-zone").classList.remove("dragover");
}

/**
 * Drop handler: reads dropped image file and displays preview.
 * @param {DragEvent} event
 */
function dropFile(event) {
  event.preventDefault();
  dragLeave(event);

  const file = event.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const preview = document.getElementById("preview-img");
      preview.src = ev.target.result;
      preview.style.display = "block";
      uploadedImageData = ev.target.result.split(",")[1];
    };
    reader.readAsDataURL(file);
  }
}

/**
 * Sends crop symptoms (and optional image) to Claude for disease analysis.
 */
async function getDiseaseAnalysis() {
  const crop     = document.getElementById("dis_crop").value;
  const part     = document.getElementById("dis_part").value;
  const symptoms = document.getElementById("dis_symptoms").value;

  if (!crop || !symptoms) {
    alert("Please enter crop name and describe the symptoms.");
    return;
  }

  const loading = document.getElementById("disease-loading");
  const output  = document.getElementById("disease-output");
  const textEl  = document.getElementById("disease-text");

  loading.classList.add("visible");
  output.classList.remove("visible");

  const systemPrompt = `You are a plant pathologist and agronomist specializing in Indian crop diseases. 
Provide diagnosis based on symptoms described. Give practical treatment using both chemical and organic methods available in India. 
Format with ** bold headers. Be specific about products available in Indian markets.`;

  const userPrompt = `Diagnose crop disease:
Crop: ${crop}
Affected Part: ${part || "Not specified"}
Symptoms: ${symptoms}
${uploadedImageData ? "(Image provided for reference)" : ""}

Provide:
1. Most likely disease(s) (with scientific name)
2. Cause (fungal/bacterial/viral/pest/deficiency)
3. Severity assessment
4. Immediate action (within 24 hours)
5. Chemical treatment (Indian market product names)
6. Organic/traditional treatment options
7. Prevention for next season
8. When to consult local KVK (Krishi Vigyan Kendra)`;

  try {
    let responseText;

    if (uploadedImageData) {
      // Send image + text together when a photo is uploaded
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: "image/jpeg",
                    data: uploadedImageData,
                  },
                },
                { type: "text", text: userPrompt },
              ],
            },
          ],
        }),
      });
      const data = await res.json();
      responseText = data.content[0].text;
    } else {
      // Text-only analysis
      responseText = await callClaude(systemPrompt, userPrompt);
    }

    textEl.innerHTML = formatText(responseText);
    output.classList.add("visible");
  } catch (err) {
    console.error("Disease analysis error:", err);
    textEl.innerHTML =
      '<strong style="color:#dc2626">Error:</strong> Could not analyze disease. Please try again.';
    output.classList.add("visible");
  } finally {
    loading.classList.remove("visible");
  }
}

// =============================================
// MARKET PRICES MODULE
// =============================================

/** Static indicative mandi price data (update with live API if available) */
const marketData = [
  { crop: "Wheat",          state: "UP",          price: 2275, min: 2150, max: 2400, trend: "up" },
  { crop: "Rice (Common)",  state: "Punjab",       price: 2183, min: 2000, max: 2300, trend: "up" },
  { crop: "Soybean",        state: "MP",           price: 4600, min: 4200, max: 5100, trend: "down" },
  { crop: "Maize",          state: "Bihar",        price: 1870, min: 1700, max: 2050, trend: "up" },
  { crop: "Cotton (Medium)",state: "Maharashtra",  price: 6620, min: 6300, max: 7200, trend: "up" },
  { crop: "Mustard",        state: "Rajasthan",    price: 5650, min: 5200, max: 6100, trend: "down" },
  { crop: "Sugarcane",      state: "UP",           price: 370,  min: 350,  max: 390,  trend: "up" },
  { crop: "Groundnut",      state: "Gujarat",      price: 5550, min: 5000, max: 6200, trend: "up" },
];

/**
 * Renders the mandi price table using marketData array.
 * Called on page load.
 */
function renderMarketTable() {
  const tbody = document.getElementById("price-tbody");
  tbody.innerHTML = marketData
    .map(
      (row) => `
    <tr>
      <td><strong>${row.crop}</strong></td>
      <td>${row.state}</td>
      <td class="${row.trend === "up" ? "price-up" : "price-down"}">
        ₹${row.price.toLocaleString("en-IN")}
      </td>
      <td class="text-sm">₹${row.min.toLocaleString("en-IN")}</td>
      <td class="text-sm">₹${row.max.toLocaleString("en-IN")}</td>
      <td>
        <span class="price-badge ${row.trend === "up" ? "badge-up" : "badge-down"}">
          ${row.trend === "up" ? "↑ Rising" : "↓ Falling"}
        </span>
      </td>
    </tr>`
    )
    .join("");
}

/**
 * Fetches AI market advisory based on current mandi prices.
 */
async function getMarketAnalysis() {
  const loading = document.getElementById("market-loading");
  const output  = document.getElementById("market-output");
  const textEl  = document.getElementById("market-text");

  loading.classList.add("visible");
  output.classList.remove("visible");

  const systemPrompt = `You are an agricultural market analyst for India. 
Provide practical, actionable market advice for small and marginal farmers. 
Be specific about timing, quantities, and storage strategies.`;

  const priceList = marketData
    .map((r) => `${r.crop}: ₹${r.price}/quintal (${r.trend})`)
    .join(", ");

  const userPrompt = `Based on current mandi prices: ${priceList}.

Provide market advisory for a small Indian farmer:
1. Top 3 crops to sell NOW vs HOLD (with reasons)
2. Price outlook for next 30–60 days
3. Practical storage tips for holding crops
4. Which crops are near/below MSP (alert the farmer)
5. Best selling strategy for small quantities (< 10 quintal)`;

  try {
    const result = await callClaude(systemPrompt, userPrompt);
    textEl.innerHTML = formatText(result);
    output.classList.add("visible");
  } catch (err) {
    console.error("Market analysis error:", err);
    textEl.innerHTML =
      '<strong style="color:#dc2626">Error:</strong> Could not fetch market analysis.';
    output.classList.add("visible");
  } finally {
    loading.classList.remove("visible");
  }
}

/**
 * Fetches AI guidance on government scheme eligibility and application.
 */
async function getSchemeAdvice() {
  const loading = document.getElementById("scheme-loading");
  const output  = document.getElementById("scheme-output");
  const textEl  = document.getElementById("scheme-text");

  loading.classList.add("visible");
  output.classList.remove("visible");

  const systemPrompt = `You are an expert on Indian government agricultural schemes. 
Help small and marginal farmers understand and access welfare schemes. 
Give practical step-by-step guidance with document requirements.`;

  const userPrompt = `A small/marginal farmer in India (holding < 2 hectares) wants to know about government schemes.

Explain clearly:
1. PM-KISAN — eligibility criteria & exact documents needed to apply
2. Pradhan Mantri Fasal Bima Yojana — registration deadline & how to register
3. Kisan Credit Card — how to get it, which bank, what benefits
4. Soil Health Card — how to get a free soil test from KVK/Agriculture dept
5. PM Krishi Sinchai Yojana — how to apply for subsidy on drip irrigation
6. Recommended: which ONE scheme should they apply for FIRST and why?
7. Top 3 common mistakes farmers make in scheme applications (and how to avoid them)`;

  try {
    const result = await callClaude(systemPrompt, userPrompt);
    textEl.innerHTML = formatText(result);
    output.classList.add("visible");
  } catch (err) {
    console.error("Scheme advice error:", err);
    textEl.innerHTML =
      '<strong style="color:#dc2626">Error:</strong> Could not fetch scheme information.';
    output.classList.add("visible");
  } finally {
    loading.classList.remove("visible");
  }
}

// =============================================
// AI CHAT MODULE
// =============================================

/** Stores the full conversation history for multi-turn chat */
const chatHistory = [];

/**
 * Creates and appends a chat message bubble to the chat container.
 * @param {string} role - 'user' or 'assistant'
 * @param {string} text - Message content
 */
function addChatMessage(role, text) {
  const container = document.getElementById("chat-container");
  const isUser    = role === "user";

  const div = document.createElement("div");
  div.className = "chat-msg" + (isUser ? " user" : "");
  div.innerHTML = `
    <div class="chat-avatar ${isUser ? "user-avatar" : "ai-avatar"}">
      ${isUser ? "👤" : "🌾"}
    </div>
    <div class="chat-bubble">
      ${isUser ? text : formatText(text)}
    </div>`;

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

/** Shows a "Thinking..." indicator while waiting for AI response */
function addTypingIndicator() {
  const container = document.getElementById("chat-container");
  const div = document.createElement("div");
  div.className = "chat-msg";
  div.id = "typing-indicator";
  div.innerHTML = `
    <div class="chat-avatar ai-avatar">🌾</div>
    <div class="chat-bubble" style="color:var(--gray-400)">Thinking...</div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

/** Removes the typing indicator after response arrives */
function removeTypingIndicator() {
  const el = document.getElementById("typing-indicator");
  if (el) el.remove();
}

/**
 * Sends the current chat input to Claude and displays the response.
 * Maintains full conversation history for context.
 */
async function sendChat() {
  const input = document.getElementById("chat-input");
  const msg   = input.value.trim();
  if (!msg) return;

  // Clear input and show user message
  input.value = "";
  addChatMessage("user", msg);
  chatHistory.push({ role: "user", content: msg });
  addTypingIndicator();

  const systemPrompt = `You are KisanMitra, a friendly and knowledgeable AI assistant for Indian farmers. 
You speak in a warm, respectful manner. 
You help with: crops, plant diseases, irrigation, fertilizers, market prices, government schemes, and all farming-related topics. 
Give practical advice suited for small and marginal farmers in India. 
Keep answers concise but complete. Use simple, clear language. 
When helpful, give answers in numbered steps.`;

  try {
    const res = await fetch("/api/claude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: chatHistory,  // Full history for multi-turn context
      }),
    });

    const data  = await res.json();
    const reply = data.content[0].text;

    // Save assistant reply to history
    chatHistory.push({ role: "assistant", content: reply });

    removeTypingIndicator();
    addChatMessage("assistant", reply);
  } catch (err) {
    console.error("Chat error:", err);
    removeTypingIndicator();
    addChatMessage(
      "assistant",
      "Sorry, I could not connect right now. Please check your API key and internet connection, then try again."
    );
  }
}

/**
 * Fills the chat input with a predefined quick question and sends it.
 * Also navigates to the Chat page if not already there.
 * @param {string} question - The quick question text
 */
function askQuick(question) {
  document.getElementById("chat-input").value = question;
  showPage("chat");
  sendChat();
}

// =============================================
// INITIALIZATION
// =============================================

// Render market table when the DOM is fully loaded
document.addEventListener("DOMContentLoaded", function () {
  renderMarketTable();
});
