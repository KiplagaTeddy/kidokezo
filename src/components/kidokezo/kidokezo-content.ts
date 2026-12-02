export type LessonSection = {
  title: string;
  paragraphs: string[];
  keyIdea: string;
  caption: string;
};

export type Lesson = {
  id: string;
  subject: string;
  grade: string;
  title: string;
  subtitle: string;
  duration: number;
  accent: "sky" | "sun" | "leaf" | "coral";
  symbol: "water" | "fractions" | "plant" | "story";
  sections: LessonSection[];
};

export type PracticeQuestion = {
  prompt: string;
  choices: string[];
  answer: string;
  explanation: string;
};

export const lessonLibrary: Lesson[] = [
  {
    id: "water-cycle",
    subject: "Science",
    grade: "Class 5",
    title: "The water cycle",
    subtitle: "A journey from river to cloud and back",
    duration: 8,
    accent: "sky",
    symbol: "water",
    sections: [
      {
        title: "Water is always moving",
        paragraphs: [
          "Water travels around Earth in a repeating journey called the water cycle.",
          "The Sun warms water in rivers, lakes, and oceans. Some of it changes into a gas called water vapour and rises into the air.",
        ],
        keyIdea: "The Sun gives water the warmth it needs to rise as vapour.",
        caption: "Warm water rises into the air as water vapour.",
      },
      {
        title: "Clouds form in the sky",
        paragraphs: [
          "High in the sky, the air is cooler. Water vapour cools and changes into tiny drops of liquid water.",
          "The tiny drops gather together to make clouds. This change from gas to liquid is called condensation.",
        ],
        keyIdea: "Cooling water vapour forms clouds. This is condensation.",
        caption: "Water vapour cools and gathers into clouds.",
      },
      {
        title: "Rain returns to the ground",
        paragraphs: [
          "When cloud drops become heavy, water falls as rain. In very cold places, it can fall as snow or hail.",
          "This falling water is called precipitation. It flows into rivers and lakes, and the cycle begins again.",
        ],
        keyIdea: "Rain, snow, and hail are forms of precipitation.",
        caption: "Heavy cloud drops fall as rain, snow, or hail.",
      },
    ],
  },
  {
    id: "fractions",
    subject: "Mathematics",
    grade: "Class 5",
    title: "Fractions around us",
    subtitle: "See how equal parts make a whole",
    duration: 6,
    accent: "sun",
    symbol: "fractions",
    sections: [
      {
        title: "A fraction shows equal parts",
        paragraphs: [
          "A fraction describes how many equal parts we have out of a whole.",
          "If a chapati is cut into four equal pieces and you take one, you have one quarter. We write that as 1/4.",
        ],
        keyIdea: "The bottom number tells how many equal parts make the whole.",
        caption: "One piece out of four equal pieces is one quarter.",
      },
    ],
  },
  {
    id: "healthy-plants",
    subject: "Science",
    grade: "Class 4",
    title: "What helps plants grow?",
    subtitle: "Explore the needs of a healthy plant",
    duration: 7,
    accent: "leaf",
    symbol: "plant",
    sections: [
      {
        title: "Plants need light and water",
        paragraphs: [
          "Most plants need sunlight, water, air, and space to grow well.",
          "Roots take in water from the soil. Leaves use sunlight to help the plant make its own food.",
        ],
        keyIdea: "Roots bring in water, while leaves use sunlight to make food.",
        caption: "Roots take in water. Leaves use sunlight to make food.",
      },
    ],
  },
  {
    id: "story-elements",
    subject: "English",
    grade: "Class 4",
    title: "A story has a shape",
    subtitle: "Find the beginning, middle, and ending",
    duration: 5,
    accent: "coral",
    symbol: "story",
    sections: [
      {
        title: "Meet the characters",
        paragraphs: [
          "Characters are the people or animals in a story. They make choices and help the story move forward.",
          "The beginning introduces the characters and the place where the story happens.",
        ],
        keyIdea: "Characters are the people or animals in a story.",
        caption: "The beginning introduces the characters and setting.",
      },
    ],
  },
];

export const practiceQuestions: Record<string, PracticeQuestion[]> = {
  "water-cycle": [
    {
      prompt: "What is the process called when the Sun warms water and it rises into the air?",
      choices: ["Evaporation", "Condensation", "Precipitation"],
      answer: "Evaporation",
      explanation: "Warm water changes into water vapour and rises. That process is evaporation.",
    },
    {
      prompt: "What does cooling water vapour form in the sky?",
      choices: ["Clouds", "Ice", "Rivers"],
      answer: "Clouds",
      explanation: "Cooling water vapour changes into tiny drops that gather into clouds.",
    },
  ],
  fractions: [
    {
      prompt: "If a chapati is cut into four equal pieces and you take one, what fraction do you have?",
      choices: ["1/2", "1/4", "1/3"],
      answer: "1/4",
      explanation: "One out of four equal pieces is one quarter, written as 1/4.",
    },
  ],
  "healthy-plants": [
    {
      prompt: "Which part of a plant takes in water from the soil?",
      choices: ["Leaves", "Roots", "Flowers"],
      answer: "Roots",
      explanation: "Roots take in water and help hold the plant in the soil.",
    },
  ],
  "story-elements": [
    {
      prompt: "Which part of a story introduces the characters and the place?",
      choices: ["The beginning", "The ending", "The title"],
      answer: "The beginning",
      explanation: "The beginning introduces the characters and setting.",
    },
  ],
};
