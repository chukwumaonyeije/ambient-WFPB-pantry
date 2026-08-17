import { createClient } from '@supabase/supabase-js';

const DAILY_LIMIT = 10;
const allowedMealTypes = new Set(['Breakfast', 'Lunch', 'Dinner', 'Snack']);

const recipeSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    time: { type: 'string' },
    description: { type: 'string' },
    calories: { type: 'string' },
    ingredients: { type: 'array', items: { type: 'string' } },
    instructions: { type: 'array', items: { type: 'string' } },
    insulin_insight: { type: 'string' },
  },
  required: ['title', 'time', 'description', 'calories', 'ingredients', 'instructions', 'insulin_insight'],
};

function send(response, status, body) {
  response.status(status).json(body);
}

function isValidRecipe(value) {
  return value
    && typeof value.title === 'string'
    && typeof value.time === 'string'
    && typeof value.description === 'string'
    && typeof value.calories === 'string'
    && Array.isArray(value.ingredients)
    && value.ingredients.length > 0
    && value.ingredients.every((item) => typeof item === 'string')
    && Array.isArray(value.instructions)
    && value.instructions.length > 0
    && value.instructions.every((item) => typeof item === 'string')
    && typeof value.insulin_insight === 'string';
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return send(response, 405, { error: 'Method not allowed.' });
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !GEMINI_API_KEY) {
    return send(response, 503, { error: 'The recipe service is not configured yet.' });
  }

  const accessToken = request.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!accessToken) return send(response, 401, { error: 'Please sign in again.' });

  const ingredients = typeof request.body?.ingredients === 'string' ? request.body.ingredients.trim() : '';
  const mealType = allowedMealTypes.has(request.body?.mealType) ? request.body.mealType : 'Dinner';
  if (!ingredients || ingredients.length > 1000) {
    return send(response, 400, { error: 'Enter between 1 and 1,000 characters of ingredients.' });
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
  if (authError || !authData.user) return send(response, 401, { error: 'Your session has expired. Please sign in again.' });

  const { data: quotaResult, error: quotaError } = await admin.rpc('consume_daily_recipe_quota', {
    target_user_id: authData.user.id,
    quota_limit: DAILY_LIMIT,
  });
  if (quotaError) return send(response, 503, { error: 'Daily usage could not be checked. Please try again.' });
  if (!quotaResult?.allowed) {
    return send(response, 429, { error: 'You have reached today’s limit of 10 recipes. Your allowance resets at midnight UTC.' });
  }

  const prompt = `Create one practical ${mealType.toLowerCase()} recipe using the pantry ingredients below.

PANTRY INGREDIENTS:
${ingredients}

NON-NEGOTIABLE RULES:
- 100% whole-food, plant-based and vegan.
- No added oils of any kind. Do not suggest oil in ingredients, instructions, toppings, or substitutions.
- Keep the recipe low in added fat. Use nuts, seeds, coconut, and avocado sparingly and only if the user listed them.
- Emphasize intact whole grains, legumes, vegetables, fruit, herbs, and spices.
- Prefer a lower glycemic load through fiber-rich ingredients and sensible portions.
- You may add ordinary oil-free pantry seasonings or water/vegetable broth when needed.
- Never claim to treat, cure, or prevent diabetes. Keep the nutrition context educational and appropriately cautious.
- Give realistic quantities, 4–8 concise steps, and a calorie estimate per serving.`;

  try {
    const geminiResponse = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
          responseSchema: recipeSchema,
        },
      }),
    });

    if (!geminiResponse.ok) {
      console.error('Gemini request failed with status', geminiResponse.status);
      return send(response, 502, { error: 'The recipe service is temporarily unavailable. Please try again.' });
    }

    const geminiData = await geminiResponse.json();
    const text = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
    const recipe = text ? JSON.parse(text) : null;
    if (!isValidRecipe(recipe)) return send(response, 502, { error: 'The recipe response was incomplete. Please try again.' });

    const { data: savedRecipe, error: saveError } = await admin
      .from('recipes')
      .insert({
        user_id: authData.user.id,
        title: recipe.title,
        meal_type: mealType,
        ingredients_input: ingredients,
        content: recipe,
      })
      .select('id, title, meal_type, content, created_at')
      .single();

    if (saveError) console.error('Recipe save failed:', saveError.code);
    return send(response, 200, {
      recipe,
      savedRecipe: saveError ? null : savedRecipe,
      remaining: quotaResult.remaining,
    });
  } catch (error) {
    console.error('Recipe generation failed:', error instanceof Error ? error.message : 'Unknown error');
    return send(response, 502, { error: 'The recipe could not be generated. Please try again.' });
  }
}
