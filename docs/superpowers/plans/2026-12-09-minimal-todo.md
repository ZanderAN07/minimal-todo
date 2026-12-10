# Minimal Todo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Publish a private, responsive personal todo website with browser-local tasks and rich link previews.

**Architecture:** One dependency-free Cloudflare Worker serves the page and a constrained metadata endpoint. The page stores tasks and projects in localStorage and renders filtered views.

**Tech Stack:** Worker ES module, HTML, CSS, browser JavaScript, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-09-minimal-todo-design.md`

## Global Constraints

- Chrome and mobile browser support.
- No account or cross-device sync.
- Link preview gracefully falls back when metadata is unavailable.
- Deploy privately through Sites.

## Review Focus

- Invalid or private network URLs must not be fetched by the metadata endpoint.
- Malformed localStorage content must not prevent startup.
- Projects deleted with tasks must move those tasks to Inbox.
- Search and due-date filters must agree with task state.
- Link text and metadata must be escaped before insertion in HTML.

### Task 1: Site shell and local task state

**Files:** `worker/index.js`, `.openai/hosting.json`

- [ ] Create Worker starter and register Site.
- [ ] Implement responsive shell, task form, completion, edit, delete, projects, filters, search, priority and due dates.
- [ ] Validate localStorage reload and malformed data fallback.

### Task 2: Link preview endpoint and card

**Files:** `worker/index.js`

- [ ] Add URL normalization and SSRF restrictions.
- [ ] Fetch bounded public HTML metadata and return title, description, image, icon, domain.
- [ ] Render safe card with loading and fallback states.
- [ ] Check permitted and forbidden URL samples.

### Task 3: Verify and publish

**Files:** `dist/server/index.js`, `dist/.openai/hosting.json`

- [ ] Build and validate artifact.
- [ ] Check page and API in local preview.
- [ ] Package, push, deploy private version, and report URL.
