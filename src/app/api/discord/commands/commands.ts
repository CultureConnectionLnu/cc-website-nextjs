import { type Command } from "./types";

const guild_id = process.env.DISCORD_GUILD_ID!;
const everyone = guild_id;

export const Ping: Command = {
	name: "ping",
	description: "Responds with pong. Checks that the bot is alive.",
	allowedRoles: [everyone],
	action: (_i) => {
		return {
			content: "pong!",
		};
	},
};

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
			content: helpString,
		};
	},
};

export const Debug: Command = {
	name: "debug",
	description: "Display debug information for testing purposes.",
	allowedRoles: [everyone],
	action: (_i) => {
		return {
			content: `Debug information:\nDate: ${new Date(Date.now())}`,
		};
	},
};

export const ScheduledMessages: Command = {
	name: "scheduled-messages",
	description: "Displays all of the currently scheduled messages.",
	allowedRoles: [everyone],
	placeholderText: "Fetching scheduled messages...",
	deferredAction: (_i) => {
		return {
			content: "No scheduled messages at this time",
		};
	},
};

export const Send: Command = {
    name: "send",
    description: "Sends the latest queued message for an event to the public channel",
    allowedRoles: [everyone],
    placeholderText: "Sending message...",
    deferredAction: (_i) => {
        return {content: ""}
    }
}

var Commands: Command[] = [Ping, Help, Debug, ScheduledMessages];

export default Commands;
