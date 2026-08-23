import { ComposeRecipePage } from "@/features/recipes/ui/compose-recipe-page";

export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const recipeId = Array.isArray(params.recipeId) ? params.recipeId[0] : params.recipeId;
  return <ComposeRecipePage initialRecipeId={recipeId ?? ""} />;
}
