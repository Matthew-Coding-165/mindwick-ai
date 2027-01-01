import type { AiSource, StudyMode } from "./types";

export interface AiRuntime {
  configured: boolean;
  apiKey: string;
  baseUrl: string;
  model: string;
  provider: "openai" | "gemini" | "custom" | "none";
}

export function getAiRuntime(): AiRuntime {
  const customKey = process.env.AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const explicitBase = process.env.AI_BASE_URL?.trim().replace(/\/+$/, "");
  const explicitModel = process.env.AI_MODEL?.trim();

  if (customKey || openaiKey) {
    return {
      configured: true,
      apiKey: (customKey || openaiKey)!,
      baseUrl: explicitBase || "https://api.openai.com/v1",
      model: explicitModel || "gpt-4.1-mini",
      provider: explicitBase ? "custom" : "openai",
    };
  }
  if (geminiKey) {
    return {
      configured: true,
      apiKey: geminiKey,
      baseUrl: explicitBase || "https://generativelanguage.googleapis.com/v1beta/openai",
      model: explicitModel || "gemini-2.5-flash",
      provider: "gemini",
    };
  }
  return { configured: false, apiKey: "", baseUrl: "", model: "", provider: "none" };
}

export interface TutorRequest {
  mode: StudyMode;
  subject: string;
  question: string;
  grade: string;
  imageDataUrl?: string;
}

const MODE_INSTRUCTIONS: Record<StudyMode, string> = {
  explain:
    "Explain the idea in plain language. Use a short analogy or concrete example, show the key idea, point out one common mistake, and end with 'Quick check' (2 questions) and 'Try next' (2 options).",
  steps:
    "Walk through the solution or task one numbered step at a time, showing the reasoning at each step. Put the final answer in a clearly labeled line. Add 'Common trap' and 'Quick check' (2 questions) and 'Try next' (2 options).",
  quiz:
    "Create a 5-question quiz from easy to hard on the topic. Do NOT show answers until an 'Answer key' section at the very end. Mix question types and make the last question a stretch question.",
  flashcards:
    "Create 8 flashcards as a Markdown table with columns Front | Back. Keep each card short and test one idea. Add a one-line study tip at the end.",
};

const SYSTEM_PROMPT = `You are Cue, a warm, sharp study coach for students in grades 6–12.
You help students understand and practice material — you never impersonate them, sit a live exam for them, or do graded work for them to copy.
Adapt the reading level to the student's grade, keep a teen-respectful tone (never childish), and use clean Markdown only (headings, bold, numbered lists, tables where useful).
If an image is attached, read it carefully. If the problem is blurry, cut off, or ambiguous, say exactly what is unclear instead of guessing.
When solving, show enough reasoning that the student could repeat the method on a new problem. Keep most responses under 450 words unless the format requires more. End with the 'Try next' options requested for the mode.`;

function userTextPrompt(req: TutorRequest): string {
  return [
    `Student grade: ${req.grade}.`,
    `Subject: ${req.subject}.`,
    `Mode: ${req.mode}.`,
    `Format instructions: ${MODE_INSTRUCTIONS[req.mode]}`,
    req.question.trim() ? `Student's question or material:\n${req.question.trim()}` : "The student attached a photo of a question. Read it and respond.",
    req.imageDataUrl ? "An image is attached. Use it as the primary source if the text does not restate the question." : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function askLiveAi(req: TutorRequest): Promise<{ answer: string; source: AiSource }> {
  const runtime = getAiRuntime();
  if (!runtime.configured) throw new Error("AI provider is not configured");

  const userContent = req.imageDataUrl
    ? [
        { type: "text", text: userTextPrompt(req) },
        { type: "image_url", image_url: { url: req.imageDataUrl } },
      ]
    : userTextPrompt(req);

  const res = await fetch(`${runtime.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${runtime.apiKey}`,
    },
    body: JSON.stringify({
      model: runtime.model,
      temperature: req.mode === "steps" || req.mode === "explain" ? 0.25 : 0.5,
      max_tokens: 1300,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${body.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };
  const rawContent = data.choices?.[0]?.message?.content;
  const answer = Array.isArray(rawContent)
    ? rawContent.map((part) => part.text ?? "").join("")
    : (rawContent ?? "");
  if (!answer.trim()) throw new Error("AI provider returned an empty response");
  return { answer: answer.trim(), source: "live" };
}

/* -------------------------------------------------------------------------- */
/*                            Built-in demo tutor                             */
/* -------------------------------------------------------------------------- */

function topicOf(question: string, subject: string): string {
  const q = question.toLowerCase();
  if (/(2x\s*\+\s*5\s*=\s*17|linear|solve for x|equation)/.test(q)) return "Solving a linear equation";
  if (q.includes("photosynthesis")) return "Photosynthesis";
  if (q.includes("water cycle")) return "The water cycle";
  if (/(quadratic|x\^2|parabola)/.test(q)) return "Quadratic functions";
  if (/(mitosis|cell division|meiosis)/.test(q)) return "Cell division";
  if (/(thesis|essay|dbq)/.test(q)) return "Writing a strong thesis";
  return `${subject === "Other" ? "Study skills" : subject} study`;
}

function demoLinearEquation(q: string): string | null {
  const match = q.match(/(-?\d*\.?\d*)\s*x\s*([+-])\s*(\d+\.?\d*)\s*=\s*(-?\d+\.?\d*)/i);
  if (!match) return null;
  const rawA = match[1] === "" || match[1] === "+" ? "1" : match[1] === "-" ? "-1" : match[1];
  const a = Number(rawA);
  const sign = match[2] === "+" ? 1 : -1;
  const b = Number(match[3]);
  const c = Number(match[4]);
  if (![a, b, c].every(Number.isFinite) || a === 0) return null;
  const x = (c - sign * b) / a;
  const formatted = Number.isInteger(x) ? String(x) : x.toFixed(3).replace(/0+$/, "");
  return `### Let's solve ${a === 1 ? "" : a === -1 ? "-" : a}x ${sign === 1 ? "+" : "−"} ${b} = ${c}

**Goal:** get **x** by itself.

1. **Undo the ${sign === 1 ? "addition" : "subtraction"} first.** ${sign === 1 ? `Subtract ${b}` : `Add ${b}`} from both sides:
   - ${a === 1 ? "" : a === -1 ? "-" : a}x = ${c} ${sign === 1 ? "−" : "+"} ${b}
   - ${a === 1 ? "" : a === -1 ? "-" : a}x = ${c - sign * b}
2. **Undo the multiplication.** Divide both sides by ${a}:
   - x = ${c - sign * b} ÷ ${a}
3. **Check it.** Plug x = ${formatted} back into the original equation: it makes both sides equal.

**Final answer:** **x = ${formatted}**

**Common trap:** add or subtract the constant from *both* sides, and keep the sign in front of the constant — don't drop a negative.

**Quick check**
1. What would you do first to solve 3x − 4 = 11?
2. Solve 5x + 2 = 22 on your own.

**Try next**
- **Quiz me:** 5 linear equations, easy → hard.
- **Explain simpler:** why we do the same thing to both sides.`;
}

function demoPhotosynthesis(mode: StudyMode, q: string): string {
  if (mode === "quiz") {
    return `### Quick quiz — Photosynthesis

1. **Recall:** Name the three inputs plants need for photosynthesis.
2. **Identify:** In which organelle does photosynthesis happen?
3. **Explain:** Why is oxygen described as a *byproduct* rather than a main product?
4. **Compare:** How are the light-dependent and light-independent reactions connected?
5. **Stretch:** A plant gets less sunlight for a week. Predict what happens to its glucose production and explain why.

### Answer key
1. Carbon dioxide, water, and light energy.
2. The chloroplast.
3. Oxygen is released when water molecules are split to provide electrons and hydrogen — the plant's goal is sugar, not oxygen.
4. The light-dependent reactions supply ATP and NADPH; the Calvin cycle uses them to build glucose from CO₂.
5. Glucose production drops because less light energy is captured, so less ATP/NADPH is available for the Calvin cycle.`;
  }
  if (mode === "flashcards") {
    return `### Flashcards — Photosynthesis

| Front | Back |
| --- | --- |
| Overall equation | 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂ |
| Organelle | Chloroplast |
| Green pigment | Chlorophyll |
| Main inputs | Carbon dioxide, water, light |
| Main outputs | Glucose and oxygen |
| Where light reactions occur | Thylakoid membranes |
| Where the Calvin cycle occurs | Stroma |
| Why oxygen is released | Water is split to supply electrons and hydrogen |

**Study tip:** Cover the right column and say each answer out loud before checking.`;
  }
  if (mode === "steps") {
    return `### Photosynthesis, step by step

**Question:** ${q || "How does photosynthesis work?"}

1. **Capture light.** Chlorophyll in the chloroplast's thylakoid membranes absorbs light energy.
2. **Split water.** Light energy is used to split water (H₂O) into hydrogen, electrons, and oxygen. The oxygen leaves as a gas.
3. **Make energy carriers.** The light reactions produce ATP and NADPH — temporary energy carriers.
4. **Fix carbon.** In the Calvin cycle (in the stroma), the plant uses ATP and NADPH to turn CO₂ into a sugar called G3P, which becomes glucose.
5. **Balance it.** Overall: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂.

**Common trap:** Oxygen comes from splitting *water*, not from carbon dioxide.

**Quick check**
1. Where does the Calvin cycle happen?
2. What are ATP and NADPH used for?

**Try next**
- **Quiz me:** 5 questions on photosynthesis.
- **Flashcards:** 8 quick terms to memorize.`;
  }
  return `### Photosynthesis, explained simply

Think of a leaf as a **solar-powered kitchen**. It takes in sunlight, water, and carbon dioxide and cooks up sugar for the plant. Oxygen is the leftover that leaves through the leaf's tiny pores.

**The recipe:** 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂

- **Inputs:** carbon dioxide (from air), water (from roots), light (from the sun).
- **Factory:** the chloroplast, using the green pigment chlorophyll.
- **Outputs:** glucose (food for the plant) and oxygen (released into the air).

**Key idea:** Photosynthesis turns *light energy* into *chemical energy* stored in sugar.

**Common mistake:** thinking oxygen comes from CO₂. It actually comes from splitting water.

**Quick check**
1. What are the three inputs of photosynthesis?
2. What happens to the oxygen that is produced?

**Try next**
- **Quiz me:** 5 questions on photosynthesis.
- **Step-by-step:** walk through the two stages.`;
}

function demoWaterCycle(mode: StudyMode, q: string): string {
  if (mode === "quiz") {
    return `### Quick quiz — The water cycle

1. **Recall:** What process moves water from the ground into the atmosphere as vapor?
2. **Identify:** What cools water vapor enough to form clouds?
3. **Sequence:** Put these in order: precipitation → evaporation → condensation → collection.
4. **Explain:** How do plants contribute to the water cycle?
5. **Stretch:** Why can a drought persist even after one heavy rainstorm?

### Answer key
1. Evaporation (and transpiration from plants).
2. Condensation — as moist air rises and cools, vapor turns into tiny droplets.
3. Evaporation → condensation → precipitation → collection.
4. Transpiration: plants release water vapor through stomata.
5. One storm may not refill soil moisture, groundwater, or reservoirs; sustained evaporation and runoff deficits matter more than a single rainfall event.`;
  }
  if (mode === "flashcards") {
    return `### Flashcards — The water cycle

| Front | Back |
| --- | --- |
| Evaporation | Liquid water → water vapor from oceans, lakes, and soil |
| Transpiration | Water vapor released by plants through stomata |
| Condensation | Water vapor cools and becomes tiny liquid droplets in clouds |
| Precipitation | Water falls as rain, snow, sleet, or hail |
| Collection | Water gathers in oceans, lakes, rivers, and groundwater |
| Runoff | Water flows over land back to bodies of water |
| Infiltration | Water soaks into the ground |
| Energy source | The sun drives evaporation and the whole cycle |

**Study tip:** Draw the cycle as a loop with four labels, then add one real-world example at each arrow.`;
  }
  const steps = `1. **Evaporation:** the sun heats liquid water in oceans, lakes, and soil, turning some into water vapor.
2. **Transpiration:** plants release water vapor through tiny leaf openings called stomata.
3. **Condensation:** moist air rises, cools, and water vapor turns into tiny droplets that form clouds.
4. **Precipitation:** droplets grow heavy and fall as rain, snow, sleet, or hail.
5. **Collection and runoff:** water gathers in rivers, lakes, oceans, and groundwater — then the cycle begins again.`;
  if (mode === "steps") {
    return `### The water cycle, step by step

**Question:** ${q || "How does the water cycle work?"}

${steps}

**Final answer:** Water continuously cycles through **evaporation/transpiration → condensation → precipitation → collection/runoff**, powered by the sun and gravity.

**Common trap:** Condensation is not "water boiling"; it is water vapor *cooling* and turning into liquid droplets.

**Quick check**
1. Which two processes put water vapor into the air?
2. What role does gravity play after precipitation?

**Try next**
- **Quiz me:** 5 questions on the water cycle.
- **Flashcards:** 8 key terms.`;
  }
  return `### The water cycle, simply

Earth's water is always on the move. The **sun** powers a giant loop that moves water between the ground, the air, and back again.

${steps}

**Key idea:** The water cycle is a closed loop — the same water keeps changing form and location.

**Common mistake:** Thinking clouds are made of water vapor. Clouds are made of tiny **liquid droplets** (or ice crystals) that have condensed.

**Quick check**
1. What powers evaporation?
2. Name one way water returns to the ocean.

**Try next**
- **Quiz me:** 5 questions on the water cycle.
- **Flashcards:** 8 quick terms.`;
}

function demoGeneric(mode: StudyMode, subject: string, question: string, imageOnly: boolean): string {
  if (imageOnly) {
    return `### Photo received

I can see that you attached a photo, but **this workspace is running in demo mode**, so I can't read images yet. Type the question or a short description of the problem here — or add \`AI_API_KEY\` (or \`GEMINI_API_KEY\`) to enable live photo solving.

**In the meantime, a useful first step:** copy the exact question and any given values, then ask again.`;
  }

  const topic = topicOf(question, subject);
  if (mode === "quiz") {
    return `### Quick quiz — ${topic}

*Demo quiz based on your prompt. Add an AI key for a custom quiz on your exact material.*

1. **Recall:** Write the most important definition or formula for this topic from memory.
2. **Explain:** Describe in two sentences how it works, without using notes.
3. **Apply:** Create your own example and solve it.
4. **Compare:** Name one common mistake and explain why it's wrong.
5. **Stretch:** Where else in ${subject.toLowerCase()} could this idea show up?

### Answer key
Compare your answers with your class notes or textbook. If you can explain question 2 out loud without notes, you're ready to move on.`;
  }
  if (mode === "flashcards") {
    return `### Flashcards — ${topic}

*Demo starter cards. Add an AI key to generate cards from your exact notes.*

| Front | Back |
| --- | --- |
| Core idea | ${topic} — explain it in one sentence without notes |
| First step | Read the question twice and name what it is asking |
| Key terms | List 3 terms you must be able to define |
| Formula / rule | Write the rule or relationship from memory |
| Common mistake | The trap you fell for last time |
| Example | One worked example from class |
| Check | How you know your answer is reasonable |
| Next move | The first 2-minute step to study this again |

**Study tip:** Say each answer aloud before flipping; recognition feels like memory, but recall is what tests measure.`;
  }
  const opener =
    mode === "steps"
      ? `### Let's break this down, step by step\n\n**Your prompt:** ${question || "Study help"}\n\n1. **Name the goal.** What exactly is the question asking you to find, explain, or prove?\n2. **List what you know.** Write down the given information, definitions, or formulas that might apply.\n3. **Pick a strategy.** Choose the method that connects what you know to the goal, and say why.\n4. **Do one small step.** Work the first piece carefully — show units, signs, or evidence.\n5. **Check and explain.** Does the result answer the question? Explain it in one sentence without looking.`
      : `### Let's make sense of this\n\n**Your prompt:** ${question || "Study help"}\n\nThink of this topic as a **system with inputs, a process, and an output**. Once you can say what goes in and what comes out, the details have a place to live.`;
  return `${opener}

**Key idea:** Start by naming what you already know, then connect it to what the question is asking. Don't try to hold the whole problem in your head at once.

**Common trap:** Rereading notes feels productive, but it is weaker than trying to recall the idea from memory. Close the notes and explain it out loud.

**Quick check**
1. What is the main idea in your own words?
2. What is one step you can try in the next two minutes?

**Try next**
- **Quiz me:** 5 questions on this topic.
- **Explain simpler:** break the idea into smaller pieces.

*Demo mode: Add \`AI_API_KEY\` (or \`GEMINI_API_KEY\`) for live answers tailored to your exact question.*`;
}

export function demoTutorAnswer(req: TutorRequest): string {
  const q = req.question.trim();
  const lower = q.toLowerCase();
  const imageOnly = Boolean(req.imageDataUrl) && !q;

  if (imageOnly) return demoGeneric(req.mode, req.subject, q, true);

  const linear = demoLinearEquation(q);
  if (linear && (req.mode === "steps" || req.mode === "explain")) {
    return req.mode === "steps"
      ? linear
      : `### Solving linear equations, simply\n\nA linear equation is a **balance scale**. Whatever you do to one side, you must do to the other. Your goal is to get the variable alone.\n\n${linear.replace("### Let's solve", "### Example:")}`;
  }
  if (linear && req.mode === "quiz") {
    return `### Quick quiz — Linear equations

1. **One step:** Solve x + 7 = 12.
2. **Two steps:** Solve 2x + 5 = 17.
3. **Careful with signs:** Solve 3x − 4 = 11.
4. **Divide:** Solve 5x + 2 = 22.
5. **Stretch:** Solve 4(x − 2) + 3 = 19.

### Answer key
1. x = 5
2. x = 6
3. x = 5
4. x = 4
5. x = 6`;
  }
  if (lower.includes("photosynthesis") && req.mode !== "flashcards" && req.mode !== "quiz") {
    return demoPhotosynthesis(req.mode, q);
  }
  if (lower.includes("photosynthesis") && req.mode === "quiz") return demoPhotosynthesis("quiz", q);
  if (lower.includes("photosynthesis") && req.mode === "flashcards") return demoPhotosynthesis("flashcards", q);
  if (lower.includes("water cycle")) {
    if (req.mode === "quiz") return demoWaterCycle("quiz", q);
    if (req.mode === "flashcards") return demoWaterCycle("flashcards", q);
    return demoWaterCycle(req.mode, q);
  }
  if (lower.includes("photosynthesis")) return demoPhotosynthesis(req.mode, q);
  return demoGeneric(req.mode, req.subject, q, false);
}

export async function askTutor(req: TutorRequest): Promise<{ answer: string; source: AiSource }> {
  const runtime = getAiRuntime();
  if (!runtime.configured) {
    return { answer: demoTutorAnswer(req), source: "demo" };
  }
  return askLiveAi(req);
}
