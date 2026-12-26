import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Use the contact form code to open the admin dashboard." },
    { status: 403 }
  );
}
