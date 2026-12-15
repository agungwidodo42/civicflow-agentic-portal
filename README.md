# CivicFlow — Open Agentic Web Service Portal (Spec v0.3)

**CivicFlow** is an autonomous, browser-native public administration and civic reporting portal built in compliance with the **Worldwide Agentic Web MVP Profile 0.3** specification. It enables both citizens and personal AI agents to discover public service capabilities, validate administrative prerequisites, draft verifiable demo certificates, and dispatch urgent municipal infrastructure tickets—governed by a strict **Human-in-the-Loop Consent Gate**.

---

## Key Features & Agentic Web Conformance

1. **Standardized Agent Discovery (`/.well-known/agentic-web.json` & `/agent-manifest.json`):**
   Exposes machine-readable capability declarations, typed input schemas, read/write action classifications, and explicit consent policies for external personal agents.
2. **In-Browser Agentic Runtime (`/js/runtime.js`):**
   Executes multi-step intent planning, prerequisite validation, and deterministic tool orchestration directly inside the browser with zero heavy backend dependencies.
3. **Human-in-the-Loop Consent Gate:**
   All state-mutating actions (`generate_official_letter` and `submit_public_report`) pause execution and present an auditable payload inspection modal requiring explicit user approval before execution.
4. **Live Agentic Trace & Conformance Inspector:**
   Real-time JSON telemetry sidebar logging `MANIFEST_LOADED`, `INTENT_RECEIVED`, `ACTION_PLANNED`, `CONSENT_GRANTED`, and `ACTION_EXECUTED` events.
5. **Zero-Friction Judge Demo + BYOK Gemini Support:**
   Works immediately out of the box with a built-in deterministic simulator and one-click judge scenarios, while optionally supporting **Bring Your Own Key (BYOK)** with `gemini-2.5-flash` for live natural-language parameter extraction.
6. **Verifiable PDF Certificate Export:**
   Generates downloadable demo PDF certificates using sample data stamped with a unique reference number and verification hash upon approval.

---

## Declared Site Actions

| Action Name | Type | Requires Consent | Description |
| :--- | :--- | :--- | :--- |
| `get_service_requirements` | `read` | No | Retrieves required documents and SLA for civic administrative services. |
| `validate_citizen_submission` | `read` | No | Verifies completeness of citizen identity and address fields prior to drafting. |
| `generate_official_letter` | `write` | **Yes** | Issues an official formatted administrative certificate with a tracking ID and hash. |
| `submit_public_report` | `write` | **Yes** | Dispatches an urgent public infrastructure or safety ticket to the municipal unit. |

---

## Project Structure

```text
civicflow-agentic-portal/
├── .nojekyll                      # Ensures GitHub Pages serves .well-known/ directory
├── .well-known/
│   └── agentic-web.json           # Agentic Web discovery metadata (Spec v0.3)
├── agent-manifest.json            # Full declaration of agent actions & consent policy
├── index.html                     # Interactive portal UI, consent modal & trace inspector
├── js/
│   ├── actions.js                 # Client-side implementation of the 4 Site Actions
│   └── runtime.js                 # Agentic Web runtime, consent gate & BYOK planner
└── README.md                      # Project documentation
```

---

## Quick Deployment (GitHub Pages / Vercel)

1. Push all files in this repository to a public GitHub repository.
2. Go to **Settings -> Pages**, select the `main` branch (`/` root), and click **Save**.
3. Verify discovery conformance by opening `https://<your-username>.github.io/<repo-name>/.well-known/agentic-web.json`.

---

## License

Apache-2.0 License

> Demo notice: all citizen records in the one-click scenarios are sample data. Generated PDFs are demonstrations, not government-issued documents.
