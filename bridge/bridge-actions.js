// The actions CivicFlow shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's
// assistant calls this network, the bridge loads it in a hidden frame on this
// site's origin, which has no page.
//
// Only the public service catalog read is shared: it returns exactly what the
// public page shows. The validation read (citizen data) and both generating
// actions stay on CivicFlow's own page, where the visitor confirms them.
import { CivicFlowActions } from "../site-actions.js";

/**
 * Shares the public catalog read with partner sites that call this network.
 */
class BridgeActions {
  /**
   * Register the shared read with the bridge's registry.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    const definition = CivicFlowActions.getServiceRequirementsAction();
    actions.register({
      ...definition,
      availability: "bridge",
      // The catalog is public page content, so any agent site may read it.
      callerOrigins: ["*"],
    });
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
