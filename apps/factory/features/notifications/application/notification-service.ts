import type { Notification } from "../domain/types";

export interface NotificationRepository {
  list(): Promise<Notification[]>;
  getById(id: string): Promise<Notification | null>;
}

export class NotificationService {
  constructor(private readonly repository: NotificationRepository) {}

  list() {
    return this.repository.list();
  }

  getById(id: string) {
    return this.repository.getById(id);
  }
}
