import { defineJobTypes } from "queuert";
import { z } from "zod";

export const orderJobTypes = defineJobTypes({
  /*
   * orders.place-order ──▶ orders.confirm-order
   */
  "orders.place-order": {
    entry: true,
    input: z.object({ orderId: z.string(), email: z.email() }),
    continueWith: z.object({ typeName: z.literal("orders.confirm-order") }),
  },
  "orders.confirm-order": {
    input: z.object({ orderId: z.string() }),
    output: z.object({ confirmedAt: z.iso.datetime() }),
  },
});
