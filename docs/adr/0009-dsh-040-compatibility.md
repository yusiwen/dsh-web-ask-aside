# ADR-0009 — Extend the DSH compatibility line to 0.4.x and adopt the Chat timeline

- **Status:** accepted
- **Date:** 2026-12-25
- **Supersedes:** [ADR-0008](0008-dsh-030-compatibility.md)
- **Superseded by:** —

## Context

ADR-0008 declared `engines.dsh: ">=0.2.1-rc.2 <0.4.0-0"`. DSH `0.4.0-alpha.1` is now
the running release, and its loader refuses this bundle before any plugin code runs.
Two Client surfaces this plugin uses changed with 0.4.0:

- `@deepseek-ai/dsh-client-ui-chat/client` removed `ChatSnapshot.legacy` and the
  exported `LegacyConversationSlice` type. Chat now publishes turn boundaries through
  `snapshot.timeline`, a `ConversationTimelineSnapshot` from
  `@deepseek-ai/dsh-client-ui-conversation/client`. Its `turn.end` is the
  `turn/end` Session event, and that event's `seq` is the durable fork cut.
- `@deepseek-ai/dsh-client-resources/client` made `ResourceProvider` generic over its
  declared protocol and changed its frames to `RemoteResult<ResourceProtocolMap[P]>`;
  `Resources.register` is generic too. The draft-initialization result is now the
  named `DraftInitializationResult` union instead of a string.

The loader's version check uses
`semver.satisfies(runtimeVersion, range, { includePrerelease: true })` (verified in
`@deepseek-ai/dsh-app-boot` 0.4.0-alpha.1), so a range with a `<0.5.0-0` ceiling admits
the 0.4.0 prerelease line while excluding 0.5.

The floor also still covers DSH `0.2.1-rc.2` and `0.3.0-rc.1`, which predate the
Conversation timeline and publish only `ChatSnapshot.legacy.turnEnds`. Dropping that
shape would silently turn the fork cut into the latest completed turn on those
declared-supported releases.

## Decision

We will declare `engines.dsh: ">=0.2.1-rc.2 <0.5.0-0"` and mirror that range in every
`@deepseek-ai/dsh-*` peer dependency. The floor stays at the release the 0.2.0 code was
verified against; the ceiling admits the verified `0.4.0-alpha.1` and the rest of
0.4.x, but not 0.5.

The adapter now reads the fork cut from
`snapshot.timeline.turns.get(turn)?.end?.seq` when the Conversation timeline is
present. It falls back to `legacy.turnEnds` only when the older declared releases
lack a timeline. A selected turn without a completed `turn/end` leaves `atSeq` unset,
so `ctx.sessions.fork` still cuts at the latest completed turn. The resource provider
is typed generically over its protocol and streams `RemoteResult` frames. The
remaining 0.4.0 surfaces used by this plugin (sessions fork/retain/scope, the sidebar
close handler and tab registry, Workspace archive and `openWorkspace`, Conversation
content `onWorkspaceSelected`, and the `/client` declaration merges) were re-verified
unchanged.

Development and CI dependencies target `0.4.0-alpha.1`; Cordis targets
`~4.2.2-alpha.3`; React 19.3.1 is unchanged. The published bundle still ships no React
or DSH code.

## Alternatives

| Alternative | Why rejected |
| :--- | :--- |
| Only widen the version range | The bundle would load but the fork lookup would read a removed field and silently degrade to the latest completed turn. |
| Read only the 0.4.0 timeline | The declared floor still includes DSH 0.2.1-rc.2 and 0.3.0-rc.1, whose Chat has no timeline; they would silently lose the selected-turn cut. The fallback is limited to snapshots without a timeline and is unit-tested. |
| Pin `0.4.0-alpha.1` exactly | Later 0.4.x releases are expected to stay compatible; an exact pin would refuse them. |
| Raise the floor to `>=0.4.0-alpha.1` | The 0.2.1-rc.2 and 0.3.x paths are unchanged; dropping them would force older DSH users to stay on 0.2.1. |
| Exempt the plugin from the version check | A version exemption is risk acceptance, not a fix, and hides the next incompatible release. |

## Consequences

**Positive**

- The bundle loads and its full flow passes the browser e2e on DSH
  `0.4.0-alpha.1`.
- Fork cuts come from the same public timeline the 0.4.0 Chat uses, while the oldest
  declared releases keep their turn-end index; unit coverage pins both sources.
- 0.2.x and 0.3.x users are not forced to upgrade before the plugin.

**Negative / accepted costs**

- The plugin now supports three DSH lines (0.2.1-rc.2, 0.3.x, and 0.4.x) while CI
  runs one development toolchain; compatibility is wider than the automated matrix.
- The fork-cut path depends on the shape of `TurnLocation`, so the next change there
  needs another port.
- The adapter carries two Chat snapshot shapes while the declared floor includes
  releases on both sides of the 0.4 timeline change.
- Older Cordis copies remain inside the peer declaration while development targets
  the 0.4.0 prerelease line.
- The next DSH minor needs another compatibility record.

**Follow-up**

- Add a CI job against the latest released DSH line when the release matrix next
  changes; the ADR-0006 weekly-job and ADR-0008 matrix follow-ups are still open.
