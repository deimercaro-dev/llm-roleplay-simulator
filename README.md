<img src="docs/images/social.png" alt="LLM Roleplay Simulator. A video call where every other seat is an AI." width="100%">

# LLM Roleplay Simulator

A video call where every other seat is an AI character. Run a meeting, practise an interview, listen to a debate or compare models live.

[![Release](https://img.shields.io/github/v/release/deimercaro-dev/llm-roleplay-simulator?include_prereleases&label=release&color=111111)](https://github.com/deimercaro-dev/llm-roleplay-simulator/releases)

[Download](https://github.com/deimercaro-dev/llm-roleplay-simulator/releases) · [Install guide (Spanish)](docs/INSTALL.md) · [Run it from the code](#run-it-from-the-code) · [How it works](#how-it-works) · [Leer en español](README.es.md)

![A call in speaker view: Bruno talks with live captions, the rest of the team waits below and the transcript is on the right](docs/images/speaker.webp)

> **Status.** Early version. It starts in demo mode with sample replies, so you can try it without a key. For real conversations you add your own key from a provider with a free plan. The v0.1.0 downloads still show the previous interface.

## What you can do

- **Lead a meeting.** Work with a project team that introduces itself, splits the work and remembers what was decided.
- **Practise.** Face a technical interview panel, or join an office call to train a language.
- **Watch.** Follow a debate on Rust and C, or put three models in the same production incident and compare their speed and errors.
- **Speak or type.** Use the microphone or the keyboard, change the topic halfway through and interrupt whoever is talking.
- **Keep the minutes.** When you hang up, a model writes a final report. The call stays in your recordings.

| Choose a room                                                                                         | Gallery                                                                                                   |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| ![Home screen with the project team, the meeting topic and the button to join](docs/images/home.webp) | ![Gallery view with seven characters and you](docs/images/gallery.webp)                                   |
| **Table**                                                                                             | **Model comparison**                                                                                      |
| ![Table view with everyone around the current line](docs/images/table.webp)                           | ![Benchmark call with a live scoreboard of turns, errors and speed per model](docs/images/benchmark.webp) |

The scoreboard figures come from demo mode, not from real models.

## How it works

```mermaid
flowchart LR
    YOU["You<br/>voice or text"] --> APP["Client<br/>Expo"]
    APP -- "tRPC" --> HUB["Server<br/>Hono"]
    HUB -- "live events (SSE)" --> APP
    HUB --> DIR["Director<br/>picks who speaks"]
    DIR --> CAST["Character<br/>answers in turn"]
    CAST --> LLM["Your provider<br/>or the offline demo"]
    HUB --> DB[("SQLite<br/>calls, memory, settings")]
```

- **Nobody talks over anybody.** A director picks the next speaker with a fast model. If the model fails, a set of rules takes over. Fixed limits always apply: one microphone, fair turns and a cap on AI turns in a row.
- **A dropped connection doesn't lose the call.** Each reply arrives word by word as numbered events, and the client resumes from the last one it received.
- **Your data stays on your computer.** Calls, team memory and your key are stored in a local SQLite file. The key is kept in plain text there and is only sent to the provider you choose.
- **The layers are checked.** The domain logic doesn't know about the server or the interface, and a dependency rule enforces it on every check.

## Run it from the code

You need Node.js 24 and pnpm 12.

```bash
git clone https://github.com/deimercaro-dev/llm-roleplay-simulator.git
cd llm-roleplay-simulator
pnpm install
```

Start the server and the web app in two terminals:

```bash
pnpm --filter @sim/server dev
```

```bash
pnpm --filter @sim/client web
```

Open http://localhost:8081. To use real models, go to **Settings**, choose a provider and paste your key. OpenRouter, Groq, NVIDIA NIM, Mistral, Gemini and any OpenAI-compatible API are supported.

## Project structure

```text
packages/
  contracts/   shared types and schemas (Zod)
  core/        turn rules, director, prompts and reports
  llm/         provider gateway and the offline demo model
  scenarios/   rooms and characters
apps/
  server/      Hono, tRPC, live events and SQLite
  client/      Expo app: rooms, call, recordings and memory
  desktop/     Tauri window that starts the server
```

`pnpm check` runs types, lint, tests and layer rules. Packaging, local models and the branch workflow are in the [development guide (Spanish)](docs/DEVELOPMENT.md).
