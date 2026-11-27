import { after, NextRequest, NextResponse } from "next/server";
import {
    verifyKey,
    InteractionType,
    InteractionResponseType,
} from "discord-interactions";
import {
    MessageFlag,
    type CommandInteraction,
    type InteractionRequest,
    type InteractionResponse,
} from "./commands/types";
import Commands from "./commands/commands";

const DISCORD_APP_ID = process.env.DISCORD_APP_ID;

export async function POST(req: NextRequest) {
    if (!(await verifyRequest(req))) {
        return NextResponse.json(
            { error: "invalid signature" },
            { status: 401 },
        );
    }

    const request = (await req.json()) as InteractionRequest;
    switch (request.type) {
        case InteractionType.PING:
            return NextResponse.json({ type: InteractionType.PING });
        case InteractionType.APPLICATION_COMMAND:
            const response = handleCommand(request);
            return response
                ? NextResponse.json(response)
                : NextResponse.json(
                      { error: "command not found" },
                      { status: 404 },
                  );
    }
}

function handleCommand(
    request: CommandInteraction,
): InteractionResponse | undefined {
    const command = Commands.find((c) => c.name === request.data.name);
    if (!command) {
        return undefined;
    }
    if ("action" in command) {
        return {
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: command.action(request),
        };
    }
    if ("deferredAction" in command) {
        const interactionUrl = `https://discord.com/api/v10/webhooks/${DISCORD_APP_ID}/${request.data.id}/messages/@original`;
        after(() => {
            const data = command.deferredAction(request);
            fetch(interactionUrl, {
                method: "PATCH",
                body: JSON.stringify(data),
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
