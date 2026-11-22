import { NextRequest, NextResponse } from "next/server";
import {
	verifyKey,
	InteractionType,
} from "discord-interactions";
import type { InteractionRequest } from "./commands/types";
import Commands from "./commands/commands";

export async function POST(req: NextRequest) {
	if (!(await verifyRequest(req))) {
		return NextResponse.json({ error: "invalid signature" }, { status: 401 });
	}

    const request = await req.json() as InteractionRequest;
	switch (request.type) {
        case InteractionType.PING:
			return NextResponse.json({ type: InteractionType.PING });
        case InteractionType.APPLICATION_COMMAND:
            const response = Commands.find(c => c.name === request.data.name)?.action(request)
            return response
                ? NextResponse.json(response)
                : NextResponse.json({ error: "command not found" }, { status: 404 });
	}
}

const DISCORD_RAW_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY!;
async function verifyRequest(req: NextRequest) {
	const signature = req.headers.get("x-signature-ed25519");
	const timestamp = req.headers.get("x-signature-timestamp");
	const body = await req.text();
	if (!signature || !timestamp) {
		return false;
	}
	await verifyKey(body, signature, timestamp, DISCORD_RAW_PUBLIC_KEY);
}


