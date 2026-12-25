/**
 * Minimal structural view of the DSH Client services this plugin uses.
 *
 * This is the deliberate adapter layer: the plugin depends on public Client
 * extension points, and this file is the only place that spells their shapes.
 * The shapes were verified against DSH 0.4.0-alpha.1: session references are
 * source-labelled, resources are typed by a declared protocol and stream the
 * protocol's value through `RemoteResult` frames, slot copy is typed by a declared
 * locale namespace, and Chat publishes its fork boundaries through the public
 * Conversation timeline. The declaration merges at the bottom register the
 * plugin-owned identities through the public `/client` entries.
 */
import type { ComponentType } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { SessionReferenceSource, SessionRetainFacet } from '@deepseek-ai/dsh-api-session-controller/client'
import type { DraftInitializationOptions, DraftInitializationResult } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {
  ResourceProtocol,
  ResourceProtocolMap as DshResourceProtocolMap,
} from '@deepseek-ai/dsh-client-resources/client'
import type { LocaleKey } from './locales.ts'
import type { Translate } from './draft.ts'

/** The session face operations the plugin needs on a retained generation. */
export interface SessionFace {
  rename(title: string): Promise<unknown>
}

/** One retained Session generation. */
export interface SessionBinding {
  readonly sessionId: string
  readonly session: SessionFace
}

/** One owned Session reference acquired through `sessions.retain`. */
export interface SessionReference {
  readonly ready: Promise<SessionBinding>
  release(): void
}

/** One row of the Session catalog. */
export interface SessionSummary {
  readonly displayTitle?: string
}

/** Options accepted when retaining one session generation (DSH 0.4.0 shape). */
export interface SessionRetainOptions {
  readonly source: SessionReferenceSource
  readonly connection?: boolean
  readonly facets?: Readonly<Partial<Record<SessionRetainFacet, true>>>
  readonly signal?: AbortSignal
}

/** Session catalog and fork/retain operations used by the plugin. */
export interface SessionsService {
  readonly list: {
    getSnapshot(): { readonly byId: Readonly<Record<string, SessionSummary | undefined>> }
  }
  binding(sessionId: string): SessionBinding | undefined
  fork(options: {
    readonly sessionId: string
    readonly atSeq?: number
    readonly increaseTitle?: boolean
  }): Promise<string>
  retain(target: string, options: SessionRetainOptions): SessionReference
  scope(sessionId: string): Context | undefined
}

/** One right-sidebar tab record, as the close handler receives it (DSH 0.4.0 `TabRecord`). */
export interface TabRecord {
  readonly id: string
  readonly kind: string
  readonly contentId: string
  readonly title: string
}

/** Per-kind close hook; runs before the tab is removed. */
export type SidebarRightCloseHandler = (sessionId: string, tab: TabRecord) => void

/** The on-screen Session, resource opening, and tab-close cleanup. */
export interface SidebarRightService {
  readonly mounted: { getSnapshot(): string | undefined }
  openResource(address: string, options?: { readonly preferNewPane?: boolean }): void
  registerCloseHandler(kind: string, handler: SidebarRightCloseHandler): () => void
}

/** Static declaration of one right-sidebar tab type. */
export interface TabTypeDefinition {
  readonly id: string
  readonly kind: string
  readonly patterns: readonly string[]
  readonly priority?: 'extension' | 'builtin' | 'fallback'
  readonly canOpen: (address: string) => boolean
  readonly title: (address: string) => string
}

/** Right-sidebar tab-type registry. */
export interface SidebarRightTabsService {
  register(definition: TabTypeDefinition): () => void
}

/** Value streamed for one side-ask tab resource. */
export interface AskAsideResource {
  readonly reference: SessionReference
}

/** One frame produced by a resource provider (the DSH `RemoteResult` union). */
export type ResourceFrame<Value = AskAsideResource> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly error: unknown }

/** One resource protocol provider, generic over the protocol it serves (DSH 0.4.0 shape). */
export interface ResourceProvider<P extends ResourceProtocol = ResourceProtocol> {
  readonly protocol: P
  open(
    address: string,
    context: { readonly signal: AbortSignal },
  ): AsyncIterable<ResourceFrame<DshResourceProtocolMap[P]>>
}

/** Client resource registry. */
export interface ResourcesService {
  register<P extends ResourceProtocol>(provider: ResourceProvider<P>): () => void
}

/** Options accepted by the slot registry. */
export interface SlotRegistration {
  readonly name: string
  readonly key?: string
  readonly id?: string
  readonly order?: number
  readonly locale?: string
  readonly children?: Readonly<Record<string, { readonly kind: string; readonly scope: string }>>
  readonly inject?: () => Record<string, unknown>
}

/** Slot registry face used by the plugin. */
export interface SlotsService {
  inject(name: string, callback: () => (() => void) | void): () => void
  register<P extends object>(options: SlotRegistration, component: ComponentType<P>): () => void
}

/** Per-session composer facade. */
export interface SessionInputFacade {
  focus(): void
}

/** Conversation service's input registry. */
export interface ConversationInputResolver {
  for(scope: Context): SessionInputFacade
  requestDraftInitialization(
    binding: SessionBinding,
    options: DraftInitializationOptions,
  ): DraftInitializationResult
}

/** Scope-addressed conversation service. */
export interface ConversationService {
  readonly input: ConversationInputResolver
}

/**
 * Minimal Chat target snapshot used to cut the fork at a turn boundary.
 *
 * DSH 0.4.x publishes the Conversation timeline. The declared compatibility floor
 * also includes 0.2.1-rc.2 and 0.3.0-rc.1, whose Chat has only `legacy.turnEnds`.
 */
export interface ChatSnapshot {
  readonly timeline?: {
    readonly turns: ReadonlyMap<number, { readonly end?: { readonly seq: number } }>
  }
  readonly legacy?: {
    readonly turnEnds?: ReadonlyMap<number, number>
  }
}

/** Conversation assembly service. */
export interface UiConversationService {
  binding(binding: SessionBinding): {
    target(target: string): { getSnapshot(): ChatSnapshot | undefined }
  }
}

/** Workspace navigation operations used for Session lifecycle cleanup. */
export interface UiWorkspaceService {
  archiveSession(sessionId: string, options?: { readonly stopActivity?: boolean }): Promise<void>
  openWorkspace(
    workspaceId: string,
    beforeOpen?: (sessionId: string) => void,
    options?: { readonly agentPreset?: string },
  ): Promise<void>
}

/** Locale service face. */
export interface LocaleService {
  bind(namespace: string): Translate
  register(
    namespace: string,
    dictionaries: { readonly zh: Record<string, string>; readonly en: Record<string, string> },
  ): () => void
}

/**
 * The Client context with the services this plugin requires.
 *
 * Deliberately not `extends Context`: importing the 0.4.x service types
 * declaration-merges their full interfaces onto Cordis's `Context`, while this
 * adapter spells only the members the plugin actually calls.
 */
export interface DshClientContext {
  readonly sessions: SessionsService
  readonly sidebarRight: SidebarRightService
  readonly sidebarRightTabs: SidebarRightTabsService
  readonly resources: ResourcesService
  readonly slots: SlotsService
  readonly conversation: ConversationService
  readonly uiConversation: UiConversationService
  readonly uiWorkspace: UiWorkspaceService
  readonly locale: LocaleService
}

/**
 * View a Client context through the plugin's required service set.
 * @param ctx - the Client root context.
 * @returns the same context with the required services typed.
 */
export function asDshClient(ctx: Context): DshClientContext {
  return ctx as unknown as DshClientContext
}

declare module '@deepseek-ai/dsh-api-session-controller/client' {
  interface SessionReferenceSourceMap {
    /** References retained by this plugin's resource provider and fork-title work. */
    webAskAside: unknown
  }
}

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface ResourceProtocolMap {
    /** One live side-ask tab: the retained fork handed to the tab's SessionProvider. */
    askaside: AskAsideResource
  }

  interface LocaleNamespaceMap {
    /** Copy owned by this plugin. */
    webAskAside: LocaleKey
  }
}
