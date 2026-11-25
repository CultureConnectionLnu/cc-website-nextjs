import {
    InteractionResponseType,
    InteractionType,
    type MessageComponent,
} from "discord-interactions";

export type Command = {
    name: string;
    description: string;
    allowedRoles: string[];
    action: (i: InteractionRequest) => InteractionResponse;
};

/* --- Interaction Request Types --- */

export type InteractionRequest = PingInteraction | CommandInteraction;

export type PingInteraction = {
    type: InteractionType.PING;
};

export type CommandInteraction = {
    type: InteractionType.APPLICATION_COMMAND;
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

export interface InteractionResponse {
    type: InteractionResponseType;
    data: {
        tts?: boolean;
        content?: string;
        flags: MessageFlag;
        components?: MessageComponent[];
    };
}

type MessageFlag = typeof MessageFlag[keyof typeof MessageFlag];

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

export class DeferredMessage implements InteractionResponse {
    type: InteractionResponseType =
        InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE;
    data: InteractionResponse["data"] = {
        flags: MessageFlag.EPHEMERAL,
    };

    constructor(data: InteractionResponse["data"]) {
        this.data = data;
    }
}
