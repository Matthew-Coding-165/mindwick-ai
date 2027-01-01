import { addDays, addMinutes, addSchoolDays, atTime, nextSlot } from "./format";
import { buildSteps } from "./steps";
import type {
  CalendarItem,
  ClassroomCourse,
  ConnectorData,
  DocItem,
  FocusSession,
  GmailItem,
  StudySession,
  Task,
} from "./types";

/** Relative-time demo connectors so the workspace always feels current. */
export function buildDemoConnectorData(now: Date = new Date()): ConnectorData {
  const slotA = nextSlot(now, 19, 30, 90);
  const slotB = nextSlot(now, 20, 45, 150);
  const animalTestDay = atTime(addSchoolDays(now, 2), 0, 9, 0);
  const animalReviewDay = atTime(addSchoolDays(now, 1), 0, 9, 0);

  const gmail: GmailItem[] = [
    {
      id: "demo-g1",
      from: "Ms. Alvarez",
      fromEmail: "alvarez.biology@northgate.edu",
      subject: "Science test on animals — study guide",
      snippet:
        "Our animals unit test is coming up soon. Focus on adaptations, vertebrates and invertebrates, life cycles, and inherited traits. Use the Animal Adaptations Study Guide and the class slides.",
      receivedAt: addMinutes(now, -60 * 3).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "Science test on animals",
        subject: "Science",
        minutes: 30,
        needsHandIn: false,
      },
    },
    {
      id: "demo-g2",
      from: "Ms. Alvarez",
      fromEmail: "alvarez.biology@northgate.edu",
      subject: "Animals test review — lunch session",
      snippet:
        "Bring your Animal Adaptations Study Guide and three questions. We'll review classification, life cycles and the diagram labeling section before the animals test.",
      receivedAt: addMinutes(now, -60 * 26).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "Review animal adaptations study guide",
        subject: "Science",
        minutes: 25,
        needsHandIn: false,
      },
    },
    {
      id: "demo-g3",
      from: "Ms. Alvarez",
      fromEmail: "alvarez.biology@northgate.edu",
      subject: "Lab report — cell division (due soon)",
      snippet:
        "Your cell division lab report is due soon. Remember your hypothesis, variables, and a labeled diagram. Upload it to Classroom when you're done.",
      receivedAt: addMinutes(now, -60 * 6).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "Cell division lab report",
        subject: "Science",
        minutes: 45,
        needsHandIn: true,
      },
    },
    {
      id: "demo-g4",
      from: "Dr. Nguyen",
      fromEmail: "nguyen.history@northgate.edu",
      subject: "DBQ thesis due Friday",
      snippet:
        "Your thesis statement should take a clear position and name two evidence categories. Bring a draft to Friday's seminar.",
      receivedAt: addMinutes(now, -60 * 5).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "DBQ thesis statement",
        subject: "History",
        minutes: 30,
        needsHandIn: true,
      },
    },
    {
      id: "demo-g5",
      from: "Mr. Brooks",
      fromEmail: "brooks.english@northgate.edu",
      subject: "Read Act 2, Scene 1 for tomorrow",
      snippet:
        "Bring one line that shows a shift in Juliet's language. We'll open class with it. No written response needed.",
      receivedAt: addMinutes(now, -60 * 28).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "Read Act 2, Scene 1",
        subject: "English",
        minutes: 25,
        needsHandIn: false,
      },
    },
    {
      id: "demo-g6",
      from: "Sra. Morales",
      fromEmail: "morales.spanish@northgate.edu",
      subject: "Spanish — Chapter 8 vocab review",
      snippet:
        "Finish the Chapter 8 vocabulary review on Classroom. No written submission — just practice until you can recall all 20 words without notes.",
      receivedAt: addMinutes(now, -60 * 7).toISOString(),
      actionable: true,
      suggestedTask: {
        title: "Chapter 8 Spanish vocab review",
        subject: "Languages",
        minutes: 20,
        needsHandIn: false,
      },
    },
    {
      id: "demo-g7",
      from: "Northgate Library",
      fromEmail: "library@northgate.edu",
      subject: "Loan reminder: The Great Gatsby",
      snippet: "The Great Gatsby is due back in 3 days. Renew online if you still need it for class.",
      receivedAt: addMinutes(now, -60 * 50).toISOString(),
      actionable: false,
    },
  ];

  const calendarUnsorted: CalendarItem[] = [
    {
      id: "demo-c1",
      title: "Algebra II",
      start: atTime(now, 1, 8, 15).toISOString(),
      end: atTime(now, 1, 9, 5).toISOString(),
      location: "Room 214",
      kind: "class",
    },
    {
      id: "demo-c2",
      title: "Biology lab",
      start: atTime(now, 1, 10, 0).toISOString(),
      end: atTime(now, 1, 11, 15).toISOString(),
      location: "Lab 302",
      kind: "class",
    },
    {
      id: "demo-c3",
      title: "Science — Animals Unit Test",
      start: animalTestDay.toISOString(),
      end: new Date(animalTestDay.getTime() + 45 * 60_000).toISOString(),
      location: "Room 302",
      kind: "exam",
    },
    {
      id: "demo-c4",
      title: "Algebra II — Quadratic functions quiz",
      start: atTime(addSchoolDays(now, 4), 0, 9, 0).toISOString(),
      end: atTime(addSchoolDays(now, 4), 0, 9, 45).toISOString(),
      location: "Room 214",
      kind: "exam",
    },
    {
      id: "demo-c5",
      title: "Soccer practice",
      start: atTime(addSchoolDays(now, 4), 0, 15, 30).toISOString(),
      end: atTime(addSchoolDays(now, 4), 0, 17, 0).toISOString(),
      location: "Northgate field",
      kind: "practice",
    },
    {
      id: "demo-c6",
      title: "DBQ study group",
      start: atTime(addSchoolDays(now, 5), 0, 19, 0).toISOString(),
      end: atTime(addSchoolDays(now, 5), 0, 20, 0).toISOString(),
      location: "Library table 4",
      kind: "event",
    },
  ];
  const calendar: CalendarItem[] = calendarUnsorted.sort((a, b) => a.start.localeCompare(b.start));

  const docs: DocItem[] = [
    {
      id: "demo-d1",
      title: "Animal Adaptations Study Guide",
      kind: "Doc",
      editedAt: addMinutes(now, -60 * 4).toISOString(),
      owner: "Ms. Alvarez",
      summary: "Unit test review: adaptations, classification, life cycles, inherited traits.",
      excerpt:
        "Animals Unit Test Study Guide. Adaptations: structural vs behavioral. Vertebrates: mammals, birds, reptiles, amphibians, fish. Invertebrates: insects, arachnids, mollusks, worms. Life cycles: complete vs incomplete metamorphosis. Inherited vs learned traits. Be ready to label a diagram and explain one adaptation.",
    },
    {
      id: "demo-d2",
      title: "Animals: Vertebrates & Invertebrates — Slides",
      kind: "Slides",
      editedAt: addMinutes(now, -60 * 24).toISOString(),
      owner: "Ms. Alvarez",
      summary: "Class deck on animal groups, adaptations and life cycles — review slides 18–22.",
      excerpt:
        "Animals: Vertebrates and Invertebrates. Warm-blooded vs cold-blooded. Body coverings, breathing organs, reproduction. Complete metamorphosis: egg → larva → pupa → adult. Review slides 18–22 for the animals test.",
    },
    {
      id: "demo-d3",
      title: "Cell Division — Lab Report Template",
      kind: "Doc",
      editedAt: addMinutes(now, -60 * 30).toISOString(),
      owner: "Ms. Alvarez",
      summary: "Template with hypothesis, variables, diagram, and conclusion sections.",
      excerpt:
        "Cell Division Lab Report. Question: How do cells divide? Hypothesis: Write one sentence predicting what happens to the chromosomes. Variables: independent, dependent, controlled. Include one labeled diagram and a three-sentence conclusion.",
    },
    {
      id: "demo-d4",
      title: "Quadratic Functions — Unit 4 Notes",
      kind: "Doc",
      editedAt: addMinutes(now, -60 * 48).toISOString(),
      owner: "Ms. Chen",
      summary: "Vertex form, factoring, the quadratic formula, and worked examples.",
      excerpt:
        "Quadratic functions. Standard form y = ax^2 + bx + c. Vertex form y = a(x - h)^2 + k. To solve by factoring, set the equation equal to zero. The quadratic formula is x = (-b ± √(b² - 4ac)) / 2a. The discriminant tells how many real solutions exist.",
    },
    {
      id: "demo-d5",
      title: "DBQ Evidence Organizer",
      kind: "Doc",
      editedAt: addMinutes(now, -60 * 52).toISOString(),
      owner: "Dr. Nguyen",
      summary: "Thesis frame and four source columns for the industrialization DBQ.",
      excerpt:
        "Prompt: Evaluate the extent to which industrialization changed working-class life in the late 19th century. Thesis frame: Although ____, industrialization primarily ____ because ____ and ____. Use at least two documents and one piece of outside evidence.",
    },
    {
      id: "demo-d6",
      title: "Semester Exam Study Plan",
      kind: "Sheet",
      editedAt: addMinutes(now, -60 * 70).toISOString(),
      owner: "Alex Rivera",
      summary: "Six-week countdown with subjects, weak topics, and weekly check-ins.",
      excerpt:
        "Week 1: quadratics and cell division. Week 2: animals test and DBQ writing. Weak topics: factoring when a ≠ 1, mitosis vs meiosis, classifying vertebrates, thesis specificity. Weekly check-in every Sunday at 6pm.",
    },
  ];

  const courses: ClassroomCourse[] = [
    {
      id: "demo-course-1",
      name: "Algebra II Honors",
      teacher: "Ms. Chen",
      assignments: [
        {
          id: "demo-a1",
          title: "Quadratic functions worksheet",
          dueAt: slotA.toISOString(),
          status: "todo",
        },
        {
          id: "demo-a2",
          title: "Unit 4 quiz review",
          dueAt: atTime(addSchoolDays(now, 4), 0, 9, 0).toISOString(),
          status: "todo",
        },
      ],
    },
    {
      id: "demo-course-2",
      name: "Biology",
      teacher: "Ms. Alvarez",
      assignments: [
        {
          id: "demo-a7",
          title: "Animals unit test review",
          dueAt: animalReviewDay.toISOString(),
          status: "todo",
        },
        {
          id: "demo-a3",
          title: "Cell division lab report",
          dueAt: atTime(slotA, 1, 8, 30).toISOString(),
          status: "todo",
        },
        {
          id: "demo-a4",
          title: "Read chapter 10 notes",
          dueAt: atTime(slotA, 3, 9, 0).toISOString(),
          status: "todo",
        },
      ],
    },
    {
      id: "demo-course-3",
      name: "AP World History",
      teacher: "Dr. Nguyen",
      assignments: [
        {
          id: "demo-a5",
          title: "DBQ thesis statement",
          dueAt: atTime(slotA, 3, 23, 59).toISOString(),
          status: "todo",
        },
      ],
    },
    {
      id: "demo-course-4",
      name: "English 9",
      teacher: "Mr. Brooks",
      assignments: [
        {
          id: "demo-a6",
          title: "Read Act 2, Scene 1",
          dueAt: slotB.toISOString(),
          status: "todo",
        },
      ],
    },
  ];

  return {
    source: "demo",
    syncedAt: now.toISOString(),
    gmail: { unread: 9, items: gmail },
    calendar: { items: calendar },
    docs: { items: docs },
    classroom: { courses },
  };
}

export function buildDemoTasks(userId: string, now: Date = new Date()): Task[] {
  const slotA = nextSlot(now, 19, 30, 90);
  const slotB = nextSlot(now, 20, 45, 150);
  const labDue = atTime(slotA, 1, 8, 30);
  const dbqDue = atTime(slotA, 3, 23, 59);
  const quizDue = atTime(slotA, 5, 9, 0);
  const createdAt = addDays(now, -1).toISOString();

  const make = (
    id: string,
    title: string,
    subject: string,
    dueAt: string | null,
    minutes: number,
    source: Task["source"],
    sourceLabel: string,
    needsHandIn: boolean,
    extra?: Partial<Task>,
  ): Task => ({
    id,
    userId,
    title,
    subject,
    dueAt,
    minutes,
    steps: buildSteps(title, subject, needsHandIn),
    status: "todo",
    source,
    sourceLabel,
    needsHandIn,
    createdAt,
    ...extra,
  });

  const doneTask: Task = {
    id: "seed-t6",
    userId,
    title: "Spanish vocabulary — 15 minutes",
    subject: "Languages",
    dueAt: addDays(now, -1).toISOString(),
    minutes: 15,
    steps: buildSteps("Spanish vocabulary flashcards", "Languages", false).map((s) => ({
      ...s,
      done: true,
    })),
    status: "handed_in",
    source: "manual",
    sourceLabel: "Spanish II",
    needsHandIn: false,
    createdAt: addDays(now, -2).toISOString(),
    statusChangedAt: addDays(now, -1).toISOString(),
  };

  return [
    make(
      "seed-t1",
      "Quadratic functions worksheet",
      "Math",
      slotA.toISOString(),
      25,
      "classroom",
      "Algebra II · Ms. Chen",
      true,
      { notes: "Page 142, #1–8. Show work for #5 and #7." },
    ),
    make(
      "seed-t2",
      "Read Act 2, Scene 1",
      "English",
      slotB.toISOString(),
      25,
      "classroom",
      "English 9 · Mr. Brooks",
      false,
      { notes: "Bring one line that shows a shift in Juliet's language." },
    ),
    make(
      "seed-t3",
      "Cell division lab report",
      "Science",
      labDue.toISOString(),
      45,
      "gmail",
      "Ms. Alvarez · Biology",
      true,
      { notes: "Use the lab report template in Drive. Include a labeled diagram." },
    ),
    make(
      "seed-t4",
      "DBQ thesis statement",
      "History",
      dbqDue.toISOString(),
      30,
      "docs",
      "DBQ Evidence Organizer",
      true,
      { notes: "Take a clear position and name two evidence categories." },
    ),
    make(
      "seed-t5",
      "Study for geometry quiz",
      "Math",
      quizDue.toISOString(),
      20,
      "manual",
      "Geometry · Mrs. Park",
      false,
      { notes: "Focus on triangle congruence and angle relationships." },
    ),
    doneTask,
  ];
}

export function buildDemoFocusSessions(userId: string, now: Date = new Date()): FocusSession[] {
  return [
    {
      id: "seed-f1",
      userId,
      taskId: "seed-t6",
      minutes: 15,
      completedAt: addMinutes(now, -60 * 25).toISOString(),
    },
    {
      id: "seed-f2",
      userId,
      taskId: "seed-t1",
      minutes: 25,
      completedAt: addMinutes(now, -60 * 3).toISOString(),
    },
  ];
}

export const DEMO_PHOTOSYNTHESIS_ANSWER = `### Photosynthesis, in one breath

Plants use **light energy** to turn water and carbon dioxide into glucose (food) and oxygen.

### The 3-step story

1. **Capture light.** Chlorophyll inside chloroplasts absorbs sunlight.
2. **Split water.** The plant breaks water molecules apart and releases oxygen.
3. **Build sugar.** Using energy from steps 1–2, the plant combines carbon dioxide into glucose.

**The equation:** 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂

### Common trap

Oxygen is a *byproduct* of splitting water — it is not made from carbon dioxide.

### Quick check

1. Where does the light-dependent part happen?
2. Which gas goes in, and which gas comes out?

### Try next

- **Explain it simpler:** "Plants are solar-powered kitchens that make sugar and release oxygen."
- **Quiz me:** 5 mixed questions on photosynthesis.`;

export function buildDemoStudySessions(userId: string, now: Date = new Date()): StudySession[] {
  return [
    {
      id: "seed-s1",
      userId,
      mode: "explain",
      subject: "Science",
      question: "Explain photosynthesis in 3 steps",
      answer: DEMO_PHOTOSYNTHESIS_ANSWER,
      source: "demo",
      createdAt: addMinutes(now, -60 * 25).toISOString(),
    },
  ];
}
