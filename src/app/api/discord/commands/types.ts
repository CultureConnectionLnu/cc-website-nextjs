import {
	InteractionResponseType,
	InteractionType,
	MessageComponentTypes,
	type MessageComponent,
} from "discord-interactions";

export type Command = {
	name: string;
    description: string;
    allowedRoles: string[];
	action: (i: InteractionRequest) => InteractionResponse;
};

export type InteractionRequest = PingInteraction | CommandInteraction

export type PingInteraction = {
    type: InteractionType.PING,
}

export type CommandInteraction = {
    type: InteractionType.APPLICATION_COMMAND,
    data: {
        id: string,
        name: string,
        type: ApplicationCommandType,
        resolved?: {},
        options?: {}[],
        guild_id?: string,
        target_id?: string,
    }
}

export enum ApplicationCommandType {
    CHAT_INPUT = 1,
    USER = 2,
    MESSAGE = 3,
    PRIMARY_ENTRY_POINT = 4,
}

export type ResolvedData = {
    
}

export type DiscordUser = {
    id: string,
    username: string,
    discriminator: string,
}

export type ServerMember = {
    roles: string[];
}

export type InteractionResponse = {
	type: InteractionResponseType;
	data: {
		content: string;
		components?: MessageComponent[];
	};
};
