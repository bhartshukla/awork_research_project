# AWORK.RE — Product Overview

**Product name:** AWORK.RE  
**Tagline:** Research Smarter. Discover Deeper. Create Better.  
**Category:** AI-Powered Academic Research & Intelligence Workspace

## What AWORK.RE is
AWORK.RE helps students, PhD scholars, and academic researchers explore scholarly literature, organize research projects, analyze papers/PDFs, manage citations and notes, and draft structured reports. The platform is designed around **source-first, evidence-backed** assistance: factual claims should map to traceable sources when using evidence workflows.

## Who it is for
- Students exploring topics and organizing literature
- PhD scholars doing literature reviews and methodology planning
- Academic researchers discovering publications and structuring outputs

## Current operating model (this phase)
- **Guest/local-first experience**: users can use the app without mandatory account creation or Firebase sign-in blocking the UI flow (see `docs/GUEST_MODE_GUIDE.md`).
- **No paid APIs required** for core academic search and local workspace features.
- **Ollama (local LLM)** is optional; AI features degrade gracefully when unavailable.

## Core principles
1. No fabricated research results, citations, DOIs, authors, or URLs.
2. Evidence-backed answers should show sources and excerpts where available.
3. Clear labeling of demo/sample data if ever shown (not used silently in production flows).
4. Every interactive control must have a real action (no broken buttons).

## High-level modules (current codebase)
- Dashboard and research workspace navigation
- Academic paper discovery (multi-provider search)
- Paper library and saved metadata
- PDF workspace (read/extract locally via browser/PyMuPDF flows in existing implementation)
- Paper analysis and comparison
- AI Research Assistant (optional local Ollama) with source/evidence-aware paths where implemented
- Citations manager
- Notes and report generator
- Research projects

## What this document is not
This overview summarizes the current repository state. For exact implementation status see `docs/FEATURE_IMPLEMENTATION_STATUS.md`.