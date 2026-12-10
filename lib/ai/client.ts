import OpenAI from "openai";

export function createAiClient(): OpenAI {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    throw new Error("LLM_API_KEY is not set");
  }
  return new OpenAI({
    apiKey,
    baseURL: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
  });
}

export function aiModel(): string {
  const model = process.env.LLM_MODEL;
  if (!model) {
    throw new Error("LLM_MODEL is not set");
  }
  return model;
}
