# Sources, versions and interface demonstrations

## Evidence before the script

Use official documentation, original papers, data published by whoever is responsible for it, and primary sources suited to the subject. A third-party tutorial can suggest a question; it must not replace verifying a specific software behaviour.

For interpretive subjects, gather sources able to support the readings you present, and distinguish consensus, dispute and hypothesis. An animation does not turn an interpretation into a fact.

When you receive material from the user, record its role: content source, curriculum to follow or visual reference. A beautiful screenshot does not authorise attributing to it facts that do not appear in it.

## Source record

Keep `sources.json` in the work folder. Record only evidence you used:

```json
{
  "sources": [{
    "id": "intervals-manual",
    "title": "Official manual: intervals",
    "url": "URL actually consulted",
    "accessed": "local date of the consultation",
    "version": "version identified in the document",
    "supports": ["which period is processed", "when it becomes eligible"],
    "limitations": ["example does not cover manual triggers"]
  }],
  "assets": [{
    "id": "history-screen",
    "sourceId": "interface-manual",
    "path": "assets/history.png",
    "kind": "official-screenshot",
    "licenseOrPermission": "verified licence or grounds",
    "edits": "cropped; no change to the content"
  }]
}
```

The explanatory texts above are authoring fields, not values that may remain in a final record. Fill them with the real evidence. Do not invent a version or a licence.

Tie sources to the screens and statements that depend on them, through each screen's `sources` field; the player shows them in the **Sources** panel, together with the full library. Never write the citation in the scene: no “Source: …”, section number or consultation date on the screen. Avoid dumping dozens of links unrelated to the content.

## Pin the version you demonstrate

1. Identify the version in the document or in the real environment.
2. Record the consultation date.
3. When there is versioned documentation, prefer the URL of that version.
4. If you only use `stable`, say that the address may change in the future.
5. Check imports, control names and parameters against the same reference.
6. Treat plugin and provider versions separately from the main product.

Screenshots in a manual may show an old build, even when the page carries a new number. Say “screenshot published in the documentation for X”, unless the image itself or the environment proves the build.

Do not mix code from one version, a screen from another and a procedure from a third without explaining the difference that matters to the learner.

## Choose the kind of demonstration

| Kind | When to use it | Mandatory identification |
|---|---|---|
| Your own real screenshot | The exact position of the control matters and you have authorised access | Environment and version observed |
| Official screenshot | The manual documents the screen and the path | Source, document version, possible build difference |
| Mock (reconstruction) | Show the tool or situation as the learner finds it | “simulation” badge on the mock; formats and names verified |
| Conceptual model | The mechanism behind the screen needs explaining | “Conceptual model”; scope |
| Executed code | The relevant environment was really used | What was executed and with which dependencies |
| Reference code | It was not executed in the product | “Not executed in this environment”; how to verify |

A reconstruction can follow the verified control names faithfully without copying the whole look. Do not invent an interface that looks official and present it as a screenshot.

## Operation script

For each operational task, document:

```text
Learner's intention
→ required initial state
→ verified path to the control
→ exact action
→ observable result
→ how to check the result
→ how to diagnose a common divergence
```

Example specification, without assuming a product:

- Intention: inspect a run that failed.
- Precondition: the run list contains the example.
- Path: list → run → instance → logs, if confirmed in the source.
- Action: select the correct run and attempt.
- Evidence: the identifier and the message match the case.
- Divergence: if the screen does not show the tab, check version and permissions.

Saying only “click the run button” is not a complete demonstration.

## Cursor and annotations

The cursor is an attention instrument. It should go to the control, stop, indicate the action and wait for the result. Do not let the cursor cross content without a purpose.

For annotations on screenshots:

- Keep an original copy.
- Record the crop in normalised coordinates.
- Do not cover the text or result you are explaining.
- Use callouts outside the control, with a short leader line.
- Enlarge the region when the control becomes too small to read.
- Derive the callout's position from the rectangle actually measured in the image.

The cursor and zoom recipe is in [motion recipes](06-motion-recipes.md).

## Differences between versions

Show a comparison when it changes what the learner does: a renamed control, a changed import, a new default behaviour or a removed feature. The comparison must explain the consequence and the verified equivalent path.

Do not turn every lesson into a chronology of releases. If a difference does not affect the objective, record it as an optional note.

## Reproducible examples

Separate:

- Syntax parsed.
- Pure logic executed.
- Integration simulated.
- Real execution in the tool.
- Verification in production.

These kinds of evidence are not interchangeable. A test that strips decorators to run Python functions does not prove that the scheduler can discover or execute the workflow.

When you deliver code:

1. State dependencies and reference version.
2. Show where to save it and how to start the lab.
3. Define expected inputs and outputs.
4. Include a normal case and a relevant error case.
5. Say what the real test proved.
6. Avoid requiring paid services to observe a concept that can use local data.

The lab must not install or modify the learner's accounts on its own. Building the material and running an isolated local demonstration are different activities from operating external systems.
