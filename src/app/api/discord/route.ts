import { NextRequest, NextResponse } from "next/server";
import { verifyRequest } from "./verifyRequest";
import {
	verifyKey,
	InteractionType,
	InteractionResponseType,
} from "discord-interactions";
import type { InteractionRequest } from "./commands/types";

export async function POST(req: NextRequest) {
	if (!(await verifyRequest(req))) {
		return NextResponse.json({ error: "invalid signature" }, { status: 401 });
	}

	const reqType = (await req.json()).type as InteractionType;
	switch (reqType) {
		case InteractionType.PING:
			return NextResponse.json({ type: InteractionType.PING });
		case InteractionType.APPLICATION_COMMAND:
			const body = await req.json();
			return handleApplicationCommand(body);
	}
}

async function handleApplicationCommand(interaction: InteractionRequest) {}
