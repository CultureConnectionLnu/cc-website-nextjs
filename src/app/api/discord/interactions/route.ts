import { NextResponse, type NextRequest } from "next/server";

export async function POST(req: NextRequest) {
	return NextResponse.json({ error: "Not implemented" }, { status: 500 });
}
