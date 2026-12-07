import { defineJobTypes, typed } from "queuert";

export const notificationJobTypes = defineJobTypes({
  /*
   * notifications.send-notification
   */
  "notifications.send-notification": {
    entry: true,
    input: typed<{ userId: string; message: string }>(),
    output: typed<{ sentAt: string }>(),
  },
});
