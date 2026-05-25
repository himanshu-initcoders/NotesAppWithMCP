// AI Provider abstraction — supports Gemini and OpenRouter

const provider = process.env.AI_PROVIDER ?? "gemini";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ─── Gemini ───────────────────────────────────────────────────────────────────
async function summarizeWithGemini(content: string): Promise<string> {
  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent(
    `Summarize the following note in 2-3 concise sentences. Focus on the key points and action items.\n\nNote:\n${content}`
  );
  return result.response.text();
}

async function chatWithGemini(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
    systemInstruction: systemPrompt,
  });

  const chat = model.startChat({
    history: history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  });

  const result = await chat.sendMessage(userMessage);
  return result.response.text();
}

// ─── OpenRouter ───────────────────────────────────────────────────────────────
async function summarizeWithOpenRouter(content: string): Promise<string> {
  const OpenAI = (await import("openai")).default;
  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: {
      "X-Title": "Notes App",
    },
  });

  const response = await client.chat.completions.create({
    model: process.env.OPENROUTER_MODEL ?? "anthropic/claude-3.5-sonnet",
    messages: [
      {
        role: "system",
        content:
          "You summarize notes concisely. Return 2-3 sentences covering key points and action items.",
      },
      {
        role: "user",
        content: `Summarize this note:\n\n${content}`,
      },
    ],
    max_tokens: 300,
  });

  return response.choices[0]?.message?.content ?? "Could not generate summary.";
}

async function chatWithOpenRouter(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string
): Promise<string> {
  const OpenAI = (await import("openai")).default;
  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: { "X-Title": "Notes App" },
  });

  const response = await client.chat.completions.create({
    model: process.env.OPENROUTER_MODEL ?? "anthropic/claude-3.5-sonnet",
    messages: [
      { role: "system", content: systemPrompt },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: userMessage },
    ],
    max_tokens: 1000,
  });

  return (
    response.choices[0]?.message?.content ?? "No response from AI provider."
  );
}

// ─── Public API ───────────────────────────────────────────────────────────────
export async function summarizeNote(content: string): Promise<string> {
  if (provider === "openrouter") return summarizeWithOpenRouter(content);
  return summarizeWithGemini(content);
}

export async function chatWithAI(
  systemPrompt: string,
  userMessage: string,
  history: ChatMessage[] = []
): Promise<string> {
  if (provider === "openrouter")
    return chatWithOpenRouter(systemPrompt, history, userMessage);
  return chatWithGemini(systemPrompt, history, userMessage);
}

export { provider as aiProvider };
