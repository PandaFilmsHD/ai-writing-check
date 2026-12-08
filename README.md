# AI Writing Check

A homemade AI writing detector that runs entirely in your browser. Paste or upload an essay (.docx, .pdf, .txt) and it labels every sentence as human, AI-generated, or AI-polished, the way Turnitin describes its detector: a sliding window of sentences, a score per sentence, and a percent of the paper flagged.

The site is behind an access code: the pages are encrypted (AES-GCM) and only unlock with a valid code.

Nothing you paste leaves your device. The models download once (Fast 15 MB, Accurate 120 MB) and run locally with ONNX Runtime Web.

It is not Turnitin and its numbers won't match Turnitin's. No AI detector is reliable enough to be the only evidence that someone cheated.

## Models

Two fine-tuned ELECTRA sentence-labeling models (small 14M and base 110M parameters), trained on an RTX 4060 laptop GPU on:

- About 89,000 essays and passages: grade 6 to 12 student essays (Persuade, ASAP), college essays (IvyPanda, Ghostbuster), arXiv abstracts, Wikipedia and blogs, and AI text from 20+ models (GPT-4.1, GPT-5 nano, Claude, Gemini 3 / 3.6, DeepSeek V4, Kimi K3, Qwen 3.6, Llama, Mistral and more)
- Output from 10 paid humanizers, 3,000 humanized rewrites, 3,000 Grammarly-style AI-polished human essays, and 700 AI "mirror" essays on topics an earlier version wrongly flagged (hard negative mining)
- 45,000 mixed examples where human, AI and AI-polished stretches are spliced together

## Held-out results (Accurate model)

| Test | Result |
|---|---|
| Real human essays flagged at 20%+ | 0.8% (of 954) |
| AI essays caught | 96.6% |
| AI sentences pasted into human essays caught | 78% |
| Humanized AI caught (Dec 2026 cycle, humanizer tools seen in training) | 97% |
| Newest Dec 2026 AI models caught | 100% |

`/showdown` has six blind test texts for comparing it against other detectors.
