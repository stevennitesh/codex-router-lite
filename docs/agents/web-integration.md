# ChatGPT Web integration maintenance

Use this guide when changing the browser lifecycle, context delivery, native-tool
broker, or Stop adapter. For setup, model selection and everyday use, start with
[ChatGPT Web models](../CHATGPT-WEB.md).

| Change | Read next | Source owner |
| --- | --- | --- |
| Instruction delivery or native compaction | [Context delivery](#instruction-delivery-and-compaction) | `src/web-runtime.mjs` |
| Closed tabs, restarts or uncertain delivery | [Ownership and recovery](#ownership-and-recovery) | `src/web-runtime.mjs`, `src/web-browser.mjs` |
| Reply observation or completion | [Observation and completion](#observation-and-completion) | `src/web-browser.mjs`, `src/web-stop-adapter.mjs` |
| Full ChatGPT conversation | [Successor handoff](#full-conversation-handoff) | `src/web-runtime.mjs` |
| Native tools or connector failures | [Tools and cancellation](#native-tools-and-cancellation) | `src/web-tools.mjs`, `src/web-mcp.mjs`, `src/web-tunnel.mjs` |
| Immediate Stop | [Stop authority and completion](#immediate-stop) | `src/web-browser-state.mjs`, `src/web-stop-hook.mjs`, `src/web-stop-adapter.mjs` |
| Browser compatibility tests | [Independent verification](#independent-verification) | `scripts/test-web-stop-browser.mjs`, `test/fixtures/web-stop-browser.html` |
| Adapter update or rollback | [Installation and rollback](#adapter-installation-and-rollback) | `src/web-stop-adapter-install.mjs` |

`src/chatgpt-web.mjs` owns configuration and route dispatch. `src/web-models.mjs`
owns model identity and effort mapping; the user guide lists their public controls.
Disconnect validates and preserves supported saved configuration even when an
old browser module or tunnel executable is gone. Disabled settings remain readable
for status and catalog refresh; malformed or unreadable settings still fail.
Enabled use and fresh configuration require regular runtime files. Disconnect
disables future admission; it does not cancel an admitted turn, stop services,
remove the adapter or delete the protected key. Refresh the catalog to remove
published Web models and V1 roles. Configuration and catalog publication share
the existing cooperative lock; direct edits outside that lock are not fenced.

## Saved chats and browser lifecycle

The in-app backend binds each native Codex conversation to one normal saved
ChatGPT chat, including across model and effort changes. Router stores the
conversation's chat URL and context checkpoint in its private local state. The
coding conversation remains in the signed-in ChatGPT account's history until
removed there. One native browser operation attaches the configured connector
when needed, selects and verifies the requested ChatGPT family and Power, then
sends the request. Selection is checked against the current page on every turn.
If the requested family is already selected, Router verifies its current Power
without expanding and reselecting the family. A family change first opens the
visible family list; collapsed rows remaining in the DOM are not click targets.
Follow-ups send the
native history added since the last confirmed Send. ChatGPT owns the saved
conversation's reasoning context. Codex retains its transcript and tool execution
records locally; storing or forwarding them does not request Codex inference.

A failed private checkpoint fails the owning native turn. A later new turn must
successfully save the latest in-memory checkpoint before browser work resumes;
replaying the failed turn does not retry it. Continued storage failure remains
an error, and uncertain Send or native-action records retain their guards.

### Instruction delivery and compaction

The full bridge protocol and exact current Codex instructions are sent on first
attachment or an instruction revision. A unique local prompt-owned DOM turn
anchors observation and immediate Stop. It does not prove that ChatGPT accepted
the input: optimistic turns can be followed by a site rejection and restored
draft. Send returns a dispatch receipt after its single click; an already mounted
unique prompt-owned turn can accompany that receipt. Otherwise the existing held
observation queue waits for the saved URL and turn identity. Preparation time
cannot consume the later confirmation allowance. Missing turns and placeholder
identities remain pending; duplicate markers or identities and a valid marker
superseded by another valid turn fail without another Send. An established saved
URL cannot change. A first chat must establish its saved URL and unique marker
together on the exact dispatched tab before any reply or tool activity is adopted.
Send confirmation reads the URL, normal-chat controls and prompt marker in one
DOM projection. It does not compare separate snapshots taken during navigation.
Preparation still requires the normal ChatGPT root, including ordinary query
parameters. After the single first Send, a secure same-origin route with no
temporary-chat parameter, credentials or fragment may remain unconfirmed while
navigation settles. Its path is not saved, returned as a successful normal chat,
or retained in the dispatch receipt. The held queue receives an explicit
content-free URL-pending receipt. A saved-looking URL without its unique prompt
marker is also not an established binding. Browser metadata can lag that first
navigation; only the coherent page proof establishes the saved URL and unique
prompt marker together. A ready marker on an unsettled URL waits for a captured
navigation event, followed by a fresh coherent read, rather than repeatedly
waiting on an already-ready marker. Navigation capture and the fresh read close
the subscription race. Each native read spends its existing short allowance;
the adapter retains its original confirmation deadline. Missing or truncated
navigation evidence fails closed, and elapsed time never proves settlement.
Once a saved URL is established, its exact equality requirement remains.
Across asynchronous work, both the native binding and the retained SDK browser
and tab identities must still match before adopting that observation.

The public SDK's semantic locator waits signal browser readiness, followed by a
fresh ownership proof. Send readiness includes the unique latest prompt marker
and valid new turn identity; elapsed time never establishes success. Short native
callbacks retain Stop responsiveness while the adapter owns the pending wait.
The active turn and native executions retain bounded failure deadlines. A capped
SDK wait may rearm only inside its caller's remaining allowance after a coherent
state read. Paste readiness, picker verification and dispatch share their
preparation deadline; exact enabled-control readiness replaces manual polling.
Expired pre-dispatch work cannot click Send or Stop. An attempted action retains
its uncertainty and no-replay rules. The first anchored observation also supplies
current delivery evidence to Stop; before an anchor exists, cancellation can drain
native work but cannot safely click an unowned page control.

Send verifies the complete intended prompt, allowing only CRLF or CR line endings
to normalize to LF. It first inventories attachments outside the contenteditable;
an empty editor alone cannot authorize overwriting an existing attachment draft.
Ordinary inline text must match the full intended input exactly. For an automatic
`Pasted text` conversion, the current composer form must contain exactly one known
resource card in the observed attachment tray, with no other or unclassified
children. Its unique enabled opener and `Remove pasted text attachment` control
identify the card. A two-button card must have the `Pasted text` caption; a
three-button card must have the exact enabled `Show in text field` button, and
its caption may be absent. Unknown or duplicate controls fail closed. Router
recognizes the optional conversion button without clicking it. Preparation opens
the card's viewer through the public SDK, waits for
the complete exact raw text, and independently reads the full rendered preview.
The SDK then closes the unique `Close viewer` control; it does not expand or rewrite
the attachment. Partial, changed, ambiguous or unready payloads fail before Send
and preserve the actual draft. The same preparation deadline covers all readiness
and viewer work. The full attachment is proved again after model selection and
after handoff, together with fresh composer, plugin and ownership checks. Only the
current generation marker and tool-token directive remain inline beside the chip.
These content proofs stay private and do not enter dispatch receipts.
Current-generation substantive assistant output or an authenticated current-token
broker handler then acknowledges the verified input. Registration, declaration updates, Stop visibility
and complete turn state do not. Until that proof, the active turn keeps its URL,
reply baseline, generation and proposed checkpoint privately; the durable prior
checkpoint, instruction digest and compaction aliases remain unchanged, with Send
uncertain. Failure, cancellation or restart does not replay that uncertain input.
Acceptance records the instruction digest and
the owning browser generation in optional V1 ledger fields
`deliveredInstructionsSha256` and `deliveredInstructionsGenerationTurnKey`.
Unchanged follow-ups carry a fresh turn-token directive and the exact new
transcript items, without repeating protocol reminders. A missing or stale
delivery record requires full instructions;
changed instructions explicitly supersede the earlier instructions. A successor
chat receives full instructions. Existing rollback readers can still read these
records and resume with their ordinary full instruction delivery.
After verified paste settlement, Send appends the current tool-token directive
beside the generation marker in the visible composer. The structured token comes
from the current broker registration, never from parsing
historical transcript text; exact draft checks cover both visible additions.
Checkpoint matching and construction reuse the same request-local item digests;
the complete request fingerprint and changed-result checks remain independent.

Web-route native compaction selects source excerpts locally, without requesting
a model summary. Both standalone compaction and native V2 compaction stay local;
they do not generate a Web reply or request browser tools. This is separate from
the [subagent protocol selector](../CHATGPT-WEB.md#subagent-selector). For an owned
saved conversation, Router records the delivery boundary and preserves genuinely
undelivered native items.
V2 carries those exact items inside the readable checkpoint because Codex keeps
only the compaction output item. New material is never silently excerpted to fit
that carrier: compaction fails if it cannot fit. Continuing sends the new items
without repeating a summary of history already delivered to ChatGPT. A first
attachment with readable compacted history still uses that checkpoint to seed
its new chat.

Native-to-Web model changes can compact with the previous native model before
the first Web request. For an attributed native compaction belonging to an owned
saved Web conversation, Router retains its readable source in a protected witness
and binds it to the exact completed opaque result before returning that result.
Native request routing and response bytes are preserved. A later Web request can
expand only that same-thread, exact-digest witness; counted source copies, changed
instructions and new suffix items retain their meaning. Current declarations still
come from the current request. The witness proves source provenance, not delivery
to ChatGPT. Unrecorded opaque checkpoints continue to fail explicitly.

`src/web-native-compaction.mjs` owns witness storage and validation. Guarded ledger
version 4 retains the prior history semantics and prevents an older runtime from
resuming while a native projection or pending browser-open action remains. Recovery
must preserve its protected witness sidecars with the ledger.

### Ownership and recovery

After a failed first initialization, a restored record may bootstrap again only
when it has no established tab, saved URL, checkpoint, generation or delivery
evidence, its last turn is definitely unsent, and it has no uncertain input or
unresolved native action. Bootstrap reuses the same binding identity. If a partial
binding still owns a tab, ordinary open refuses it rather than creating another
tab or changing its draft. This does not replace an established saved conversation.

Native REPL handles are a cache: Interrupt or restart can remove them while the
original tab survives. Recovery allows five seconds for each read-only
normal-mode proof. Large saved
pages can exceed the ordinary one-second read allowance during cold acquisition.
The normal-mode predicate and subsequent checkpoint checks are unchanged; ordinary
observation and Stop retain their existing short deadlines.
Continuation can restore the binding on that exact tab
at its recorded saved URL without opening or navigating a tab. If the original
tab is absent, recovery may reacquire one unique saved-URL match or reopen the
recorded chat in that Codex conversation's browser. Every path requires the
confirmed generation checkpoint and matching saved-chat proof, including the
previous reply's identity and text prefix. If Stop preceded a readable answer,
the confirmed generation's unique latest turn can establish ownership instead.
If the task's browser itself is absent, a no-action receipt permits one declared
native app-open call for that exact task and saved URL. Its result supplies no
ownership or delivery proof: full continuation must still verify the checkpoint.
A durable pending-open guard prevents duplicate queued opens across turns and
restarts. Ambiguous browsers, unavailable declarations and failed proof remain
explicit failures. No inference-model switch is needed to initialize the browser.
Successful recovery retains `recovered:true` and reports `bindingRestored:true`.
Only the original surviving tab without recovery navigation reports both
`tabReopened:false` and `tabNavigated:false`. A new tab or changed tab identity
reports `tabReopened:true`; recovery navigation or reload reports
`tabNavigated:true`.
An existing tab restored to the known immediate predecessor of a completed
checkpoint may be stale. Recovery may reload that exact saved URL once, only
after checking that all mounted replies belong to the saved baseline, its last
reply is the final baseline reply, the idle composer control is uniquely visible,
Stop is not visible, and the composer is empty.
The reload must reveal the exact checkpoint and pass the full recovery proof;
it does not authorize replay, a replacement chat, or ignoring a changed reply.
Tab IDs alone do not identify a chat. Reopening preserves the saved conversation;
it does not resend its full history or execute historical tool calls again. An
uncertain Send blocks ordinary continuation until its actual outcome is known
or the user completes [controlled abandonment](#controlled-same-chat-abandonment).
Unresolved native coding actions always block abandonment. A deleted or inaccessible chat, a changed nonempty tab,
a user draft, missing ownership, unreadable history or inconsistent reply
evidence fails explicitly rather than silently starting a replacement chat.

Initial and successor home wait for the shared semantic readiness locator, then
prove the normal-home URL and empty composer together. Navigated saved recovery
also waits for its exact recorded URL. One bounded allowance covers readiness.
If home controls mount before a same-origin navigation settles, the home path
captures the public browser navigation-event cursor, rereads the page to close
the subscription race, and waits only for actual navigation events before another
proof. Cursor capture is nonblocking; normal ready homes do not acquire this
capability. Empty timeout results, lost event history or changed ownership fail.
Fresh browser acquisition loads the SDK's included guidance, and navigation
observation loads its capability guidance before issuing commands or reading
events. These are enforced SDK prerequisites, including after recovery; a warmed
diagnostic session does not prove that a fresh runtime can use the capability.
Observer failures retain a content-free stage and reason for diagnosis.
Saved-chat recovery failures carry a fixed `web_saved_chat_recovery_failed` code
and the pending browser stage through the ordinary Responses error path when one
bounded native diagnostic marker has a recognized reason. Only fixed categories,
booleans and bounded counts are exposed; native error text, chat URLs, identities,
tokens, prompts and replies are discarded. Missing, malformed, ambiguous or
unknown markers retain the generic execution failure. These diagnostics grant
no ownership, Send retry or checkpoint authority.
A fresh read still proves the empty composer or saved checkpoint,
including its normalized text-prefix digest; a locator match is only a wakeup.
Stable conflicting evidence fails without repeated reads or another action.
For one exact completed generation and its recorded answer, a mounted reply
shorter than the recorded prefix may spend the same recovery allowance waiting
for that message's raw DOM text to change. The initial coherent projection
captures the private comparison text; a conditional SDK locator excludes that
unchanged text even when the renderer is already mounted. A fresh full normalized
digest and ownership proof still decide recovery. A permanently short body or
a changed full reply fails; this does not identify why the earlier projection
was short. Terminal read-only recheck failures on the original surviving tab
release only that attempt's exact active-owner entry, allowing a later attempt
to prove the checkpoint afresh. Reopened, navigated, interrupted and replaced
custody retain their existing failure guards.

### Native-compaction restoration

An existing opaque checkpoint without a Router witness can be restored only from
verified canonical readable history. `maintenance/web-recovery.mjs` owns
`inspect-native-compaction`, `prepare-native-compaction` and
`apply-native-compaction`. Inspection binds the canonical transcript, the complete
accepted checkpoint, the exact compaction record and a read-only idle saved-chat
proof. Preparation preserves all later readable work and labels its canonical
provenance separately from a captured native request. It does not abandon input,
rewrite native history, claim delivery or clear uncertain actions.

Canonical native rollout acquisition and its protected source archives have a
separate 64 MiB bound. The compact readable source and witness retain their
existing 8 MiB and 16 MiB limits. Repeated tool evidence can grow the native
rollout beyond the witness limit without invalidating an otherwise exact
compaction proof. Acquisition still rejects links and any source identity,
size or timestamp change during its descriptor-bound read.

Application requires stopped Router service and absent native hosts, protected
byte-verified originals, and an unchanged prepared plan. The independent Web
maintenance entrypoint accepts `-NativeCompactionRestorePlan` with its exact
confirmation SHA. It deploys the candidate first, applies the plan during a guarded
offline service transaction, then accepts health before reopening Codex. Only the
named ledger and exact witness/archive files may change; unrelated ledgers remain
byte-identical. A failure restores original bytes only if no later state advanced.
The software and ledger rollback artifacts remain retained until live checks pass.

### Controlled same-chat abandonment

`maintenance/web-recovery.mjs` owns explicit recovery of an uncertain attempt
after a completed accepted answer. Its `inspect` and `prepare` commands do not
change a conversation ledger or browser. They require a protected valid ledger,
no unresolved native actions, the exact saved URL in the owning browser, a verifiable
completed prior answer, idle Stop controls and an empty composer. At most one
failed `Router generation: <failed-turn>` marker may follow the accepted turn,
and it must be latest. Previously abandoned turns are allowed only through the
exact ordered revoked-turn list in the durable journal; unknown extra turns are
refused. Unknown assistant output, changed accepted text, foreign
owners or ambiguous identities refuse recovery. A restored draft must be dealt
with separately under explicit user authorization; inspection never clears it,
clicks Stop/Retry or changes an existing tab. When the saved chat has no existing
tab, the inspection module may open only its exact ledger URL in a new tab of
the owning browser. It waits on the accepted reply's semantic readiness and exact
URL, verifies the full same-chat proof and marks that new tab for retention.
Reopen/navigation/retention effects are recorded separately from the content
snapshot. No fixed load delay counts as proof: coherent reads must agree.

New controlled-recovery plans use `semantic-v1` snapshots scoped from the accepted
generation forward. The approved contract binds those exact normalized user and
assistant message bodies, turn identities and complete assistant reply hashes.
Actual button controls and the renderer's existing excluded copy controls do not
enter those bodies. Every accepted-generation reply and every later turn must
remain mounted and exact. Earlier history may unmount or mount independently,
including an older row absent from inspection. Every mounted earlier row must have
actual assistant payload roots in that same DOM turn, each bound to globally unique
reply IDs already present in the protected Send baseline. Unknown assistant bodies,
unknown IDs and arbitrary user-only prefixes fail. Earlier bodies are outside the
content snapshot: their old reply identities establish baseline membership, not
unchanged historical text or new input, delivery or checkpoint authority. Baseline
rows appearing after the accepted anchor remain failures. The current DOM profile
uses exactly one `.rich-text-user-turn` user payload per turn and assistant markdown
roots inside their scoped message-ID wrappers; it does not infer author-role
attributes. Reasoning/status roots also require recognized same-turn reply wrappers
and enter the complete accepted-forward payload. Missing accepted payload
bodies, changed accepted-forward payloads and assistant output after acceptance fail
closed. The shared snapshot predicate owns the browser, journal and maintenance checks.

An armed or bounded raw-DOM journal never changes contract automatically. Revise it
directly, retaining the original approval, receipt and uncertainty archive; restoring
an older guard and rearming can discard compaction evidence acquired since approval.
The runtime does not execute raw snapshot recovery. Armed or bounded raw journals
fail before browser work or compaction with `web_recovery_snapshot_revision_required`;
the stored uncertainty and replay guards remain unchanged. Historical raw plans and
journals remain readable only for explicit snapshot revision or rollback. New
controlled-recovery and native-compaction-restoration inspections, plans and
confirmations require the same current semantic contract.

```powershell
node maintenance/web-recovery.mjs inspect-snapshot-revision 'C:\private\original-plan.json' '<original-approved-sha256>' 'C:\private\revision-request.json'
node maintenance/web-recovery.mjs prepare-snapshot-revision 'C:\private\revision-request.json' 'C:\private\revision-receipt.txt' 'C:\private\revision-plan.json'
```

Between those commands, execute the generated inspection module in the owning
native browser REPL and retain its exact private receipt. Raw turn hashes cannot
prove equivalence to normalized bodies. The revised plan deliberately approves
the fresh accepted-forward semantic bodies, while the previously approved accepted
reply identities and full text hashes must still agree. Obtain explicit user approval
of the new complete plan hash, then meet the same offline conditions as ordinary
confirmation before running `confirm-snapshot-revision <revision-plan> <new-hash>`.
The transaction binds the exact current ledger and archives its original
bytes before changing only snapshot-contract fields. It preserves whole-input
quarantine, revoked turns, checkpoints, native-compaction projection and all
compaction sources. An armed journal's first subsequent request remains
recovery-only under its already approved input policy. A bounded journal retains
its exact existing input hashes and boundary owner; fresh input continues after
saved-chat verification without recording another boundary or quarantining new
messages. Strict V2 journals, including source plans whose omitted journal version
defaults to V2, retain their strict input policy. Snapshot revision never upgrades
that policy to whole-input quarantine. These preserving plans explicitly identify
the original journal version, stage and input policy alongside the next-request
disposition. The existing V3 armed plan format remains unchanged.
`rollback-snapshot-revision <revision-plan> <new-hash>` restores that exact original
raw-snapshot ledger only while no later evidence or state has changed; it never
discards an advanced journal.

Run from the reviewed checkout, using absolute private output paths:

```powershell
node maintenance/web-recovery.mjs inspect '<native-thread-uuid>' 'C:\private\recovery-request.json'
```

Import the generated module through the owning native chat's declared
`mcp__node_repl.js` tool, passing its current `nodeRepl` explicitly:

```javascript
await (await import('file:///C:/private/recovery-request.json.browser.mjs')).default(nodeRepl);
```

The file exports an async function; it needs no eval, string code generation or
implicit global `nodeRepl`. Its code-generation-disabled import has a Node regression.
This is a direct read-only native tool execution, independent of Web admission.
If the Web model cannot request it because the uncertainty guard blocks new
turns, temporarily select a native Codex model in that same native chat and
explicitly request the read-only inspection there. The inspector uses the
configured official browser module, reads its guidance and finds exactly the
matching `codexSessionId` browser and one existing saved-URL tab. A normal restart
may change its tab ID: the exact full turn/reply content snapshot must remain
unchanged, the original and inspected IDs remain evidence, and the newly bound
ID is recorded separately. A different chat's browser or two tabs with that saved
URL is refused. With no match, only that exact saved chat may reopen; this never
starts a new conversation or resends its prompt. Generating the program is not live inspection proof.
Save the exact nonce-framed native receipt as a protected private UTF-8 file;
do not post its identities or URL to source or public diagnostics.

```powershell
node maintenance/web-recovery.mjs prepare 'C:\private\recovery-request.json' 'C:\private\recovery-receipt.txt' 'C:\private\recovery-plan.json'
```

Review the exact thread, failed turn, ledger SHA, browser snapshot SHA and
`abandon-unconfirmed-attempt` disposition, including the explicit input policy:
**all canonical native input through the first recovery-only request is
quarantined as abandoned/unconfirmed**. This can include native-model opaque
compaction created while using the inspector. Native originals remain at their
native owners; nothing in that prefix is decoded into Web context or claimed
accepted. Plans prepared before this policy require a fresh current semantic
inspection and a new private plan file;
keep the old plan. Obtain the user's explicit approval
of this plan's `confirmationSha256` before confirming; general approval to add
recovery support does not authorize abandoning an actual attempt. Then fully
quit Codex normally and stop Router through its maintained service command.
Confirmation never stops or kills anything. Under the service operation and
adapter ownership locks it requires the strict native process census to show
Codex/adapter/runtime exit, a disabled task with zero instances and no launcher,
the recorded Router generation's exit, and a conclusively refused Router listener.
Unknown process, manager or listener state blocks the transaction.

```powershell
node maintenance/web-recovery.mjs confirm 'C:\private\recovery-plan.json' '<explicitly-approved-confirmation-sha256>'
```

Confirmation rereads the exact ledger, saves and verifies a protected byte-original
`.abandoned-<failed-turn>-<ledger-sha>.original` sidecar, and publishes a V3 ledger
with an armed recovery journal. Its uncertainty flag remains set. The first new
canonical Web request after Router and Codex start is recovery-only: it repeats
the exact browser snapshot proof, records that request's canonical input hashes as a
separate abandoned-input replay boundary and returns a local notice without
Send or coding-tool work. The next fresh user instruction sends only new material;
the failed prompt, recovery-only request and local notice are not replayed.
Native preturn compaction may run before that recovery-only request. Under this
whole-input policy, armed recovery returns a source-free local checkpoint and
retains exact source-item hashes plus encoded and readable carrier digests in
`recovery.compactionSources`. The receipt list is bounded to 256 KiB; exceeding
that bound fails before returning replacement history. Repeated compaction and
restart accept only an unchanged recorded source prefix or an exact returned
carrier with counted source copies. These receipts do not acknowledge delivery
or replace the required saved-chat proof. Native V2 may rebuild current instruction
and AGENTS/environment context before the exact carrier. Those messages qualify
as new context only through matching current-turn metadata and aligned, recognized
part kinds, roles and provenance. Their full items remain in the recorded quarantine
boundary; after that boundary, newly rebuilt context is retained in the exact new
tail. Unattributed or malformed prefix items still require counted source matches.
Native context envelopes never supply incoming-user authority.
While recovery is armed, a later native turn may retain the earlier rebuilt
context cohort. `src/web-native-compaction.mjs` can qualify it only from one exact
canonical native compaction record in that thread's current canonical home. The
session, compact owner, trusted local carrier and source receipt must agree.
Canonical context in `replacement_history` must retain complete valid provenance.
The observed native HTTP projection may omit the entire `content_item_metadata`
array while retaining exact type, role, content, turn and part kinds, including
`model_switch.instructions` with its canonical developer role and non-hook harness
provenance. That shape is only a proof candidate and must match the deliberate
one-field projection of the exact canonical record. Present partial, null or invalid provenance is never
ignored. Counted source copies are reconciled independently on both sides before
checking the exact order of unmatched context, so an extra counted leading copy
cannot shift the proof and an excess copy cannot gain context authority.
Acquisition refuses links, changed reads, incomplete or ambiguous records and
multiple rollout candidates. This proof also covers a pre-user receipt that has
no compact-owner field; it obtains the owner from the exact native record rather
than inventing user evidence. The context remains wholly quarantined. A missing
proof fails preparation with `web_native_context_proof_unavailable`; no browser
action, Send retry or user-admission authority follows from elapsed time.
After the boundary is bounded, the same exact transport proof may preserve newly
rebuilt context from the current native turn or a canonical cohort proven to
follow that boundary. The latter requires unique native `task_started` records
for both the recorded quarantine owner and compact owner, in that order and
before the exact compaction record. The full canonical/projection, source-copy
and carrier checks still apply. That context remains in the exact new tail when
a later request retains the cohort. Missing, duplicate, reversed or pre-boundary
turn evidence cannot reclassify an older cohort as new material after the fence.
An armed prefix/source rejection carries `ROUTER_WEB_NATIVE_CONTEXT_DIAGNOSTIC`
through the ordinary local HTTP error. Its fixed stage/reason are
`prefix-source-match`/`source-copies-changed`. The fallback category distinguishes
`no-qualified-historical-context`, `source-receipt-changed`,
`canonical-proof-unavailable`, `canonical-cohort-mismatch` and `not-evaluated`.
Known role/type/status/phase and key-name lists, other-key presence,
content/metadata shapes, part counts, kind/provenance alignment and owner-match
flags describe the actual HTTP projection. Inspection covers at most sixteen
prefix items, four source mismatches and four parts per mismatch; counts cap at
10,000 and serialized diagnostics at 6 KiB. Missing array counts remain null.
An optional bounded, read-only comparison with the exact native record reports
only role/type/text/metadata match flags and `matched-record`, `unavailable` or
`not-attempted` acquisition status. Diagnostic text matches alone cannot qualify
any projection; only the exact canonical contract above can. No text, unknown key names, identities, tokens,
opaque values or content hashes are exposed, and diagnostics grant no authority.
A carrier can stand in for compacted
user input only when its receipt binds a nonempty user message attributed to
that exact native turn. The same rule recognizes the maintained canonical
`codex_app` create/send ingress with matching turn metadata, even when native
context or configuration envelopes follow it. Historical orphan outputs supply
no user authority. Repeated compaction inherits that evidence only through an
exact earlier carrier in the same turn, with its readable digest present among
the new source hashes. A carrier issued before the user input existed still
requires explicit current input; restart or a different inference turn cannot
supply the missing authority.
After the recovery boundary is bounded,
local compaction preserves only the exact new tail through the ordinary checkpoint
and alias machinery. It cannot summarize quarantined history or discard new
material. Pending browser/discovery controls and unresolved owned native actions
still block compaction. Strict recovery journals without the whole-input policy
still require one fresh accepted Web turn before compaction.
Legacy records need no invented attempted-delivery evidence. New uncertain
records additionally retain `attemptedDelivery` hashes before dispatch; these
are never accepted-context proof. Accepted checkpoints and instruction digests
are unchanged by abandonment. Previously abandoned native turn IDs remain revoked.
The confirmed whole-input policy requires a current nonempty native user request
and actual paired results for every visible native function, custom or search
call. Ambiguous/duplicate pairs and unresolved calls block quarantine. Orphan
historical outputs remain unconfirmed data; opaque contents establish no action
outcome. Existing Router-owned unresolved-action guards remain mandatory.

Opaque compaction is represented only by exact whole-item SHA-256 fingerprints
and canonical positions in that abandoned prefix. The journal also records its
canonical native thread/turn owner. Subsequent requests recognize only those
exact items while the entire recorded prefix still matches. Changed, moved,
repeated or new opaque items fail closed; neither ciphertext nor internal
fingerprint markers can enter a prompt or local summary. Ordinary requests and
older strict-policy journals still reject unknown opaque compaction. This is
explicit abandonment, not native-summary translation or input acceptance.
Interrupted recovery handoffs retain every possible browser owner and can repeat
only the action-free proof, preserving the same no-Send boundary.
After a later Router/REPL restart, the bounded journal first repeats controlled
same-chat restoration and the ordinary cache-install continuation, preserving its
existing replay boundary before sending the new instruction. A repeated failure
before that first acceptance can be separately abandoned with the prior revoked
marker list; neither failed prompt is replayed.
Native compaction is blocked until one fresh Web turn has been accepted after
recovery, so an old compaction alias cannot replay abandoned input.
Recording the whole-input boundary retires earlier execution aliases; the original
archive preserves them as evidence. After fresh acceptance, local Web compaction
summarizes only later readable history. Recovery retains one exact accepted local
checkpoint identity across restarts, alongside current pending/active aliases.
Every later summary and capacity successor reconstructs context from that trusted
checkpoint and its following history, excluding counted exact native V2 source
copies before it. Unknown, edited or excess prefix copies refuse continuation.
Retained-tail integrity checks still govern native actions. Capacity successors
explicitly label the earlier context quarantined and unconfirmed at its original
owners, including the retained original Web chat; their readable transcript does
not claim to reconstruct it.

The plan binds `journalVersion: 3` as part of its explicit SHA-256 approval.
Regenerate any older plan from the unchanged private inspection request/receipt
into a new private plan file; preserve the earlier plan. Current runtimes still
read V1 records and strict legacy V2 recovery records without a quarantine policy.
Whole-input quarantine requires V3; policy-bearing V2 records are refused.
Older V1/V2 runtimes reject V3 before browser work, even after opaque context has
become a readable local checkpoint. V3 is retained across completion, compaction,
rollover and restart. Current maintenance snapshots understand these risks and preserve the
raw archive sidecar; current Stop code permits new bounded-journal turns and
refuses revoked turns. Refresh the adapter with the reviewed candidate before
using recovered Web turns. To explicitly restore the original uncertainty guard
before any later accepted generation, use the same approved plan with
`restore-guard` in place of `confirm`. This uses the same offline locks/proofs,
archives the recovery journal and restores the exact original bytes. It restores
no broker token and authorizes no replay. Once real context or native actions
advance, restoring that old guard is refused; retain V3 evidence and use a compatible
runtime. No failure path automatically restores an older record.
The byte-original archive and native rollout history remain available; no old
tool token or uncertain action is revived by restoring its original guard.
Controlled refusal diagnostics distinguish `composer-draft-present`,
`generation-active`, `idle-control-missing`, `snapshot-changed` and
`ownership-changed` without returning site text or private identities.

### Observation and completion

Each confirmed Send owns one rendered logical turn. That turn can contain
commentary, tool activity and several assistant messages. Router reads the latest
answer within that turn; it does not bind the whole generation to its first
assistant message. Older turns and embedded tool widgets cannot establish a new
answer. Before input acceptance, a held observation may see the original turn
temporarily unmount or return behind an unsettled placeholder or pre-Send turn.
Each short read then returns only a private content-free ownership-pending frame
to the adapter, which continues within its original deadline. This applies after
an earlier owned empty read too. The frame never reaches the tool broker and
cannot acknowledge input or adopt a reply. Only the original unique latest key
can resume observation; older turns remounting before it cannot displace that
proof. The binding retains already verified historical turn keys across ordinary
continuation, so a known history-only remount may also remain pending. A duplicate
original key or an unowned new foreign UUID fails immediately. Post-acceptance
ownership loss and ambiguous message identities still fail explicitly.
Terminal ownership diagnostics report current turn counts and whether the latest
identity matched, without text or identities.

Bootstrap installs separately versioned observer and mutation helpers in the
native Node REPL binding. Observation, retention, ordinary continuation and Send
invoke them with compact operation requests and selector overrides. Source
digests, frozen controllers and exact state bindings are checked before use.
Picker and Send dependencies do not change the observer digest. If a continuation
finds a missing or stale helper, it returns a fixed no-action receipt before
accessing the page. Only that receipt permits one full continuation installation
and the existing recovery checks. A second receipt, a changed receipt or a missing
Send helper fails explicitly; Send is never retried. These helpers run in the
native REPL, not injected page code. Open and rollover retain their direct
lifecycle programs, and all mutations retain their existing ownership, draft,
generation and uncertain-action checks.

Each reply snapshot retains mounted turn/message identities and order, while
reconstructing answer text and completion details only for the owned generation.
One DOM traversal produces stable custody text for saved-prefix proofs and rich
answer text for native delivery. The latter preserves link destinations, table
cells and rows, fenced code, lists and paragraphs. Formatting does not change the
existing custody hashes or make historical answer text new native input.
Send baselines read identities without historical answer bodies. New-turn
anchoring reads the candidate marker, then independently verifies global
uniqueness and latest-turn ownership. Ordinary continuation reads the owned
generation; recovery still reads the historical proof it needs. A bounded locator
wait establishes anchor readiness without repeatedly scanning full history.
Readiness alone does not acknowledge input or establish ownership.
Mutation checks share a coherent semantic read within each phase; checks before
and after model selection or handoff remain separate fresh observations.
Public SDK exact-name locators own accessible-name resolution, including text,
direct labels and `aria-labelledby`. SDK-guarded BODY profiles prove Stop state,
mounted control cardinality and absence of temporary-chat controls in the same
read as the owned turn, Regenerate nodes and current URL. Only semantic Regenerate
nodes outside answer, user, reasoning, tool and code content can establish their
position after the answer; quoted controls cannot supply or duplicate that proof.
The last observed Stop state only orders profile probes. Ordinary active reads
and steady inactive reads use one projection; a state transition can require a
second profile. Exact site error or capacity text uses separate uncommon indicator
projections rather than adding per-control RPCs to every read. These projections
use normal-mode and cardinality guards independent of Stop state, then refresh the
current Stop and answer frame before returning. Indicator evidence cannot survive
loss of the unique latest generation. Every profile and indicator read spends the
same short-read allowance, including owned-tab preflight; late positive proof is
rejected. This allowance derives from the adapter's native finish headroom after
its transport margin, with no new allowance for a second profile. These projections
retain independent ownership and navigation checks. Each native browser read returns
control promptly so Interrupt cleanup can run in the official Node REPL child.
With the Router MCP adapter installed, one pending native observation call spans
those short reads. While input acceptance is pending, the first substantive
current-generation text returns through the existing native callback even if the
answer is unfinished. Router verifies and persists acceptance before issuing the
next wait; later partial text does not add callbacks. A Stop receipt alone never
acknowledges input, and cancellation before that proof is persisted remains uncertain.
A protected loopback notification wakes the wait on first input acceptance,
native tool transitions, catalog/policy changes or turn retirement. Subsequent
read-only discovery and unchanged declaration updates do not force another native
browser round trip. All activity still advances the independent completion fence;
quiet completion must pass a fresh read after activity settles. Ordinary broker
observers retain their complete revision stream. Browser completion, capacity
errors and observation failures also end the wait. The
notification uses an owned Node HTTP request with its abort signal and no shared
connection pool. This private loopback channel accepts the configured listener
port without browser Fetch port restrictions; failed or malformed broker
responses still fail closed. The adapter spaces its internal reads rather than
repeatedly emitting visible wait calls. The renewal deadline stops scheduling new
reads; an already dispatched read keeps a separate execution allowance within
Codex's call timeout. Shrinking that read's execution budget to the remaining
renewal interval can time out a normal read and reset the native REPL kernel.
Renewal waits for its actual result.
Stop prevents further reads and waits for an in-flight read's actual terminal
callback before the existing cleanup. The separate final retention check, broker
revision fences, protected durable writes and Interrupt hook remain.
V1 Web subagents use the same held observation wait without acquiring primary
Stop authority. Cancellation forwards to the active native child and retains its
mapping until the actual terminal callback; an undrained orphan blocks admission.

Native tool requests are delivered independently of final-answer readability.
Completion requires an idle owned browser turn, an answer after the latest tool
boundary, and unchanged broker activity across the completion read and final
delivery. A completed page with unreadable output or no post-tool answer ends
with a bounded error instead of waiting for the general generation deadline.
An exact visible site **Unknown error** and **Retry** pair rejects the request only
when it belongs to the unique latest owned generation (inside its turn or an
adjacent control region before the composer), outside user, assistant, reasoning,
tool and code content, and the exact submitted composer with its current generation
marker has been restored. The submitted text is the actual settled composer after
paste attachment conversion. A restored draft alone is ambiguous. The browser
returns only a fixed `requestError` category; the adapter ends its held observation
immediately and Router reports `web_request_failed` before draining queued native
calls. Retry and draft clearing are never requested. Actual prior broker acceptance
and native results remain acknowledged after a later site failure.

### Full conversation handoff

The site's explicit maximum-conversation-length notice and **Start new chat**
action permit a successor saved chat. Assistant prose, timeouts and generic
errors do not. Router transfers current readable Codex context once, retains the
previous saved chat URL and continues the same native conversation with fresh
tool authority. If the old chat already answered or ran tools, Router preserves
that work and defers transfer to the next native user turn. An incomplete answer
or uncertain action fails explicitly rather than replaying the request. A bounded
checkpoint cannot guarantee retention of every older detail; its loss notices
remain part of the handoff. A successor that also reports full fails rather than
creating an unbounded chain of chats.
A first input rejected by that explicit capacity signal can retain a separate
optional V1 `capacityChatUrl` without inventing a delivered checkpoint. It is a
strict saved URL used only for the already authorized successor flow and restart
reconciliation, and is cleared when successor input is accepted. The accepted
chat URL, generation and instructions retain their earlier meaning. A lost browser
binding still cannot reconstruct an unproved rollover or overwrite a draft.

## Native tools and cancellation

The connector discovers only tools declared and allowed for the current native
Codex request. Its `codex_tools_list` operation accepts `names` for exact wire or
`namespace.name` identities, or a case-insensitive `query` matching current names,
namespaces and descriptions. An exact query match excludes fuzzy matches;
otherwise prefixes, name substrings and descriptions determine the order. Results
contain `tools`, `total` and, when needed, `nextCursor`. Pages default to eight
definitions, with `limit` bounded from one to 32. Omit both selections to page
through the catalog. Cursors belong to the active token, selection and accepted
catalog/policy generation; ordinary activity and unchanged declarations do not
invalidate them. Restart discovery after a catalog or allowed-tool change.
Each selected tool retains its complete schema or custom grammar; discovery does
not grant authorization. Prefer exact identities or a focused query.
Reuse a discovered definition within the active Codex turn while declarations
remain unchanged. Inspect one response representation instead of printing both
text and structured content or unrelated registry entries. Router-created JSON
results use one text representation; original MCP envelopes retain their content,
structured data, errors and metadata. Independent reads can use an existing
discovered tool's batch facility; native approval, result and cancellation checks
remain in force.
Web registration shares collision-safe wire naming with the provider relay while
retaining original native schemas and grammars. It does not run provider schema
translation to derive those identities.
It requests a tool by its exact identity, and Router returns that
request to native Codex for execution and approval. Router itself does not run
shell commands or bypass Codex approvals. Tool results return to the same active
browser turn before ChatGPT continues. Private turn tokens and the tunnel runtime
key are transport state and must not appear in answers or logs.
Every accepted native request reconciles its declarations and tool choice before
new connector invocations or coding-tool emissions. Browser transport separately
requires the current exact JavaScript executor declaration. Calls already emitted
retain their original identity until their actual paired result arrives. Queued calls that the
new policy removes, disallows or changes are rejected before emission. An unchanged
declaration set reuses its private accepted registry. A semantically unchanged
policy preserves its revision; changed schemas rebuild the registry without
reassigning reserved wire identities.
Compacted history supplies search evidence independently of the current request's
`tools` and `additional_tools`; retaining history cannot replace current declarations.

`src/web-tool-contract.mjs` owns native client-search arguments and authoritative
results. Search arguments are validated before queueing or durable action creation.
Only a correctly paired completed client-search result with valid tool declarations
can grant discovered tools or resolve successful discovery. Incomplete and malformed
results preserve unresolved work. Live execution, historical reconstruction and
durable reconciliation use the same contract; an empty-ID error cannot resolve a
pending call.

The official tunnel exposes health snapshots, not a reliable readiness event
stream. Its owned health-URL file is watched before launch to wake the first
sample on publication; unavailable or missed notifications retain the paced
fallback. The notification itself never establishes readiness. Each health sample
reads one bounded `/health?details=true`
aggregate and requires its current control-plane success evidence. Local readiness
alone cannot establish hosted connectivity. Browser observation likewise retains
short callbacks and pacing where the SDK exposes no general state subscription;
these yield for Interrupt. Failure deadlines, retry backoff and idle-session TTLs
remain separate from event readiness and never establish successful completion.

The loopback MCP listener retains at most 32 SDK sessions. Admission reclaims
expired sessions immediately and, under pressure, the least recently used fully
inactive session. An HTTP upload or response, accepted handler, unresolved native
result or live broker-turn association prevents reclamation. The periodic reaper
uses the same rule. Session expiry returns HTTP 404 before accepting an action;
the client must initialize a new session. Router does not retry a native action
to repair a connection. Closing a client connection alone does not necessarily
terminate its server-side session. Local capacity errors record only fixed
categories and aggregate counts, so an external connector rate limit remains a
separate diagnosis.

Changing the gateway input schema also requires [refreshing the existing ChatGPT
connector's metadata](https://developers.openai.com/plugins/deploy/connect-chatgpt#refresh-metadata)
after deployment. Router's catalog and adapter refreshes do
not update that hosted metadata. In the connector settings, use Refresh and verify
that `names`, `limit` and `cursor` are advertised before qualifying these arguments
in a disposable conversation and an existing saved-chat continuation. Keep the
saved-chat mapping and working rollback intact throughout activation.

Native cancellation retires the exact Web turn and revokes further connector tool
access; cancelled or timed-out tool calls are not replayed. Router preserves the
session's tab identity and marks the verified tab for retention before generation.
The next turn reconciles the interrupted generation, stops it if necessary,
captures its partial reply and continues in that same chat. Stale cleanup cannot
stop a newer turn. Revocation does not undo
a tool that native Codex has already started. A missing or changed native rollout
prevents the runtime from asserting cancellation authority.
The watcher subscribes to the session directory tree before discovery and the
first read. File-change events coalesce into bounded reads of only the exact
rollout, with file identity checked after closing its handle. No handle stays
open between events, so archival can proceed. Watch failure or replacement loses
authority; the missing-rollout deadline never manufactures a Stop event.

Terminal turns release unused prompts, declarations and browser-answer copies
only after their request, cancellation watcher and ordered state writes settle.
Intermediate and final replay records retain the exact serialized reply body and
metadata once, with at most eight intermediate records. Each caller gets an
independent response body and headers. Replays do not regenerate IDs or events,
repeat native actions, or bypass changed-result checks; final retirement releases
the intermediate records.
Web responses already contain complete outputs. Their SSE framing sends complete
function/custom inputs in item and terminal events, without synthetic argument
deltas or repeated field-done bodies. Message text retains its progress event;
item and terminal events retain full content. Native identities, raw inputs,
namespaces, tool-search framing, sequential event numbers and unknown usage keep
their existing meaning. JSON replies use the same validated output items.
Cancelled IDs retain rejection records, and completed requests retain their exact
final response for fingerprint-matched replay. Conversation checkpoints,
compaction and uncertain-action evidence remain available for recovery.

Normal `web-mcp` logging reports errors without success-progress receipts.
HTTP capacity rejections emit `admission-rejected` receipts before tool dispatch,
with a fixed `session-capacity` or `observation-capacity` reason, HTTP status and
aggregate session, creation, pending-call and observation counts. They contain
no request bodies, session identities or private tokens. Correlate these receipts
with a connector's reported HTTP error before attributing a 429 to Router;
an upstream error envelope alone does not identify which capacity was reached.
For an on-demand diagnostic run, set `CODEX_ROUTER_WEB_MCP_TRACE=1` in Router's
launch environment before starting it. Full trace distinguishes SDK handler
arrival, wrapper rejection, discovery, invocation start and the actual paired
result. Receipts contain fixed categories, timestamps and a turn-token digest,
without tool arguments, outputs or credentials. Arrival occurs after
HTTP/session/protocol validation; its absence alone does not identify a ChatGPT
safety decision. Invocation start does not prove native execution was accepted.
The fixed `turn-not-active` diagnostic means the supplied token was rejected
before admission; no invocation from that request was accepted. It does not
disclose another turn's token or authorize replay. Failures after admission keep
their generic uncertainty response, even if they carry the same internal code.

The listener always emits a content-free `protocol-rejected` receipt for its own
listener guards and SDK HTTP errors. It contains only fixed code, status, method,
`sessionPresent` and `sessionRecognized` categories; no session identity, request
body, headers or URL is retained. A loaded ChatGPT page does not prove its
connector session remains usable. Cached sessions can receive 404 after a listener
restart or ten minutes idle; explicit client initialization establishes a new
session. These observations do not establish that a particular live site error
was caused by session expiry, and never authorize an uncertain action retry.

## Immediate Stop

Immediate browser Stop needs both the interrupted conversation's native context
and enough time to confirm that its exact Stop button disappeared. Ordinary tool
calls receive canonical session/turn metadata and sandbox authority; a stock local
Interrupt hook supplies only the thread ID. A direct browser hook therefore cannot
recover that context by itself. The earlier direct-hook failure is recorded in
the [dated verification evidence](../history/2026-10-17-web-saved-chat-verification.json).

The optional Router MCP adapter retains the actual originating browser operation's
metadata for fixed cleanup in the same official Node REPL child. It preserves
opaque sandbox and launcher values and refuses conflicting observed authority;
it does not infer newer host policy from the hook. A separately trusted user
Interrupt hook calls the adapter's own callback with the host's maximum
three-second timeout. The shared contract reserves transport and terminal-receipt
headroom within that deadline and waits on the same inactivity predicate after
one Stop click. After generation proof, click admission reserves the same minimum
read and transport headroom as readiness. The click preserves a read allowance,
and its initial confirmation uses the original deadline.
Fast transitions return immediately. If the actual child terminal proves an
acknowledged click, retained binding and recognized still-active controls, the
callback may admit exactly one read-only follow-up before its deadline. Bundled
native callbacks already queued must reach their actual terminals first. This
request has a ten-second native allowance and a 9.5-second browser read budget;
it cannot click Stop, mark handoff, or create a fresh controller. It requires the
same live binding, ledger tuple, generation and acknowledged in-binding receipt.
The hook returns an explicit pending result if this read has not finished by its
original deadline. Only its actual terminal inactivity proof can later produce
the single confirmed event. New ownership, native work or a late lifecycle callback
invalidates the pending confirmation. Failed or uncertain clicks cannot admit it.
A larger configured hook timeout cannot extend the
[host limit](https://learn.chatgpt.com/docs/hooks#config-shape).
Elapsed time never supplies confirmation.
Only that matching trusted callback authorizes Stop. Bundled one-second callbacks
keep their original messages and cancellation scope; their arrival or forwarding
does not expire the originating authority before the trusted callback arrives.
Cleanup waits for actual terminal responses from any already forwarded bundled
callbacks and active browser call before admitting another native operation.
All mutation admission shares the trusted callback's existing deadline. A timeout,
cancellation of cleanup itself, or changed authority prevents admitting further
cleanup actions. Sending cancellation does not prove an in-flight operation ended.

A verified native Send result arms cleanup before the first observation. Its
exact saved URL, tab and generation key can prove the cancellation target while
Router has yet to consume that result. This does not rewrite the delivery ledger
or clear an uncertain Send for context replay. An unconfirmed Send never supplies
cleanup authority and is never repeated.

Stop verifies that the exact owned generation is unique and latest, marks its
saved tab for handoff, then attempts the semantic Stop click at most once. Its
locator includes that generation condition when the browser resolves the action.
`src/web-browser-state.mjs` owns the page controls and the shared Stop predicates.
Interrupted continuation uses those same predicates and rechecks the generation
in its final snapshot before transferring browser ownership. Its in-binding
receipt is shared by native Interrupt cleanup and interrupted continuation.
Cleanup records the generation-bound dispatch before awaiting the click and
retains acknowledgement only after SDK success and an ownership recheck. This
preserves the witnessed composer transition for continuation even when the page
still marks the turn incomplete, and prevents a rejected or uncertain click from
being repeated. A fresh cleanup controller does not manufacture an ordinary
browser binding or take a diagnostic event receipt as authority. Before Send,
continuation requires an idle composer and has no authority to stop an unknown
generation. Ordinary continuation omits this recovery-only program source.
Readiness and confirmation use the same conditional semantic locator. Accessible
names, visibility and cardinality come from the public browser SDK; Router does
not classify those matches again from raw `aria-label` values. A hidden mounted
Stop control does not block the idle predicate. Duplicate semantic controls still
prevent confirmation. Each accepted conditional body is read with its URL and
generation state in one synchronous DOM projection. An unconditional body read
can supply failure diagnostics, never inactivity proof.
URL, generation state and Stop visibility come from one synchronous DOM read,
so a later URL request cannot make a stale snapshot appear current. A
hidden or temporarily missing button alone does not prove inactivity. Success
requires hidden Stop plus either the same generation's explicit complete state,
or an observed composer transition after an acknowledged click: the exact
**Start Voice** control was absent immediately before the click and is uniquely
visible afterward. The second path proves that ChatGPT returned its composer to
idle; it does not assert a completed answer or remote transport closure. A click
error or a no-click observation still requires the explicit complete state.
Readiness uses a shared conditional locator wait followed by a coherent ownership
and state read. If the public SDK caps that wait before the original deadline,
or its condition changes before the read, Router can rearm the same condition
within the remaining budget. Only recognized original SDK timeout reasons permit
rearming after a rejected wait; other errors receive one decisive state read.
Rearming adds no sleeps or Stop clicks. The wait itself never grants success.
If the click rejects after settling, cleanup can still read the complete state;
an observed inactive generation is reported with its action error preserved,
rather than pretending the click acknowledged or repeating it. Retention acknowledgement
and actual tab survival are separate evidence; live checks confirm survival.

Browser work and readback use the remaining native execution budget.
Read admission reserves time for follow-up work; accepting a completed read uses
the actual deadline and rechecks authority, without charging that reserve again.
Some public SDK operations have no per-call timeout, and failed clicks can perform
additional SDK diagnostics before rejecting. A request that does not settle within the host
deadline remains unconfirmed; cleanup does not race it with another UI action.
The public browser API cannot make the generation predicate atomic with native
pointer dispatch; a concurrent manual replacement during that final input boundary
remains a platform limitation rather than a guarantee supplied by Router.

The native execution allowance and terminal receipt deadline are separate. The
adapter waits for the terminal result through the remaining original callback
budget, including after the native execution allowance expires; it does not give
the browser more execution time. No terminal reply by that deadline is an
acknowledgement timeout, rather than an observed native error.

An internal request remains owned until its actual terminal reply or child closure,
even after local retirement. Late replies are consumed and recorded as historical
evidence; they cannot produce a second hook response or renew cancellation authority.
Another adapter cleanup cannot start while an earlier one is actually unsettled.

An unconfirmed native cleanup records whether the child returned an RPC error,
a tool error, an invalid result, or no response. Diagnostics retain only numeric
RPC codes, fixed runtime failure signatures, known JavaScript error classes/kinds and
bounded text size/digest; arbitrary error text and private payloads are omitted.
These observations locate a failed boundary and do not establish that Stop ran.
Stop readback also records a fixed state category and bounded counts for Stop,
idle, unrecognized and `aria-labelledby` controls, plus nullable visibility,
recognition and completion flags. A new read clears the previous values; missing
or rejected observations remain unknown. Predicate-backed reads leave counts
they do not observe as null; they do not infer counts from label attributes.
`invalid_controls` distinguishes rejected
control markup from `unconfirmed_readback`, where the accepted view supplies no
inactivity proof. These diagnostics retain no control labels or page content and
do not relax Stop confirmation.

The unmodified official CLI adapter path has
[dated Stop and same-chat continuation evidence](../history/2026-10-19-web-stop-adapter-verification.json).
The record covers the all-ordinary configuration after a normal Codex restart,
with the same saved chat, tab and binding retained. Its live check used one
Instant Web primary route; it does not individually certify every Web model.

## Independent verification

Keep the following checks separate so a failure identifies its own boundary:

1. **Policy and transport:** run the affected Node tests for ownership, one-click
   behavior, authority changes and callback deadlines. These controlled fixtures
   do not establish browser SDK or current ChatGPT markup compatibility.
2. **Rendered browser contract:** run the installed SDK against the isolated
   fixture below. This checks real role matching, XPath, visibility and locator
   waits without ChatGPT, a connector, saved history or a human Stop press.
3. **Recovery:** after a restart or recovery change, send one short recall request
   in the approved saved Web chat. Require completed native delivery, the prior
   marker recalled without supplying it, the same saved URL and no uncertain Send
   or unresolved action. A failure before Send is a recovery failure; no Stop
   trial has occurred. Do not start a long response until this passes.
4. **Live Stop:** start generation in that established chat, press Codex Stop once,
   and correlate the interrupted native turn with its exact adapter receipt and
   observed tab retention. Acknowledged click, confirmed inactivity and tab
   survival are distinct facts. Report an unavailable confirmation as unknown.
5. **Continuation:** send a separate short recall request after Stop and require
   completed delivery in the same saved URL, tab and native binding identity.
   Missing REPL handles may use the [same-tab binding restoration](#ownership-and-recovery)
   above. Do not resume the interrupted work or supply the marker in the request.

Run native-tool verification separately when the tool path changes. A recovery
check does not need a native command, and a browser-contract fixture does not
need a tool connector. Reuse passing checks while their relevant inputs remain
unchanged; documentation edits do not require another manual Stop trial.
Verification requires exact native tool identities and call kinds, unique call IDs,
matching output kinds and call-before-result ordering. An ID prefix or a tool-name
suffix alone cannot establish execution identity.

### Automatic agent-run verification

Use the maintained helper for live checks in an explicitly approved disposable
Codex Web chat. The agent drives the existing app tools and native UI; no human
Stop press, extra inference controller, runtime patch or special app launch is
needed. This is an on-demand Desktop check, not a headless CI command or a check
to add to ordinary conversation turns.

```powershell
npm run verify:web -- prepare --thread <approved-chat-id> --output generated/NEW
npm run verify:web -- prompt --run generated/NEW/run.json --phase native
npm run verify:web -- wait --run generated/NEW/run.json --phase native --turn <native-turn-id>
```

For model qualification, prepare with `--model <exact-web-slug> --effort <level>`.
Supply both together. Each phase then requires the native turn's exact model and
effort and the matching browser family and Power in its successful Send. Use that
same model and effort when sending every phase; a passing Instant run does not
qualify a Thinking or Pro route. Receipts retain only registry-known identities
and bounded selection values. The helper accepts the app's leading model-switch
instruction envelopes without treating them as tool results.

Preparation creates a fresh synthetic file and marker. Send the generated prompt
to the approved chat with the native app tool, then pass its exact turn identity
to `wait`. Repeat `prompt` and `wait` for `recall`, then `ready`. The latter uses
read-only connector discovery before a long response, so acceptance can be proved
even when ChatGPT does not expose readable answer text until completion.

When `ready` passes, use supported computer use to inspect the selected Codex
chat and click its native **Stop** control once. Prefer an unambiguous current
accessibility control; otherwise use a fresh screenshot of the exact chat and
its visible Stop control. Keep accessibility output limited to the needed native
control; do not print an embedded ChatGPT transcript or its turn tokens. Never
retain screen coordinates or element indices
between runs. Clicking ChatGPT's Stop control or invoking the cleanup hook
directly does not exercise native cancellation and cannot replace this step.

Run `wait --phase stop` with that same native turn identity. Only after its
interrupted-turn event and matching positive adapter receipt pass, send the
`continuation` prompt and wait for its exact new turn. Require the original saved
chat, tab and native binding identity, the marker recalled without supplying it,
and no uncertain Send or unresolved native action. Verified same-tab binding
restoration is allowed only with `bindingRestored:true`, `tabReopened:false` and
`tabNavigated:false`; reopening or recovery navigation fails this check. The
helper writes bounded allowlisted receipts and waits on file changes. Its deadline
performs one final authoritative inspection so a delayed or coalesced notification
cannot overwrite terminal evidence with a timeout. Pending evidence alone reaches
the failure deadline. It does not replay a failed action or change keys,
hook trust, runtime selection, protected ledgers or rollback copies.

If sign-in, tool approval, an account safety block or ambiguous native UI prevents
the next step, report that phase as blocked or failed. Do not substitute a direct
browser cleanup or mark the check passed. Reuse completed offline and rendered
browser checks while their relevant inputs remain unchanged.

Start the fixed loopback fixture server in a normal Windows user terminal:

```powershell
node scripts/test-web-stop-browser.mjs --serve
```

It prints `fixtureUrl` and serves only the test HTML. In the current official
browser REPL, import `scripts/test-web-stop-browser.mjs` by its absolute file URL,
create a disposable blank tab with the documented SDK, and call
`runWebStopBrowserContract({ tab, fixtureUrl })`,
`runWebObservationBrowserContract({ tab, fixtureUrl })` and
`runWebSendBrowserContract({ tab, fixtureUrl })`, then
`runWebLifecycleBrowserContract({ tab, fixtureUrl })`. Require every returned row's
`passed` value to be true. The harness refuses an existing non-fixture tab before
navigation. Close that tab and stop the fixture server afterward.

The cases cover hidden mounted Stop, accessible names from `aria-labelledby`,
name normalization, ambiguous Stop/idle controls, a replacement generation,
the acknowledged Stop-to-idle transition, missing positive inactivity evidence,
and explicit completion. Observation cases exercise the same SDK-backed profiles
used in production, including labelledby Regenerate controls, temporary-mode
rejection and quoted-content exclusion. Fixture transitions use actual button clicks, not
sleep-driven state changes; timeouts are failure bounds. These checks expose SDK
and markup assumptions. Send cases use explicit fixture buttons to publish a
marker and then its UUID, verify the actual shared production locator and
projection, and reject duplicate, superseded and historical anchors. No sleep
publishes those state transitions. The live check establishes the current ChatGPT
path. Neither guarantees compatibility with arbitrary future updates.
Lifecycle cases cover delayed control hydration, duplicate or temporary home
controls, wrong-origin rejection, checkpoint rendering and completion, duplicate
or superseded recovery identities, and exact URL waits before and after navigation.

## Adapter installation and rollback

To install the adapter, first collect a local manifest from the current configured
official runtime. Its version-1 shape is below; angle-bracket values describe
fresh observations, not values to copy into an installation:

```json
{
  "version": 1,
  "node": {
    "path": "C:\\<current-runtime>\\node.exe",
    "sha256": "<fresh 64-hex SHA-256>",
    "authenticode": {
      "status": "Valid",
      "signerSubject": "<observed OpenAI OpCo, LLC signer subject>",
      "signerThumbprint": "<observed exact signer thumbprint>"
    }
  },
  "officialCli": {
    "path": "C:\\<current-runtime>\\codex.exe",
    "sha256": "<fresh 64-hex SHA-256>",
    "authenticode": {
      "status": "Valid",
      "signerSubject": "<observed OpenAI OpCo, LLC signer subject>",
      "signerThumbprint": "<observed exact signer thumbprint>"
    }
  },
  "officialNodeRepl": {
    "path": "C:\\<current-runtime>\\node_repl.exe",
    "sha256": "<fresh 64-hex SHA-256>",
    "authenticode": {
      "status": "Valid",
      "signerSubject": "<observed OpenAI OpCo, LLC signer subject>",
      "signerThumbprint": "<observed exact signer thumbprint>"
    }
  },
  "runtimeModule": "C:\\<configured-browser>\\scripts\\browser-client.mjs",
  "sdkPackageJson": "C:\\<matching-router-source>\\node_modules\\@modelcontextprotocol\\sdk\\package.json",
  "threadIds": null
}
```

Run this PowerShell recipe from the matching Router source root, with its
dependencies installed. One Node invocation discovers the configured anchors,
asks the existing read-only signature helper for their actual signatures, hashes
their current bytes, and confirms that discovery is still current before saving
`adapter-build-manifest.json` as BOM-free UTF-8. Collection writes only that local
manifest; it does not install an adapter or change settings, hooks, environment,
services or trust. Choose an unused output filename if keeping an earlier manifest.

```powershell
@'
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { discoverWebRuntimeAnchors } from "./src/web-runtime-refresh.mjs";

const discovery = discoverWebRuntimeAnchors({ sourceRoot: process.cwd() });
const { anchors } = discovery;
const fields = ["node", "officialCli", "officialNodeRepl"];
const paths = fields.map(field => anchors[field]);
const { pwsh } = await import("./src/powershell.mjs");
const inspection = spawnSync(pwsh, ["-NoLogo", "-NoProfile", "-NonInteractive",
  "-File", path.resolve("src/web-stop-adapter-env.ps1")], {
  input: JSON.stringify({ action: "signatures", paths }), encoding: "utf8",
  timeout: 20000, maxBuffer: 128 * 1024, windowsHide: true,
  env: Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== "psmodulepath")),
});
if (inspection.error || inspection.status !== 0) throw new Error("Official signature inspection failed.");
let signatures;
try { signatures = JSON.parse(inspection.stdout); }
catch { throw new Error("Official signature inspection returned invalid JSON."); }
if (!Array.isArray(signatures) || signatures.length !== paths.length) throw new Error("Incomplete signature inspection.");
const manifest = { version: 1 };
for (const field of fields) {
  const matches = signatures.filter(item => item?.path === anchors[field]);
  const observed = matches[0];
  if (matches.length !== 1 || observed.status !== "Valid"
      || typeof observed.signerSubject !== "string" || !/OpenAI OpCo, LLC/u.test(observed.signerSubject)
      || typeof observed.signerThumbprint !== "string" || !observed.signerThumbprint) {
    throw new Error(`Expected one valid OpenAI signature for ${field}.`);
  }
  manifest[field] = { path: anchors[field],
    sha256: createHash("sha256").update(readFileSync(anchors[field])).digest("hex"),
    authenticode: { status: observed.status, signerSubject: observed.signerSubject,
      signerThumbprint: observed.signerThumbprint } };
}
manifest.runtimeModule = anchors.runtimeModule;
manifest.sdkPackageJson = anchors.sdkPackageJson;
manifest.threadIds = null;
discovery.assertCurrent();
writeFileSync("adapter-build-manifest.json", `${JSON.stringify(manifest, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
'@ | node --input-type=module
if ($LASTEXITCODE -ne 0) { throw 'Manifest collection failed; do not install a partial or older candidate.' }
```

Missing or conflicting configured anchors must stop collection. Repair the
configuration deliberately or prepare a reviewed explicit manifest; do not select
a cache directory by age, reuse historical hashes or thumbprints, or bypass trust
checks. Review the resulting paths, observed signers and intended thread scope.
`threadIds: null` enables ordinary Web conversations; for a restricted trial,
replace it with a nonempty array of exact existing Codex thread UUIDs. The adapter
excludes subagent metadata. Credentials and tunnel keys do not belong in this file.

Collection is an observation, not approval or activation. The existing installer
is the authoritative full path, byte, signature, SDK and scope validator. Invoke
the separate installation stage only after that review:

```powershell
.\model-router.ps1 codex web stop install-adapter .\adapter-build-manifest.json
```

The installer returns its activation result. Use `web status` for optional
combined diagnostics; a second `adapter-status` call is unnecessary.

The installer builds its code and launcher at a unique final path in private
durable Router state, avoiding a directory rename while Windows may hold the
compiled executable open. The path contains the content generation plus a unique
suffix; the verified ownership receipt selects it only after the complete build
passes validation. Completed builds are authenticated in the private
`web-stop-adapter/build-retention.json` index before activation, so a later
successful install can retire a completed candidate left by a failed refresh.
Outgoing cached-launch custody is recorded before changing either User selection;
failure to publish that custody stops activation before global changes.
Unknown or incomplete directories remain preserved. Existing hash-only generations
remain valid for reuse and rollback. It
preserves the original User `CODEX_CLI_PATH` selection, including an unset value,
and overrides only `CODEX_NODE_REPL_PATH`. The inspected CLI identity records
compatibility; the adapter does not pin the whole app to that CLI build. Updating
an older owned installation releases its CLI pin back to the original selection.
Foreign changes are preserved, and unrelated hooks are untouched.

After a successful installation or coordinated refresh, the installer automatically
removes obsolete authenticated builds while holding the same ownership lock.
It keeps the selected build, the immediately previous build, and every adapter
bound to a physically retained runtime rollback set, including archived recovery.
New runtime snapshots record the original adapter identity before refresh;
legacy snapshots resolve through accepted Web receipts for their exact source
commit. Missing or conflicting custody defers cleanup rather than guessing by age.
Rollback source checkouts, runtime snapshots, deployment records and conversation
state are never cleanup targets.

A fresh native process census protects live launchers, bridges and descendants.
Native Codex host generations that may cache an older launch selection also retain
that build until those hosts exit, even if their JavaScript kernel has closed.
Current and baseline environment selections remain protected. Incomplete process
proof, changed files, foreign files, linked paths or pending deployments retain
their builds. Cleanup uses no idle timer and never terminates a process.
The install/refresh result reports `cleanup.status`, removed and retained builds,
and a reason when cleanup is deferred. Cleanup failure preserves the accepted
installation; rejected or compensated refreshes never run deletion.

The launcher retains a separate Windows kill-on-close job for each official
JavaScript endpoint. Primary native `node_repl` endpoints use the Web Stop bridge.
A positively recognized nested official Computer Use bootstrap may launch the
same verified official REPL directly inside that job, avoiding an unnecessary
Node bridge. This recognition checks the paired runtime, actual parent bootstrap
and scoped CUA initialization settings. Missing or changed evidence retains the
full bridge. It does not broaden Stop authority, change the primary Web route,
patch the official plugin or share a kernel between endpoints.

`model-router.ps1 codex web processes` joins bounded private process receipts
with one fresh Windows process census. The launcher's native creation times and
lifetime UUID bind observations to actual process generations; PID alone is not
ownership. Canonically observed native metadata supplies chat associations
without retaining prompts, code, tokens, URLs or sandbox payloads. Cancellation
does not establish idleness until the actual child call reaches a terminal state.
Missing associations, incomplete receipts, reused PIDs and unknown native
identities remain protected. These observations diagnose a session; they never
authorize process termination. A live idle kernel still owns retained JavaScript
state and closes through its native owner's EOF/transport shutdown. The report
does not add an idle timer or an external endpoint-release service.

If the saved browser runtime or tunnel configuration changed, also use the
[guarded Router restart](../INSTALL.md#replacement-and-drain) to reload that
configuration before live verification. A Codex restart only reloads the adapter;
it does not restart Router's already initialized Web services.
Review and trust **Stopping ChatGPT Web generation through Router adapter**
in Codex Settings → Hooks, then fully quit and reopen
Codex normally. No external Web launcher or special startup script is needed.
Verify actual Stop and same-chat continuation after restart; configuration and
offline tests alone do not establish live cancellation.

The resident helper version covers only its retained reply, view, observation and
DOM dependencies. Picker-only labels and controls are separated from both the
resident configuration and its version inputs. Separately shipped selection,
Send and recovery programs do not change that helper version. The resident
controller captures frozen default selectors once. Compact observation
and retention programs carry only differing selectors; each call merges them
without changing those defaults. Program decoding expands the effective selectors
only after exact source qualification, preserving Stop checks and custom overrides.
The managed adapter contains an immutable browser-code snapshot and recognizes exact Router Send and
observation programs. Send qualification acquires pending cleanup authority before
the first observation. Changes to selection, Send or recovery can keep the existing
adapter only when its installed qualifier still accepts the generated Send,
observation and retention programs. Check those programs before deployment; an
unchanged resident helper version alone does not establish adapter compatibility.
Changes to the adapter's waiting behavior also require its matching rebuild and
restart, even when an older qualifier accepts the new observation options.
Changes to observation, shared reply or ownership helpers, or Stop cleanup need
the supported adapter installer from the matching Router source and a full Codex
restart. An unchanged managed hook retains its trust. The exact owned older
ten-second hook is updated to the current three-second definition; review and
trust that changed definition in Codex before verifying Stop. Preserve a compatible
Router source, adapter generation and private configuration for rollback;
rolling back launch selections alone restores the original installation baseline.

After an app update removes old runtime files, use a fresh manifest for the current
signed CLI, Node, Node REPL and public browser module. Replacement verifies the
retained adapter's own protected files without requiring the deleted old app
files; the new candidate still needs complete signature and hash verification.
Refresh the saved Web configuration too if its browser module path changed.
Runtime anchors are rebound deliberately before restart, never during an active
browser call.

`model-router.ps1 codex web refresh-runtime` plans that refresh from the configured
Node REPL command, its paired Node executable, and the configured trusted browser
service. It uses the existing CLI identity resolver and the installer's candidate
validation. Missing or conflicting configured anchors require an explicit
`--manifest`; cache-directory age does not establish runtime authority.
Refresh requires enabled saved Web settings and an existing owned adapter receipt.
Maintenance status separates structurally valid saved settings, retained adapter
ownership and external runtime availability. It validates the current candidate
once through the refresh planner rather than first checking the obsolete cohort.
An absent old runtime does not become an ownership conflict; invalid signatures,
changed protected artifacts and foreign launch selections remain separate failures.
Its `--manifest` input cannot bootstrap the first installation or provide a
standalone first-install validation mode; use the collection and installation
stages above for initial setup.
`--apply` coordinates adapter replacement, saved browser configuration and the
existing guarded service restart. It preserves connector/tunnel identities,
capabilities and runtime-key storage. It preserves an unchanged hook definition;
`hookDefinitionChanged` identifies the owned hook update requiring renewed trust.
The current generation
remains fixed during admitted calls, and failed refreshes preserve or restore
still-owned prior state. A reported Codex restart is needed to load the new adapter.
Normal online refresh requires explicit known-idle Web counters from the serving
Router, including the gaps between native HTTP requests. Forced maintenance can
retain uncertain Sends when the authenticated closed drain reports zero active
requests, known zero active turns and unresolved actions, and finite nonnegative
uncertainty. It additionally requires a fresh complete Windows process census
showing no full Codex/ChatGPT host, managed adapter, or official process beneath
either runtime's CLI/Node/browser roots, including code-mode hosts and descendant
tool processes. The old cohort comes from the retained protected
adapter manifest, even when its external app files were removed; the validated
new candidate owns the current anchors. Generic Router Node processes are not
browser-child proof. Inaccessible or incomplete process identities fail closed.
HTTP request completion and cancellation events alone never prove child exit.
Rejected process proofs retain bounded process IDs, creation ticks, known process
names, image-path hashes, match reasons and ancestry from the rejecting census.
Refresh identifies the pre-drain, post-drain or pre-mutation checkpoint. No
command text or executable paths are retained in these diagnostics.
The census distinguishes positive exit from denied live inspection. The
registered SYSTEM sandbox broker is verified through Windows service/registry
ownership, its package image and service-manager ancestry; it is not an app/tool
client that must exit. Its actual tool descendants remain relevant and no service
is stopped for maintenance.
The census retains every process row and ancestry. It rejects a parent link when
independently observed creation times prove that the
child predates the current parent PID. Missing clocks preserve conservative
ancestry; this proof never substitutes for native process identity.
Native generation inspection
is limited to conservative runtime/name/path candidates, incomplete rows and
their descendants; positively unrelated rows still remain in the census. This
reduces repeated Windows process opens without treating incomplete identities as
exit proof. Scheduled-launcher checks query only `wscript.exe` rows before matching
the registered launch command.

The coordinator validates protected conversation ledgers with the runtime's shared
durable-risk projection, rejects every unresolved native action even when its
record is not loaded by the serving Router, requires durable evidence for each
reported uncertain Send, and verifies
their original hashes at selection changes and after reload. It never clears an
uncertainty bit or replays Send.
Historical V1 history fields remain opaque and byte-preserved when the risk
projection is valid. The full resume validator retains its stricter current
history/binding requirements; preservation does not make older history executable.
Only exact UUID mapping filenames carry current conversation risk. Protected
bounded regular recovery sidecars are hashed and preserved as opaque bytes;
their historical contents never become executable state. Links, directories and
unreadable sidecars remain failures, and changes to either mappings or sidecars
withhold maintenance acceptance.
The forced restart revalidates closed admission,
the same Web counters and the live owned Router process before bypassing only its
redundant drain; it cannot force a newly opened admission state. Recovery still
requires the ordinary known-zero Web proof before restoring prior state;
new or uncertain work defers compensation and retains the refreshed generation.
Older drain replies establish neither the normal proof nor this forced exception.
The [independent maintenance entrypoint](../CHATGPT-WEB.md#refresh-after-a-codex-update)
uses the existing protected WMI worker/request/result lifecycle to await a full
normal quit, with actual exit handles followed by a fresh complete census. It
validates the reviewed clean candidate before waiting and after exit, refreshes
before the existing in-process guarded checkout deployment, and applies a final
adapter plan only if changed. The initial refresh compares its own prepared
candidate with the reviewed plan before effects; the final plan must retain that
official runtime cohort. Acceptance records the actual final identities and the
underlying deployment's acceptance and durable rollback receipts.
Its fixed `scope: "installation-and-runtime-readiness"` and
`liveWebVerification: "required-after-reopen"` distinguish this structural
acceptance from live Web qualification. After reopening Codex, verify a current
Web turn, native tools, Stop and continuation in the retained saved chat before
claiming those paths work. An accepted deployment remains accepted if a later
live Web check fails, with its existing rollback custody preserved.
The worker retains its verified official-runtime discovery only within that
maintenance transaction. Final inspection revalidates the original configuration
and runtime identity alongside current protected adapter ownership. Codex's cached
MCP command may still name the replaced adapter while the app is closed; it is
not rediscovered as a foreign command mid-transaction. Changed configuration,
runtime files or launch selections still fail, and standalone discovery does not
accept old adapter entries. Before deployment, the configuration owner supplies
the exact input and expected output hashes of its managed configuration update.
Only accepted underlying deployment may hand off that exact publication to final
inspection, with the original MCP runtime anchors unchanged. Other configuration
edits remain failures.
The successful underlying checkout deployment publishes its ordinary protected
completed owner immediately, independently of the outer Web result. Existing
recovery discovery therefore retains backup custody even if a later Web check fails.
An early reopen aborts before the next selection change. The optional
`-ReopenCodexOnSuccess` records the registered desktop package, manifest and
AppUserModelId at preparation. After all acceptance is validated, the completed
success is durable and the deployment lock is released, it revalidates that exact
registration and invokes Windows registered-app activation with no app arguments.
The separate reopen outcome cannot roll back accepted deployment. Other flows
and this command without the flag never auto-launch Codex. No runtime patch or
global startup hook is involved. Retained generations are preserved for recovery;
removed official runtime files mean the old adapter alone is not a usable Web
rollback, and its live recovery must be verified separately.
The explicit `stop install-adapter` command routes an installed, locally owned
replacement through this same coordinator, including its manifest validation and
browser update. Unresolved ownership or prepared recovery is rejected before
replacement; a first install keeps its existing strict setup prerequisites.

```powershell
.\model-router.ps1 codex web stop adapter-rollback
```

Rollback restores only still-owned launch selections and removes only the owned
adapter hook, preserving foreign edits and the staged files. Fully quit and reopen
Codex afterward. A Codex update needs a fresh compatibility check
for the selected official executables and browser runtime.
