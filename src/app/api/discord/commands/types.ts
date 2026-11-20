import {
	InteractionResponseType,
	MessageComponentTypes,
	type MessageComponent,
} from "discord-interactions";
import z, { ZodLazy } from "zod";

export type Command = {
	name: string;
	description: string;
	action: (i: InteractionRequest) => InteractionResponse;
};

export type InteractionRequest = {};
export const InteractionResponse = z.object({
	type: z.enum(
		Object.values(InteractionResponseType) as [`${InteractionResponseType}`],
	),
	data: z.object({
		content: z.string().trim().min(1).max(2000),
	}),
});

export type InteractionResponse = {
	type: InteractionResponseType;
	data: {
		content: string;
		components?: MessageComponent[];
	};
};
