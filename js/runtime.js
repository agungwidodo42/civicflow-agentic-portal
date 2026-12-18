import { SiteActions } from "./actions.js";

// The page's demo scenarios run the same operations the agent network calls.
// The official manifest lists them under actions.agentTools; their consent
// marks live here and in site-actions.js (effect "irreversible").
const ACTION_SPECS = {
  get_service_requirements: { type: "read", requires_consent: false, description: "Retrieve required documents and processing time for a demo civic service." },
  validate_citizen_submission: { type: "read", requires_consent: false, description: "Verify completeness of sample citizen data fields." },
  generate_official_letter: { type: "irreversible", requires_consent: true, description: "Generate a demo certificate with a reference number and verification hash." },
  submit_public_report: { type: "irreversible", requires_consent: true, description: "Create a demo infrastructure report ticket for the responsible demo unit." }
};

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
    const network = (this.manifest.networks || [])[0] || {};
    this.log("MANIFEST_LOADED", {
      network: network.name,
      front_man: network.front_man,
      hocon: network.hocon,
      actions: this.manifest.actions.agentTools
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
    const actionSpec = ACTION_SPECS[actionName];
    if (!actionSpec || !this.manifest.actions.agentTools.includes(actionName)) {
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

  async processUserPrompt(prompt) {
    this.log("INTENT_RECEIVED", { prompt, mode: "BUILT_IN_DEMO_SCENARIO" });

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
          : `Demo domicile certificate generated! Reference: <strong>${doc.reference_number}</strong> for <strong>${data.full_name}</strong>. You can download the demo PDF below. It is not a government-issued document.`;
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
      : `Demo infrastructure ticket <strong>${ticket.ticket_id}</strong> created for <strong>${ticket.assigned_unit}</strong>. No real crew is dispatched.`;
  }

  async simulateExternalAgentHandshake() {
    const discoveryUrl = new URL(".well-known/nsdeploy.json", window.location.href);
    const discoveryRes = await fetch(discoveryUrl);
    if (!discoveryRes.ok) {
      throw new Error(`Discovery failed with HTTP ${discoveryRes.status}`);
    }
    const discovery = await discoveryRes.json();
    const manifestUrl = new URL("agent-manifest.json", window.location.href);
    const manifestRes = await fetch(manifestUrl);
    if (!manifestRes.ok) {
      throw new Error(`Manifest fetch failed with HTTP ${manifestRes.status}`);
    }
    const manifest = await manifestRes.json();
    this.log("EXTERNAL_AGENT_DISCOVERY", {
      caller: "PersonalCitizenAgent/1.0 (simulated cross-origin caller)",
      fetched_well_known: discoveryUrl.pathname,
      fetched_manifest: manifestUrl.pathname,
      verified_protocol: discovery.protocol,
      discovered_network: manifest.networks[0].name,
      discovered_actions: manifest.actions.agentTools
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
      : `Cross-Agent Handshake Complete: demo certificate <strong>${doc.reference_number}</strong> generated for <strong>${data.full_name}</strong> via Personal Citizen Agent delegation.`;
  }

}
