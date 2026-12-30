# Didactics: turning a subject into learning you can observe

The principles of how a person learns from a screen, the text budget and the kinds of screen are in [learner experience](00-learner-experience.md). This guide covers the content side: objectives, prerequisites, example and progression.

## 1. Delimit what the person will be able to do

A topic is not an objective. “Learn about queues” describes territory. “Predict the wait when the arrival rate exceeds capacity” describes an ability that can be demonstrated.

Write one central outcome and subordinate outcomes. Use verbs that let you check behaviour: explain a transition, identify a cause, calculate, compare hypotheses, implement, operate or justify a decision. Avoid “know”, “understand everything” and “master” without an operational criterion.

For each outcome, record:

| Field | Question |
|---|---|
| Situation | In which scenario will the knowledge be used? |
| Evidence | What will the learner do to show they learned? |
| Conditions | Which information or resources may they consult? |
| Limit | What does the lesson explicitly not intend to cover? |
| Prerequisite | Which knowledge supports this outcome? |

Do not turn this table into a bureaucratic slide. It guides the author.

## 2. Use the context without inventing skills

Reuse the level the learner stated and the evidence available in the authorised context. Distinguish “the person said they use it”, “the project contains it” and “the person demonstrated command of it”. Do not attribute all the code of a shared repository to the learner.

Do not infer lack of knowledge from a missing file either. When familiarity is unknown, offer an optional prerequisite explanation. It must let the learner continue without reorganising the whole lesson.

A short lesson can be advanced. A long lesson may need new foundations. Depth, length and prior experience are separate axes.

For someone who knows a similar tool, a bridge is useful if it states the limits of the equivalence. A similar name can hide a different execution model. Compare the responsibility, the unit of state and the behaviour on failure before declaring equivalence.

## 3. Build the dependency map

List the concepts needed and connect the prerequisites. Order the explanation so that no essential term is used before it is defined.

Abstract example:

```text
unit of work
  → dependency
    → eligibility
      → resource limit
        → queue and waiting
```

A branch of the curriculum can be optional. Keep the main path continuous and leave that deeper material reachable.

For course materials:

1. Extract the outcomes and topics of each track.
2. Remove duplicates without erasing conceptual differences.
3. Identify prerequisites the course assumes.
4. Group the content by learning question.
5. Turn tracks into chapters and mechanisms into slides.
6. Fit the scope to the total number of slides requested.

Do not copy a course's organisation just because it is ready. Preserve a supplied sequence when the user requires it; otherwise, reorganise for the chosen progression.

## 4. Choose an example that carries the explanation

A good example has few initial entities, readable values and an observable consequence. It lets you introduce conditions gradually without swapping the whole universe of the lesson.

Define in the script:

- The entities and their persistent identifiers.
- The initial inputs.
- The transformation that will be followed.
- The correct result.
- The condition that will produce a variation.
- The limit where the example stops representing the real case.

Compute results before animating. Values made up for a demonstration are allowed if they are identified as synthetic and consistent with each other.

Do not use a simple example to promise that the real system eliminates concurrency, latency, errors or uncertainty. Show the simplifying assumption at the point where it affects the conclusion.

## 5. Teaching sequence

The reference progression is:

1. **Problem:** present the situation and what needs explaining.
2. **Model:** name the relevant elements and relations.
3. **Mechanism:** follow the causal sequence.
4. **Guided example:** solve a case with visible justifications.
5. **Variation:** change one condition and compare.
6. **Application:** ask for a decision or a small construction.
7. **Transfer:** use another case without repeating all the help.

Each stage usually takes several short screens. Map them to screen kinds: problem → `opening` + `mock`; model → `explain`; mechanism and example → `diagram`; variation → interactive `diagram`; application and transfer → `practice`; the real case solved → `mock`.

Each screen answers a question or shows a necessary step. If one screen tries to define the model, explain the algorithm, teach the UI and test everything at once, split it. Extra screens cost little; crowded screens cost you the learner.

## 6. Observe, predict, experiment, explain

A useful interaction puts the learner in front of a consequence:

```text
Observe the state → predict → change or run → compare → explain.
```

The prediction does not have to block progress. There can be a “see result” button or a short question before running.

Feedback must explain the causal relation and point to the visible element that demonstrates it. For a wrong hypothesis, show why it seemed plausible and which condition rules it out. Avoid generic “try again” messages.

Example:

- Question: if the total is conserved, how much is left in A after transferring 5 units to B?
- Action: choose a value or move the control.
- Evidence: both containers change and the total stays visible.
- Feedback: “A lost the same 5 units that B received; the total stayed at 20”.

## 7. Reduce the help gradually

Start by solving an example with the decisions explained. Then leave one decision to the learner. In the final case, offer the scenario and evaluation criteria, not the whole answer.

In procedures, move from guided demonstration to practice with hints and then to execution with checks. In mathematics, move from a worked solution to gaps and then to a new problem. In historical interpretation, compare evidence and justifications; do not reduce every question to a single correct option.

The transfer case must change something structural: input, context, constraint or the way the problem is presented. Changing only the names does not demonstrate transfer.

## 8. Adjust the depth

| Level | What to preserve | What to reduce first |
|---|---|---|
| Low (10–14 screens) | Correct model, real case, example, one application | Extensive taxonomy, rare exceptions, specialised operation |
| Medium (18–26 screens) | Mechanism, variation, real case solved, application with feedback | Internal details that do not change decisions |
| High (30–40 screens) | Mechanisms, limits, alternatives, recovery when relevant | Repetition, decorative screens, lists of names |

If the exact number of slides conflicts with an impossible ambition, delimit a coherent unit and record the rest as a continuation. Do not pretend to cover a whole book in eight screens.

## 9. Teaching check before drawing

Read the titles in sequence. They should show an understandable progression. Then check:

- Does every outcome have a demonstration or an opportunity to apply it?
- Does every example have defined values and a defined ending?
- Will the learner have enough information before deciding?
- Are there concepts repeated in other words without a new consequence?
- Was any analogy confused with the real mechanism?
- Can the final case be solved with what was taught?
- Does the depth come from explanations and decisions, or only from more topics?

A question without observable evidence must be rewritten before it becomes an interaction.
