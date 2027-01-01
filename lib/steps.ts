import type { Step } from "./types";

function makeSteps(texts: string[]): Step[] {
  return texts.map((text, i) => ({ id: `s${i + 1}`, text, done: false }));
}

/** Turn a task title into 3–5 concrete, age-appropriate micro-steps. */
export function buildSteps(title: string, subject: string, needsHandIn = true): Step[] {
  const t = title.toLowerCase();
  const s = subject.toLowerCase();
  let texts: string[];

  if (/(read|reading|chapter|act \d|article)/.test(t)) {
    texts = [
      "Open to the first page and set a 10-minute timer",
      "Read in two short chunks; mark one line that stands out",
      "Write two bullet points in your own words",
      "Close the book and say the main idea out loud",
    ];
  } else if (/(lab|report|experiment)/.test(t)) {
    texts = [
      "Open the lab template and read the prompt once",
      "Write your hypothesis in one sentence",
      "Fill in variables, materials, and the first data row",
      "Draft the conclusion using the sentence starter",
      "Check the rubric, then submit",
    ];
  } else if (/(essay|thesis|write|draft|paragraph|dbq)/.test(t)) {
    texts = [
      "Open the assignment and write one messy thesis sentence",
      "Find two pieces of evidence that support it",
      "Turn the thesis + evidence into a 3-line outline",
      "Write the first body paragraph without editing",
      "Read it aloud once, fix one thing, then submit",
    ];
  } else if (/(quiz|test|exam|study)/.test(t)) {
    texts = [
      "List the 3 topics most likely to be on the quiz",
      "Do 5 practice questions without notes",
      "Check the answers and mark one weak spot",
      "Explain that weak spot out loud",
      "Pack your notes and get your materials ready",
    ];
  } else if (/(worksheet|problem|math|algebra|geometry|equation)/.test(t) || s.includes("math")) {
    texts = [
      "Open to the first problem and read the example",
      "Do the first two problems slowly",
      "Star anything that feels stuck",
      "Finish one more, then check your work",
    ];
  } else if (/(vocab|language|spanish|french|flashcard|memor)/.test(t) || s.includes("language")) {
    texts = [
      "Open your vocab list and read it aloud once",
      "Cover the meanings and test yourself on 10 words",
      "Write a short sentence for 3 tricky words",
      "Do one final self-quiz",
    ];
  } else {
    texts = [
      "Open the assignment and read the directions once",
      "Do the first small piece — just two minutes",
      "Finish the next section without editing",
      "Check the instructions, then mark it done",
    ];
  }

  if (needsHandIn) texts = [...texts.slice(0, 4), "Put it in your backpack or submit it online"];
  return makeSteps(texts);
}
