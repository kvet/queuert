import { defineJobTypes, typed } from "queuert";

import type { notificationJobTypes } from "./slice-notifications-definitions.ts";

export const orderJobTypes = defineJobTypes(
  {
    /*
     * orders.place-order --------------+--> orders.confirm-order
     * notifications.send-notification -+
     */
    "orders.place-order": {
      entry: true,
      input: typed<{ orderId: string; userId: string }>(),
      continueWith: typed<{ typeName: "orders.confirm-order" }>(),
    },
    "orders.confirm-order": {
      input: typed<{ orderId: string }>(),
      output: typed<{ confirmedAt: string }>(),
      blockers: typed<[{ typeName: "notifications.send-notification" }]>(),
    },
  },
  { external: typed<typeof notificationJobTypes>() },
);
