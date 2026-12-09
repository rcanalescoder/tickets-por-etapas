# Legal notice for the free Agentic knowledge material

Version 1, of 9 December 2026. This is a translation: the Spanish version, in [AVISO-LEGAL.md](AVISO-LEGAL.md), is the one that prevails.

## In short

This summary does not replace the full text, which follows below.

- **It is free and it is meant for learning and experimenting.** It is not a finished product or a service, and nobody commits to maintaining it.
- **It comes with no warranty.** It may contain errors, and part of it was made with the help of artificial intelligence.
- **You decide what you use, and you are responsible for what happens in your projects.** Review every piece before using it. Take special care with hooks and skills, because they can make your agent run commands on your computer.
- **Whatever your AI agent does with these pieces is the responsibility of whoever runs it.** Give it only the permissions it needs.
- **Make backups,** and try things first where nothing breaks if something fails.
- **It is not professional advice.** If your company has to comply with rules, check with whoever is responsible.
- **We are not liable for damage caused by using it**, except where the law does not allow that to be excluded: wilful misconduct, gross negligence, death or harm to health, liability for defective products and your rights as a consumer.
- **Spanish law governs it.** If you are a consumer, you also keep the protection given to you by the mandatory laws of your country.
- **Any claim, wherever it comes from, goes to the courts of the city of Madrid (Spain).** The only exception is what a mandatory law reserves for consumers.

If you do not agree, do not download or use it.

## Full text

### 1. Who provides the material

- **Author and rights holder:** Roberto Canales Mora.
- **Who publishes it on hardment.com:** hardMent, a brand of THE AUDIENCE MEGAPHONE SYSTEM SL.
  - Tax ID (NIF): B87572772.
  - Address: Avda. de los Fresnos 21, 4.º A, 28850 Torrejón de Ardoz, Madrid, Spain.
  - Madrid Commercial Register, entry of incorporation: volume 34800, folio 77, section 8, sheet M-625965, entry 1.
  - Contact: contacto@hardment.com.

In this notice, "we" means the author and the company, and the people who work with them on this material.

The other legal details of the website are in the [hardment.com legal notice](https://hardment.com/en/aviso-legal.html).

### 2. What it applies to

This notice covers the free material of the "Agentic knowledge by hardMent" system:

- the public repositories [rcanalescoder/conocimiento-agentico](https://github.com/rcanalescoder/conocimiento-agentico) and [rcanalescoder/tickets-por-etapas](https://github.com/rcanalescoder/tickets-por-etapas);
- the hardment.com pages under [/conocimiento-agentico/](https://hardment.com/conocimiento-agentico/?lang=en) and [/catalogosdd/](https://hardment.com/catalogosdd/?lang=en), and the exercises, guides and examples on the website that refer to this notice;
- the catalogues and packages you can download (`catalogo.json`, `catalogo.zip`, `catalogo-en.zip`) and all their pieces: prompts, skills, hooks, decision records (ADRs) and examples;
- the MCP server `conocimiento-agentico-mcp.mjs` and what it delivers to an agent;
- the videos that explain the system.

It also covers the free exercises, guides, examples, templates and agent pieces in the "Proyectos" section of hardment.com and the free material that accompanies the hardMent books.

It does not cover the books, their free samples, buying them, or contracted training. Those are governed by their own terms and by the law.

### 3. What this material is

It is free material, for educational and experimental purposes. It shows a way of working with AI agents, together with examples that work in one specific case.

- It is not a finished product or a service.
- It is not a proven solution for your case.
- It includes no support or maintenance. We may change, correct or withdraw it at any time, without prior notice.

Accessing it does not require paying, registering or buying a book or a service. The MCP server sends no information about what you do with it: it only reads or downloads the catalogue.

### 4. How it is accepted

- **Using it means accepting it.** By downloading, cloning, copying, installing or using the material you accept this notice.
- **Express acceptance.** In some places we ask for it explicitly, and the full text is always one link away so you can read, save or print it:
  - on the downloads page, with a checkbox that starts unticked and that you tick yourself;
  - in the MCP server, with the `--acepto-aviso=1` option, which states which version of the notice you accept.
- **You accept it, not your agent.** An agent or a hook does not accept it for you: the `--acepto-aviso=1` option only counts if you write it yourself, including in a hook's command. An AI agent may only write it if you have told it, in your own words, that you accept that version of the notice.
- **If you do not accept it,** do not use it.

If you use the material on behalf of a company or organisation, you declare that you can accept it on its behalf.

### 5. No warranty

The material is provided "as is", in whatever version is published at any given time, without warranty of any kind, express or implied. We do not warrant:

- that it is correct, complete or up to date;
- that it is fit for any particular purpose;
- that it does not infringe third-party rights;
- that it works without interruptions or errors;
- that it gives the same results in your project as in the examples.

The figures, exercises and results shown describe specific cases: they are indications, not guarantees.

This does not limit the exceptions in section 6.

### 6. Limitation of liability

We are not liable for any damage or loss arising from using the material, from being unable to use it, or from relying on it. This includes, among others:

- loss or corruption of data;
- system failures or downtime;
- security incidents;
- loss of profit and loss of business;
- replacement costs;
- penalties and third-party claims.

No exclusion of warranty or liability in this notice **applies**:

- to damage caused by wilful misconduct (dolo) or gross negligence;
- to death or harm to people's physical or mental health;
- to liability that a law does not allow to be excluded by agreement, such as liability for defective products where it applies;
- to the rights the law grants to consumers (section 12).

### 7. Your responsibility

Whoever uses the material decides what to take from it and how to apply it, and is responsible for that. In particular, it is up to you to:

1. **Review before use.** Read each piece (prompt, skill, hook or decision) and check it in your context before applying it to a real project. Also check its checksum where there is one: it is the code (sha256) that shows whether the file has changed.
2. **Test where it does no harm.** Try it first in an isolated or test environment.
3. **Make backups.** Use version control and back up your code and data before letting an agent apply changes.
4. **Control your AI agent.** You are responsible for what your agent does with the pieces: you configure it, you give it its permissions, and you decide what it accepts and runs (section 8).
5. **Take care of what you run.** You are responsible for the hooks and skills you install or activate, and for the commands they run.
6. **Comply with the rules that apply to you.** Check that your use of the material complies with the rules of your company and your sector, such as data protection, security, intellectual property, third-party licences or artificial intelligence regulation. The company decision records (ADRs) in the team catalogue belong to an example company: they show how it works, they are not for copying.
7. **Protect the data you share.** Do not give an agent personal data, secrets or confidential information it should not see.
8. **Answer to third parties.** If you use the material in a professional or business activity, you are liable to third parties for the damage your use causes. If, for that reason, a claim is made against us, you will reimburse us for what we have to pay to the extent the damage is caused by your use, unless the damage is due to wilful misconduct or gross negligence on our part or to any other liability that section 6 preserves. This point does not apply to consumers.

### 8. AI agents, hooks and skills

This material is designed to be used by an AI agent from another company. That agent:

- can make mistakes;
- can misread a piece;
- can run commands with your user's permissions.

So keep three things in mind:

- **Hooks:** they contain terminal commands that run on their own when something happens in the agent's session.
- **Skills:** they can ask the agent to run programs or change files.
- **MCP server:** it reads the catalogue and only writes to the mailbox folder you give it, if you give it one. What the agent then does with what it receives is up to whoever runs it.

Do not install or activate anything you have not read and understood. Review your agent's permissions.

We do not control third-party agents, models or services, and we are not liable for how they work.

### 9. Content made with the help of artificial intelligence

Part of the material, such as texts, pieces, translations, images, voices and videos, was generated or reviewed with the help of artificial intelligence tools, under the author's direction. Although it is reviewed, it may contain errors, omissions, imprecise translations or statements that do not hold in your case. Double-check anything important before using it.

### 10. Not professional advice

The material is general information. It is not legal, security, compliance, technical or consulting advice tailored to your situation. For decisions that affect your rights, your company or third parties, consult a competent professional.

### 11. Licence and third-party material

The code and documentation in the repositories are distributed under the MIT licence. Its text is in [LICENSE](https://github.com/rcanalescoder/conocimiento-agentico/blob/main/LICENSE), and there is an unofficial Spanish translation in [LICENCIA.md](https://github.com/rcanalescoder/conocimiento-agentico/blob/main/LICENCIA.md).

- **Relationship with the licence:** the MIT licence keeps its text and its permissions, and this notice adds no conditions for exercising them. It completes the licence's disclaimer of warranty and liability, with the same exceptions as section 6.
- **Third-party trademarks and tools:** those mentioned, such as agents, models or platforms, belong to their owners. Using them is subject to their own terms.
- **Links to other sites:** we are not responsible for their content or availability.

### 12. Consumers

If you are a consumer, nothing in this notice limits or excludes the rights granted to you by the law that applies to you, including the protection given by the law of your country of residence. The exclusions and limitations in sections 5 to 8, and what sections 13 and 14 say about changes, governing law and courts, do not apply where they contradict those rights.

### 13. Changes

We may update this notice. The current version will always be at [hardment.com/conocimiento-agentico/aviso-legal.html](https://hardment.com/conocimiento-agentico/aviso-legal.html?lang=en), with its number and date. From this version on, each `.zip` package and each published version of the repositories includes the notice it was published with.

A new version applies to what you download or accept after it is published. It does not change what you have already done under an earlier version. In the MCP server you will have to accept the new version expressly: `--acepto-aviso=1` only accepts version 1.

### 14. Governing law and courts

- **Governing law:** Spanish law. If you are a consumer, you also keep the protection given to you by the mandatory laws of your country of residence (section 12).
- **Courts:** any claim relating to this material or to this notice, wherever it is brought from, shall be submitted exclusively to the courts of the city of Madrid (Spain).
- **Only exception:** if you are a consumer, the courts that a mandatory law reserves for you still apply, both for claims you bring and for claims brought against you. For example, if you live in the European Union, you can bring a claim before the courts where you live, and you can only be sued there.

### 15. If one part is not valid

If any part of this notice is void or cannot be applied, that part will be treated as not written and the rest remains valid.

### 16. Languages

This notice is in Spanish and in English. If the two versions differ, the Spanish one prevails.

### 17. Contact

For questions about this notice, to report an error or a security problem in the material, or for any claim, write to contacto@hardment.com.
