# ADR-0008 — Extend the DSH compatibility line to 0.3.x

- **Status:** superseded
- **Date:** 2026-12-14
- **Supersedes:** [ADR-0006](0006-dsh-compatibility-floor.md)
- **Superseded by:** [ADR-0009](0009-dsh-040-compatibility.md)

> Superseded on 2026-12-25: the range this record declared stopped at `<0.4.0-0`,
> which the 0.4.x port in ADR-0009 replaces. The historical decision below is kept
> unchanged.

## Context

ADR-0006 declared `engines.dsh: ">=0.2.1-rc.2 <0.3.0-0"` and left a DSH 0.3.0
upgrade to a new plugin release. DSH `0.3.0-rc.1` is now the running release, and its
loader refuses a bundle whose requirement rejects it before any plugin code runs.

The 0.3.x Client API kept the extension points this plugin uses, but three shapes are
now closed contracts that a plugin must join: retained session references carry a
declared source, resource providers serve a declared protocol, and slot copy belongs
to a declared locale namespace. Conversation assembly also runs only while a retained
reference asks for the `conversation` facet, and the shared Conversation content
requires a workspace-selection handler. The React runtime moved to 19.

## Decision

We will declare `engines.dsh: ">=0.2.1-rc.2 <0.4.0-0"` and mirror that range in every
`@deepseek-ai/dsh-*` peer dependency. The floor stays at the release the 0.2.0 code was
verified against; the ceiling admits the verified `0.3.0-rc.1` line and the rest of
0.3.x, but not 0.4.

The adapter layer joins the 0.3.x contracts through the public `/client` declaration
merges: `webAskAside` as a session-reference source, `askaside` as a resource
protocol, and `webAskAside` as a locale namespace. The resource provider retains the
`conversation` facet, and the embedded Conversation occurrence supplies the
workspace-selection handler required by the 0.3.x content contract. Development and
CI dependencies target `0.3.0-rc.1` and React 19; the published bundle still ships no
React copy.

## Alternatives

| Alternative | Why rejected |
| :--- | :--- |
| Exempt the plugin from the version check | A version exemption is risk acceptance, not a fix, and hides the next incompatible release. |
| Raise the floor to `>=0.3.0-rc.1` | The 0.2.1-rc.2 code path still works; dropping it would force users on 0.2.x to stay on 0.2.0. |
| Pin `0.3.0-rc.1` exactly | Patch and later 0.3.x releases are expected to remain compatible; an exact pin would refuse them. |
| Keep the structural adapter untyped against 0.3.x | The closed source, protocol, and locale contracts would silently diverge from the code and fail the next time the adapter is imported. |

## Consequences

**Positive**

- The bundle is no longer skipped by DSH 0.3.0-rc.1 and the full flow passes the
  browser e2e on that release.
- Plugin identities stay the same; only their legal declaration sites changed.
- 0.2.x users are not forced to upgrade before the plugin.

**Negative / accepted costs**

- Both 0.2.1-rc.2 and 0.3.0-rc.1 must be kept in mind when changing the adapter; the
  compatibility range is wider than the CI matrix.
- React 19 types are now the development baseline, so React-18-only APIs cannot be
  used in client code.
- The next DSH minor needs another compatibility record.

**Follow-up**

- Add a CI job against the latest released DSH line when the release matrix next
  changes; ADR-0006's weekly-job follow-up is still open.
