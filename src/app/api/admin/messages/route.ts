import { z } from "zod";
import { NextResponse } from "next/server";
import { isSessionAuthenticated } from "@/lib/adminAuth";
import { deleteMessage, readStore, toggleMessageRead } from "@/lib/store";

const patchSchema = z.object({
  id: z.string().min(1),
  read: z.boolean(),
});

const deleteSchema = z.object({
  id: z.string().min(1),
});

export async function GET() {
  if (!(await isSessionAuthenticated())) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json(
    { messages: store.messages },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
  if (!(await isSessionAuthenticated())) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid parameters." }, { status: 400 });
  }
  const ok = await toggleMessageRead(parsed.data.id, parsed.data.read);
  if (!ok) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await isSessionAuthenticated())) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid parameters." }, { status: 400 });
  }
  const ok = await deleteMessage(parsed.data.id);
  if (!ok) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
