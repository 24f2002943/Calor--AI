# CalorAI Onboarding A/B Test - Evaluation Plan

## Hypothesis
Introducing a structured, 3-step onboarding flow for new users on the CalorAI Telegram chatbot will increase user activation and establish habit-forming behaviors early on, ultimately improving long-term retention (Day-30 & Day-60) compared to a generic welcome message.

## Metrics Definition

### Primary Metric (Leading Indicator)
**Day-3 Activation Rate**: The percentage of users who log at least one meal on Day 0 (the day they start interacting with the bot) AND log at least one meal on Day 1, Day 2, or Day 3.
*Rationale*: Long-term retention in health and habit-tracking apps correlates strongly with early sustained engagement. Day-3 Activation proves the user successfully onboarded and returned to complete the core action independently.

### Guardrail Metrics
1. **Bot Block Rate (Unsubscribe Rate)**: The percentage of users who block or stop the bot within the first 7 days.
   *Rationale*: A guided onboarding flow might be perceived as spammy or too demanding, forcing users to leave prematurely. We must ensure the new flow does not increase churn.
2. **Error / Fallback Rate**: The percentage of user messages that trigger the "I don't understand" or error response within the first day.
   *Rationale*: Ensures the new onboarding flow is intuitive and doesn't lead users to type unsupported commands.

### Secondary Metrics
1. **Day-7 Retention Rate**: The percentage of users who return to log a meal precisely on Day 7 after their first interaction.
2. **Onboarding Completion Rate (Test Group Only)**: The percentage of users in the Test group who successfully complete all 3 steps of the onboarding.
3. **Meals Logged per User (First 7 Days)**: The average total number of meals logged per user during their first week.

## Pre-Committed Decision Framework

This A/B test will run until we reach statistical significance (typically 95% confidence level, $\alpha = 0.05$) on our primary metric, with a minimum runtime of 2 weeks to account for day-of-week seasonality, targeting a minimum detectable effect (MDE) of 5%. 

**Decision Matrix:**

| Test Outcome (Primary Metric) | Guardrail Metric Status | Decision |
|-------------------------------|------------------------|----------|
| Statistically significant **WIN** (Test > Control) | Bot Block Rate is **Neutral** or **Improved** | **Roll out** the guided onboarding to 100% of users. |
| Statistically significant **WIN** (Test > Control) | Bot Block Rate significantly **Worsened** | **Do Not Roll Out**. Investigate why the flow causes churn; iterate by making it less aggressive and test a V2. |
| **Neutral** (No significant difference) | Any status | **Do Not Roll Out**. The flow does not justify the added complexity. Return to the drawing board for alternative retention strategies. |
| Statistically significant **LOSS** (Test < Control) | Any status | **Do Not Roll Out**. The generic welcome message actually performs better. |

*Note: If Sample Ratios Mismatch (SRM) is detected (e.g., Test group is significantly larger than Control), the test will be paused immediately to investigate logging and assignment mechanics.*
