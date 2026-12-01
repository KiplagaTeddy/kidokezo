export type Section = {
  id: number
  title: string
  text: string
}

export type Question = {
  id: number
  question: string
  options: string[]
  answer: number
  explanation: string
}

export type Lesson = {
  id: string
  title: string
  summary: string
  subject?: string
  sections: Section[]
  questions: Question[]
}

export const lessons: Lesson[] = [
  {
    id: "photosynthesis",
    title: "Photosynthesis",
    summary: "How plants make their own food.",
    subject: "Science",
    sections: [
      {
        id: 1,
        title: "What is photosynthesis?",
        text: "Photosynthesis is how plants make their own food. They use sunlight, water and air.",
      },
      {
        id: 2,
        title: "What plants need",
        text: "Plants take in water through their roots. They take in air through tiny holes in their leaves. Sunlight gives them the energy to work.",
      },
      {
        id: 3,
        title: "What plants make",
        text: "Plants make sugar for food. They also give out oxygen. We breathe this oxygen.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What do plants use to make food?",
        options: ["Sunlight, water and air", "Soil only", "Sugar from shops"],
        answer: 0,
        explanation: "Plants use sunlight, water and air to make their own food.",
      },
      {
        id: 2,
        question: "How do plants take in water?",
        options: ["Through their leaves", "Through their roots", "Through their flowers"],
        answer: 1,
        explanation: "Water goes in through the roots.",
      },
      {
        id: 3,
        question: "What gas do plants give out?",
        options: ["Smoke", "Oxygen", "Steam"],
        answer: 1,
        explanation: "Plants give out oxygen, and we breathe it.",
      },
    ],
  },
  {
    id: "water-cycle",
    title: "The water cycle",
    summary: "Where rain comes from.",
    subject: "Science",
    sections: [
      {
        id: 1,
        title: "Water goes up",
        text: "The sun heats water in rivers, lakes and the sea. The water turns into a gas called vapour. The vapour rises into the air.",
      },
      {
        id: 2,
        title: "Clouds form",
        text: "High up, the air is cold. The vapour cools down and turns back into tiny drops of water. Many tiny drops make a cloud.",
      },
      {
        id: 3,
        title: "Rain falls",
        text: "When the drops get heavy, they fall as rain. The rain fills rivers and soaks into the ground. Then the cycle starts again.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What heats the water so it rises?",
        options: ["The moon", "The sun", "The wind"],
        answer: 1,
        explanation: "The sun heats the water and turns it into vapour.",
      },
      {
        id: 2,
        question: "What do many tiny drops of water make?",
        options: ["A cloud", "A river", "A rock"],
        answer: 0,
        explanation: "Many tiny drops together make a cloud.",
      },
      {
        id: 3,
        question: "Why does rain fall?",
        options: ["The drops get heavy", "The sun goes away", "The wind stops"],
        answer: 0,
        explanation: "When the drops get heavy, they fall as rain.",
      },
    ],
  },
  {
    id: "parts-of-a-plant",
    title: "Parts of a plant",
    summary: "The jobs of roots, stems and leaves.",
    subject: "Science",
    sections: [
      {
        id: 1,
        title: "Roots",
        text: "Roots grow under the ground. They hold the plant in the soil. They also take in water.",
      },
      {
        id: 2,
        title: "Stem",
        text: "The stem holds the plant up. It carries water from the roots to the leaves. A tree trunk is a very strong stem.",
      },
      {
        id: 3,
        title: "Leaves and flowers",
        text: "Leaves use sunlight to make food for the plant. Flowers make seeds. Seeds can grow into new plants.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "Which part holds the plant in the soil?",
        options: ["The roots", "The flowers", "The leaves"],
        answer: 0,
        explanation: "Roots hold the plant in the soil and take in water.",
      },
      {
        id: 2,
        question: "What does the stem carry to the leaves?",
        options: ["Seeds", "Water", "Stones"],
        answer: 1,
        explanation: "The stem carries water from the roots to the leaves.",
      },
      {
        id: 3,
        question: "What do flowers make?",
        options: ["Roots", "Rain", "Seeds"],
        answer: 2,
        explanation: "Flowers make seeds that can grow into new plants.",
      },
    ],
  },
  {
    id: "healthy-teeth",
    title: "Healthy teeth",
    summary: "How to look after your teeth.",
    subject: "Health",
    sections: [
      {
        id: 1,
        title: "Why teeth matter",
        text: "We use our teeth to bite and chew food. Strong teeth help us eat well. They also help us speak clearly.",
      },
      {
        id: 2,
        title: "What harms teeth",
        text: "Sugary food and drinks can make holes in teeth. These holes are called cavities. They can hurt a lot.",
      },
      {
        id: 3,
        title: "How to care for them",
        text: "Brush your teeth in the morning and before bed. Eat fewer sweets. Visit a dentist to check your teeth.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What can make holes in teeth?",
        options: ["Water", "Sugary food and drinks", "Fresh air"],
        answer: 1,
        explanation: "Sugary food and drinks can make holes called cavities.",
      },
      {
        id: 2,
        question: "When should you brush your teeth?",
        options: ["Only on Sundays", "Morning and before bed", "Never"],
        answer: 1,
        explanation: "Brush in the morning and before bed.",
      },
      {
        id: 3,
        question: "Who can check your teeth?",
        options: ["A dentist", "A baker", "A driver"],
        answer: 0,
        explanation: "A dentist checks your teeth to keep them healthy.",
      },
    ],
  },
  {
    id: "washing-hands",
    title: "Washing hands",
    summary: "How clean hands keep us well.",
    subject: "Health",
    sections: [
      {
        id: 1,
        title: "Why wash our hands?",
        text: "Our hands touch many things every day. Tiny germs can stay on our hands. Germs can make us sick.",
      },
      {
        id: 2,
        title: "When to wash",
        text: "Wash your hands before you eat. Wash them after you use the toilet. Wash them after you play outside.",
      },
      {
        id: 3,
        title: "How to wash",
        text: "Wet your hands with clean water. Rub them with soap for as long as it takes to count to twenty. Rinse well and let them dry.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "Why do we wash our hands?",
        options: ["To remove germs", "To make them wet", "To make them warm"],
        answer: 0,
        explanation: "Washing removes germs that can make us sick.",
      },
      {
        id: 2,
        question: "When should you wash your hands?",
        options: ["Only at night", "Before you eat", "Never after play"],
        answer: 1,
        explanation: "Wash before eating, after the toilet and after playing outside.",
      },
      {
        id: 3,
        question: "What do you need besides clean water?",
        options: ["Sand", "Soap", "Salt"],
        answer: 1,
        explanation: "Soap helps to take the germs off your hands.",
      },
    ],
  },
  {
    id: "our-community",
    title: "Our community",
    summary: "The people and places around us.",
    subject: "Social Studies",
    sections: [
      {
        id: 1,
        title: "What is a community?",
        text: "A community is a group of people who live near each other. They share places like schools, markets and clinics. They help one another.",
      },
      {
        id: 2,
        title: "People who help us",
        text: "Teachers help us learn. Nurses and doctors care for us when we are sick. Farmers grow the food we eat.",
      },
      {
        id: 3,
        title: "How we can help",
        text: "We can keep our school and homes clean. We can be kind and share. When we work together, our community is a happy place.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What is a community?",
        options: [
          "People who live near each other",
          "A kind of food",
          "A big animal",
        ],
        answer: 0,
        explanation: "A community is a group of people who live near each other.",
      },
      {
        id: 2,
        question: "Who grows the food we eat?",
        options: ["Farmers", "Drivers", "Dentists"],
        answer: 0,
        explanation: "Farmers grow the food we eat.",
      },
      {
        id: 3,
        question: "How can we help our community?",
        options: ["Leave rubbish around", "Be kind and share", "Stay away from everyone"],
        answer: 1,
        explanation: "Being kind, sharing and working together helps our community.",
      },
    ],
  },
  {
    id: "kenyan-flag",
    title: "The Kenyan flag",
    summary: "What the colours of our flag mean.",
    subject: "Social Studies",
    sections: [
      {
        id: 1,
        title: "Our flag",
        text: "The flag is a symbol of Kenya. It has the colours black, red and green. It also has thin white lines.",
      },
      {
        id: 2,
        title: "What the colours mean",
        text: "Black stands for the people of Kenya. Red stands for the blood people shed for freedom. Green stands for our land and its riches. White stands for peace.",
      },
      {
        id: 3,
        title: "The shield and spears",
        text: "In the middle of the flag is a shield with two spears. They show that we are ready to protect our freedom. We should treat our flag with respect.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What does green stand for on the flag?",
        options: ["Our land and its riches", "The sky", "The sea"],
        answer: 0,
        explanation: "Green stands for the land and its riches.",
      },
      {
        id: 2,
        question: "What does white stand for?",
        options: ["War", "Peace", "Rain"],
        answer: 1,
        explanation: "White stands for peace.",
      },
      {
        id: 3,
        question: "What is in the middle of the flag?",
        options: ["A star", "A tree", "A shield and two spears"],
        answer: 2,
        explanation: "A shield and two spears show we will protect our freedom.",
      },
    ],
  },
  {
    id: "nouns",
    title: "Nouns",
    summary: "Words that name people, places and things.",
    subject: "English",
    sections: [
      {
        id: 1,
        title: "What is a noun?",
        text: "A noun is a naming word. It names a person, a place or a thing. Teacher, school and book are all nouns.",
      },
      {
        id: 2,
        title: "Names with capital letters",
        text: "Some nouns are special names. They start with a capital letter. Kenya, Nairobi and Wanjiru are special names.",
      },
      {
        id: 3,
        title: "Finding nouns",
        text: "Look at this sentence: The girl ate an apple. The nouns are girl and apple. Read each sentence and ask what is named.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What does a noun do?",
        options: ["It names a person, place or thing", "It shows an action", "It joins sentences"],
        answer: 0,
        explanation: "A noun is a naming word for a person, place or thing.",
      },
      {
        id: 2,
        question: "Which word is a noun?",
        options: ["Quickly", "Table", "Jump"],
        answer: 1,
        explanation: "Table names a thing, so it is a noun.",
      },
      {
        id: 3,
        question: "Which special name starts with a capital letter?",
        options: ["river", "Nairobi", "happy"],
        answer: 1,
        explanation: "Nairobi is the name of a place, so it starts with a capital letter.",
      },
    ],
  },
  {
    id: "verbs",
    title: "Verbs",
    summary: "Words that show what we do.",
    subject: "English",
    sections: [
      {
        id: 1,
        title: "What is a verb?",
        text: "A verb is a doing word. It tells us what someone does. Run, eat and write are verbs.",
      },
      {
        id: 2,
        title: "Verbs in sentences",
        text: "Every sentence needs a verb. In the sentence Juma kicks the ball, the verb is kicks. It tells us what Juma does.",
      },
      {
        id: 3,
        title: "Past and now",
        text: "Verbs can tell us when something happens. We say walk for now. We say walked for something that has already happened.",
      },
    ],
    questions: [
      {
        id: 1,
        question: "What does a verb tell us?",
        options: ["A place", "What someone does", "A colour"],
        answer: 1,
        explanation: "A verb is a doing word.",
      },
      {
        id: 2,
        question: "Which word is a verb?",
        options: ["Swim", "Book", "Green"],
        answer: 0,
        explanation: "Swim is something we do, so it is a verb.",
      },
      {
        id: 3,
        question: "Which word tells us something already happened?",
        options: ["walk", "walking", "walked"],
        answer: 2,
        explanation: "Walked tells us the walking has already happened.",
      },
    ],
  },
]