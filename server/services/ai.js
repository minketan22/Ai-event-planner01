import { GoogleGenAI } from '@google/genai';

const defaultModel = 'gemini-3.8-flash';
const planShape = '{"title":string,"description":string,"agenda":[{"time":string,"activity":string}],"checklist":[{"task":string}],"budgetSplit":[{"category":string,"amount":number}]}';

const systemPrompt = `You are an event planning assistant. Return ONLY valid JSON, with no markdown, commentary, or code fences.
The JSON must exactly follow this shape: ${planShape}
All budgetSplit amounts must be numbers in INR and must sum exactly to the given budget.`;

function stripCodeFences(value) {
  return value.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function parseJSON(text) {
  try {
    return JSON.parse(stripCodeFences(text));
  } catch {
    return null;
  }
}

function validatePlan(plan) {
  if (!plan || typeof plan.title !== 'string' || typeof plan.description !== 'string' || !Array.isArray(plan.agenda) || !Array.isArray(plan.checklist) || !Array.isArray(plan.budgetSplit)) {
    throw new Error('AI returned an invalid event plan shape');
  }
  if (plan.agenda.some((item) => typeof item?.time !== 'string' || typeof item?.activity !== 'string')) throw new Error('AI returned an invalid agenda');
  if (plan.checklist.some((item) => typeof item?.task !== 'string')) throw new Error('AI returned an invalid checklist');
  if (!plan.budgetSplit.length || plan.budgetSplit.some((item) => typeof item?.category !== 'string' || typeof item?.amount !== 'number' || !Number.isFinite(item.amount) || item.amount < 0)) throw new Error('AI returned an invalid budget split');
  return plan;
}

function normaliseBudget(plan, budget) {
  const target = Number(budget);
  const total = plan.budgetSplit.reduce((sum, item) => sum + item.amount, 0);
  if (Math.abs(total - target) > 0.01) {
    const scale = target / total;
    plan.budgetSplit = plan.budgetSplit.map((item) => ({ ...item, amount: Number((item.amount * scale).toFixed(2)) }));
    const roundedTotal = plan.budgetSplit.reduce((sum, item) => sum + item.amount, 0);
    plan.budgetSplit[plan.budgetSplit.length - 1].amount = Number((plan.budgetSplit.at(-1).amount + target - roundedTotal).toFixed(2));
  }
  return plan;
}

function mergeStarterChecklist(plan, template) {
  if (!template) return plan;
  const seen = new Set(plan.checklist.map((item) => item.task.trim().toLowerCase()));
  const starterItems = template.starterChecklist
    .filter((task) => !seen.has(task.trim().toLowerCase()))
    .map((task) => ({ task }));
  plan.checklist = [...plan.checklist, ...starterItems];
  return plan;
}

function promptFor(input) {
  const templateContext = input.template ? `\n\nUse this occasion template as guidance, while adapting it to the user's inputs:\nAI guidance: ${input.template.aiHints}\nStarting budget categories (adjustable): ${JSON.stringify(input.template.budgetCategories)}\nInclude occasion-specific agenda segments and use the starting budget categories where sensible.` : '';
  const { template: _template, ...eventInput } = input;
  return `Create a plan for this event input: ${JSON.stringify(eventInput)}${templateContext}`;
}

function isTransientGeminiError(error) {
  return [429, 500, 502, 503, 504].includes(Number(error.status || error.statusCode || error.code));
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function requestWithRetry(request, system, user) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await request(system, user);
    } catch (error) {
      if (!isTransientGeminiError(error) || attempt === 2) {
        if (isTransientGeminiError(error)) throw new Error('Gemini is temporarily busy. Please try again in a moment.');
        throw error;
      }
      await wait(1000 * (2 ** attempt));
    }
  }
}

async function generateWithGemini(system, user) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await client.models.generateContent({
    model: process.env.AI_MODEL || defaultModel,
    contents: `${system}\n\n${user}`,
    config: { responseMimeType: 'application/json' }
  });
  if (typeof response.text !== 'string' || !response.text.trim()) throw new Error('Gemini returned an empty response');
  return response.text;
}

export async function generateJSON({ system, user }) {
  const raw = await requestWithRetry(generateWithGemini, system, user);
  const result = parseJSON(raw);
  if (result === null) throw new Error('Gemini returned invalid JSON');
  return result;
}

export async function generatePlan(input) {
  const plan = await generateJSON({ system: systemPrompt, user: promptFor(input) });
  return normaliseBudget(mergeStarterChecklist(validatePlan(plan), input.template), input.budget);
}
