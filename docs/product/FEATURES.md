# Research workspace features

One research question starts one browser-local session and one shared scholarly corpus. The four modules use the session's topic, corpus and saved work. Explicit actions such as analyzing sources and searching datasets can contact additional providers. Dataset records attach to the research session and are distinct from scholarly papers.

| Priority | Module | User workflow |
| --- | --- | --- |
| 1 | Research Gap Explorer | Inspect original excerpts, compare scoped limitations and counter-evidence, check search coverage, and save, confirm, reject or reopen a review. [Evidence and review rules](../architecture/RESEARCH_GAP_EXPLORER.md). |
| 2 | Cross-Paper Comparison | Select publications from the shared corpus. Inspect source-linked fields, check numerical compatibility, review differences, and save, reopen or export a report. [Comparison rules](../architecture/CROSS_PAPER_COMPARISON.md). |
| 3 | Research Paper Intelligence | Open a paper's metadata, abstract and structured excerpts. Follow the DOI or publisher link. Request eligible full-text excerpts when article identity and license permit it. |
| 4 | Dataset Discovery | Search repositories using the session topic or a chosen gap. Review documented coverage, licensing and access, follow the official record, and shortlist datasets. |

Research opportunities reflect the accessible evidence in the current session. An assistant suggestion is a proposed question. Check the cited studies and source coverage before making a novelty claim or deciding that a study design or dataset is suitable. [Evidence pipeline](../architecture/EVIDENCE_PIPELINE.md)

The assistant asks for a topic and offers paper, gap and dataset paths. Results can link into the corresponding workspace view. Follow-up answers use session evidence and citations, with a local evidence-based fallback when the optional model is unavailable.

Saved research is managed in the browser. Reopening a saved analysis restores its results. Use New Analysis to begin another topic and exports to keep backups. [System architecture](../architecture/SYSTEM_ARCHITECTURE.md)

Start directly from the homepage or open **Search options** to add a discipline, objective, keywords, or context. The original topic is stored as submitted. During a search, use **Cancel retrieval** or continue with the saved results. The workspace shows how many academic sources responded and whether some were unavailable. When a source fails, use **Search details** to inspect its status before retrying.

Workspace links keep the session and module together, including paper and dataset handoffs. Back, forward, and refresh restore saved results in the originating browser without an automatic search. Open **Saved research** to switch sessions, export a JSON backup, or import a previous export.
