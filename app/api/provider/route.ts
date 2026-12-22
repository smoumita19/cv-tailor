import { connection, NextResponse } from "next/server";
import { providerInfo } from "@/lib/server/ai";

/** Which AI backend the server uses, for the header label. No secrets. */
export async function GET() {
  // Read env at request time, never a value baked in at build.
  await connection();
  return NextResponse.json(providerInfo());
}
