/**
 * Notifications — composition root.
 *
 * Swap `ApiNotificationRepository` for `MockNotificationRepository` to run on
 * demo data. Hooks import `notificationService` from here.
 */
import { NotificationService } from "../application/notification-service";
import { ApiNotificationRepository } from "./api-notification-repository";

export const notificationService = new NotificationService(new ApiNotificationRepository());
