// Registers CivicFlow's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// The business rules stay in js/actions.js, which the page's own demo scenarios also
// call. This module only describes the actions and refuses bad input with
// {ok: false, reason} before anything changes.
import { SiteActions } from "./js/actions.js";

/**
 * Describes CivicFlow's demo operations as actions the agent can call.
 *
 * Reads run without asking. The two generating actions are "irreversible", so the
 * runtime asks the visitor to confirm them first, like the page's consent gate.
 * Everything here is a demonstration with sample data: no real document is issued
 * and no real crew is dispatched.
 */
export class CivicFlowActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(CivicFlowActions.getServiceRequirementsAction());
    actions.register(CivicFlowActions.validateCitizenSubmissionAction());
    actions.register(CivicFlowActions.generateOfficialLetterAction());
    actions.register(CivicFlowActions.submitPublicReportAction());
  }

  /**
   * Describe the read that lists what a demo service needs.
   *
   * :return: The action definition.
   */
  static getServiceRequirementsAction() {
    return {
      name: "get_service_requirements",
      description: "Read the required documents and processing time for one CivicFlow demo service. Call it before answering what a domicile certificate, micro-enterprise certificate, or infrastructure report needs. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["service_type"],
        properties: {
          service_type: {
            type: "string",
            enum: ["domicile_certificate", "business_permit", "infrastructure_report"],
            description: "Which demo service to describe.",
          },
        },
      },
      execute: (args) => SiteActions.get_service_requirements(args),
    };
  }

  /**
   * Describe the read that checks a sample citizen submission.
   *
   * :return: The action definition.
   */
  static validateCitizenSubmissionAction() {
    return {
      name: "validate_citizen_submission",
      description: "Check a sample citizen submission for completeness: full name, 16-digit citizen ID, address, and purpose. Call it before website_generate_official_letter. Returns is_valid with any missing or invalid fields. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["full_name", "citizen_id", "address", "purpose"],
        properties: {
          full_name: { type: "string", minLength: 1, maxLength: 120, description: "The sample applicant's full name." },
          citizen_id: { type: "string", minLength: 16, maxLength: 16, description: "The sample 16-digit citizen ID (NIK), digits only." },
          address: { type: "string", minLength: 1, maxLength: 300, description: "The sample residential address." },
          purpose: { type: "string", minLength: 1, maxLength: 300, description: "Why the demo certificate is requested." },
        },
      },
      execute: (args) => SiteActions.validate_citizen_submission(args),
    };
  }

  /**
   * Describe the confirmed action that generates a demo certificate.
   *
   * :return: The action definition.
   */
  static generateOfficialLetterAction() {
    return {
      name: "generate_official_letter",
      description: "Generate a demo certificate with a reference number and verification hash, in the visitor's browser. First collect full name, 16-digit citizen ID, address, and purpose, and check them with website_validate_citizen_submission. The browser asks the visitor to confirm. This is a demonstration only: no real or legally valid document is issued.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["service_type", "full_name", "citizen_id", "address", "purpose"],
        properties: {
          service_type: {
            type: "string",
            enum: ["domicile_certificate", "business_permit"],
            description: "Which demo certificate to generate.",
          },
          full_name: { type: "string", minLength: 1, maxLength: 120, description: "The sample applicant's full name." },
          citizen_id: { type: "string", minLength: 16, maxLength: 16, description: "The sample 16-digit citizen ID (NIK), digits only." },
          address: { type: "string", minLength: 1, maxLength: 300, description: "The sample residential address." },
          purpose: { type: "string", minLength: 1, maxLength: 300, description: "Why the demo certificate is requested." },
        },
      },
      execute: CivicFlowActions.generateOfficialLetter,
    };
  }

  /**
   * Generate the demo certificate after the site's own validation passes.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The demo document receipt, or {ok: false, reason} when refused.
   */
  static async generateOfficialLetter(args) {
    const check = await SiteActions.validate_citizen_submission(args);
    if (!check.is_valid) {
      const problems = [
        ...check.missing_fields.map((field) => `missing ${field}`),
        ...check.invalid_fields.map((field) => `invalid ${field}`),
      ];
      return { ok: false, reason: `The sample submission is not complete: ${problems.join(", ")}.` };
    }
    return SiteActions.generate_official_letter(args);
  }

  /**
   * Describe the confirmed action that creates a demo report ticket.
   *
   * :return: The action definition.
   */
  static submitPublicReportAction() {
    return {
      name: "submit_public_report",
      description: "Create a demo public infrastructure report ticket with an assigned demo unit. First collect the category, location, urgency, and a description of the problem. The browser asks the visitor to confirm. This is a demonstration only: no real crew is dispatched.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["category", "location", "urgency", "description"],
        properties: {
          category: {
            type: "string",
            enum: ["road_damage", "drainage", "street_lighting", "public_safety", "other"],
            description: "The kind of infrastructure problem.",
          },
          location: { type: "string", minLength: 1, maxLength: 300, description: "Where the problem is." },
          urgency: {
            type: "string",
            enum: ["low", "medium", "high"],
            description: "How urgent the problem is.",
          },
          description: { type: "string", minLength: 1, maxLength: 1000, description: "What is wrong, in the visitor's words." },
        },
      },
      execute: CivicFlowActions.submitPublicReport,
    };
  }

  /**
   * Create the demo report ticket after a basic completeness check.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The demo ticket receipt, or {ok: false, reason} when refused.
   */
  static async submitPublicReport(args) {
    for (const field of ["category", "location", "description"]) {
      if (!args[field] || String(args[field]).trim() === "") {
        return { ok: false, reason: `The demo report needs a ${field} before it can be created.` };
      }
    }
    return SiteActions.submit_public_report(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = CivicFlowActions.registerActions;
