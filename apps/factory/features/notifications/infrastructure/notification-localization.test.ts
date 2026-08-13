import { describe, expect, it } from "vitest";
import type { FactoryNotification } from "@maharaja/api/factory";
import {
  formatNotificationReferences,
  notificationMessage,
  notificationTitle,
} from "./notification-localization";

const notification: FactoryNotification = {
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  recipientUserId: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
  type: "system",
  priority: "normal",
  titleEn: "Request 5333940d-2476-4a36-8519-62a850f899e3 updated",
  titleAr: "تم تحديث الطلب 5333940d-2476-4a36-8519-62a850f899e3",
  messageEn: "Moved from 11111111-2222-3333-4444-555555555555 to ABC-123.",
  messageAr: null,
  isRead: false,
  createdAt: "2026-08-13T10:00:00Z",
};

describe("notification UUID formatting", () => {
  it("replaces every UUID with the standard compact reference", () => {
    expect(formatNotificationReferences(
      "5333940d-2476-4a36-8519-62a850f899e3 / 11111111-2222-3333-4444-555555555555",
    )).toBe("#5333940D / #11111111");
  });

  it("formats UUIDs in localized titles and messages without changing other references", () => {
    expect(notificationTitle(notification, "en")).toBe("Request #5333940D updated");
    expect(notificationTitle(notification, "ar")).toBe("تم تحديث الطلب #5333940D");
    expect(notificationMessage(notification, "en")).toBe("Moved from #11111111 to ABC-123.");
  });
});
