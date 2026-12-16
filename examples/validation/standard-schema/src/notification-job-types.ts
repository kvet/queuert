import { toStandardJsonSchema } from "@valibot/to-json-schema";
import { defineJobTypes } from "queuert";
import * as v from "valibot";

export const notificationJobTypes = defineJobTypes({
  /*
   * notifications.send-email
   */
  "notifications.send-email": {
    entry: true,
    input: toStandardJsonSchema(
      v.object({ to: v.pipe(v.string(), v.email()), subject: v.pipe(v.string(), v.minLength(1)) }),
    ),
    output: toStandardJsonSchema(v.object({ messageId: v.string() })),
  },
});
