import { fetchExternal } from "@/lib/fetch";
import type { AiProviderName } from "@/lib/types";

export type ProviderEnv = Record<string, string | undefined>;

export function selectProvider(env: ProviderEnv = process.env): AiProviderName {
  const forced = env.AI_PROVIDER?.toLowerCase();
  if (forced === "fallback") return "fallback";
  if (forced === "gemini" && env.GEMINI_API_KEY) return "gemini";
  if (forced === "groq" && env.GROQ_API_KEY) return "groq";
  if (forced === "openai" && env.OPENAI_API_KEY) return "openai";
  if (forced && forced !== "gemini" && forced !== "groq" && forced !== "openai") return "fallback";
  if (env.GEMINI_API_KEY) return "gemini";
  if (env.GROQ_API_KEY) return "groq";
  if (env.OPENAI_API_KEY) return "openai";
  return "fallback";
}

const SYSTEM = [
  "You write supportive team accountability copy for a project studio.",
  "Return only JSON that matches the requested shape.",
  "Never blame, shame, rank, or scold people.",
  "Do not use hyphens or dashes.",
  "Do not invent promises, dates, or blockers.",
  "Use the facts you are given and keep every id unchanged.",
].join(" ");

export async function completeJson(prompt: string, env: ProviderEnv = process.env): Promise<{ text: string; provider: AiProviderName }> {
  const provider = selectProvider(env);
  if (provider === "fallback") {
    throw new Error("No model key is set.");
  }
  if (provider === "gemini") return { text: await gemini(prompt, env), provider };
  if (provider === "groq") return { text: await openaiCompatible(prompt, env, "groq"), provider };
  return { text: await openaiCompatible(prompt, env, "openai"), provider };
}

async function gemini(prompt: string, env: ProviderEnv): Promise<string> {
  const model = env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;
  const response = await fetchExternal(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${SYSTEM}\n\n${prompt}` }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    }),
  });
  if (!response.ok) throw new Error(`Gemini request failed (${response.status}).`);
  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  return text;
}

async function openaiCompatible(prompt: string, env: ProviderEnv, which: "groq" | "openai"): Promise<string> {
  const groq = which === "groq";
  const response = await fetchExternal(groq ? "https://api.groq.com/openai/v1/chat/completions" : "https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${groq ? env.GROQ_API_KEY : env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: groq ? env.GROQ_MODEL || "llama-3.3-70b-versatile" : env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!response.ok) throw new Error(`${groq ? "Groq" : "OpenAI"} request failed (${response.status}).`);
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = payload.choices?.[0]?.message?.content;
  if (!text) throw new Error("Model returned an empty response.");
  return text;
}
