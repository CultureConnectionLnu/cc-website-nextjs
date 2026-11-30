import type {
	InteractionResponseType,
	InteractionType,
	MessageComponent,
} from "discord-interactions";
import z from "zod";

/* --- Command types --- */

export type Command = SyncCommand | DeferredCommand;

export type SyncCommand = {
	name: string;
	description: string;
	allowedRoles: string[];
	action: (i: InteractionRequest) => ResponseData;
};

export type DeferredCommand = {
	name: string;
	description: string;
	allowedRoles: string[];
	placeholderText: string;
	deferredAction: (i: InteractionRequest) => ResponseData;
};

/* --- Interaction Request Types --- */

export type InteractionRequest = PingInteraction | CommandInteraction;

export type PingInteraction = {
	type: InteractionType.PING;
};

export type CommandInteraction = {
	type: InteractionType.APPLICATION_COMMAND;
	id: string;
	application_id: string;
	channel_id: string;
	token: string;
	user?: DiscordUser;
	member?: ServerMember;
	data: {
		id: string;

		name: string;
		type: ApplicationCommandType;
		resolved?: {};
		options?: {}[];
		guild_id?: string;
		target_id?: string;
	};
};

export enum ApplicationCommandType {
	CHAT_INPUT = 1,
	USER = 2,
	MESSAGE = 3,
	PRIMARY_ENTRY_POINT = 4,
}

export type DiscordUser = {
	id: string;
	username: string;
	discriminator: string;
};

export type ServerMember = {
	roles: string[];
};

/* --- Interaction Response Types --- */

export type InteractionResponse = {
	type: InteractionResponseType;
	data?: ResponseData;
};

export type ResponseData = {
	content?: string;
	flags?: MessageFlag;
	components?: MessageComponent[];
};

type MessageFlag = (typeof MessageFlag)[keyof typeof MessageFlag];

export const MessageFlag = {
	CROSSPOSTED: 1 << 0,
	IS_CROSSPOST: 1 << 1,
	SUPPRESS_EMBEDS: 1 << 2,
	SOURCE_MESSAGE_DELETED: 1 << 3,
	URGENT: 1 << 4,
	HAS_THREAD: 1 << 5,
	EPHEMERAL: 1 << 6,
	LOADING: 1 << 7,
	FAILED_TO_MENTION_SOME_ROLES_IN_THREAD: 1 << 8,
	SUPPRESS_NOTIFICATIONS: 1 << 12,
	IS_VOICE_MESSAGE: 1 << 13,
	HAS_SNAPSHOT: 1 << 14,
	IS_COMPONENTS_V2: 1 << 15,
} as const;

/* --- Scheduled discord messages --- */

export const MessageInterval = ["Date", "Weekly"] as const;
export type MessageInterval = typeof MessageInterval[number];

export const ScheduledMessageContent = z.looseObject({
    content: z.string().trim().min(1).max(2000),
    flags: z.number().optional(),
})

export const ScheduledDiscordMessage = z.looseObject({
    id: z.number(),
    name: z.string().trim().min(1),
    enabled: z.boolean(),
    
    interval: z.enum(MessageInterval),
    scheduledTime: z.iso.datetime(),
    nextScheduledAt: z.iso.datetime(),

    committeeChannelID: z.string().trim().min(1),
    committeeChannelMessage: ScheduledMessageContent,
    responseChannelID: z.string().trim().min(1),
    responseChannelMessage: ScheduledMessageContent,
})

