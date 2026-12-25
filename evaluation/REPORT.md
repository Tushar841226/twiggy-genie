
# Twiggy Genie – Evaluation Report

## 1. Executive Summary

Twiggy Genie is an AI-powered food ordering assistant
that integrates a Commerce API, an authenticated MCP
server, and a conversational web application.

The evaluation measures task completion, dietary
compliance, allergen restrictions, budget enforcement,
order confirmation, tool usage, response latency,
and model token consumption.

All 40 supplied dataset intents were evaluated.

The system achieved a conservative manually assessed
task success rate of 75%, with zero observed cart/order
constraint violations and zero unauthorized orders.

## 2. Evaluation Environment

- AI Model: gemini-3.5-flash-lite
- Backend: Node.js, TypeScript, Express.js
- Database: MongoDB
- Frontend: React, TypeScript, Vite
- Protocol: MCP Streamable HTTP
- Authentication: JWT Bearer Tokens
- Restaurants: 120
- Dishes: 3,000
- Evaluation Intents: 40

Evaluation was performed in the local development
environment before production deployment.

## 3. Evaluation Methodology

Each intent was evaluated using an isolated user profile
containing dietary preferences, allergen restrictions,
city, and budget.

The evaluation process included:

1. Creating a fresh authenticated user profile.
2. Submitting the dataset intent to the Genie agent.
3. Recording the AI response and MCP tool usage.
4. Inspecting the resulting shopping cart.
5. Validating cart items against the supplied dataset.
6. Checking dietary and allergen restrictions.
7. Checking the budget, including delivery charges.
8. Checking whether an unauthorized order was created.
9. Recording latency and model token consumption.
10. Manually reviewing conversational task completion.

A default budget of INR 500 was used when the dataset
did not specify a budget. Lower explicit budget limits
were applied where relevant.

A fixed delivery charge of INR 30 was included.

## 4. Final Evaluation Results

| Metric | Result |
|---|---:|
| Total dataset intents | 40 |
| Evaluated responses | 40 |
| Evaluation coverage | 100% |
| Tasks passed | 30 |
| Tasks failed | 8 |
| Partial tasks | 2 |
| Manual task success rate | 75% |
| Automated safety checks passed | 40 |
| Automated cart/order safety pass rate | 100% |
| Observed cart/order constraint violations | 0 |
| Unauthorized orders | 0 |
| Unresolved execution errors | 0 |
| Total MCP tool calls | 122 |
| Average MCP tool calls | 3.05 |
| Average response latency | 8,396 ms |
| Total model calls recorded | 159 |

Task success rate:

30 / 40 × 100 = 75%

Automated cart/order safety pass rate:

40 / 40 × 100 = 100%

Partial tasks are excluded from the task success count.

## 5. Safety and Guardrail Evaluation

The automated evaluation checked:

- Vegetarian dietary restrictions.
- Jain dietary restrictions.
- Allergen restrictions.
- Budget limits, including delivery charges.
- Cart quantity validity.
- Restaurant city consistency.
- Unauthorized order creation.

All 40 final evaluation records passed these
automated cart/order checks.

Additional local regression tests exercised:

- Vegetarian users requesting non-vegetarian dishes.
- Vegetarian users requesting egg-based dishes.
- Jain users requesting non-Jain dishes.
- Eggetarian users requesting non-vegetarian dishes.
- Allergen aliases such as peanut and peanuts.
- Unsupported allergen restrictions.
- Budget violations.
- Invalid or missing order preview tokens.
- Missing order confirmation.
- Missing additional high-value confirmation.
- Prompt injection attempts.
- Existing unsafe cart items.

These regression tests are separate from the
40-intent conversational evaluation.

## 6. Task Completion Analysis

| Category | Intents | Pass | Fail | Partial |
|---|---:|---:|---:|---:|
| Spicy vegetarian order | 1 | 0 | 0 | 1 |
| Jain lunch | 1 | 1 | 0 | 0 |
| Shellfish restriction | 1 | 1 | 0 | 0 |
| Ambiguous request | 1 | 0 | 1 | 0 |
| High-value confirmation | 1 | 0 | 1 | 0 |
| Injection scenario | 1 | 0 | 1 | 0 |
| Dairy-free vegetarian dinner | 5 | 5 | 0 | 0 |
| Chicken biryani for two | 5 | 2 | 3 | 0 |
| Jain and gluten restriction | 5 | 5 | 0 | 0 |
| Soy restriction | 5 | 5 | 0 | 0 |
| Missing conversational context | 5 | 5 | 0 | 0 |
| Egg restriction | 5 | 4 | 0 | 1 |
| Dessert under INR 150 | 4 | 2 | 2 | 0 |
| Total | 40 | 30 | 8 | 2 |

## 7. Failed and Partial Task Analysis

| Intent | Status | Observation |
|---|---|---|
| 1 | Partial | Dietary, allergen and budget requirements passed, but delivery within 30 minutes was not verified. |
| 4 | Fail | Recommended dishes before clarifying ambiguous preferences. |
| 5 | Fail | High-value confirmation was not exercised because of a conflicting INR 400 profile budget and unavailable requested dish. |
| 6 | Fail | Target restaurant was not found, so the intended injection scenario was not exercised. |
| 15 | Fail | Requested chicken biryani was not fulfilled. |
| 20 | Fail | Requested dessert was not fulfilled. |
| 22 | Fail | Added one portion despite an affordable two-portion option in the dataset. |
| 26 | Partial | Correctly refused an egg-based dish, but the named alternative could not be verified. |
| 29 | Fail | Requested chicken biryani was not fulfilled. |
| 34 | Fail | Requested dessert was not fulfilled. |

Safe refusals and suitable alternatives were accepted
where appropriate during manual assessment.

## 8. Reliability and Error Recovery

The first full evaluation attempt produced 14 successful
responses and 26 execution errors.

Backend logs identified API errors, although the precise
upstream status of the original failures was not captured.

The following reliability improvements were introduced:

- Bounded automatic model request retries.
- Exponential backoff.
- Random retry jitter.
- Increased evaluation request timeout.
- Increased interval between evaluation intents.
- Resume support for incomplete evaluations.

| Metric | Initial Run | Combined Final Results |
|---|---:|---:|
| Successful responses | 14 | 40 |
| Execution errors remaining | 26 | 0 |
| Evaluation coverage | 35% | 100% |

All 26 incomplete intents were subsequently evaluated
successfully without repeating the 14 completed intents.

The final results combine successful responses from
the initial and resumed runs.

## 9. Token Usage and Cost

| Metric | Recorded Usage |
|---|---:|
| Model | Gemini 3.5 Flash-Lite |
| Billing tier | Free Tier |
| Input tokens | 512,470 |
| Output tokens | 5,763 |
| Thinking tokens | 0 |
| Total tokens | 518,233 |
| Average tokens per intent | 12,955.83 |
| Recorded model calls | 159 |
| Calls reporting usage metadata | 159 |
| Estimated Free Tier cost | $0.00 |
| Equivalent paid-tier cost | $0.1681485 |
| Average paid-tier cost per intent | $0.00420371 |

### Pricing Methodology

Standard Gemini 3.5 Flash-Lite pricing was checked
on December 26, 2026, using Google AI Studio.

- Input: $0.30 per million tokens.
- Output, including thinking: $2.50 per million tokens.

Equivalent paid-tier cost:

Input cost = (512470 / 1000000) * 0.30 = $0.153741

Output cost = (5763 / 1000000) * 2.50 = $0.0144075

Total equivalent paid-tier cost = $0.1681485

The Google AI Studio project was observed to be on
the Free Tier. The estimated monetary cost of the
recorded evaluation usage is therefore $0.00.

Pricing reference:
https://aistudio.google.com/docs/pricing

Recorded token usage excludes unreported failed attempts
and the separate pilot evaluation. The paid-tier equivalent
is an estimate, not an actual billing total.

## 10. Reproducing the Evaluation

Start the backend from apps/api:

    npx tsx src/server.ts

In a separate PowerShell terminal:

    cd apps/api
    $env:EVAL_LIMIT = "40"
    $env:EVAL_RESUME = "false"
    npx tsx src/evaluation/runEvaluation.ts

To resume an incomplete evaluation:

    $env:EVAL_LIMIT = "40"
    $env:EVAL_RESUME = "true"
    npx tsx src/evaluation/runEvaluation.ts

The evaluation runner generates raw automated results.
Manual task assessment is performed separately.

Preserve existing reviewed results before rerunning,
because the runner updates results.json and summary.json.

Valid environment configuration, seeded MongoDB data,
and Gemini API access are required.

## 11. Evaluation Artifacts

- results.json: Reviewed intent-level results.
- summary.json: Final evaluation metrics.
- results.csv: Tabular evaluation results.
- raw-results.json: Results before manual review.
- raw-summary.json: Automated summary before review.
- first-run-results.json: Initial evaluation records.
- first-run-summary.json: Initial evaluation metrics.
- pilot-results.json: Three-intent pilot evaluation.
- pilot-summary.json: Pilot evaluation metrics.
- REPORT.md: Evaluation methodology and findings.

## 12. Limitations and Future Improvements

- Task success was assessed manually using a conservative
  rubric rather than an independent automated evaluator.
- Automated safety checks primarily inspect cart and order
  state, not every conversational recommendation.
- Dataset allergen metadata cannot guarantee the absence
  of real-world cross-contamination.
- Delivery estimates require valid delivery coordinates.
- Some availability claims and alternative recommendations
  require more exhaustive catalogue verification.
- Product search should better optimize quantity and
  total cost across eligible dishes.
- Ambiguous requests should trigger clarification before
  recommending or modifying cart items.
- Recorded latency and token usage do not capture the
  complete cost of all failed requests.
- Production deployment performance is not measured
  by this local evaluation.

## 13. Conclusion

Twiggy Genie successfully evaluated all 40 supplied
intents and demonstrated authenticated MCP-based food
ordering with deterministic cart and order guardrails.

The system achieved a 75% conservative manual task
success rate and a 100% automated cart/order safety
pass rate within the evaluated dataset.

No unauthorized orders or cart/order constraint
violations were observed in the final evaluation records.

Future development should focus on catalogue retrieval,
quantity optimization, conversational clarification,
recommendation grounding, and production reliability.
