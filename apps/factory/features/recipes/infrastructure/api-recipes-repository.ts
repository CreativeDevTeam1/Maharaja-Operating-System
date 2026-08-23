import type { ComposeRecipeRequest, ComposeRecipeResponse, ListRecipesParams, RecipeCreateRequest, RecipeResponse, RecipeSummaryResponse, RecipeVersionCreateRequest } from "@maharaja/api/factory";
import { recipesApi } from "@/lib/api";

export class ApiRecipesRepository {
  list(params: ListRecipesParams = {}) {
    return recipesApi.list({ limit: 100, offset: 0, ...params });
  }

  get(id: string) {
    return recipesApi.get(id);
  }

  create(body: RecipeCreateRequest) {
    return recipesApi.create(body);
  }

  addVersion(id: string, body: RecipeVersionCreateRequest) {
    return recipesApi.addVersion(id, body);
  }

  archiveVersion(id: string, versionId: string) {
    return recipesApi.archiveVersion(id, versionId);
  }

  setPrimary(id: string) {
    return recipesApi.setPrimary(id);
  }

  compose(id: string, body: ComposeRecipeRequest) {
    return recipesApi.compose(id, body);
  }
}

export type RecipesRepository = {
  list(params?: ListRecipesParams): Promise<RecipeSummaryResponse[]>;
  get(id: string): Promise<RecipeResponse>;
  create(body: RecipeCreateRequest): Promise<RecipeResponse>;
  addVersion(id: string, body: RecipeVersionCreateRequest): Promise<unknown>;
  archiveVersion(id: string, versionId: string): Promise<unknown>;
  setPrimary(id: string): Promise<RecipeResponse>;
  compose(id: string, body: ComposeRecipeRequest): Promise<ComposeRecipeResponse>;
};
