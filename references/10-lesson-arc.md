# The arc of a flawless lesson

This guide describes **the shape** of an excellent lesson, whatever the subject. It was drawn from lessons that worked and lessons that failed. Follow it as an engineering structure: each part has a function, an input and an output. If a part is missing, the lesson is visibly worse, even when the content is right.

`examples/dns/` shows a complete instance (brief, script, sources and lesson). Study the **process** it records; do not copy the theme, the colours or the drawings.

## 1. The seven decisions that come before any screen

Make and record these decisions in `brief.md` (form in `templates/brief.md`). Without them, the script comes out generic.

| # | Decision | Question it answers | Good example | Bad example |
|---|---|---|---|---|
| 1 | **Observable outcome** | What will the learner do at the end that they cannot do today? | “Given a site name, explains in order who asks whom and predicts the effect of the cache” | “Understand DNS” |
| 2 | **Single case** | Which concrete example runs through the whole lesson? | `padaria.com.br → 203.0.113.42` from beginning to end | A new example on every screen |
| 3 | **Everyday moment** | Where has the learner already met this without knowing? | Typing an address and the page opening | “DNS is a distributed system…” |
| 4 | **Reveal** | Which fact surprises and motivates the rest? | The answer is not a page: it is a number | A definition |
| 5 | **Real proof** | How does the learner see that the drawing is true? | `dig +trace` shows the same chain | None; the drawing is the only evidence |
| 6 | **Variation and failure** | What changes when a condition changes? How does it break? | Cache/TTL; name that does not exist (NXDOMAIN) | Only the happy path |
| 7 | **Boundary** | What is left out, and where is the simplification stated? | “Freshly started resolver” said in the sentence; DNSSEC left out | Simplifying without saying so |

The **single case** is the most important decision. It lets each screen reuse what the learner has already seen: the same names, numbers and colours. Choose readable, coherent values (e.g. documentation IP addresses, round values). Compute every result before drawing.

## 2. The arc in eight movements

```text
1 HOOK        → 2 REVEAL     → 3 VOCABULARY  → 4 MODEL  → 5 MECHANISM
→ 6 REAL PROOF → 7 PRACTICE (predict · vary · diagnose) → 8 CLOSING
```

| Movement | Function | Screen kinds | Done when |
|---|---|---|---|
| **1 Hook** | Place it in daily life and open a question | `opening` | In 3 s the learner recognises the situation and sees the question (“?”) |
| **2 Reveal** | Show, in the real tool or situation, the hidden fact | `mock` | The step's final sentence reveals something the person did not expect |
| **3 Vocabulary** | Name the parts, one at a time, with a drawing | `explain` (1 term per step) | Each term has its own drawing and appears before it is used |
| **4 Model** | Show the static structure: who is who | `explain`, `diagram` | The learner can point at each part in the drawing |
| **5 Mechanism** | Show the process, one event per step | `diagram` (5–8 steps) | Each Continue shows one cause and its effect; there is a visible counter or state |
| **6 Real proof** | Reproduce the mechanism in the real tool or data | `mock` | The sentence makes the link explicit: “it is the same chain as in the drawing” |
| **7 Practice** | Use the model: predict, vary, diagnose | `practice`, interactive `diagram` | At least one question of each type at depth ≥ 2; at least prediction and failure at depth 1 |
| **8 Closing** | Tie back to the hook | `summary` | The last sentence returns to the situation of the hook |

### Variations by depth

| Depth | How the arc grows |
|---|---|
| 1 | The whole arc once, with one central mechanism; 10–14 screens |
| 2 | Whole arc + a second turn of mechanism (a variation or an inner layer) with its own proof; 18–26 screens |
| 3 | Two or three chained mechanisms, each with a mini-arc (vocabulary → mechanism → proof → practice), plus operation and diagnosis of real failures; 30–40 screens |

A deeper arc does **not** shorten the hook or the reveal: it adds turns.

## 3. The same arc in very different subjects

The examples below show that the arc does not depend on software. Use them to calibrate; do not copy.

| Movement | Compound interest (finance) | Photosynthesis (biology) | Revolution of 1789 (history) | Merge sort (algorithm) |
|---|---|---|---|---|
| Single case | R$ 1,000 at 1% a month for 24 months | A bean plant leaf in the sun, from 6 am to 6 pm | Paris, 14 July, and a baker of the Faubourg Saint-Antoine | The list [38, 27, 43, 3, 9, 82, 10] |
| Hook | “Why does card debt grow so fast?” | “Where does the mass of a tree come from?” | “Why did a whole city go to an almost empty prison?” | “How do you sort a million names without waiting hours?” |
| Reveal (mock) | Card statement: interest on interest in the month 2 line | Van Helmont's experiment: the soil lost almost no mass | Price of bread in July 1789 (period source) | Measured time: naive sort × merge sort on the same data |
| Vocabulary | principal, rate, period, total amount | stoma, chlorophyll, glucose | Third Estate, Assembly, Bastille | split, merge, sublist |
| Mechanism | Month by month, the bar grows on top of the previous one | CO₂ enters, light arrives, glucose leaves, stage by stage | Sequence of events with a stated cause and disputes marked | Splits down to units; merges in pairs, one level per step |
| Real proof | Bank simulator or spreadsheet formula | Chart of CO₂ exchange measured through the day | Passage of a primary document (cahier de doléances) | Comparison count of the executed code |
| Practice | Predict the balance in month 12; vary the rate; diagnose a contract | Predict what happens at night; vary the light; diagnose a yellow plant | Order causes; compare interpretations; spot an anachronism | Predict the next merge; vary the size; find the error in the code |
| Closing | “On your next statement you know where to look” | “The tree is made of air” | “Now the question is: why the Bastille?” | “Now you know why the computer does not take hours” |

In interpretive subjects (history, literature, ethics), the “real proof” is a **primary source** and the mechanism states what is consensus, what is disputed and what is hypothesis.

## 4. Anatomy of a good mechanism screen

The mechanism is where the lesson really teaches. Follow this shape:

1. **Fixed cast:** all the entities enter in the first step, in their final position, in a neutral tone. Nothing changes place afterwards without a reason.
2. **One event per step:** “X asks Y”, “Y answers Z”. The step animates the event and ends at rest.
3. **A single attention mark:** only the element involved in the event gets the attention colour.
4. **Trail:** what has already happened leaves a discreet trace (note, dashed edge, counter). The learner reads the whole story in the last step.
5. **Counter or state:** a number that measures what matters (questions asked, pages read, balance). It changes at the instant of the event.
6. **Causal sentence:** the step's voice tells the cause and effect of the event, with a subject and a verb: “The root does not know the number, but it points the way: ask the .br servers.”
7. **Ends with a synthesis:** the last step sums up in numbers: “It took 3 questions; now the site can be called.”

## 5. Anatomy of a good practice

- **New context, same model:** change the case (another name, another amount, another day), not the rule. Using the lesson's own case tests memory, not understanding.
- **On the drawing:** when the mechanism was taught with a drawing, ask on that drawing (`visual` in `LessonKit.quiz`). It shows the new situation, frozen, without giving the answer away. After Check it plays what really happens, whatever the learner chose, and only then comes the explanation. Watching alone teaches little; committing to a prediction first is what helped in the studies. Example: `examples/flow.html`, where every worker has stopped.
- **After the guided mechanism, never before it.** Without a model to reason with, a prediction is a guess.
- **Three types:** predict (what happens?), vary (what if the condition changes?), diagnose (what went wrong?).
- **Plausible distractors:** each wrong alternative represents a real reasoning error, and the feedback names that error: “8 is what arrived in B, not what was left in A”.
- **Causal feedback:** the explanation goes through the chain again with the numbers of the case. Never “Incorrect, try again”.
- **Short hint:** points at the principle without giving away the answer.

## 6. Anatomy of a good mock

- It shows exactly what the learner would see: command, output, button, statement, document.
- Formats verified in the source or really executed; values may be illustrative, as long as they are coherent with the single case.
- One step per reading moment: type → answer → highlighted detail.
- The highlight falls on the part the sentence mentions, and only on it.
- A visible simulation badge. Cuts declared (“2 of the 13 lines”) in the Sources panel or in the brief.

## 7. What counts as real proof

Real proof shows that the drawing corresponds to the world. It depends on the type of subject:

| Subject | Acceptable real proof | Does not count |
|---|---|---|
| Software, networks, data | Executed command and its output; product screen; log; API response | Invented “plausible” output |
| Machines and engineering | Data sheet of a **real, identified** product (manufacturer, model); published measurement; instrument reading (tachometer, scanner, oscilloscope); photo or technical cutaway with a source | An “illustrative” data sheet with no real product |
| Natural sciences and health | Documented experiment with data; clinical trial; published measurement chart; microscopy image with a source | The author's own animation as evidence |
| Finance, economics | Statement, contract, official table (published rate), central bank simulator | A numeric example with no anchor |
| History, humanities | Primary source (document, newspaper, period image) with a reference | A third-party summary |
| Mathematics | Independent verification: numerical calculation, counterexample, chart generated from the model | Repeating the derivation itself |

When the inner stages cannot be observed by the learner (molecules, organs, processes on other people's servers), the real proof shows the **consequence** the mechanism predicts, measured in the world: the outcome of the trial, the measured curve, the result of the command. The sentence builds the bridge: “it is the end of the same chain as in the drawing”.

If the single case is synthetic, anchor it to a real one: “the engine in this lesson has the numbers of a real engine, the X 1.0 from manufacturer Y”. If no real proof is possible, say so in the report and treat the dimension as below the gate.

## 8. Signs that the arc failed

| Sign | Probable cause | Repair |
|---|---|---|
| The learner does not know why they are seeing this | Missing hook or reveal | Open with the everyday situation and the surprising fact |
| Many terms at once | Compressed vocabulary | One term per step, with a drawing |
| The mechanism looks like magic | Events grouped in a single step | One event per step; counter |
| “The drawing is pretty but it is just a drawing” | Missing real proof | Mock of the tool, data or source reproducing the mechanism |
| The practice is rote | Same case as the lesson | Change the case, keep the rule |
| The end does not close | Generic summary | Return to the hook with what the learner now knows |


## Tone and audience: adjust the hook

- **Technical learner** (engineer, analyst, whoever will operate the system): open straight on the mechanism. The hook is a concrete fact or problem of the system (“a 20 s request cannot hold up the API”), without a character, a setting or “you click on…”. No little stories.
- **Layperson or curious**: the arc's everyday situation still holds.
- When in doubt, infer it from the request (job, tool, “how it works”) and do not ask. If the person says “just to use on my PC now”, do not review the phone.
- **Series**: if the request is general, offer the technical version afterwards (general → technical) and keep the same case and the same names. A technical lesson defines each component when it appears (what it is, what could be there instead, why it is there) and brings an explicit map of layers or queues when there is more than one; it closes with what was left out and where to go next.
- **Step back**: a long lesson has a map screen (“where I am, what I have seen”) for whoever got lost.
