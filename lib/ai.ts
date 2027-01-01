import { readStore } from "./store";
import type { AiSource, HumanizeTone, StudyMode } from "./types";

export const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
export const NVIDIA_MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
export const NVIDIA_VISION_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";

/** NVIDIA's OpenAI-compatible base URL (override with NVIDIA_BASE_URL for local mocks/tests). */
export function nvidiaBaseUrl(): string {
  return process.env.NVIDIA_BASE_URL?.trim().replace(/\/+$/, "") || NVIDIA_BASE_URL;
}

export type AiProvider = "nvidia" | "openai" | "gemini" | "custom" | "none";

export interface AiRuntime {
  configured: boolean;
  apiKey: string;
  baseUrl: string;
  model: string;
  visionModel?: string;
  provider: AiProvider;
  source: "stored" | "env" | "none";
  label: string;
}

/**
 * Resolve the AI provider.
 * Priority: in-app setup (stored server-side) → NVIDIA NIM env → generic env keys → none.
 * The primary path is NVIDIA NIM with Nemotron 3 Ultra 550B A55B (free developer API).
 */
export function getAiRuntime(): AiRuntime {
  try {
    const stored = readStore().settings?.ai;
    if (stored?.apiKey) {
      return {
        configured: true,
        apiKey: stored.apiKey,
        baseUrl: stored.baseUrl || nvidiaBaseUrl(),
        model: stored.model || NVIDIA_MODEL,
        visionModel: stored.visionModel || NVIDIA_VISION_MODEL,
        provider: "nvidia",
        source: "stored",
        label: "NVIDIA NIM",
      };
    }
  } catch {
    // A missing/corrupt store should never break environment-based setup.
  }

  const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
  const customKey = process.env.AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const explicitBase = process.env.AI_BASE_URL?.trim().replace(/\/+$/, "");
  const explicitModel = process.env.AI_MODEL?.trim();
  const explicitVision = process.env.AI_VISION_MODEL?.trim();
  const nvidiaBase = nvidiaBaseUrl();
  const nvidiaModel = process.env.NVIDIA_MODEL?.trim() || orDefault(explicitModel, NVIDIA_MODEL);
  const nvidiaVision = process.env.NVIDIA_VISION_MODEL?.trim() || explicitVision || NVIDIA_VISION_MODEL;

  if (nvidiaKey) {
    return {
      configured: true,
      apiKey: nvidiaKey,
      baseUrl: nvidiaBase,
      model: nvidiaModel,
      visionModel: nvidiaVision,
      provider: "nvidia",
      source: "env",
      label: "NVIDIA NIM",
    };
  }

  // A generic key pointed at NVIDIA's endpoint is still NVIDIA NIM.
  if (customKey && (explicitBase === NVIDIA_BASE_URL || /nemotron/i.test(explicitModel ?? ""))) {
    return {
      configured: true,
      apiKey: customKey,
      baseUrl: explicitBase || NVIDIA_BASE_URL,
      model: explicitModel || NVIDIA_MODEL,
      visionModel: nvidiaVision,
      provider: "nvidia",
      source: "env",
      label: "NVIDIA NIM",
    };
  }

  if (customKey) {
    return {
      configured: true,
      apiKey: customKey,
      baseUrl: explicitBase || "https://api.openai.com/v1",
      model: explicitModel || "gpt-4.1-mini",
      visionModel: explicitVision || explicitModel || "gpt-4.1-mini",
      provider: explicitBase ? "custom" : "openai",
      source: "env",
      label: explicitBase ? "Custom AI" : "OpenAI",
    };
  }

  if (openaiKey) {
    return {
      configured: true,
      apiKey: openaiKey,
      baseUrl: explicitBase || "https://api.openai.com/v1",
      model: explicitModel || "gpt-4.1-mini",
      visionModel: explicitVision || explicitModel || "gpt-4.1-mini",
      provider: "openai",
      source: "env",
      label: "OpenAI",
    };
  }

  if (geminiKey) {
    return {
      configured: true,
      apiKey: geminiKey,
      baseUrl: explicitBase || "https://generativelanguage.googleapis.com/v1beta/openai",
      model: explicitModel || "gemini-2.5-flash",
      visionModel: explicitVision || explicitModel || "gemini-2.5-flash",
      provider: "gemini",
      source: "env",
      label: "Google Gemini",
    };
  }

  return {
    configured: false,
    apiKey: "",
    baseUrl: "",
    model: "",
    provider: "none",
    source: "none",
    label: "Not connected",
  };
}

function orDefault(value: string | undefined, fallback: string): string {
  return value && value.trim() ? value.trim() : fallback;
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

const SYSTEM_PROMPT = `You are MindWick, a warm, sharp study coach for students in grades 6–12.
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

  const model = req.imageDataUrl ? runtime.visionModel || runtime.model : runtime.model;
  const res = await fetch(`${runtime.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${runtime.apiKey}`,
    },
    body: JSON.stringify({
      model,
      // NVIDIA docs: Ultra temperature must be > 0 (max 1); top_p 0.95 is the recommended default.
      temperature: req.mode === "steps" || req.mode === "explain" ? 0.4 : 0.6,
      top_p: 0.95,
      max_tokens: 2000,
      // Nemotron 3 Ultra / 3.5 Super VL are reasoning models with thinking ON by default.
      // Turn it off so the whole token budget goes to the visible answer (and never comes back empty).
      ...(runtime.provider === "nvidia" ? { chat_template_kwargs: { enable_thinking: false } } : {}),
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${body.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{
      message?: { content?: string | Array<{ text?: string }>; reasoning_content?: string };
      finish_reason?: string;
    }>;
  };
  const rawContent = data.choices?.[0]?.message?.content;
  const answer = Array.isArray(rawContent)
    ? rawContent.map((part) => part.text ?? "").join("")
    : (rawContent ?? "");
  if (!answer.trim()) {
    const hadReasoning = Boolean(data.choices?.[0]?.message?.reasoning_content);
    throw new Error(
      hadReasoning
        ? "The model spent its whole reply on reasoning and returned no answer"
        : "AI provider returned an empty response",
    );
  }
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

function demoAnimals(mode: StudyMode, q: string): string {
  if (mode === "quiz") {
    return `### Quick quiz — Animals

1. **Vocabulary:** What is the difference between a structural adaptation and a behavioral adaptation?
2. **Classify:** Is a frog a vertebrate or an invertebrate? Name one trait that proves it.
3. **Compare:** Name one similarity and one difference between complete and incomplete metamorphosis.
4. **Explain:** How does a thick layer of blubber help a seal survive in cold water?
5. **Stretch:** A bird species moves to a colder climate over many generations. Predict one adaptation that might become more common and explain why.

### Answer key
1. Structural adaptations are body parts (webbed feet, thick fur); behavioral adaptations are actions (migration, hibernation).
2. Vertebrate — it has a backbone and an internal skeleton.
3. Both are life cycles with distinct stages; complete metamorphosis has four stages (egg → larva → pupa → adult), incomplete has three (egg → nymph → adult).
4. Blubber insulates the seal and stores energy, keeping its body temperature stable in cold water.
5. Thicker feathers or more body fat could become more common because individuals with those traits survive and reproduce more often.`;
  }
  if (mode === "flashcards") {
    return `### Flashcards — Animals

| Front | Back |
| --- | --- |
| Vertebrate | Animal with a backbone and internal skeleton |
| Invertebrate | Animal without a backbone |
| Structural adaptation | Body part that helps survival (webbed feet, blubber) |
| Behavioral adaptation | Action that helps survival (migration, hibernation) |
| Complete metamorphosis | Egg → larva → pupa → adult (butterfly, frog) |
| Incomplete metamorphosis | Egg → nymph → adult (grasshopper) |
| Inherited trait | Passed from parents to offspring (eye color, instincts) |
| Learned trait | Acquired through experience (riding a bike, a trick) |

**Study tip:** Cover the right column and say each answer out loud — then try to give one example from your class slides.`;
  }
  const steps = `1. **Sort by backbone.** Vertebrates have an internal skeleton and backbone (mammals, birds, reptiles, amphibians, fish). Invertebrates do not (insects, arachnids, mollusks, worms).
2. **Look at adaptations.** Structural adaptations are body parts — webbed feet, blubber, camouflage. Behavioral adaptations are actions — migration, hibernation, building a nest.
3. **Trace a life cycle.** Complete metamorphosis has four stages (egg → larva → pupa → adult); incomplete metamorphosis has three (egg → nymph → adult).
4. **Separate inherited from learned.** Inherited traits come from parents; learned traits come from experience.`;
  if (mode === "steps") {
    return `### Animals, step by step

**Question:** ${q || "How do animals adapt and get classified?"}

${steps}

**Final answer:** Classify animals by backbone and traits, then connect each adaptation to how it helps the animal survive and reproduce.

**Common trap:** A behavior like migration is an adaptation too — not every adaptation is a body part.

**Quick check**
1. Is a spider a vertebrate or an invertebrate?
2. Which type of metamorphosis has a pupa stage?

**Try next**
- **Quiz me:** 5 mixed questions on animals.
- **Flashcards:** 8 key terms on classification and life cycles.`;
  }
  return `### Animals, explained simply

Animals are grouped by **what their bodies are like** and **how they survive**.

- **Vertebrates** have a backbone: mammals, birds, reptiles, amphibians, fish.
- **Invertebrates** do not: insects, arachnids, mollusks, worms.
- **Adaptations** help organisms survive. **Structural** adaptations are body parts (blubber, camouflage, webbed feet). **Behavioral** adaptations are actions (migration, hibernation, courtship).
- **Life cycles** can be complete metamorphosis (egg → larva → pupa → adult) or incomplete (egg → nymph → adult).
- **Inherited traits** come from parents; **learned traits** come from experience.

**Key idea:** Every adaptation is a trade-off that helps an animal survive and reproduce in its environment.

**Common mistake:** Calling migration a structural adaptation. It is a behavior.

**Quick check**
1. Is a frog a vertebrate or an invertebrate?
2. Give one structural adaptation and explain how it helps.

**Try next**
- **Quiz me:** 5 questions on animals.
- **Flashcards:** 8 quick terms on classification, adaptations and life cycles.`;
}

function demoGeneric(mode: StudyMode, subject: string, question: string, imageOnly: boolean): string {
  if (imageOnly) {
    return `### Photo received

I can see that you attached a photo, but **this workspace is still on the demo tutor**, so I can't read images yet. Type the question or a short description of the problem here — or open Settings → Connect AI with NVIDIA to turn on live photo solving.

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

*Demo tutor: Connect AI in Settings for live answers tailored to your exact question.*`;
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
  if (/(animal|vertebrate|invertebrate|adaptation|metamorphosis)/.test(lower)) {
    return demoAnimals(req.mode, q);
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

/* -------------------------------------------------------------------------- */
/*                         Humanizer — sound like you                         */
/* -------------------------------------------------------------------------- */

export interface HumanizeRequest {
  text: string;
  tone: HumanizeTone;
  grade?: string;
  /** Optional short description of the student's own writing voice (from their pasted samples). */
  voice?: string;
}

export interface HumanizeOutput {
  rewritten: string;
  source: AiSource;
  tells: string[];
  notes: string[];
  wordsBefore: number;
  wordsAfter: number;
}

const AI_TELLS: Array<{ label: string; pattern: RegExp }> = [
  { label: "delve into", pattern: /\bdelv(?:e|es|ed|ing)\s+(?:deep(?:er)?\s+)?into\b/i },
  { label: "tapestry", pattern: /\btapestry\b/i },
  { label: "testament to", pattern: /\btestament\s+to\b/i },
  { label: "furthermore", pattern: /\bfurthermore\b/i },
  { label: "moreover", pattern: /\bmoreover\b/i },
  { label: "additionally", pattern: /\badditionally\b/i },
  { label: "in conclusion", pattern: /\bin\s+conclusion\b/i },
  { label: "it is important to note", pattern: /\bit\s+is\s+important\s+to\s+note\b/i },
  { label: "it is worth noting", pattern: /\bit\s+is\s+worth\s+noting\b/i },
  { label: "plays a crucial role", pattern: /\bplays?\s+a\s+(?:crucial|vital|pivotal|key)\s+role\b/i },
  { label: "in today's world", pattern: /\bin\s+today(?:'|’)?s\s+(?:fast-paced\s+)?world\b/i },
  { label: "ever-evolving", pattern: /\bever[- ]evolving\b/i },
  { label: "unlock", pattern: /\bunlock(?:s|ed|ing)?\b/i },
  { label: "leverage", pattern: /\bleverag(?:e|es|ed|ing)\b/i },
  { label: "utilize", pattern: /\butiliz(?:e|es|ed|ing|ation)\b/i },
  { label: "seamless", pattern: /\bseamless(?:ly)?\b/i },
  { label: "robust", pattern: /\brobust\b/i },
  { label: "pivotal", pattern: /\bpivotal\b/i },
  { label: "comprehensive", pattern: /\bcomprehensive\b/i },
  { label: "multifaceted", pattern: /\bmultifaceted\b/i },
  { label: "landscape / realm", pattern: /\b(?:landscape|realm)\b/i },
  { label: "navigate", pattern: /\bnavigat(?:e|es|ed|ing)\b/i },
  { label: "foster", pattern: /\bfoster(?:s|ed|ing)?\b/i },
  { label: "showcase", pattern: /\bshowcas(?:e|es|ed|ing)\b/i },
  { label: "underscore", pattern: /\bunderscor(?:e|es|ed|ing)\b/i },
  { label: "elevate", pattern: /\belevat(?:e|es|ed|ing)\b/i },
  { label: "embark", pattern: /\bembark(?:s|ed|ing)?\b/i },
  { label: "myriad", pattern: /\bmyriad\b/i },
  { label: "notably", pattern: /\bnotably\b/i },
  { label: "ultimately", pattern: /\bultimately\b/i },
  { label: "in order to", pattern: /\bin\s+order\s+to\b/i },
  { label: "due to the fact that", pattern: /\bdue\s+to\s+the\s+fact\s+that\b/i },
];

/** AI-sounding phrases found in a draft (unique, in reading order of the list). */
export function findAiTells(text: string): string[] {
  return AI_TELLS.filter((tell) => tell.pattern.test(text)).map((tell) => tell.label);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function matchCase(source: string, replacement: string): string {
  if (!source) return replacement;
  if (source.length > 1 && source === source.toUpperCase() && /[A-Z]/.test(source)) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase() && /[A-Za-z]/.test(source[0])) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

/** Order matters: phrases first, then word swaps, then contractions. */
const DEMO_REPLACEMENTS: Array<{ pattern: RegExp; to: string }> = [
  { pattern: /\bin\s+today(?:'|’)?s\s+(?:fast-paced\s+)?world,?\s*/gi, to: "now, " },
  { pattern: /\bin\s+the\s+ever[- ]evolving\s+world\s+of\b/gi, to: "in" },
  { pattern: /\bever[- ]evolving\b/gi, to: "changing" },
  { pattern: /\bdelve\s+deeper\s+into\b/gi, to: "dig deeper into" },
  { pattern: /\bdelves\s+(?:deep(?:er)?\s+)?into\b/gi, to: "digs into" },
  { pattern: /\bdelving\s+(?:deep(?:er)?\s+)?into\b/gi, to: "digging into" },
  { pattern: /\bdelved\s+(?:deep(?:er)?\s+)?into\b/gi, to: "dug into" },
  { pattern: /\bdelve\s+(?:deep(?:er)?\s+)?into\b/gi, to: "dig into" },
  { pattern: /\bit\s+is\s+important\s+to\s+note\s+that\b/gi, to: "remember that" },
  { pattern: /\bit\s+is\s+worth\s+noting\s+that\b/gi, to: "note that" },
  { pattern: /\bit\s+is\s+important\s+to\s+note\b/gi, to: "remember" },
  { pattern: /\bit\s+is\s+worth\s+noting\b/gi, to: "note this" },
  { pattern: /\bit\s+is\s+evident\s+that\b/gi, to: "clearly" },
  { pattern: /\bplays\s+a\s+(?:crucial|vital|pivotal|key)\s+role\s+in\b/gi, to: "matters a lot for" },
  { pattern: /\bplay\s+a\s+(?:crucial|vital|pivotal|key)\s+role\s+in\b/gi, to: "matter a lot for" },
  { pattern: /\bin\s+conclusion\b/gi, to: "so" },
  { pattern: /\bfurthermore\b/gi, to: "also" },
  { pattern: /\bmoreover\b/gi, to: "on top of that" },
  { pattern: /\badditionally\b/gi, to: "plus" },
  { pattern: /\bultimately\b/gi, to: "in the end" },
  { pattern: /\bnotably,?\s*/gi, to: "" },
  { pattern: /\btestament\s+to\b/gi, to: "sign of" },
  { pattern: /\btapestry\b/gi, to: "mix" },
  { pattern: /\b(?:a\s+)?myriad\s+of\b/gi, to: "many" },
  { pattern: /\bmyriad\b/gi, to: "many" },
  { pattern: /\bindividuals\b/gi, to: "people" },
  { pattern: /\bnumerous\b/gi, to: "many" },
  { pattern: /\ba\s+large\s+number\s+of\b/gi, to: "many" },
  { pattern: /\bdue\s+to\s+the\s+fact\s+that\b/gi, to: "because" },
  { pattern: /\bin\s+spite\s+of\s+the\s+fact\s+that\b/gi, to: "although" },
  { pattern: /\bat\s+this\s+point\s+in\s+time\b/gi, to: "now" },
  { pattern: /\bin\s+order\s+to\b/gi, to: "to" },
  { pattern: /\bfor\s+the\s+purpose\s+of\b/gi, to: "to" },
  { pattern: /\bwith\s+regard\s+to\b/gi, to: "about" },
  { pattern: /\bin\s+the\s+near\s+future\b/gi, to: "soon" },
  { pattern: /\bhas\s+the\s+ability\s+to\b/gi, to: "can" },
  { pattern: /\bhave\s+the\s+ability\s+to\b/gi, to: "can" },
  { pattern: /\bleverages\b/gi, to: "uses" },
  { pattern: /\bleveraging\b/gi, to: "using" },
  { pattern: /\bleveraged\b/gi, to: "used" },
  { pattern: /\bleverage\b/gi, to: "use" },
  { pattern: /\butilization\b/gi, to: "use" },
  { pattern: /\butilizes\b/gi, to: "uses" },
  { pattern: /\butilizing\b/gi, to: "using" },
  { pattern: /\butilized\b/gi, to: "used" },
  { pattern: /\butilize\b/gi, to: "use" },
  { pattern: /\bfacilitates\b/gi, to: "helps" },
  { pattern: /\bfacilitating\b/gi, to: "helping" },
  { pattern: /\bfacilitated\b/gi, to: "helped" },
  { pattern: /\bfacilitate\b/gi, to: "help" },
  { pattern: /\bdemonstrates\b/gi, to: "shows" },
  { pattern: /\bdemonstrating\b/gi, to: "showing" },
  { pattern: /\bdemonstrated\b/gi, to: "showed" },
  { pattern: /\bdemonstrate\b/gi, to: "show" },
  { pattern: /\bnavigates\b/gi, to: "handles" },
  { pattern: /\bnavigating\b/gi, to: "handling" },
  { pattern: /\bnavigate\b/gi, to: "handle" },
  { pattern: /\bfosters\b/gi, to: "builds" },
  { pattern: /\bfostering\b/gi, to: "building" },
  { pattern: /\bfoster\b/gi, to: "build" },
  { pattern: /\bshowcases\b/gi, to: "shows" },
  { pattern: /\bshowcasing\b/gi, to: "showing" },
  { pattern: /\bshowcase\b/gi, to: "show" },
  { pattern: /\bunderscores\b/gi, to: "shows" },
  { pattern: /\bunderscoring\b/gi, to: "showing" },
  { pattern: /\bunderscore\b/gi, to: "show" },
  { pattern: /\belevates\b/gi, to: "raises" },
  { pattern: /\belevating\b/gi, to: "raising" },
  { pattern: /\belevate\b/gi, to: "raise" },
  { pattern: /\bembarks\s+on\b/gi, to: "starts" },
  { pattern: /\bembarking\s+on\b/gi, to: "starting" },
  { pattern: /\bembarked\s+on\b/gi, to: "started" },
  { pattern: /\bembark\s+on\b/gi, to: "start" },
  { pattern: /\bunlocks\b/gi, to: "opens up" },
  { pattern: /\bunlocking\b/gi, to: "opening up" },
  { pattern: /\bunlocked\b/gi, to: "opened up" },
  { pattern: /\bunlock\b/gi, to: "open up" },
  { pattern: /\bin\s+the\s+realm\s+of\b/gi, to: "in" },
  { pattern: /\brealm\b/gi, to: "area" },
  { pattern: /\blandscape\b/gi, to: "scene" },
  { pattern: /\bcomprehensive\b/gi, to: "full" },
  { pattern: /\bmultifaceted\b/gi, to: "complex" },
  { pattern: /\brobust\b/gi, to: "strong" },
  { pattern: /\bseamless(?:ly)?\b/gi, to: "smooth" },
  { pattern: /\bpivotal\b/gi, to: "key" },
  { pattern: /\bcrucial\b/gi, to: "key" },
  { pattern: /\bintricate\b/gi, to: "detailed" },
  { pattern: /\bmeticulous(?:ly)?\b/gi, to: "careful" },
];

const DEMO_CONTRACTIONS: Array<{ pattern: RegExp; to: string }> = [
  { pattern: /\bdo not\b/gi, to: "don't" },
  { pattern: /\bdoes not\b/gi, to: "doesn't" },
  { pattern: /\bdid not\b/gi, to: "didn't" },
  { pattern: /\bis not\b/gi, to: "isn't" },
  { pattern: /\bare not\b/gi, to: "aren't" },
  { pattern: /\bwas not\b/gi, to: "wasn't" },
  { pattern: /\bwere not\b/gi, to: "weren't" },
  { pattern: /\bcan not\b/gi, to: "can't" },
  { pattern: /\bcannot\b/gi, to: "can't" },
  { pattern: /\bwill not\b/gi, to: "won't" },
  { pattern: /\bwould not\b/gi, to: "wouldn't" },
  { pattern: /\bshould not\b/gi, to: "shouldn't" },
  { pattern: /\bcould not\b/gi, to: "couldn't" },
  { pattern: /\bhave not\b/gi, to: "haven't" },
  { pattern: /\bhas not\b/gi, to: "hasn't" },
  { pattern: /\bhad not\b/gi, to: "hadn't" },
  { pattern: /\bit is\b/gi, to: "it's" },
  { pattern: /\bthat is\b/gi, to: "that's" },
  { pattern: /\bthere is\b/gi, to: "there's" },
  { pattern: /\bwhat is\b/gi, to: "what's" },
  { pattern: /\bwho is\b/gi, to: "who's" },
  { pattern: /\bI am\b/g, to: "I'm" },
  { pattern: /\byou are\b/gi, to: "you're" },
  { pattern: /\bwe are\b/gi, to: "we're" },
  { pattern: /\bthey are\b/gi, to: "they're" },
  { pattern: /\bI will\b/g, to: "I'll" },
  { pattern: /\byou will\b/gi, to: "you'll" },
  { pattern: /\bwe will\b/gi, to: "we'll" },
  { pattern: /\bthey will\b/gi, to: "they'll" },
  { pattern: /\bI have\b/g, to: "I've" },
  { pattern: /\bwe have\b/gi, to: "we've" },
  { pattern: /\byou have\b/gi, to: "you've" },
  { pattern: /\bthey have\b/gi, to: "they've" },
  { pattern: /\bI would\b/g, to: "I'd" },
  { pattern: /\bwe would\b/gi, to: "we'd" },
  { pattern: /\bthey would\b/gi, to: "they'd" },
];

/** Deterministic, rule-based humanizer used when no live AI key is connected. */
export function humanizeDemo(text: string, tone: HumanizeTone): { rewritten: string; notes: string[] } {
  let out = text.replace(/\r\n/g, "\n").trim();
  const log = new Map<string, string>();

  for (const rule of DEMO_REPLACEMENTS) {
    out = out.replace(rule.pattern, (match) => {
      const replacement = rule.to ? matchCase(match, rule.to) : "";
      const from = match.trim().replace(/\s+/g, " ").toLowerCase();
      const to = rule.to.trim().replace(/\s+/g, " ").toLowerCase();
      if (from && to && from !== to && log.size < 8) log.set(from, to);
      return replacement;
    });
  }

  for (const rule of DEMO_CONTRACTIONS) {
    out = out.replace(rule.pattern, (match) => matchCase(match, rule.to));
  }

  if (tone === "concise") {
    out = out.replace(/\b(very|really|basically|actually|quite|simply)\s+/gi, "");
    out = out.replace(/\bjust\s+/gi, "");
  }

  // Clean up spacing/punctuation and make sure every sentence starts with a capital.
  out = out
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.!?;:])/g, "$1")
    .replace(/([,;:])(?=[^\s\d])/g, "$1 ")
    .replace(/\(\s*\)/g, "")
    .replace(/\bi\b/g, "I")
    .replace(/(^|[.!?]\s+)([a-z])/g, (_m, prefix: string, letter: string) => prefix + letter.toUpperCase())
    .trim();

  const notes: string[] = [];
  for (const [from, to] of log) {
    if (notes.length >= 5) break;
    notes.push(`Swapped “${from}” → “${to}”`);
  }
  if (tone === "concise") notes.push("Trimmed filler words for a tighter read");
  if (notes.length === 0) notes.push("Tightened spacing and punctuation — no obvious robot phrases found");
  else notes.push("Used natural contractions where they fit");
  return { rewritten: out, notes };
}

const HUMANIZE_SYSTEM = `You are MindWick's writing coach. Rewrite the student's own draft so it reads like a real person wrote it — clear, specific and natural.

Rules:
- Keep the student's meaning, facts, names, numbers, quotes, citations and opinion. Do not add new claims, examples or details.
- Vary sentence length and openings. Prefer plain words, active voice and contractions where they sound natural.
- Remove stiff "AI-ish" filler and stock phrases (delve, tapestry, testament, moreover, furthermore, it is important to note, in today's world, unlock, leverage, seamless, robust, pivotal, comprehensive, navigate the landscape, multifaceted, underscore, showcase, foster).
- Tone "natural": clear, balanced student voice. Tone "casual": relaxed and conversational, still school-appropriate. Tone "concise": tighter — cut filler and aim for roughly 15% fewer words without losing meaning.
- Never write in a way meant to deceive a teacher, fake someone else's work or evade AI detectors. You are only making the writer's own ideas clearer.
- Output ONLY the rewritten text: no preamble, no headings, no quotation marks, no explanation.`;

async function humanizeLiveAi(runtime: AiRuntime, req: HumanizeRequest): Promise<string> {
  const res = await fetch(`${runtime.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${runtime.apiKey}`,
    },
    body: JSON.stringify({
      model: runtime.model,
      temperature: req.tone === "casual" ? 0.75 : 0.6,
      top_p: 0.95,
      max_tokens: 2000,
      ...(runtime.provider === "nvidia" ? { chat_template_kwargs: { enable_thinking: false } } : {}),
      messages: [
        {
          role: "system",
          content: req.voice?.trim()
            ? `${HUMANIZE_SYSTEM}\n\nThe student's own writing voice notes (match these habits where natural; never invent facts): ${req.voice.trim().slice(0, 600)}`
            : HUMANIZE_SYSTEM,
        },
        {
          role: "user",
          content: `Tone: ${req.tone}. Student grade: ${req.grade ?? "Grade 9"}.\n\nDraft:\n"""${req.text.trim()}"""`,
        },
      ],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${body.slice(0, 240)}`);
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  let output = (data.choices?.[0]?.message?.content ?? "").trim();
  // Some models still wrap the whole answer in quotes.
  if (
    output.length > 1 &&
    ((output.startsWith('"') && output.endsWith('"')) || (output.startsWith("“") && output.endsWith("”")))
  ) {
    output = output.slice(1, -1).trim();
  }
  if (!output) throw new Error("AI provider returned an empty response");
  return output;
}

export async function humanizeText(req: HumanizeRequest): Promise<HumanizeOutput> {
  const tells = findAiTells(req.text);
  const wordsBefore = countWords(req.text);
  const runtime = getAiRuntime();
  let rewritten: string;
  let source: AiSource;
  let notes: string[];

  if (runtime.configured) {
    rewritten = await humanizeLiveAi(runtime, req);
    source = "live";
    const toneNote =
      req.tone === "casual"
        ? "Rewritten in a relaxed, conversational voice"
        : req.tone === "concise"
          ? "Tightened and shortened without changing your point"
          : "Rewritten in a clear, natural voice";
    notes = [toneNote, ...tells.slice(0, 5).map((tell) => `Smoothed “${tell}”`)];
    if (tells.length === 0) notes.push("Kept your meaning and varied the sentence rhythm");
  } else {
    const demo = humanizeDemo(req.text, req.tone);
    rewritten = demo.rewritten;
    source = "demo";
    notes = demo.notes;
  }

  return {
    rewritten,
    source,
    tells,
    notes,
    wordsBefore,
    wordsAfter: countWords(rewritten),
  };
}
