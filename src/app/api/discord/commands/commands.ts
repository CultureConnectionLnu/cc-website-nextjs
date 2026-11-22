import { InteractionResponseType } from "discord-interactions";
import { type InteractionResponse, type Command } from "./types";
import { da } from "zod/v4/locales";

export const everyone = process.env.DISCORD_GUILD_ID!;

export const Help: Command = {
	name: "help",
    description: "Show information about the commands for this bot.",
	allowedRoles: [everyone],
	action: (_i) => {
		const cmdStrings = Commands.map(
			(c) => `- ${c.name}: ${c.description}`,
		).join("\n");
        const helpString = `## Commands:\n${cmdStrings}`;
		
        return {
        	type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
        	data: {
        		content: helpString,
        	},
        } satisfies InteractionResponse;
	},
};

export const Ping: Command = {
    name: "ping",
    description: "Responds with pong. Checks that the bot is alive.",
    allowedRoles: [everyone],
    action: (_i) => {
        return {
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
                content: "pong!"
            }
        } satisfies InteractionResponse;
    },
};

export const Debug: Command = {
    name: "debug",
    description: "Display debug information for testing purposes.",
    allowedRoles: [everyone],
    action: (i) => {
        return {
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
                content: `Debug information:\n`
            },
        }
    }
}

export const ScheduledMessages: Command = {
    name: "scheduled-messages",
    description: "Displays all of the currently scheduled messages.",
    allowedRoles: [everyone],
    action: (i) => {
        return {
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
                content: ""
            }
        }
    }
}

var Commands: Command[] = [Help];

export default Commands;
