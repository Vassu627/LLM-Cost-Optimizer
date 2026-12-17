# Model quality tiers by task

Tier scale: **frontier** > **strong** > **capable** > **economy**.

Minimum tier per task (before user quality bar) is in `src/lib/tiers.ts`.

## Chat

| Tier | Models (examples) | Source |
| --- | --- | --- |
| Frontier | GPT-4.1, Claude Opus 4, Gemini 2.5 Pro | [LMSYS Chatbot Arena](https://lmarena.ai/?leaderboard) — top-tier multimodal/chat; provider docs |
| Strong | GPT-4.1 mini, Claude Sonnet 4, Gemini 2.5 Flash, Llama 3.3 70B | Arena mid-band; OpenAI/Anthropic model pages |
| Capable | Claude Haiku 3.5, Mistral Small | Provider benchmarks vs Sonnet/Haiku positioning |
| Economy | GPT-4.1 nano, Ministral 8B, Gemini Flash-Lite | Provider “light/fast” SKU documentation |

## Classification / extraction

| Tier | Models | Source |
| --- | --- | --- |
| Economy+ | Gemini Flash-Lite, GPT-4.1 nano, Groq Llama 1B | [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard) — small models sufficient for shallow classification; judgment for short-label tasks |

## Summarisation

| Tier | Models | Source |
| --- | --- | --- |
| Strong+ | Sonnet-class and above for long docs | [SummEval / provider evals](https://arxiv.org/abs/1908.08961) — judgment: &lt;32k context summaries tolerate mid-tier |

## Code

| Tier | Models | Source |
| --- | --- | --- |
| Strong+ | GPT-4.1, Sonnet 4, Gemini 2.5 Pro | [LiveCodeBench](https://livecodebench.github.io/) — sub-frontier models drop on hard coding |

## RAG / Q&A

| Tier | Models | Source |
| --- | --- | --- |
| Strong+ | Sonnet / GPT-4.1 class | [OpenAI RAG cookbook](https://cookbook.openai.com/examples/question_answering_using_a_search_api) — retrieval quality dominates but generation still needs strong tier |

## Agentic / multi-step

| Tier | Models | Source |
| --- | --- | --- |
| Frontier | Opus, GPT-4.1, Gemini 2.5 Pro, DeepSeek Reasoner | [τ-bench / agent leaderboards](https://github.com/sierra-research/tau-bench) — multi-step tool use needs frontier-class |

### Judgment calls

- **DeepSeek V3** classified **strong** (not frontier) for chat despite competitive benchmarks — conservative for tool-heavy agents.
- **Mistral Large** as **strong** not frontier — pricing doc positions below frontier Claude/GPT on reasoning tasks.