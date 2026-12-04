/**
 * @module types
 *
 * @description
 * The types of the library. Mostly for internal use,
 * but if you want to "understand" the code under the hood,
 * feel free to read the docs :)
 */

import type {
    Text,
    Audio,
    Document,
    Image,
    Sticker,
    Video,
    Location,
    Interactive,
    Template,
    Reaction,
    Contacts
} from "./messages/index.d.ts";
import type { AtLeastOne } from "./utils.d.ts";

export const DEFAULT_API_VERSION = "v27.0";

/**
 * The main constructor arguments for the API
 */
export type TheBasicConstructorArguments = {
    /**
     * The API token, given at setup.
     * You must provide an API token to use the framework.
     *
     * It can either be a temporal or permanent one.
     *
     * In order to create a permanent token, first make sure you have
     * linked your WhatsApp account to a Meta Commercial Account in
     * [Meta for Developers Dashboard](https://developers.facebook.com/apps).
     *
     * After that, head to [Bussiness Settings](https://business.facebook.com/settings/system-users),
     * select your app, create a new system user with `admin role`.
     * Then click "Add Actives", select Apps -\> Your App -\> App Administrator.
     *
     * And this was the point were Meta decided I was too sus because
     * I created a second bussiness to follow my own tutorial,
     * and as I didn't want to give them my ID, they banned my account.
     *
     * If you read until here, you probably will figure it out.
     * It's not that hard after getting in the right place.
     *
     * Really wish WhatsApp gets away from Meta soon...
     *
     * (Sorry for the rant, here's the [actual documentation](https://developers.facebook.com/docs/whatsapp/business-management-api/get-started) :)
     */
    token: string;
    /**
     * The app secret, given at setup.
     *
     * The secret is used as a signature to validate payload's authenticity.
     *
     * To get your app secret, head to
     * [Meta for Developers Dashboard](https://developers.facebook.com/apps),
     * select your app and open Settings -\> Basic -\> App Secret -\> Show.
     *
     * If you want to skip the verification and remove the need to provide the secret,
     * set `secure` to `false`.
     */
    appSecret?: string | never;
    /**
     * The webhook verify token, configured at setup.
     * Used exclusively to verify the server against WhatsApp's servers via the GET method.
     *
     * Not required by default, but calling this.get() without it will result in an error.
     */
    webhookVerifyToken?: string;
    /**
     * The version of the API, defaults to {@link DEFAULT_API_VERSION}.
     */
    v?: string;
    /**
     * If set to false, none of the API checks will be performed, and it will be used in a less secure way.
     *
     * Defaults to true.
     */
    secure?: boolean;
    /**
     * The ponyfills to use.
     *
     * This are meant to provide standard APIs implementations
     * on enviroments that don't have them.
     *
     * For example, if using Node 16, you will need to ponyfill
     * the fetch method with any spec complient fetch method.
     *
     * @remarks
     * With the additions of {@link setup} for the most common enviroments,
     * this parameter should no longer be configured manually.
     *
     * @example
     * ```ts
     * import { fetch } from "undici";
     * import { subtle } from "node:crypto";
     *
     * const api = new WhatsAppAPI({
     *     token: "my-token",
     *     appSecret: "my-app-secret",
     *     ponyfill: {
     *         fetch,
     *         subtle
     *     }
     * });
     * ```
     */
    ponyfill?: {
        /**
         * The fetch ponyfill to use for the requests. If not specified, it defaults to the fetch function from the enviroment.
         */
        fetch?: typeof fetch;
        /**
         * The subtle ponyfill to use for the signatures. If not specified, it defaults to crypto.subtle from the enviroment.
         */
        subtle?: Pick<typeof crypto.subtle, "importKey" | "verify">;
    };
};

/**
 * This switch allows TypeScript to cry if appSecret is not provided when secure is true.
 */
export type SecureLightSwitch =
    | {
          secure?: true;
          appSecret: string;
      }
    | {
          secure: false;
          appSecret?: never;
      };

/**
 * Created this type if in the future the constructor needs more complex types.
 */
export type ExtraTypesThatMakeTypescriptWork = SecureLightSwitch;

/**
 * Monkey patching TypeDoc inability to handle complex types.
 *
 * You should absolutely read {@link TheBasicConstructorArguments} in order to use the framework.
 */
export type WhatsAppAPIConstructorArguments = TheBasicConstructorArguments &
    ExtraTypesThatMakeTypescriptWork;

export type ClientIndividualRecipientIdentifier = {
    /**
     * Identify a user by its wa_id (the phone number)
     */
    phone?: string;
    /**
     * Identify a user by its bsuid
     */
    bsuid: string;
    /**
     * Identify a user by its parent bsuid
     */
    pbsuid?: string;
};

export type ClientGroupRecipientIdentifier = {
    /**
     * Identify a group by its group id
     *
     * @remarks This value is incompatible with phone and bsuid,
     * as it represents a group rather than a individual user
     */
    group: string;
};

export type ClientRecipientIdentifier =
    ClientIndividualRecipientIdentifier | ClientGroupRecipientIdentifier;

/**
 * The base class of all the library messages
 *
 * Polymorphism is cool :]
 */
export abstract class ClientMessage {
    /**
     * The message type
     *
     * @internal
     */
    abstract get _type(): ClientMessageNames;
}

export interface ClientTypedMessageComponent {
    /**
     * The message's component type
     *
     * @internal
     */
    get _type(): string;
}

export interface ClientBuildableMessageComponent {
    /**
     * The message's component builder method
     *
     * @internal
     */
    _build(..._: unknown[]): unknown;
}

export abstract class ClientLimitedMessageComponent<T, N extends number> {
    /**
     * Throws an error if the array length is greater than the specified number.
     *
     * @param p - The parent component name
     * @param c - The component name
     * @param a - The array to check the length of
     * @param n - The maximum length
     * @throws `${p} can't have more than ${n} ${c}`
     */
    constructor(p: string, c: string, a: Array<T>, n: N) {
        if (a.length > n) {
            throw new Error(`${p} can't have more than ${n} ${c}`);
        }
    }
}

/**
 * All sections are structured the same way, so this abstract class is used to reduce code duplication
 *
 * @remarks
 * - All sections must have between 1 and N elements
 * - All sections must have a title if more than 1 section is provided
 *
 * @typeParam T - The type of the components of the section
 * @typeParam N - The maximum number of elements in the section
 */
export abstract class Section<
    T,
    N extends number
> extends ClientLimitedMessageComponent<T, N> {
    /**
     * The title of the section
     */
    readonly title?: string;

    /**
     * Builds a section component
     *
     * @param name - The name of the section's type
     * @param keys_name - The name of the section's keys
     * @param elements - The elements of the section
     * @param max - The maximum number of elements in the section
     * @param title - The title of the section
     * @param title_length - The maximum length of the title
     * @throws If more than N elements are provided
     * @throws If title is over 24 characters if provided
     */
    constructor(
        name: string,
        keys_name: string,
        elements: AtLeastOne<T>,
        max: N,
        title?: string,
        title_length = 24
    ) {
        super(name, keys_name, elements, max);

        if (title) {
            if (title.length > title_length) {
                throw new Error(
                    `${name} title must be ${title_length} characters or less`
                );
            }

            this.title = title;
        }
    }
}

// Somehow, Contacts still manages to be annoying
export abstract class ContactComponent
    implements ClientTypedMessageComponent, ClientBuildableMessageComponent
{
    /**
     * @override
     * @internal
     */
    _build(): unknown {
        return this;
    }

    /**
     * Whether the component can be repeated multiple times in a contact.
     *
     * @internal
     */
    abstract get _many(): boolean;
    /**
     * @override
     * @internal
     */
    abstract get _type(): string;
}

/**
 * A contact multiple component can be repeated multiple times in a contact.
 */
export abstract class ContactMultipleComponent extends ContactComponent {
    /**
     * @override
     * @internal
     */
    get _many(): true {
        return true;
    }

    /**
     * @override
     * @internal
     */
    abstract get _type(): string;
}

/**
 * A contact unique component can only be used once in a contact.
 */
export abstract class ContactUniqueComponent extends ContactComponent {
    /**
     * @override
     * @internal
     */
    get _many(): false {
        return false;
    }

    /**
     * @override
     * @internal
     */
    abstract get _type(): string;
}

/**
 * Polymorphism intensifies. Also helps with the _type typings :)
 */
export interface InteractiveAction extends ClientTypedMessageComponent {
    /**
     * @overload
     * @internal
     */
    get _type():
        | "list"
        | "button"
        | "catalog_message"
        | "product"
        | "product_list"
        | "cta_url"
        | "flow"
        | "location_request_message"
        | "call_permission_request"
        | "request_contact_info";
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface TemplateComponent extends ClientBuildableMessageComponent {}

export class TemplateNamedParameter {
    /**
     * The name of the parameter, optional if using number variables
     */
    readonly parameter_name?: string;

    /**
     * @param parameter_name - The name of the parameter
     * @throws If parameter_name is over 20 characters or contains characters other than lowercase a-z and _
     */
    constructor(parameter_name?: string) {
        if (!parameter_name) return;

        if (!/^[a-z_]{1,20}$/.test(parameter_name))
            throw new Error(
                "parameter_name can't be over 20 characters long and must contain only lowercase a-z and _"
            );

        this.parameter_name = parameter_name;
    }
}

export type ClientMessageNames =
    | "text"
    | "audio"
    | "document"
    | "image"
    | "sticker"
    | "video"
    | "location"
    | "contacts"
    | "interactive"
    | "template"
    | "reaction";

export type ClientTypingIndicators = "text";

// #region Client Message Request

export type ClientMessageRequest = {
    /**
     * The messaging product
     */
    messaging_product: "whatsapp";
    /**
     * The user's phone number (takes precedence over `recipient`)
     */
    to?: string;
    /**
     * The user's BSUID
     */
    recipient?: string;
    /**
     * Either an individual or a group message, defaults to "individual"
     */
    recipient_type?: "individual" | "group";
    /**
     * The message to reply to
     */
    context?: {
        /**
         * The message id to reply to
         */
        message_id: string;
    };
    /**
     * An arbitrary 512B string, useful for tracking.
     *
     * Any app subscribed to the messages webhook field on the WhatsApp Business Account can get this string,
     * as it is included in statuses object within webhook payloads.
     *
     * Cloud API does not process this field, it just returns it as part of sent/delivered/read message webhooks.
     */
    biz_opaque_callback_data?: string;
    /**
     * The recipient's identity key hash, used to detect profile changes by the user.
     * If provided, the API will not deliver if the server hash doesn't match.
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers#identity-change-check
     */
    recipient_identity_key_hash?: string;
} & {
    [Type in ClientMessageNames]?: ClientMessage;
} & (
        | {
              type: "text";
              text: Text;
          }
        | {
              type: "audio";
              audio: Audio;
          }
        | {
              type: "document";
              document: Document;
          }
        | {
              type: "image";
              image: Image;
          }
        | {
              type: "sticker";
              sticker: Sticker;
          }
        | {
              type: "video";
              video: Video;
          }
        | {
              type: "location";
              location: Location;
          }
        | {
              type: "contacts";
              contacts: Contacts;
          }
        | {
              type: "interactive";
              interactive: Interactive;
          }
        | {
              type: "template";
              template: Template;
          }
        | {
              type: "reaction";
              reaction: Reaction;
          }
    );

// #endregion

export type ServerTextMessage = {
    type: "text";
    text: {
        body: string;
    };
};

export type ServerAudioMessage = {
    type: "audio";
    audio: {
        voice: boolean;
        mime_type: string;
        sha256: string;
        id: string;
        url: string;
    };
};

export type ServerDocumentMessage = {
    type: "document";
    document: {
        caption?: string;
        filename: string;
        mime_type: string;
        sha256: string;
        id: string;
        url: string;
    };
};

export type ServerImageMessage = {
    type: "image";
    image: {
        caption?: string;
        mime_type: string;
        sha256: string;
        id: string;
        url: string;
        static_url: string;
    };
};

export type ServerStickerMessage = {
    type: "sticker";
    sticker: {
        animated: boolean;
        mime_type: "image/webp";
        sha256: string;
        id: string;
        url: string;
    };
};

export type ServerVideoMessage = {
    type: "video";
    video: {
        caption?: string;
        mime_type: string;
        sha256: string;
        id: string;
        url: string;
    };
};

export type ServerLocationMessage = {
    type: "location";
    location: {
        latitude: string;
        longitude: string;
        name?: string;
        address?: string;
        url?: string;
    };
};

export type ServerContactsMessage = {
    type: "contacts";
    contacts: [
        {
            vcard?: string | null;
            origin?: "contact_request" | "other";
            addresses?: {
                city?: string;
                country?: string;
                country_code?: string;
                state?: string;
                street?: string;
                type?: string;
                zip?: string;
            }[];
            birthday?: string;
            emails?: {
                email?: string;
                type?: string;
            }[];
            name: {
                formatted_name: string;
                first_name?: string;
                last_name?: string;
                middle_name?: string;
                suffix?: string;
                prefix?: string;
            };
            org?: {
                company?: string;
                department?: string;
                title?: string;
            };
            phones?: {
                phone?: string;
                wa_id?: string;
                type?: string;
            }[];
            urls?: {
                url?: string;
                type?: string;
            }[];
        }
    ];
};

export type ServerInteractiveButtonMessage = {
    type: "button_reply";
    button_reply: {
        id: string;
        title: string;
    };
};

export type ServerInteractiveListMessage = {
    type: "list_reply";
    list_reply: {
        id: string;
        title: string;
        description?: string;
    };
};

export type ServerInteractiveNFMMessage = {
    type: "nfm_reply";
    nfm_reply:
        | {
              name: "address_message";
              body?: string;
              response_json: string;
          }
        | {
              name: "flow";
              body: "Sent";
              response_json: string;
          }
        | {
              name?: string;
              body?: string;
              response_json: string;
          };
};

export type ServerInteractiveCallPermissionMessage = {
    type: "call_permission_reply";
    call_permission_reply: {
        response: "accept" | "reject";
        is_permanent: false;
        expiration_timestamp: number;
        response_source: "user_action" | "automatic";
    };
};

export type ServerInteractiveMessage = {
    type: "interactive";
    interactive:
        | ServerInteractiveButtonMessage
        | ServerInteractiveListMessage
        | ServerInteractiveNFMMessage
        | ServerInteractiveCallPermissionMessage;
};

export type ServerButtonMessage = {
    type: "button";
    button: {
        text: string;
        payload: string;
    };
};

export type ServerReactionMessage = {
    type: "reaction";
    reaction: {
        emoji?: string;
        message_id: string;
    };
};

export type ServerOrderMessage = {
    type: "order";
    order: {
        catalog_id: string;
        product_items: {
            product_retailer_id: string;
            quantity: number;
            item_price: number;
            currency: string;
        }[];
        text?: string;
    };
};

export type ServerSystemMessage = {
    type: "system";
    system: {
        body: string;
        identity?: string;
        /**
         * @deprecated Since v12.0 it is undefined, use `wa_id` instead.
         *
         * I'm actually stunned this exists, since I started the library with v13 or 14.
         */
        new_wa_id?: number | string;
        /**
         * Will be omitted if the user has enabled the username feature
         * Will be set to the user’s phone number if the user has not enabled the usernames feature
         */
        wa_id?: string;
        /**
         * Will be set to the user’s new BSUID
         */
        user_id: string;
        /**
         * Will be set to the BSUID the user had before the change
         */
        previous_user_id: string;
        /**
         * Will be set to the user’s new parent BSUID, if you have enabled parent BSUIDs
         *
         * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#parent-business-scoped-user-ids
         */
        parent_user_id?: string;
        /**
         * Will be set to the parent BSUID the user had before the change, if you have enabled parent BSUIDs
         */
        previous_parent_user_id?: string;
        type:
            | "customer_changed_number"
            | "customer_identity_changed"
            | "user_changed_user_id"
            | "user_changed_number"
            | string /** @deprecated Backwards compatibility */;
        customer?: string;
    };
};

export type ServerRequestWelcomeMessage = {
    type: "request_welcome";
};

/**
 * @deprecated This type... never actually existed?
 * I'm having such a mandela effect...
 *
 * @see {@link ServerUnsupportedMessage}
 */
export type ServerUnknownMessage = {
    type: "unknown";
    errors: [
        {
            code: number;
            details: "Message type is not currently supported";
            title: "Unsupported message type";
        }
    ];
};

export type ServerUnsupportedMessage = {
    type: "unsupported";
    unsupported: {
        type: string;
    };
    errors: [
        {
            code: 131051;
            title: "Message type unknown";
            message: "Message type unknown";
            error_data: {
                details: "Message type is currently not supported.";
            };
        }
    ];
};

export type ServerMessageTypes =
    | ServerTextMessage
    | ServerAudioMessage
    | ServerDocumentMessage
    | ServerImageMessage
    | ServerStickerMessage
    | ServerVideoMessage
    | ServerLocationMessage
    | ServerContactsMessage
    | ServerInteractiveMessage
    | ServerButtonMessage
    | ServerReactionMessage
    | ServerOrderMessage
    | ServerSystemMessage
    | ServerRequestWelcomeMessage
    | ServerUnknownMessage
    | ServerUnsupportedMessage;

export type ServerStatusPayload = {
    /**
     * The message's ids
     */
    id: string;
    /**
     * The message's status
     */
    status: ServerStatus;
    /**
     * The message's timestamp
     */
    timestamp: string;
    /**
     * Will be set to the user’s phone number, if you sent the message to the user’s phone number.
     * Will be set to the group ID, if you sent the message to a group.
     * Will be omitted if you sent the message to the user’s BSUID or parent BSUID.
     */
    recipient_id?: string;
    /**
     * If the recipient is a user or a group, defaults to "individual"
     */
    recipient_type?: "individual" | "group";
    /**
     * Will always be set to the user’s BSUID, regardless of whether the message was sent to the user’s phone number or BSUID.
     * For failed status messages, will be omitted if the message was sent to the user’s phone number.
     */
    recipient_user_id?: string;
    /**
     * Will be set to the user’s parent BSUID if you have enabled parent BSUIDs
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#parent-business-scoped-user-ids
     */
    recipient_parent_user_id?: string;
    /**
     * WhatsApp user phone number. Only included if message sent to a group.
     */
    recipient_participant_id?: string;
    /**
     * Only included if identity change check enabled
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers
     */
    recipient_identity_key_hash?: string;
    /**
     * Undocumented on the docs, but exists on the payloads
     */
    recipient_logical_id?: string;
    /**
     * Only included if message sent with biz_opaque_callback_data
     */
    biz_opaque_callback_data?: string;
    /**
     * Internal undocumented property
     */
    internal_1p_only_data?: {
        webhook_extra_data: string;
    };
} & (
    | {
          recipient_type?: "individual";
          recipient_id?: string;
          recipient_participant_id?: undefined;
      }
    | {
          recipient_type: "group";
          recipient_id: string;
          recipient_participant_id: string;
      }
) &
    (
        | {
              conversation?: ServerConversation;
              pricing?: ServerPricing;
              errors?: undefined;
          }
        | {
              conversation: undefined;
              pricing: undefined;
              errors: [ServerError];
          }
    );

export type ServerMessage = {
    /**
     * Will be omitted if the user has enabled the username feature
     * Will be set to the user’s phone number if the user has not enabled the usernames feature
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#phone-numbers
     */
    from?: string;
    /**
     * Set to the user’s BSUID
     */
    from_user_id: string;
    /**
     * Set to the user’s parent BSUID, if you have enabled parent BSUIDs
     */
    from_parent_user_id?: string;
    /**
     * Undocumented property
     */
    from_logical_id?: string;
    /**
     * The message id
     */
    id: string;
    /**
     * The group id, if coming from a group
     */
    group_id?: string;
    timestamp: string;
    context?: {
        forwarded?: boolean;
        frequently_forwarded?: boolean;
        from?: string;
        id?: string;
        referred_product?: {
            catalog_id: string;
            product_retailer_id: string;
        };
    };
    /**
     * This property used to exist, but now disappeared from the docs.
     */
    identity?: {
        acknowledged: boolean;
        created_timestamp: string;
        hash: string;
    };
    /**
     * Never saw this property on the wild, but it's documented
     */
    errors?: [ServerError];
    referral?: {
        source_url: string;
        source_id: string;
        source_type: "ad" | "post";
        headline: string;
        body: string;
        ctwa_clid?: string;
        welcome_message: {
            text: string;
        };
        media_type: "image" | "video";
    } & (
        | {
              media_type: "image";
              image_url: string;
          }
        | {
              media_type: "video";
              video_url: string;
              thumbnail_url: string;
          }
    );
} & ServerMessageTypes;

export type ServerCall = {
    id: `wacid.${string}`;
    from: string;
    to: string;
    timestamp: `${number}`;
    direction: "USER_INITIATED" | "BUSINESS_INITIATED";
};

export type ServerCallConnect = ServerCall & {
    event: "connect";
    session: {
        sdp_type: "offer";
        sdp: string;
    };
};

export type ServerCallTerminate = ServerCall & {
    event: "terminate";
    status: "COMPLETED" | "FAILED";
    biz_opaque_callback_data: string;
    start_time?: `${number}`;
    end_time?: `${number}`;
    duration?: number;
};

export type ServerContacts = {
    profile?: {
        /**
         * Value will be set to the WhatsApp user’s display name
         */
        name?: string;
        /**
         * Will be set to the WhatsApp user’s username if the user has enabled the usernames feature,
         * will be omitted entirely for sent status messages webhooks, or if the user has not enabled the usernames feature
         */
        username?: string;
    };
    /**
     * User phone number, will be omitted if the user has enabled the usernames feature,
     * will be set to the user’s phone number if you sent the message to the user’s phone number
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#phone-numbers
     */
    wa_id?: string;
    /**
     * Will be set to the WhatsApp user’s BSUID
     *
     * @remarks I think there's one super edge case scenario where user_id isn't present at all:
     * - A) A message is sent using only phone number or parent BSUID,
     *   so following statuses won't include `recipient_user_id` in `statuses`
     * - B) A failed status event is received for that specific message,
     *   which will not include a `contacts` entry due to failed event's nature
     * - Given A) and B), there's no way to know the user_id in the failed status
     *
     * Other status events should work fine,
     * as they will always include `contacts`.
     *
     * Internally, the library will always populate the
     * `recipient`s with as much data as possible,
     * prioritizing the parent BSUIDs over user_id.
     * This (SHOULD) ensure at least one BSUID will be
     * available on every status event.
     *
     * If you need a consistent user key across all events,
     * consider using `(parent_user_id ?? user_id)`.
     *
     * This is a guesstimate, can't tell for sure until BSUIDs are operational.
     *
     * Such a weird restriction to not include the `contacts` data on failed events...
     */
    user_id: string;
    /**
     * Two letter country code associated to the user's phone number
     */
    country_code?: string;
    /**
     * Will be set to the user’s parent BSUID if you have enabled parent BSUIDs
     *
     * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#parent-business-scoped-user-ids
     */
    parent_user_id?: string;
    identity_key_hash?: string;
};

export type ServerInitiation =
    | "authentication"
    | "marketing"
    | "utility"
    | "service"
    | "referral_conversion";

export type ServerStatus = "sent" | "delivered" | "read" | "played" | "failed";

export type ServerPricing = {
    pricing_model: "PMP";
    /**
     * @deprecated Since v16 with the release of the new pricing model
     */
    billable?: boolean;
    type: "regular" | "free_customer_service" | "free_entry_point";
    category:
        ServerInitiation | "authentication_international" | "marketing_lite";
};

export type ServerConversation = {
    id: string;
    expiration_timestamp?: string;
    origin: {
        type: ServerInitiation;
    };
};

export type ServerError = {
    code: number;
    title: string;
    message: string;
    error_data: {
        details: string;
    };
    href?: string;
};

export type GetParams = {
    "hub.mode": "subscribe";
    "hub.verify_token": string;
    "hub.challenge": string;
};

export type WhatsAppPhonePostValue = {
    messaging_product: "whatsapp";
    metadata: {
        display_phone_number: string;
        phone_number_id: string;
    };
};

export type PostDataMessageField = {
    field: "messages";
    value: WhatsAppPhonePostValue & {
        contacts?: [ServerContacts];
    } & ({ messages: [ServerMessage] } | { statuses: [ServerStatusPayload] });
};

export type PostDataCallField = {
    field: "calls";
    value: WhatsAppPhonePostValue &
        (
            | {
                  contacts: [ServerContacts];
                  calls: [ServerCallConnect | ServerCallTerminate];
              }
            | {
                  statuses: [
                      {
                          id: `wacid.${string}`;
                          status: "RINGING" | "ACCEPTED" | "REJECTED";
                          timestamp: `${number}`;
                          recipient_id: string;
                          biz_opaque_callback_data?: string;
                          type: "call";
                      }
                  ];
              }
        );
};

export type PostData = {
    object: "whatsapp_business_account";
    entry: {
        id: string;
        // Or unknown, but I really like it when IntelliSense works :)
        changes: (PostDataMessageField | PostDataCallField)[];
    }[];
};

/**
 * @see https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
 */
export type ServerErrorResponse = {
    error: {
        message: string;
        type: string;
        code: number;
        error_data: {
            messaging_product: "whatsapp";
            details: string;
        };
        error_subcode: number;
        fbtrace_id: string;
    };
};

export type NoServerError = {
    error?: never;
};

export type ServerSuccessResponse = {
    success: true;
} & NoServerError;

export type ServerSentMessageResponse = {
    messaging_product: "whatsapp";
    contacts: [
        {
            /**
             * Will return the user’s phone number, if the message was sent to the user’s phone number
             * Will return the user’s BSUID or parent BSUID, if it was sent to their BSUID or parent BSUID
             * Will return the group ID, it sent to a group
             */
            input: string;
            /**
             * Will return the user’s phone number, if the message was sent to the user’s phone number
             */
            wa_id?: string;
            /**
             * Will return the user’s BSUID or parent BSUID, if the message was sent to user’s BSUID or parent BSUID
             * Will be omitted if the message was sent to the user’s phone number
             */
            user_id?: string;
        }
    ];
    messages: [
        {
            id: string;
            message_status?: "accepted" | "held_for_quality_assessment";
        }
    ];
};

export type ServerMessageResponse =
    (ServerSentMessageResponse & NoServerError) | ServerErrorResponse;

export type ServerMarkAsReadResponse =
    ServerSuccessResponse | ServerErrorResponse;

export type ServerInitiateCallResponse =
    | {
          messaging_product: "whatsapp";
          calls: [{ id: `wacid.${string}` }];
      }
    | ServerErrorResponse;

export type ServerPreacceptCallResponse =
    | (ServerSuccessResponse & { messaging_product: "whatsapp" })
    | ServerErrorResponse;

export type ServerRejectCallResponse =
    | (ServerSuccessResponse & { messaging_product: "whatsapp" })
    | ServerErrorResponse;

export type ServerAcceptCallResponse =
    | (ServerSuccessResponse & { messaging_product: "whatsapp" })
    | ServerErrorResponse;

export type ServerTerminateCallResponse =
    | (ServerSuccessResponse & { messaging_product: "whatsapp" })
    | ServerErrorResponse;

export type ServerQR = {
    code: string;
    prefilled_message: string;
    deep_link_url: string;
    qr_image_url?: string;
};

export type ServerCreateQRResponse =
    (ServerQR & NoServerError) | ServerErrorResponse;

export type ServerRetrieveQRResponse =
    ({ data: ServerQR[] } & NoServerError) | ServerErrorResponse;

export type ServerUpdateQRResponse =
    (ServerQR & NoServerError) | ServerErrorResponse;

export type ServerDeleteQRResponse =
    ServerSuccessResponse | ServerErrorResponse;

export type ServerMedia = {
    id: string;
};

export type ServerMediaUploadResponse =
    (ServerMedia & NoServerError) | ServerErrorResponse;

export type ValidMimeTypes =
    | "audio/aac"
    | "audio/mp4"
    | "audio/mpeg"
    | "audio/amr"
    | "audio/ogg"
    | "text/plain"
    | "application/pdf"
    | "application/vnd.ms-powerpoint"
    | "application/msword"
    | "application/vnd.ms-excel"
    | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    | "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    | "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    | "image/jpeg"
    | "image/png"
    | "video/mp4"
    | "video/3gp"
    | "image/webp";

export type ServerMediaRetrieveResponse =
    | ({
          messaging_product: "whatsapp";
          url: string;
          mime_type: ValidMimeTypes;
          sha256: string;
          file_size: string;
      } & ServerMedia &
          NoServerError)
    | ServerErrorResponse;

export type ServerMediaDeleteResponse =
    ServerSuccessResponse | ServerErrorResponse;

export type ServerBlockedError = Pick<
    ServerErrorResponse["error"],
    "message" | "type" | "code"
> & {
    error_data: {
        details: string;
    };
};

export type ServerBlockedUser = {
    /**
     * Will be set to the user’s BSUID or parent BSUID if you used the user’s BSUID or parent BSUID to block or unblock the user.
     * Will be set to the user’s phone number if you used the user’s phone number to block or unblock the user.
     */
    input: string;
    /**
     * Will be omitted if you used the user’s BSUID or parent BSUID to block or unblock the user.
     * Will be set to the user’s phone number if you used their phone number to block or unblock the user.
     */
    wa_id?: string;
    /**
     * Will be set to the user’s BSUID or parent BSUID if you used the user’s BSUID or parent BSUID to block or unlock the user.
     * Will be omitted if you used the user’s phone number to block or unblock the user.
     */
    user_id?: string;
};

export type ServerBlockFailedUser = {
    input: string;
    errors: Omit<ServerBlockedError, "type">[];
};

export type ServerBlockResponse =
    | {
          messaging_product: "whatsapp";
          block_users: {
              added_users: ServerBlockedUser[];
              failed_users?: ServerBlockFailedUser[];
          };
          errors?: ServerBlockedError;
      }
    | ServerErrorResponse;

export type ServerUnblockResponse =
    | {
          messaging_product: "whatsapp";
          block_users: {
              removed_users: ServerBlockedUser[];
              // Not sure if this actually exists...
              failed_users?: ServerBlockFailedUser[];
          };
          errors?: ServerBlockedError;
      }
    | ServerErrorResponse;

export type ClientGroupJoinApprovalMode = "approval_required" | "auto_approve";

export type ServerGroupField =
    | "join_approval_mode"
    | "subject"
    | "description"
    | "suspended"
    | "creation_timestamp"
    | "participants"
    | "total_participant_count";

export type ServerPaging = {
    cursors: {
        before: string;
        after: string;
    };
    previous?: string;
    next?: string;
};

export type ServerGroupSuccessResponse =
    ({ messaging_product: "whatsapp" } & NoServerError) | ServerErrorResponse;

/**
 * Meta doesn't document this response, the group's data arrives
 * on the group_lifecycle_update webhook
 */
export type ServerCreateGroupResponse = ServerGroupSuccessResponse;

export type ServerRetrieveGroupsResponse =
    | ({
          data: {
              groups: {
                  id: string;
                  subject: string;
                  created_at: string;
              }[];
          };
          paging: ServerPaging;
      } & NoServerError)
    | ServerErrorResponse;

/**
 * @see https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids#groups-api
 */
export type ServerGroupUserIdentity = {
    /**
     * Omitted if the user has the usernames feature enabled and their phone
     * number can't be included; otherwise set to the user's phone number
     */
    wa_id?: string;
    /**
     * The user's BSUID
     */
    user_id: string;
    /**
     * The user's parent BSUID, only if you enabled parent BSUIDs
     */
    parent_user_id?: string;
    /**
     * Only if the user has the usernames feature enabled
     */
    username?: string;
};

export type ServerGroup = {
    id: string;
    join_approval_mode?: ClientGroupJoinApprovalMode;
    subject?: string;
    description?: string;
    suspended?: boolean;
    /**
     * UNIX timestamp in seconds
     */
    creation_timestamp?: number;
    participants?: ServerGroupUserIdentity[];
    /**
     * Doesn't include the business
     */
    total_participant_count?: number;
};

export type ServerRetrieveGroupResponse =
    | ({ messaging_product: "whatsapp" } & ServerGroup & NoServerError)
    | ServerErrorResponse;

export type ServerUpdateGroupResponse = ServerGroupSuccessResponse;

export type ServerDeleteGroupResponse = ServerGroupSuccessResponse;

export type ServerGroupInviteLinkResponse =
    | ({
          messaging_product: "whatsapp";
          invite_link: `https://chat.whatsapp.com/${string}`;
      } & NoServerError)
    | ServerErrorResponse;

export type ServerRemoveGroupParticipantsResponse = ServerGroupSuccessResponse;

export type ServerGroupJoinRequest = {
    join_request_id: string;
    creation_timestamp: string;
} & ServerGroupUserIdentity;

export type ServerRetrieveGroupJoinRequestsResponse =
    | ({
          data: ServerGroupJoinRequest[];
          paging: ServerPaging;
      } & NoServerError)
    | ServerErrorResponse;

export type ServerGroupFailedJoinRequest = {
    join_request_id: string;
    errors: ServerError[];
};

export type ServerApproveGroupJoinRequestsResponse =
    | ({
          messaging_product: "whatsapp";
          approved_join_requests: string[];
          failed_join_requests?: ServerGroupFailedJoinRequest[];
          errors?: ServerError[];
      } & NoServerError)
    | ServerErrorResponse;

export type ServerRejectGroupJoinRequestsResponse =
    | ({
          messaging_product: "whatsapp";
          rejected_join_requests: string[];
          failed_join_requests?: ServerGroupFailedJoinRequest[];
          errors?: ServerError[];
      } & NoServerError)
    | ServerErrorResponse;
