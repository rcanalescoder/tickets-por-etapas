# Tickets por etapas (receipts in stages)

*[Versión en castellano](README.md)*

> **What this is: an experimental study, not an app for production use.** The logs and the app are there to show how an agent works, and as a base for your own exercises or your own system. If you are looking for a commercial proposal based on this work, [get in touch](https://hardment.com/en/#contacto).

> **Legal notice: read it before using this repository.** It is free, educational and experimental material, with no warranty. You use it at your own risk and you are responsible for what your AI agent does with it. Review every piece before using it, especially hooks and skills, which can make your agent run commands on your computer, and make backups. Cloning, downloading or using this material means accepting the [full legal notice](LEGAL-NOTICE.md) (the Spanish original, [AVISO-LEGAL.md](AVISO-LEGAL.md), prevails). If you do not agree, do not use it.

These are the logs of what happened when I asked an AI agent to build a small expense receipts app and keep growing it: first for one person, then for their office colleagues, then for a company with its own rules, and finally for two developers who maintain it together. You will find the requests I made, what the agent answered, how each result was measured, and the app itself as it stood after each round.

The app itself is not the main point. What is interesting is seeing how an agent works when nobody gives it rules (the same request can come out differently, and an app made for one person ends up in the company without meeting its technical standards), and what changes when it queries a catalogue of published pieces with the company's rules written where it can read them. It also shows what cannot be concluded: there are few runs, with a single model.

It is the case I use to explain the system [Conocimiento agéntico de hardMent](https://github.com/rcanalescoder/conocimiento-agentico). I tell the story in [an 18-minute video](https://www.youtube.com/watch?v=njHIOsp-SIw). The whole idea, with the pictures from the video, is in [What all this is for](https://github.com/rcanalescoder/conocimiento-agentico/blob/main/what-it-is-for.md), and the app's story from start to finish at https://hardment.com/en/proyectos/sdd-tickets-por-etapas.html.

## What is in here

Stages 0 to 3: the app built from a one-sentence request, the first query to a catalogue, the six rounds with user accounts, and three attempts to rebuild it to meet the company's standards, checking whether it keeps its features and receipts. And stage 5: Elena and Jorge, two simulated developers, each maintain the app with an AI agent; an improvement from Elena reaches the team's catalogue after a person reviews and approves it, and Jorge asks for an exception to a company rule. Stage 4 (who approves) is still to come. The logs are in Spanish.

The documentation is in Spanish: people start with [`LEEME.md`](LEEME.md), agents with [`AGENTS.md`](AGENTS.md).

## The book

It accompanies the book *Agentic Specification-Driven Software Development*, by Roberto Canales Mora: https://hardment.com/en/sdd.html

MIT licence: [LICENSE](LICENSE).

The full legal notice is in [LEGAL-NOTICE.md](LEGAL-NOTICE.md); the Spanish original, [AVISO-LEGAL.md](AVISO-LEGAL.md), prevails.
