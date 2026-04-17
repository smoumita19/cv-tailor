import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    provider: process.env.GROQ_API_KEY ? "groq" : "ollama",
    groqModel: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    ollamaModel: process.env.OLLAMA_MODEL || "llama3.2:1b",
  });
}
