import { SiteActions } from "./actions.js";

export class AgenticWebRuntime {
  constructor({ onTrace, onConsentRequest, onDocumentIssued }) {
    this.manifest = null;
    this.onTrace = onTrace;
    this.onConsentRequest = onConsentRequest;
    this.onDocumentIssued = onDocumentIssued;
  }

  async init() {
    const manifestUrl = new URL("agent-manifest.json", window.location.href).toString();
    const res = await fetch(manifestUrl);
    this.manifest = await res.json();
    this.log("MANIFEST_LOADED", {
      spec: this.manifest.schema_version,
      agent_id: this.manifest.agent.id,
      actions: this.manifest.actions.map((a) => a.name)
    });
    return this.manifest;
  }

  log(event, detail) {
    if (this.onTrace) {
      this.onTrace({
        timestamp: new Date().toISOString(),
        event,
        detail
      });
    }
  }

  async executeAction(actionName, params) {
    const actionSpec = this.manifest.actions.find((a) => a.name === actionName);
    if (!actionSpec) {
      throw new Error(`Action ${actionName} is not declared in agent-manifest.json`);
    }

    this.log("ACTION_PLANNED", {
      action: actionName,
      type: actionSpec.type,
      requires_consent: !!actionSpec.requires_consent,
      params
    });

    if (actionSpec.requires_consent) {
      const approved = await this.onConsentRequest({
        action: actionName,
        description: actionSpec.description,
        params
      });

      if (!approved) {
        this.log("CONSENT_DENIED", { action: actionName });
        return { aborted: true, reason: "User denied explicit consent." };
      }
      this.log("CONSENT_GRANTED", { action: actionName });
    }

    const result = await SiteActions[actionName](params);
    this.log("ACTION_EXECUTED", { action: actionName, result });

    if (actionName === "generate_official_letter" && result.status === "ISSUED" && this.onDocumentIssued) {
      this.onDocumentIssued(result);
    }

    return result;
  }

  async processUserPrompt(prompt, apiKey = "") {
    const mode = apiKey && apiKey.trim().startsWith("AIza") ? "BYOK_GEMINI" : "BUILT_IN_AGENT_SIMULATOR";
    this.log("INTENT_RECEIVED", { prompt, mode });

    if (mode === "BYOK_GEMINI") {
      try {
        return await this.runWithGemini(prompt, apiKey.trim());
      } catch (err) {
        this.log("BYOK_FALLBACK", { error: err.message });
      }
    }

    const lower = prompt.toLowerCase();
    if (
      lower.includes("domicile") ||
      lower.includes("domisili") ||
      lower.includes("certificate") ||
      lower.includes("surat")
    ) {
      await this.executeAction("get_service_requirements", {
        service_type: "domicile_certificate"
      });

      const nameMatch = prompt.match(/for\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/);
      const nikMatch = prompt.match(/(\d{16})/);

      const data = {
        service_type: "domicile_certificate",
        full_name: nameMatch ? nameMatch[1] : "Budi Santoso",
        citizen_id: nikMatch ? nikMatch[1] : "3215012405950004",
        address: "Jl. Merdeka No. 12, Kutanegara",
        purpose: "Bank Account & Scholarship Application"
      };

      const check = await this.executeAction("validate_citizen_submission", data);
      if (!check.is_valid) {
        return "Citizen data is incomplete or invalid. Please check the name, 16-digit ID, address, and purpose.";
      }
      if (check.is_valid) {
        const doc = await this.executeAction("generate_official_letter", data);
        return doc.aborted
          ? "Request cancelled because explicit consent was denied."
          : `Official Domicile Certificate issued! Reference: <strong>${doc.reference_number}</strong> for <strong>${data.full_name}</strong>. You can download the official certificate below.`;
      }
    }

    await this.executeAction("get_service_requirements", {
      service_type: "infrastructure_report"
    });
    const reportData = {
      category: "road_damage",
      location: "Main Bridge Access, Sector 3",
      urgency: "high",
      description: prompt
    };
    const ticket = await this.executeAction("submit_public_report", reportData);
    return ticket.aborted
      ? "Public infrastructure report dispatch cancelled by user."
      : `Urgent infrastructure ticket <strong>${ticket.ticket_id}</strong> dispatched to <strong>${ticket.assigned_unit}</strong>.`;
  }

  async simulateExternalAgentHandshake() {
    const discoveryUrl = new URL(".well-known/agentic-web.json", window.location.href);
    const discoveryRes = await fetch(discoveryUrl);
    if (!discoveryRes.ok) {
      throw new Error(`Discovery failed with HTTP ${discoveryRes.status}`);
    }
    const discovery = await discoveryRes.json();
    const manifestUrl = new URL(discovery.manifest_url, discoveryUrl);
    const manifestRes = await fetch(manifestUrl);
    if (!manifestRes.ok) {
      throw new Error(`Manifest fetch failed with HTTP ${manifestRes.status}`);
    }
    const manifest = await manifestRes.json();
    this.log("EXTERNAL_AGENT_DISCOVERY", {
      caller: "PersonalCitizenAgent/1.0 (simulated cross-origin caller)",
      fetched_well_known: discoveryUrl.pathname,
      fetched_manifest: manifestUrl.pathname,
      verified_protocol: `${discovery.protocol}@${discovery.spec_version}`,
      discovered_actions: manifest.actions.map((action) => action.name)
    });

    const data = {
      service_type: "domicile_certificate",
      full_name: "Siti Aminah",
      citizen_id: "3215086104980002",
      address: "Dusun Krajan RT 02/01, Kutanegara",
      purpose: "Small Business Micro-Grant Verification"
    };

    await this.executeAction("validate_citizen_submission", data);
    const doc = await this.executeAction("generate_official_letter", data);
    return doc.aborted
      ? "External personal agent request rejected at consent gate."
      : `Cross-Agent Handshake Complete: Issued certificate <strong>${doc.reference_number}</strong> for <strong>${data.full_name}</strong> via Personal Citizen Agent delegation.`;
  }

  async runWithGemini(prompt, apiKey) {
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
    const systemPrompt = `You are the CivicFlow Agentic Web planner. Based on the user's request, extract JSON with:
{"intent": "letter" | "report", "params": {...}}.
For "letter", include full_name, citizen_id, address, purpose, service_type="domicile_certificate".
For "report", include category="road_damage", location, urgency="high", description.
Return ONLY valid JSON without markdown fences.`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\nUser request: ${prompt}` }] }]
      })
    });
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const cleaned = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    if (parsed.intent === "letter") {
      await this.executeAction("get_service_requirements", { service_type: "domicile_certificate" });
      await this.executeAction("validate_citizen_submission", parsed.params);
      const doc = await this.executeAction("generate_official_letter", parsed.params);
      return doc.aborted
        ? "Letter generation cancelled at consent gate."
        : `Certificate <strong>${doc.reference_number}</strong> generated for <strong>${parsed.params.full_name}</strong>.`;
    } else {
      await this.executeAction("get_service_requirements", { service_type: "infrastructure_report" });
      const ticket = await this.executeAction("submit_public_report", parsed.params);
      return ticket.aborted
        ? "Report dispatch cancelled at consent gate."
        : `Report dispatched! Ticket ID: <strong>${ticket.ticket_id}</strong> (${ticket.assigned_unit}).`;
    }
  }
}
