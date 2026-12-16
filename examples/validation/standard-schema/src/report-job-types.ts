import { type } from "arktype";
import { defineJobTypes, typed } from "queuert";

import type { notificationJobTypes } from "./notification-job-types.ts";
import type { orderJobTypes } from "./order-job-types.ts";

export const reportJobTypes = defineJobTypes(
  {
    /*
     * any chain with input { orderId, email } ─┬─▶ reports.order-summary
     * notifications.send-email ────────────────┘
     */
    "reports.order-summary": {
      entry: true,
      input: type({ day: "string.date.iso" }),
      output: type({ orderCount: "number.integer >= 0" }),
      blockers: type([
        { typeName: "'notifications.send-email'" },
        "...",
        type({ input: { orderId: "string", email: "string.email" } }).array(),
      ]),
    },
  },
  { external: typed<[typeof orderJobTypes, typeof notificationJobTypes]>() },
);
