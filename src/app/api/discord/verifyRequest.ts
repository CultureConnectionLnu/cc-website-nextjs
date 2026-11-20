import type { NextRequest } from "next/server";
import { verifyKey } from "discord-interactions";

const DISCORD_RAW_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY!;

export async function verifyRequest(req: NextRequest) {
	const signature = req.headers.get("x-signature-ed25519");
	const timestamp = req.headers.get("x-signature-timestamp");
	const body = await req.text();
	if (!signature || !timestamp) {
		return false;
	}
	await verifyKey(body, signature, timestamp, DISCORD_RAW_PUBLIC_KEY);
}
