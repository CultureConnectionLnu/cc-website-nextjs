import { InteractionResponseType } from "discord-interactions";
import { InteractionResponse, type Command } from "./types";

export const Help = {
	name: "help",
	description: "Show information about the commands for this bot.",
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
} satisfies Command;

var Commands: Command[] = [Help];

export default Commands;
