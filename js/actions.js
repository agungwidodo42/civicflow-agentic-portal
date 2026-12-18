export const SiteActions = {
  async get_service_requirements({ service_type }) {
    const catalog = {
      domicile_certificate: {
        title: "Certificate of Domicile (Surat Keterangan Domisili)",
        sla: "15 Minutes (Automated Draft)",
        requirements: [
          "National ID (NIK)",
          "Full Legal Name",
          "Current Residential Address",
          "Purpose of Request"
        ]
      },
      business_permit: {
        title: "Micro-Enterprise Certificate (SKU)",
        sla: "30 Minutes",
        requirements: [
          "National ID (NIK)",
          "Business Name & Type",
          "Business Address"
        ]
      },
      infrastructure_report: {
        title: "Public Infrastructure & Safety Dispatch",
        sla: "2 Hours Field Triage",
        requirements: [
          "Location Landmark",
          "Issue Description",
          "Urgency Level"
        ]
      }
    };
    return catalog[service_type] || {
      error: "Unknown service type",
      available: Object.keys(catalog)
    };
  },

  async validate_citizen_submission(payload) {
    const required = ["full_name", "citizen_id", "address", "purpose"];
    const missing = required.filter(
      (field) => !payload[field] || String(payload[field]).trim() === ""
    );
    const invalid_fields = [];
    if (payload.citizen_id && !/^\d{16}$/.test(String(payload.citizen_id))) {
      invalid_fields.push("citizen_id");
    }
    return {
      is_valid: missing.length === 0 && invalid_fields.length === 0,
      missing_fields: missing,
      invalid_fields,
      checked_at: new Date().toISOString()
    };
  },

  async generate_official_letter(payload) {
    const refNumber = `CF-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`${refNumber}:${payload.citizen_id}`)
    );
    const verificationHash = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("")
      .slice(0, 24);
    return {
      status: "ISSUED",
      demo: true,
      note: "Demo certificate generated in the browser with sample data. Not a government-issued document.",
      reference_number: refNumber,
      issued_at: new Date().toISOString(),
      document_preview: {
        header: "CIVICFLOW DEMO CERTIFICATE (SAMPLE DATA)",
        reference: refNumber,
        applicant: payload.full_name,
        id_number: payload.citizen_id,
        address: payload.address,
        purpose: payload.purpose,
        verification_hash: verificationHash
      }
    };
  },

  async submit_public_report(payload) {
    const ticketId = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
    return {
      status: "DISPATCHED",
      demo: true,
      note: "Demo ticket created in the browser. No real crew is dispatched.",
      ticket_id: ticketId,
      assigned_unit:
        payload.category === "road_damage"
          ? "Public Works Rapid Unit"
          : "Community Response Desk",
      urgency: payload.urgency || "high",
      location: payload.location,
      timestamp: new Date().toISOString()
    };
  }
};
