---
title: "Best cheap AI coding plans"
description: "Comparing the best dirt-cheap AI coding plans—from Freebuff and Command Code to OpenCode Go, OpenDesign Go, Mistral Vibe, ClinePass, and Claude Code."
draftDatetime: 2026-11-29T17:00:00.000Z
pubDatetime: 2026-12-04T18:45:00.000Z
tags:
  - ai
  - coding-agents
  - llm
  - pricing
  - developer-tools
---

About a year ago, I grabbed the GLM Lite coding plan for \$36 a year, or \$3/month. It wasn't much use at first because the early models weren't great. That changed when they released the 4.5+ models, specifically GLM 4.7, which arguably beat Claude Sonnet at the time. The real turning point, though, was GLM 5.2. It benchmarked just below Claude Opus 4.8, and even beat Claude Fable 5 on some specific tests (though take that with a grain of salt). The key wasn't just how good the model was, but the insane value of the plan itself. Instead of hard weekly limits, it just had 5-hour rolling limits, which was plenty during off-peak hours. Using their zcode harness that gives +50% on top, I could burn through over 2 billion GLM 5.2 tokens a month without losing sleep. If you calculate that at standard API rates—even assuming a 98% cache hit rate and zero output tokens—that's a \$500 bill minimum. A realistic estimate is closer to \$1000, which might as well be \$5000 in Claude numbers. The plan was a complete steal. BUT, unfortunately, it's dead. They relaunched the coding plan twice since then, making the pricing higher and more obscure each time—Lite is now \$18/month (\$12.60/month yearly) with a dual-window credit system (2,000 credits per 5h, 10,000 per week, half-price off-peak), though it does give you exclusive access to GLM-5.4, which uses about a third fewer credits per token than 5.3.

With that original deal dead and gone, the landscape has completely shifted. Although I'm currently coasting on two more free months of their "2nd legacy plan" and have a 50% discount on god knows what convoluted new tier they just rolled out, I'm honestly tempted to just walk away and look for alternatives. So, I want to invite you to join me on this journey as we figure out what we should actually be using right now. Let’s dig into the most viable, dirt-cheap AI coding setups available today, and see if we can still game the system.

## First, why "true value" math is a minefield

Before looking at any of these numbers, four things will completely break naive price comparisons:

- **Cache hit/miss rates:** In agentic coding, every tool call resends your whole prompt and context. With 90%–98% cache hits, input costs drop ~10x. A plan advertising "\$100 of credits" that breaks prefix caching across providers—or meters you against uncached list rates—will give you 5x–10x less actual work than a smaller plan with sticky caching.
- **"Number of requests" is mostly nonsense:** One user prompt is not one request. A single agentic loop (read file, grep, edit, run tests, fix error) easily fires 15 to 50+ API requests. Any plan bragging about "thousands of requests" looks huge until you run one real refactor.
- **Session/hour gimmicks:** Some plans ditch tokens completely and bill by the hour—which sounds great until you read the regional fine print and model multipliers.
- **Reverse bulk pricing (and don't multi-account):** Usually when you buy in bulk, the cost per unit drops—like the Claude 20x plan. Not here. OpenCode, Command Code, and most of these cheap coding plans work like Sri Lanka's electricity bill: heavily subsidized at the bottom tier, with the value multiplier dropping off fast as you upgrade. And no, don't try to game the subsidized entry tiers by creating multiple profiles or accounts—providers actively ban for that and it's an easy way to lose your credits.
- **Shared pools, not separate buckets:** Obviously, no \$10 plan can afford to give you stacked \$200 + \$100 + \$60 allowances across dozens of models. Whenever a multi-model plan lists per-model dollar caps, they all drain one shared percentage-based allowance—those numbers just show what your whole quota equals if you only used that one model.

## Freebuff (\$0 ad-supported / \$8 Starter)

Freebuff's pitch is simple: \$0, no credit card, no API key, funded by inline text ads in your terminal or desktop app. It runs a local CLI, a desktop app with parallel agents, reads `AGENTS.md`, and supports MCP.

The catch is how their "hourly" quota actually works. Instead of counting tokens, you get 1-hour sessions with unlimited messages inside each hour—whether your agent makes 5 calls or 500, it costs 1 hour of allowance. Sounds insane until you hit two walls:

1. **Model multipliers:** Lightweight models like DeepSeek V4.1 Flash Efficient burn 1 allowance hour per clock hour. Heavier models carry multipliers (e.g., a 3x model burns 3 hours of allowance for 1 hour of actual coding).
2. **Geography tax:** Daily refills depend on local ad rates and don't roll over. US users get 30 hours/day, Tier-2 Western countries get 21h/day, Tier-3 get 12h/day, and everywhere else gets Limited Mode at **5 hours/day**—or **4 hours/day** over an unverified VPN.

There are a few unmetered models that don't burn your hours (Beam 1.0, Nemotron 3.5 Lightning, Glyph Cluster, and promo Solar 4 models). Paid tiers start at \$8/mo (Starter) and unlock GPT-6 Luna, GPT-6.1 Terra, Claude Haiku 5.5, and Muse Spark 1.3.

## Command Code Go \$1 Plan

I don't know how he does it, but it gives you \$10 of true usage with this plan (plus a processing fee). He always finds the best deals from model providers for you, and when combined with them, it expands to even more usage. One change to note: Go switched from a flat \$10 pool to per-model credit caps drawing from that shared \$10 monthly pool, paced at \$2–\$3 per 5 hours and \$5–\$6 per week.

Your plan is tied to Command Code, and you can't use it with another harness (unless you burn pay-as-you-go/API credits). You cannot use other plans (e.g., OpenRouter, OpenCode Zen, etc.) with the Command Code harness either. Fortunately, it comes with a lot of models—over 100 of them. And the harness is really good as well. It also has "taste," which learns your style as you go (which I have turned off).

One annoying thing is it auto-updates, which opens another separate terminal, at least on Windows.

## Command Code GOAT \$10 Plan (and MOAT)

GOAT gives you up to \$100 of usage via per-model allowances, capped at up to \$20 per 5 hours and \$50 per week. You can get the \$10 plan for \$5 for the first month if you were an early adopter, like me.

There are also \$20, \$100, and \$200 tiers, though the value-per-dollar drops off sharply compared to Go and GOAT. And instead of the old \$15 API plan, they now have **MOAT** at \$10/month (or \$5/month billed yearly)—basically a wholesale club with zero rolling limits, no router markup, and 40%–70% off list API prices (e.g., GLM-5.3 Flash 70% off, GLM-5.3 65% off, DeepSeek V4.1 Flash 60% off) that works via both the CLI and OpenAI/Anthropic-compatible endpoints. Top-up credits still roll over forever and bypass rolling limits.

## OpenCode Go \$10

~~First month at \$5.~~ They dropped the \$5 promo, so it's a straight \$10/month (with Go Plus at \$40/month and Go Teams at \$20/member/month).

It gives you access to 31 curated models from one shared pool, paced at 20% per 5-hour window and 50% per week:

- **GLM-5.3:** up to \$200/month (~2,640 req/5h)
- **DeepSeek V4.1 Flash:** up to \$100/month (~43,300 req/5h)
- **\$60/month tier:** Kimi K3.1 Pro, Kimi K2.7 Code, GLM-5.3-Flash, MiMo-V2.6-Flash, MiniMax-M3, Qwen 3.7 Plus, and a few others
- **\$15–\$30/month tier:** Kimi K3, Qwen 4 Max, Qwen 3.8 Max, Grok 4.7, DeepSeek V4 Pro, GPT-6 Luna, Claude Haiku 5.5, Gemini 4 Argon, MiMo-V2.6-Pro

Peak hours burn 2x off-peak on some models, and they adjust limits pretty frequently. The big plus here is no harness lock-in—it works in OpenCode, Claude Code, Codex, and Pi, and can fall back to pay-as-you-go Console credits (formerly Zen) when you hit a cap.

## OpenDesign Go \$10 (\$7/mo 1st year)

Another aggressive arbitrage play. It's \$10/month (\$8 first month, or \$7/month if you pay \$84 upfront for the first year) and gives you up to **\$220/month** in coding credits across 13 models (DeepSeek V4.1 Flash/Eco, DeepSeek V4 Pro, Claude Haiku 5.5, GPT-6 Luna, GLM-5.3 Flash, Kimi K2.7 Code, MiMo V2.6 Pro/Flash, MiniMax M3.1 Flash).

It works across 20+ agent harnesses via API key, advertises up to 99% cache hit rates, and lets unlimited team members share the pool (10 concurrent tasks). The catch: no frontier flagships like GPT-6.2 Astra or Claude Fable on Go—those are gated behind Go Pro (\$100) and Max (\$200).

## Mistral Vibe Pro \$14.99 (\$5.99 Education)

Mistral renamed Le Chat + their coding agent to **Mistral Vibe**. Pro is \$14.99/month, and it doesn't just run Mistral's own models (Mistral Large 4, Medium 3.5, Small 4)—they also host **DeepSeek V4.1 Flash**, **GLM 5.3**, and **GLM 5.3 Flash** unmodified on EU infrastructure.

On paper, the value is huge: paid plans get **~€250/month** in a dedicated Vibe pool (~16x value) plus a separate **~€25–\$30/month** API pool.

The catch hits on **December 1, 2026**: Mistral is locking third-party harnesses (OpenCode, Pi, etc.) out of that €250 Vibe pool. If you use their API key in an external harness, it drains the tiny €25–\$30 API pool instead. To get the real value, you have to use Mistral's own Vibe harness (CLI, Desktop, VS Code, Web), or run it via ACP.

## SuperGrok & Cursor -> "The X Subscription" (\$8 Plus / \$30 Premium)

~~I would not live in a 3rd world country and call it a cheap plan, but while trying to cancel the 7-day trial, I got an offer of \$30 per 3 months.~~

Well, SpaceX bought Cursor for \$60B, and in October 2026 they merged SuperGrok, Cursor, and X Premium into one thing: **The X Subscription**. Standalone Cursor Pro (\$20) and SuperGrok (\$30) are retired for new signups. Be wary of suspicious practices like Elon Musk stealing your code, though. I often find data sharing opted in.

Now it's one shared weekly usage pool across Grok, Cursor, and X:

- **Plus (\$8/mo or \$80/yr):** Base weekly pool, Cursor IDE + Agent, Grok apps/API. **Only gives you Grok and Composer models**—no third-party models, no Cloud Agents, no Bugbot, no BYOK.
- **Premium (\$30/mo or \$300/yr):** 4x the Plus pool, adds the latest flagship (**Grok 4.6**), Cloud Agents, Automations, Bugbot, and X Premium+.
- **Super (\$100/mo) / Ultra (\$200/mo):** 15x and 50x pools.

The main thing about Grok is still that it's fast and surprisingly efficient—especially when being orchestrated by Claude. Just don't buy the new Cursor tiers expecting Claude or GPT included: **third-party models are no longer in the subscription pool on *any* new tier**. On Premium+, they're billed extra at full API list price from prepaid credit.

## Cline \$10 (ClinePass)

To be fair, Cline is probably catching more strays here only because I actually spent real time using it and ran into its quirks—plenty of the other harnesses on this list probably have their own annoyances I just haven't hit yet. Still, based on my experience: nope.

Now officially branded **ClinePass at \$9.99/month** (+ processing fees), covering ~15 open-weight models (DeepSeek V4.1/V4 Pro, GLM 5.3, Kimi K3.1, Qwen 3.8 Max, MiniMax, MiMo—no Claude or GPT). They advertise "2–5x standard API usage" without publishing actual token or dollar caps.

Messages get cut off in the middle. Not saying it doesn't happen with other providers, but it's more frequent here. Once when I was orchestrating it with Claude, it got stuck somehow and Claude didn't check. It was there doing nothing for 5 hours. Claude was supposed to shut down the computer when the task was done, but it didn't happen. Energy wasted.

Also, Ctrl+Enter does a new line—not Shift+Enter, not Alt+Enter, not Enter.

Also, when I canceled the plan, it stopped showing the remaining usage. I had like 2 days remaining, and some tokens as well.

Sometimes when a tool call fails, the agent stops. It never tries alternatives, never retries... just stops.

It auto-updates, which is super annoying. Claude ran several of them at once, each tried to update itself, and Cline got deleted in the process. I guess I disabled auto-updates, not sure that works.

The quota runs on three simultaneous clocks (5h, calendar week, calendar month), and it feels like a trap: approximately 5h x 4 = weekly x 2 = monthly. If you consume 2 5h quotas, that's a week done. If you do 2 of 100% weekly quotas, that's a month.

At least for now, it generously provides some rotating models for free in the IDE/CLI (though prompts on free models can be used for training).

## Honorable Mentions: OSS, Student, Teacher & Expired Deals

If you qualify for any of these, don't pay full price:

- **OpenAI Codex for OSS:** Core maintainers of active public GitHub repos can get **6 months of ChatGPT Pro** + API credits for free.
- **GitHub Education & OSS:** Verified students, teachers, and popular OSS maintainers get **GitHub Copilot Pro** for free.
- **Zed for Students:** Free **1 year of Zed Student Plan** (\$10/mo in hosted AI credits + unlimited edit predictions) for university students worldwide.
- **Mistral Vibe Education:** **\$5.99/month** for up to 12 months for verified higher-ed students and teachers—institutional email only, and only if you've never used Vibe/Le Chat before.
- **Anthropic Claude for Teachers:** Free premium Claude through July 2028, but US K–12 educators only.
- **Cursor Student Discount:** Dead. Discontinued for undergrads; only grad students/researchers can apply for research credits now.
- **Google AI Pro Black Friday 2026 (Expired):** Worth mentioning even though it's gone—Google briefly ran 50% off annual Google AI Pro (\$99.99/yr, ~\$8.33/mo) for Gemini 4 Hydrogen and Neon. The rollout was a mess (deleted exec tweet, new users locked out, Antigravity quota bugs), but for anyone who grabbed it cleanly, it was one of the cheapest frontier deals of the year.

*(Also, in case you're wondering why **Chutes** isn't on this list: they don't have coding plans or subscriptions at all—strictly pay-as-you-go per 1M tokens.)*

## The Elephant in the Room: Claude Code & OpenAI Codex

Even after digging through every dirt-cheap arbitrage plan above, you still have to benchmark against the two heavyweights:

- **Claude Code:** Pro is **\$20/month** (\$17/month yearly) with 5h + weekly limits. Max is **\$100/month** (5x Pro + **\$100/month in API credits**), and Ultra is **\$200/month** (no 5h limit, 10x Pro + **\$200/month in API credits**).
- **OpenAI Codex:** Bundled with ChatGPT. Free and \$8 Go only get GPT-6 Luna in the desktop app (no CLI/IDE). **Plus (\$20/month)** unlocks CLI/IDE with GPT-6.2 Astra, GPT-6.2 Sol, and GPT-6 Luna on 5h + weekly caps. **Pro (\$100/\$200/\$500/month)** removes the 5-hour limit.

On raw token-burning volume per dollar, Z.ai, OpenDesign Go, OpenCode Go, and Mistral Vibe crush Claude. But on **actual engineering output per dollar**, Claude Code is still the best value—especially if you use Claude as the architect/orchestrator and offload the repetitive grunt work to one of the cheap plans above. Fixing a nasty bug in 2 turns on Claude beats babysitting a cheap model in a retry loop for two hours. And if you're already paying for Anthropic API usage, the \$100/\$200 Max/Ultra tiers basically refund their own subscription price in API credits.

## Why Not Just Self-Host?

Whenever cheap coding plans come up, someone inevitably suggests buying hardware and running open-weight models locally. On paper it feels "free" once you own the box—until you actually run the numbers. Smaller open models are getting genuinely useful (look at Qwen3.8-27B), so the issue isn't that local models are hopeless. The issue is economics: for literally any model you can run locally, a lab or cloud provider will serve it cheaper—and for the same capex you'd sink into a box to run a small local model, they'll sell you a model several times bigger and better. To run a serious coding heavyweight (the GLM-5.x / DeepSeek V4 / Kimi class) at usable speed with a 100k+ token context window and KV cache, you're still looking at a **\$4,000–\$10,000+** high-RAM Mac Studio or multi-GPU rig. Depreciate a \$5,000 setup over three years and you're already paying **~\$140/month** before you even flip the power switch.

Then add electricity (a multi-GPU box pulling 500–800W under load is brutal if you're on tiered tariffs), cooling, and single-user utilization: your hardware sits idle 16+ hours a day while cloud providers batch thousands of users across the same silicon and sell you subsidized \$10/month pools below cost. If you already own the hardware, great—run it. Buying hardware specifically to save money on AI coding almost never pencils out; self-hosting makes sense for strict privacy, air-gapped work, or just because you enjoy tinkering. *(That's worth its own proper TCO breakdown later, but the short version is: if you're trying to be cheap, rent the subsidized cloud pools.)*

## Quick-Reference Cheat Sheet

| Plan | Entry Price | What You Actually Get | The Catch | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Freebuff** | **\$0** (ads) / \$8 Starter | 1-hour unlimited-message sessions; DeepSeek V4.1 Flash + unmetered Beam/Solar 4 | Heavy models burn 2x–3x hours; Limited Mode caps non-US/EU regions at 5h/day (4h over unverified VPN) | Worth keeping as a free backup |
| **Command Code Go** | **\$1/mo** (+ fee) | \$10/mo shared pool across 100+ models (\$2–\$3/5h, \$5–\$6/wk) | Locked to Command Code CLI; annoying Windows auto-updater | Stupidly cheap no-brainer |
| **Command Code GOAT / MOAT** | **\$10/mo** (or \$5/mo yr MOAT) | GOAT: up to \$100/mo (\$20/5h, \$50/wk). MOAT: wholesale PAYG at 40%–70% off, no limits | Higher tiers (\$20/\$100/\$200) have terrible value scaling; MOAT is PAYG | Best \$10 multi-model arbitrage |
| **OpenDesign Go** | **\$7/mo** (1st yr) / \$10 reg | Up to \$220/mo across 13 coding models; works in 20+ harnesses | No frontier flagships (Astra/Fable) on Go | Strongest BYO-harness credit pool |
| **OpenCode Go** | **\$10/mo** (\$40 Plus) | Shared pool across 31 models (up to \$200 GLM-5.3 or \$100 DeepSeek V4.1 Flash) | 20%/5h, 50%/wk pacing; 2x peak burn on some models; frequent limit tweaks | Great if you want zero harness lock-in |
| **ClinePass** | **\$9.99/mo** (+ fee) | ~15 open models; advertised 2–5x API value | Unpublished caps across 3 clocks; buggy CLI/harness; free models train on prompts | Nope |
| **The X Subscription (Cursor + Grok)** | **\$8/mo** Plus / \$30 Premium | Shared weekly pool across Cursor IDE, Grok, and X | Plus is Grok/Composer only; 3rd-party models (Claude/GPT) cost extra on *all* tiers; data sharing defaults | Only if you specifically want Grok's speed |
| **Mistral Vibe Pro** | **\$14.99/mo** (\$5.99 Edu) | ~€250/mo Vibe pool + ~€25 API pool; Mistral models + hosted DeepSeek V4.1 & GLM 5.3 | Dec 1 lock-in: external harnesses drain the tiny €25 API pool; must use Vibe harness (or ACP) | Huge paper value if you tolerate their harness |
| **Z.ai GLM Lite** | **\$18/mo** (\$12.60/mo yr) | Exclusive GLM-5.4 (uses ~⅓ fewer credits) + 5.3; 2k/5h, 10k/wk (0.5x off-peak) | A shadow of the dead \$3/mo legacy plan | Decent, no longer a steal |
| **OpenAI Codex** | **\$20/mo** Plus / \$100+ Pro | GPT-6.2 Astra, Sol & Luna in CLI/IDE (5h + weekly caps; Pro drops 5h cap) | Free/\$8 Go are desktop-app Luna only; message ranges vary wildly | Solid, but sits behind Claude for orchestration |
| **Claude Code** | **\$20/mo** Pro / \$100 Max / \$200 Ultra | Frontier accuracy; Max/Ultra bundle \$100/\$200 in API credits | Loses hard on raw token-burning volume | Still the best *engineering output* per dollar |

## What I'm Actually Using Now

I try out pretty much every new thing that drops—Fireworks Nexus this week, ClinePass a few months back—just to see if anything actually holds up. My best run by far was the old GLM coding plan, which is why losing that deal stings so much.

With that gone, here's the stack I've landed on for now:

- **Command Code Go (\$1/month):** Too cheap not to keep around.
- **OpenCode Go (\$10/month):** My main cheap-token workhorse with no harness lock-in.
- **Claude Code Pro (\$20/month):** Paid for by my office, and it handles almost all of my office work anyway since I can't use suspicious models there.
- **Google AI Pro (Black Friday annual deal):** Paid roughly 32,500 LKR (~\$100/year) to lock in the Black Friday promo, which finally gave me an excuse to cancel the \$20/month ChatGPT Plus plan I was paying for.

Out of pocket, that puts me at roughly \$20/month total for a mix of frontier and high-volume models—still nowhere near the insanity of the old \$3 GLM plan, but about as close as you can get right now.

---

~~This article has mostly been hand-written, because none of these stupid models could match my writing style.~~ Update: Gemini Neon actually managed to pull it off.
