import {
	InteractionResponseType,
	InteractionType,
	verifyKey,
} from "discord-interactions";
import { after, type NextRequest, NextResponse } from "next/server";
import Commands from "./commands/commands";
import {
	type CommandInteraction,
	type InteractionRequest,
	type InteractionResponse,
	MessageFlag,
} from "./commands/types";

const DISCORD_APPLICATION_ID = process.env.DISCORD_APP_ID;

export async function POST(req: NextRequest) {
	const body = await req.text();
	if (!(await verifyRequest(req, body))) {
		return NextResponse.json({ error: "invalid signature" }, { status: 401 });
	}
	const request = JSON.parse(body) as InteractionRequest;
	switch (request.type) {
		case InteractionType.PING:
			return NextResponse.json({ type: InteractionType.PING });
		case InteractionType.APPLICATION_COMMAND: {
			const response = handleCommand(request);
			return response instanceof NextResponse
				? response
				: NextResponse.json(response);
		}
		default:
			return NextResponse.json(
				{ error: "unsupported interaction type" },
				{ status: 400 },
			);
	}
}

function handleCommand(
	request: CommandInteraction,
): InteractionResponse | NextResponse {
	const command = Commands.find((c) => c.name === request.data.name);
	if (!command) {
		return NextResponse.json({ error: "command not found" }, { status: 404 });
	}
	const callerCanUseCommand = command.allowedRoles.some((allowed) =>
		request.member?.roles.includes(allowed),
	);
	if (!callerCanUseCommand) {
		return {
			type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
			data: {
				content: "You do not have the required roles to use this command.",
			},
		};
	}

	if ("action" in command) {
		return {
			type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
			data: command.action(request),
		};
	}
	if ("deferredAction" in command) {
		const interactionUrl = `https://discord.com/api/v10/webhooks/${DISCORD_APPLICATION_ID}/${request.token}/messages/@original`;
		after(() => {
			const data = command.deferredAction(request);
			fetch(interactionUrl, {
				method: "PATCH",
				body: JSON.stringify(data),
				headers: {
					"Content-Type": "application/json",
				},
			}).catch((rej) => {
				console.error("Error sending deferred response to Discord: ", rej);
			});
		});

		return {
			type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
			data: {
				content: command.placeholderText,
				flags: MessageFlag.EPHEMERAL,
			},
		};
	}

	return NextResponse.json(
		{ error: "unable to process command" },
		{ status: 500 },
	);
}

const DISCORD_RAW_PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY!;
async function verifyRequest(req: NextRequest, body: string) {
	const signature = req.headers.get("x-signature-ed25519");
	const timestamp = req.headers.get("x-signature-timestamp");
	if (!signature || !timestamp) {
		return false;
	}
	return await verifyKey(body, signature, timestamp, DISCORD_RAW_PUBLIC_KEY);
}
