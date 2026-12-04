/** @module WhatsAppAPI */
import { ClientMessage, type WhatsAppAPIConstructorArguments, type PostData, type GetParams, type ClientIndividualRecipientIdentifier, type ClientRecipientIdentifier, type ClientTypingIndicators, type ServerMessageResponse, type ServerMarkAsReadResponse, type ServerCreateQRResponse, type ServerRetrieveQRResponse, type ServerUpdateQRResponse, type ServerDeleteQRResponse, type ServerMediaRetrieveResponse, type ServerMediaUploadResponse, type ServerMediaDeleteResponse, type ServerBlockResponse, type ServerUnblockResponse, type ServerPreacceptCallResponse, type ServerAcceptCallResponse, type ServerTerminateCallResponse, type ServerRejectCallResponse, type ServerInitiateCallResponse, type ClientGroupJoinApprovalMode, type ServerGroupField, type ServerRetrieveGroupsResponse, type ServerRetrieveGroupResponse, type ServerGroupInviteLinkResponse, type ServerRetrieveGroupJoinRequestsResponse, type ServerApproveGroupJoinRequestsResponse, type ServerRejectGroupJoinRequestsResponse } from "./types.js";
import type { OnCallConnect, OnCallStatus, OnCallTerminate, OnMessage, OnSent, OnStatus } from "./emitters.d.ts";
import type { AtLeastOne } from "./utils.d.ts";
import type * as Cloud from "./apis/index.d.ts";
/**
 * The main API Class
 *
 * @template EmittersReturnType - The return type of the emitters
 * ({@link OnMessage}, {@link OnStatus})
 */
export declare class WhatsAppAPI<EmittersReturnType = void> implements Cloud.Message.API, Cloud.Call.API, Cloud.QR.API, Cloud.Media.API, Cloud.Block.API, Cloud.Groups.API, Cloud.Webhook.API<EmittersReturnType> {
    /**
     * The API token
     */
    private token;
    /**
     * The app secret
     */
    private appSecret?;
    /**
     * The HMAC key derived from the app secret
     *
     * @remarks This is lazily initialized by {@link verifyRequestSignature}
     */
    private key?;
    /**
     * The webhook verify token
     */
    private webhookVerifyToken?;
    /**
     * The API version to use
     */
    private v;
    /**
     * The fetch function for the requests
     */
    private fetch;
    /**
     * The CryptoSubtle library for checking the signatures
     */
    private subtle?;
    /**
     * If false, the API will be used in a less secure way, removing the need for appSecret. Defaults to true.
     */
    private secure;
    /**
     * The callbacks for the events (message, sent, status, call)
     *
     * @example
     * ```ts
     * const Whatsapp = new WhatsAppAPI({
     *     token: "my-token",
     *     appSecret: "my-app-secret"
     * });
     *
     * // Set the callback
     * Whatsapp.on.message = ({ from, phoneID }) => console.log(`Message from ${from} to bot ${phoneID}`);
     *
     * // If you need to disable the callback:
     * // Whatsapp.on.message = undefined;
     * ```
     */
    on: {
        message?: OnMessage<EmittersReturnType>;
        sent?: OnSent;
        status?: OnStatus<EmittersReturnType>;
        call: {
            connect?: OnCallConnect<EmittersReturnType>;
            terminate?: OnCallTerminate<EmittersReturnType>;
            status?: OnCallStatus<EmittersReturnType>;
        };
    };
    /**
     * Main entry point for the API.
     *
     * It's highly recommended reading the named parameters docs at
     * {@link types.TheBasicConstructorArguments},
     * at least for `token`, `appSecret` and `webhookVerifyToken` properties,
     * which are the most common in normal usage.
     *
     * The other parameters are used for fine tunning the framework,
     * such as `ponyfill`, which allows the code to execute on platforms
     * that are missing standard APIs such as fetch and crypto.
     *
     * @example
     * ```ts
     * import { WhatsAppAPI } from "whatsapp-api-js";
     *
     * const Whatsapp = new WhatsAppAPI({
     *    token: "YOUR_TOKEN",
     *    appSecret: "YOUR_APP_SECRET"
     * });
     * ```
     *
     * @template EmittersReturnType - The return type of the emitters
     * ({@link OnMessage}, {@link OnStatus})
     *
     * @throws If fetch is not defined in the enviroment and the provided ponyfill isn't a function
     * @throws If secure is true, crypto.subtle is not defined in the enviroment and the provided ponyfill isn't an object
     */
    constructor({ token, appSecret, webhookVerifyToken, v, secure, ponyfill }: WhatsAppAPIConstructorArguments);
    /**
     * @deprecated Prefer using the new sendMessage signature, where `to` is replaced with
     * a named parameter for multiple recipient types support.
     */
    sendMessage(phoneID: string, to: string, message: ClientMessage, context?: string, biz_opaque_callback_data?: string): Promise<ServerMessageResponse>;
    sendMessage(phoneID: string, recipient: ClientRecipientIdentifier, message: ClientMessage, context?: string, biz_opaque_callback_data?: string): Promise<ServerMessageResponse>;
    /**
     * @deprecated Prefer using the new broadcastMessage signature, where `to` is replaced with
     * a named parameter for multiple recipient types support.
     */
    broadcastMessage(phoneID: string, to: string[], message: ClientMessage, batch_size: number, delay: number): Array<ReturnType<WhatsAppAPI["sendMessage"]>>;
    /**
     * @deprecated Prefer using the new broadcastMessage signature, where `to` is replaced with
     * a named parameter for multiple recipient types support.
     */
    broadcastMessage<T>(phoneID: string, to: T[], message_builder: (data: T) => [string, ClientMessage], batch_size: number, delay: number): Array<ReturnType<WhatsAppAPI["sendMessage"]>>;
    broadcastMessage(phoneID: string, recipients: ClientRecipientIdentifier[], message: ClientMessage, batch_size: number, delay: number): Array<ReturnType<WhatsAppAPI["sendMessage"]>>;
    broadcastMessage<T>(phoneID: string, recipients: T[], message_builder: (data: T) => [ClientRecipientIdentifier, ClientMessage], batch_size: number, delay: number): Array<ReturnType<WhatsAppAPI["sendMessage"]>>;
    markAsRead(phoneID: string, messageId: string, indicator?: ClientTypingIndicators): Promise<ServerMarkAsReadResponse>;
    /**
     * @deprecated Prefer using the new signature that recieves a recipient identifier
     */
    initiateCall(phoneID: string, to: string, sdp: string, biz_opaque_callback_data?: string): Promise<ServerInitiateCallResponse>;
    initiateCall(phoneID: string, callee: ClientIndividualRecipientIdentifier, sdp: string, biz_opaque_callback_data?: string): Promise<ServerInitiateCallResponse>;
    preacceptCall(phoneID: string, callID: `wacid.${string}`, sdp: string): Promise<ServerPreacceptCallResponse>;
    rejectCall(phoneID: string, callID: `wacid.${string}`): Promise<ServerRejectCallResponse>;
    acceptCall(phoneID: string, callID: `wacid.${string}`, sdp: string, biz_opaque_callback_data?: string): Promise<ServerAcceptCallResponse>;
    terminateCall(phoneID: string, callID: `wacid.${string}`): Promise<ServerTerminateCallResponse>;
    createQR(phoneID: string, message: string, format?: "png" | "svg"): Promise<ServerCreateQRResponse>;
    retrieveQR(phoneID: string, id?: string): Promise<ServerRetrieveQRResponse>;
    updateQR(phoneID: string, id: string, message: string): Promise<ServerUpdateQRResponse>;
    deleteQR(phoneID: string, id: string): Promise<ServerDeleteQRResponse>;
    retrieveMedia(id: string, phoneID?: string): Promise<ServerMediaRetrieveResponse>;
    uploadMedia(phoneID: string, form: unknown, check?: boolean): Promise<ServerMediaUploadResponse>;
    fetchMedia(url: string): Promise<Response>;
    deleteMedia(id: string, phoneID?: string): Promise<ServerMediaDeleteResponse>;
    /**
     * @deprecated Prefer using the new signature with recipient identifier
     */
    blockUser(phoneID: string, ...users: string[]): Promise<ServerBlockResponse>;
    blockUser(phoneID: string, ...users: ClientIndividualRecipientIdentifier[]): Promise<ServerBlockResponse>;
    /**
     * @deprecated Prefer using the new signature with recipient identifier
     */
    unblockUser(phoneID: string, ...users: string[]): Promise<ServerUnblockResponse>;
    unblockUser(phoneID: string, ...users: ClientIndividualRecipientIdentifier[]): Promise<ServerUnblockResponse>;
    createGroup(phoneID: string, subject: string, description?: string, joinApprovalMode?: ClientGroupJoinApprovalMode): Promise<import("./types.js").ServerGroupSuccessResponse>;
    retrieveGroups(phoneID: string, limit?: number, after?: string, before?: string): Promise<ServerRetrieveGroupsResponse>;
    retrieveGroup(groupID: string, fields?: ServerGroupField[]): Promise<ServerRetrieveGroupResponse>;
    updateGroup(groupID: string, settings: {
        subject?: string;
        description?: string;
    }): Promise<import("./types.js").ServerGroupSuccessResponse>;
    updateGroupPicture(groupID: string, form: unknown, check?: boolean): Promise<import("./types.js").ServerGroupSuccessResponse>;
    deleteGroup(groupID: string): Promise<import("./types.js").ServerGroupSuccessResponse>;
    retrieveGroupInviteLink(groupID: string): Promise<ServerGroupInviteLinkResponse>;
    resetGroupInviteLink(groupID: string): Promise<ServerGroupInviteLinkResponse>;
    removeGroupParticipants(groupID: string, ...users: AtLeastOne<ClientIndividualRecipientIdentifier>): Promise<import("./types.js").ServerGroupSuccessResponse>;
    retrieveGroupJoinRequests(groupID: string): Promise<ServerRetrieveGroupJoinRequestsResponse>;
    approveGroupJoinRequests(groupID: string, ...requests: AtLeastOne<string>): Promise<ServerApproveGroupJoinRequestsResponse>;
    rejectGroupJoinRequests(groupID: string, ...requests: AtLeastOne<string>): Promise<ServerRejectGroupJoinRequestsResponse>;
    post(data: PostData, raw_body: string, signature: string): Promise<EmittersReturnType | undefined>;
    post(data: PostData): Promise<EmittersReturnType | undefined>;
    get(params: GetParams): string;
    /**
     * Make an authenticated request to any url.
     * When using this method, be sure to pass a trusted url, since the request will be authenticated with the token.
     *
     * It's strongly recommended NOT using this method as you might risk exposing your API key accidentally,
     * but it's here in case you need a specific API operation which is not implemented by the library.
     *
     * @param url - The url to fetch
     * @param options - The fetch options (headers.Authorization is already included)
     * @returns The fetch response
     */
    $$apiFetch$$(url: string | URL | Request, options?: RequestInit): Promise<Response>;
    /**
     * Verify the signature of a request
     *
     * @param raw_body - The raw body of the request
     * @param signature - The signature to validate
     * @returns If the signature is valid
     * @throws Class {@link WhatsAppAPIMissingAppSecretError} if the appSecret isn't defined
     * @throws Class {@link WhatsAppAPIMissingCryptoSubtleError} if crypto.subtle or ponyfill isn't available
     */
    verifyRequestSignature(raw_body: string, signature: string): Promise<boolean>;
    /**
     * Get the body of a fetch response
     *
     * @internal
     * @param promise - The fetch response
     * @returns The json body parsed
     */
    private getBody;
    /**
     * Offload a function to the next tick of the event loop
     *
     * @param f - The function to offload from the main thread
     */
    static offload(f: () => unknown): void;
    /**
     * Retrieves the file from an unknown form
     *
     * @param form - The unknown form
     * @returns The blob in key "file"
     * @throws If the unknown isn't an object or doesn't have a get method
     */
    private static getFormFile;
    /**
     * Check if the file matches API requirements
     *
     * @param file - The blob file
     * @throws If the blob doesn't have a mime type defined
     * @throws If the blob type isn't valid
     * @throws If the blob size is greater than the limit for the given type
     */
    private static apiFileCheck;
    /**
     * @deprecated Will be removed in v7, when recipient no longer supports strings
     */
    private static toRecipient;
    private static isIndividualRecipient;
    private static isPostDataMessage;
    private static isPostDataCall;
    private static isPostDataType;
}
//# sourceMappingURL=index.d.ts.map