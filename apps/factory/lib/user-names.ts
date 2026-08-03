import { usersApi } from "./api";

/**
 * Rows carry an actor's Guid; a Guid tells nobody who to ask. Resolve to a name
 * once per session, with a neutral fallback instead of printing the Guid.
 */
let directoryCache: Map<string, string> | null = null;

export async function userName(userId: string | null | undefined): Promise<string> {
  if (!userId) return "Unknown user";
  if (!directoryCache) {
    try {
      const people = await usersApi.directory();
      directoryCache = new Map(people.map((person) => [person.id, person.fullName]));
    } catch {
      directoryCache = new Map();
    }
  }
  return directoryCache.get(userId) ?? "Unknown user";
}
