import type { Notification } from "../domain/types";

export interface NotificationRepository {
  list(): Promise<Notification[]>;
}

export class NotificationService {
  constructor(private readonly repository: NotificationRepository) {}

  list() {
    return this.repository.list();
  }
}
