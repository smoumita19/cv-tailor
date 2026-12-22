import { NextResponse } from "next/server";
import { AiError } from "./errors";

/** Convert any thrown error into a JSON error response. */
export function errorResponse(err: unknown, context: string) {
  if (err instanceof AiError) {
    console.error(`${context}:`, err.message);
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(`${context}:`, err);
  return NextResponse.json(
    { error: `Unexpected error while trying to ${context}.` },
    { status: 500 },
  );
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
