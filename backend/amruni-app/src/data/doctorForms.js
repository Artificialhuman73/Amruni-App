/**
 * What each health form asked, so a doctor can read the answers.
 *
 * Made from src/data/caseHistory.ts in the mobile app, which owns the questions.
 * Do not edit by hand: when a question changes there, make this file again.
 */
export const DOCTOR_FORMS = {
 "general": {
  "label": "General health",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "pain",
    "title": "Pain",
    "fields": [
     {
      "id": "hasPain",
      "kind": "bool",
      "label": "Is there pain?"
     },
     {
      "id": "painWhere",
      "kind": "text",
      "label": "Where?"
     },
     {
      "id": "painKind",
      "kind": "choice",
      "label": "What does it feel like?"
     },
     {
      "id": "painScore",
      "kind": "scale",
      "label": "How strong?",
      "max": 10,
      "ends": [
       "No pain",
       "Worst pain"
      ]
     },
     {
      "id": "painSpread",
      "kind": "text",
      "label": "Does it spread anywhere?"
     }
    ]
   },
   {
    "id": "cycles",
    "title": "Periods and pregnancy",
    "fields": [
     {
      "id": "periodState",
      "kind": "choice",
      "label": "How are they these days?"
     },
     {
      "id": "lmp",
      "kind": "date",
      "label": "First day of your last period"
     },
     {
      "id": "irregularDates",
      "kind": "dates",
      "label": "When did your last few periods start?"
     },
     {
      "id": "cycleLen",
      "kind": "number",
      "label": "Days from one period to the next",
      "unit": "days"
     },
     {
      "id": "bleedDays",
      "kind": "number",
      "label": "Days of bleeding",
      "unit": "days"
     },
     {
      "id": "periodSigns",
      "kind": "multi",
      "label": "Do any of these happen?"
     },
     {
      "id": "menarche",
      "kind": "number",
      "label": "Age at your first period",
      "unit": "years"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "gynaecology": {
  "label": "Gynaecology",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "pain",
    "title": "Pain",
    "fields": [
     {
      "id": "hasPain",
      "kind": "bool",
      "label": "Is there pain?"
     },
     {
      "id": "painWhere",
      "kind": "text",
      "label": "Where?"
     },
     {
      "id": "painKind",
      "kind": "choice",
      "label": "What does it feel like?"
     },
     {
      "id": "painScore",
      "kind": "scale",
      "label": "How strong?",
      "max": 10,
      "ends": [
       "No pain",
       "Worst pain"
      ]
     },
     {
      "id": "painSpread",
      "kind": "text",
      "label": "Does it spread anywhere?"
     }
    ]
   },
   {
    "id": "cycles",
    "title": "Your periods",
    "fields": [
     {
      "id": "periodState",
      "kind": "choice",
      "label": "How are they these days?"
     },
     {
      "id": "lmp",
      "kind": "date",
      "label": "First day of your last period"
     },
     {
      "id": "irregularDates",
      "kind": "dates",
      "label": "When did your last few periods start?"
     },
     {
      "id": "cycleLen",
      "kind": "number",
      "label": "Days from one period to the next",
      "unit": "days"
     },
     {
      "id": "bleedDays",
      "kind": "number",
      "label": "Days of bleeding",
      "unit": "days"
     },
     {
      "id": "periodSigns",
      "kind": "multi",
      "label": "Do any of these happen?"
     },
     {
      "id": "menarche",
      "kind": "number",
      "label": "Age at your first period",
      "unit": "years"
     }
    ]
   },
   {
    "id": "pregnancy",
    "title": "Pregnancy",
    "fields": [
     {
      "id": "everPregnant",
      "kind": "bool",
      "label": "Have you ever been pregnant?"
     },
     {
      "id": "pregnancies",
      "kind": "number",
      "label": "How many times?"
     },
     {
      "id": "births",
      "kind": "number",
      "label": "How many births?"
     },
     {
      "id": "pregHistory",
      "kind": "multi",
      "label": "Did any of these happen?"
     },
     {
      "id": "trying",
      "kind": "bool",
      "label": "Are you trying to conceive?"
     },
     {
      "id": "tryingFor",
      "kind": "choice",
      "label": "For how long?"
     },
     {
      "id": "fertilityCare",
      "kind": "multi",
      "label": "Have you had any of these?"
     }
    ]
   },
   {
    "id": "pelvic",
    "title": "Pelvic and breast health",
    "fields": [
     {
      "id": "pelvicSigns",
      "kind": "multi",
      "label": "Have you noticed any of these?"
     },
     {
      "id": "contraception",
      "kind": "choice",
      "label": "Contraception"
     },
     {
      "id": "breastSigns",
      "kind": "multi",
      "label": "Any changes in your breasts?"
     }
    ]
   },
   {
    "id": "menopause",
    "title": "Around menopause",
    "fields": [
     {
      "id": "menoSigns",
      "kind": "multi",
      "label": "Which of these are you living with?"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "psychiatry": {
  "label": "Psychiatric consultation",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "mood",
    "title": "Mood and worry",
    "fields": [
     {
      "id": "moodSigns",
      "kind": "multi",
      "label": "Which have been around lately?"
     },
     {
      "id": "worrySigns",
      "kind": "multi",
      "label": "And worry?"
     },
     {
      "id": "sleepSigns",
      "kind": "multi",
      "label": "How is sleep?"
     },
     {
      "id": "thinking",
      "kind": "multi",
      "label": "Thinking"
     }
    ]
   },
   {
    "id": "more",
    "title": "A few more",
    "fields": [
     {
      "id": "highSigns",
      "kind": "multi",
      "label": "Have there been days when you had any of these, far more than usual?"
     },
     {
      "id": "unusual",
      "kind": "multi",
      "label": "Have you experienced any of these?"
     },
     {
      "id": "harmPast",
      "kind": "choice",
      "label": "Have you ever hurt yourself on purpose?"
     },
     {
      "id": "support",
      "kind": "multi",
      "label": "Who is around you?"
     },
     {
      "id": "earlierHelp",
      "kind": "long",
      "label": "Counselling or medicines before?"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   }
  ]
 },
 "nutrition": {
  "label": "Food and nutrition",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "goal",
    "title": "What would you like?",
    "fields": [
     {
      "id": "foodGoals",
      "kind": "multi",
      "label": "Pick what matters to you"
     },
     {
      "id": "bmi",
      "kind": "bmi",
      "label": "Height and weight"
     },
     {
      "id": "weightTrend",
      "kind": "choice",
      "label": "Your weight in the last six months"
     }
    ]
   },
   {
    "id": "eating",
    "title": "A usual day",
    "fields": [
     {
      "id": "dietKind",
      "kind": "choice",
      "label": "Your food"
     },
     {
      "id": "breakfast",
      "kind": "long",
      "label": "Breakfast, and when"
     },
     {
      "id": "lunch",
      "kind": "long",
      "label": "Lunch, and when"
     },
     {
      "id": "dinner",
      "kind": "long",
      "label": "Dinner, and when"
     },
     {
      "id": "snacks",
      "kind": "long",
      "label": "Snacks, tea and coffee"
     },
     {
      "id": "water",
      "kind": "number",
      "label": "Glasses of water a day"
     },
     {
      "id": "outside",
      "kind": "choice",
      "label": "Food from outside"
     },
     {
      "id": "avoidFood",
      "kind": "text",
      "label": "Foods you avoid or react to"
     },
     {
      "id": "gut",
      "kind": "multi",
      "label": "Digestion"
     },
     {
      "id": "foodWorry",
      "kind": "bool",
      "label": "Do thoughts about food or weight take over your day?"
     }
    ]
   },
   {
    "id": "cycles",
    "title": "Your periods",
    "fields": [
     {
      "id": "periodState",
      "kind": "choice",
      "label": "How are they these days?"
     },
     {
      "id": "lmp",
      "kind": "date",
      "label": "First day of your last period"
     },
     {
      "id": "irregularDates",
      "kind": "dates",
      "label": "When did your last few periods start?"
     },
     {
      "id": "cycleLen",
      "kind": "number",
      "label": "Days from one period to the next",
      "unit": "days"
     },
     {
      "id": "bleedDays",
      "kind": "number",
      "label": "Days of bleeding",
      "unit": "days"
     },
     {
      "id": "periodSigns",
      "kind": "multi",
      "label": "Do any of these happen?"
     },
     {
      "id": "menarche",
      "kind": "number",
      "label": "Age at your first period",
      "unit": "years"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "cardiology": {
  "label": "Heart",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "chest",
    "title": "Your chest",
    "fields": [
     {
      "id": "chestPain",
      "kind": "bool",
      "label": "Do you get chest pain or tightness?"
     },
     {
      "id": "chestFeel",
      "kind": "choice",
      "label": "What is it like?"
     },
     {
      "id": "chestSpread",
      "kind": "multi",
      "label": "Does it spread?"
     },
     {
      "id": "chestEffort",
      "kind": "bool",
      "label": "Does it come with effort and ease with rest?"
     },
     {
      "id": "chestWith",
      "kind": "multi",
      "label": "What comes with it?"
     },
     {
      "id": "heartSigns",
      "kind": "multi",
      "label": "Do you notice any of these?"
     }
    ]
   },
   {
    "id": "risk",
    "title": "Risk",
    "fields": [
     {
      "id": "heartRisk",
      "kind": "multi",
      "label": "Do any of these apply?"
     },
     {
      "id": "familyHeart",
      "kind": "bool",
      "label": "Heart disease in a parent, brother or sister before 60?"
     },
     {
      "id": "bp",
      "kind": "text",
      "label": "Last blood pressure reading"
     },
     {
      "id": "bmi",
      "kind": "bmi",
      "label": "Height and weight"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "pulmonology": {
  "label": "Breathing and lungs",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "pain",
    "title": "Pain",
    "fields": [
     {
      "id": "hasPain",
      "kind": "bool",
      "label": "Is there pain?"
     },
     {
      "id": "painWhere",
      "kind": "text",
      "label": "Where?"
     },
     {
      "id": "painKind",
      "kind": "choice",
      "label": "What does it feel like?"
     },
     {
      "id": "painScore",
      "kind": "scale",
      "label": "How strong?",
      "max": 10,
      "ends": [
       "No pain",
       "Worst pain"
      ]
     },
     {
      "id": "painSpread",
      "kind": "text",
      "label": "Does it spread anywhere?"
     }
    ]
   },
   {
    "id": "breath",
    "title": "Cough and breathing",
    "fields": [
     {
      "id": "cough",
      "kind": "choice",
      "label": "Do you have a cough?"
     },
     {
      "id": "sputum",
      "kind": "choice",
      "label": "What colour is the phlegm?"
     },
     {
      "id": "breathless",
      "kind": "multi",
      "label": "When do you feel breathless?"
     },
     {
      "id": "breathSigns",
      "kind": "multi",
      "label": "Do you also have any of these?"
     },
     {
      "id": "triggers",
      "kind": "multi",
      "label": "What sets it off?"
     }
    ]
   },
   {
    "id": "lungPast",
    "title": "Before now",
    "fields": [
     {
      "id": "lungHistory",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "exposure",
      "kind": "multi",
      "label": "Are you often around any of these?"
     },
     {
      "id": "cigs",
      "kind": "number",
      "label": "If you smoke, how many a day?"
     },
     {
      "id": "sleepBreath",
      "kind": "multi",
      "label": "While you sleep"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "orthopaedics": {
  "label": "Bones and joints",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "pain",
    "title": "Pain",
    "fields": [
     {
      "id": "hasPain",
      "kind": "bool",
      "label": "Is there pain?"
     },
     {
      "id": "painWhere",
      "kind": "text",
      "label": "Where?"
     },
     {
      "id": "painKind",
      "kind": "choice",
      "label": "What does it feel like?"
     },
     {
      "id": "painScore",
      "kind": "scale",
      "label": "How strong?",
      "max": 10,
      "ends": [
       "No pain",
       "Worst pain"
      ]
     },
     {
      "id": "painSpread",
      "kind": "text",
      "label": "Does it spread anywhere?"
     }
    ]
   },
   {
    "id": "joint",
    "title": "The injury or joint",
    "fields": [
     {
      "id": "jointWhere",
      "kind": "multi",
      "label": "Where is it?"
     },
     {
      "id": "injury",
      "kind": "bool",
      "label": "Did it start with an injury?"
     },
     {
      "id": "injuryHow",
      "kind": "text",
      "label": "What happened?"
     },
     {
      "id": "jointSigns",
      "kind": "multi",
      "label": "What do you notice?"
     },
     {
      "id": "hard",
      "kind": "multi",
      "label": "What has become hard?"
     },
     {
      "id": "orthoTried",
      "kind": "multi",
      "label": "What have you tried?"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "urology": {
  "label": "Urinary and kidney",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "pain",
    "title": "Pain",
    "fields": [
     {
      "id": "hasPain",
      "kind": "bool",
      "label": "Is there pain?"
     },
     {
      "id": "painWhere",
      "kind": "text",
      "label": "Where?"
     },
     {
      "id": "painKind",
      "kind": "choice",
      "label": "What does it feel like?"
     },
     {
      "id": "painScore",
      "kind": "scale",
      "label": "How strong?",
      "max": 10,
      "ends": [
       "No pain",
       "Worst pain"
      ]
     },
     {
      "id": "painSpread",
      "kind": "text",
      "label": "Does it spread anywhere?"
     }
    ]
   },
   {
    "id": "urine",
    "title": "Passing urine",
    "fields": [
     {
      "id": "urineSigns",
      "kind": "multi",
      "label": "Which of these do you have?"
     },
     {
      "id": "nights",
      "kind": "number",
      "label": "How many times do you wake at night to go?"
     },
     {
      "id": "stones",
      "kind": "multi",
      "label": "Kidney stones"
     },
     {
      "id": "uroFever",
      "kind": "bool",
      "label": "Fever or chills with it?"
     }
    ]
   },
   {
    "id": "male",
    "title": "Men's health",
    "fields": [
     {
      "id": "maleSigns",
      "kind": "multi",
      "label": "Is any of this a concern?"
     },
     {
      "id": "prostate",
      "kind": "multi",
      "label": "Prostate checks before?"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "ophthalmology": {
  "label": "Eyes",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "before",
      "kind": "bool",
      "label": "Has it happened before?"
     },
     {
      "id": "severity",
      "kind": "scale",
      "label": "How bad is it at its worst?",
      "max": 10,
      "ends": [
       "Barely there",
       "Worst ever"
      ]
     },
     {
      "id": "worse",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "better",
      "kind": "long",
      "label": "What makes it better?"
     },
     {
      "id": "affects",
      "kind": "multi",
      "label": "Does it get in the way of anything?"
     }
    ]
   },
   {
    "id": "vision",
    "title": "Your eyes",
    "fields": [
     {
      "id": "whichEye",
      "kind": "choice",
      "label": "Which eye?"
     },
     {
      "id": "visionSigns",
      "kind": "multi",
      "label": "Has your vision changed?"
     },
     {
      "id": "eyeSigns",
      "kind": "multi",
      "label": "How do they feel?"
     },
     {
      "id": "eyePast",
      "kind": "multi",
      "label": "Have you had any of these?"
     }
    ]
   },
   {
    "id": "background",
    "title": "Your background",
    "fields": [
     {
      "id": "illnesses",
      "kind": "multi",
      "label": "Have you ever had any of these?"
     },
     {
      "id": "medsNow",
      "kind": "long",
      "label": "What are you taking now?"
     },
     {
      "id": "medAllergy",
      "kind": "long",
      "label": "Any medicine or food that gave you a reaction?"
     },
     {
      "id": "operations",
      "kind": "long",
      "label": "Operations or hospital stays?"
     },
     {
      "id": "familyIll",
      "kind": "multi",
      "label": "Does anyone in your close family have these?"
     }
    ]
   },
   {
    "id": "lifestyle",
    "title": "Everyday life",
    "fields": [
     {
      "id": "smoke",
      "kind": "choice",
      "label": "Smoking or tobacco"
     },
     {
      "id": "drink",
      "kind": "choice",
      "label": "Alcohol"
     },
     {
      "id": "sleepHrs",
      "kind": "number",
      "label": "Sleep on most nights",
      "unit": "hours"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     },
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress these days",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "tests",
    "title": "Tests and reports",
    "fields": [
     {
      "id": "testsDone",
      "kind": "multi",
      "label": "Have you had any of these lately?"
     },
     {
      "id": "testsNote",
      "kind": "long",
      "label": "What did they show, if you know?"
     },
     {
      "id": "reports",
      "kind": "files",
      "label": "Add reports to your record"
     }
    ]
   }
  ]
 },
 "homeopathy": {
  "label": "Homeopathy",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "complaint",
    "title": "What brings you here",
    "fields": [
     {
      "id": "complaint",
      "kind": "long",
      "label": "What is troubling you most right now?"
     },
     {
      "id": "onset",
      "kind": "choice",
      "label": "How did it begin?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long have you had it?"
     },
     {
      "id": "progress",
      "kind": "choice",
      "label": "Which way is it going?"
     },
     {
      "id": "aggravation",
      "kind": "long",
      "label": "What makes it worse?"
     },
     {
      "id": "amelioration",
      "kind": "long",
      "label": "What makes it better?"
     }
    ]
   },
   {
    "id": "associated",
    "title": "What comes with it",
    "fields": [
     {
      "id": "concomitant",
      "kind": "long",
      "label": "What else shows up when this is at its worst?"
     },
     {
      "id": "alternating",
      "kind": "long",
      "label": "Does anything take its place when this settles down?"
     }
    ]
   },
   {
    "id": "past",
    "title": "Your medical past",
    "fields": [
     {
      "id": "pastIllness",
      "kind": "multi",
      "label": "Have you had any of these?"
     },
     {
      "id": "pastNotes",
      "kind": "long",
      "label": "Anything else in your medical history?"
     }
    ]
   },
   {
    "id": "family",
    "title": "Your family",
    "fields": [
     {
      "id": "familyHistory",
      "kind": "multi",
      "label": "Does any of this run in your family?"
     },
     {
      "id": "familyNotes",
      "kind": "long",
      "label": "Who, and what?"
     }
    ]
   },
   {
    "id": "personal",
    "title": "Your daily self",
    "fields": [
     {
      "id": "diet",
      "kind": "choice",
      "label": "What do you eat?"
     },
     {
      "id": "appetite",
      "kind": "choice",
      "label": "Your appetite"
     },
     {
      "id": "thirst",
      "kind": "choice",
      "label": "Your thirst"
     },
     {
      "id": "urine",
      "kind": "choice",
      "label": "Colour of your urine, usually"
     },
     {
      "id": "urineBurning",
      "kind": "bool",
      "label": "Any burning or discomfort passing it?"
     },
     {
      "id": "bowels",
      "kind": "choice",
      "label": "Your bowels"
     },
     {
      "id": "desires",
      "kind": "multi",
      "label": "What do you crave?"
     },
     {
      "id": "aversions",
      "kind": "multi",
      "label": "What can you not stand?"
     },
     {
      "id": "thermal",
      "kind": "choice",
      "label": "Heat and cold"
     },
     {
      "id": "sweat",
      "kind": "choice",
      "label": "How much do you sweat?"
     },
     {
      "id": "sleep",
      "kind": "choice",
      "label": "Your sleep"
     },
     {
      "id": "menstrual",
      "kind": "choice",
      "label": "Your periods"
     },
     {
      "id": "menstrualNotes",
      "kind": "long",
      "label": "Anything about your cycle a practitioner should know?"
     }
    ]
   },
   {
    "id": "mind",
    "title": "How you are in yourself",
    "fields": [
     {
      "id": "disposition",
      "kind": "choice",
      "label": "Left to yourself, are you more inward or more outward?"
     },
     {
      "id": "expression",
      "kind": "choice",
      "label": "When something upsets you"
     },
     {
      "id": "consolation",
      "kind": "choice",
      "label": "When someone comforts you while you are upset, it"
     },
     {
      "id": "weeping",
      "kind": "choice",
      "label": "Crying comes"
     },
     {
      "id": "fears",
      "kind": "multi",
      "label": "Do any of these sit with you?"
     },
     {
      "id": "anger",
      "kind": "choice",
      "label": "Your anger"
     }
    ]
   },
   {
    "id": "history",
    "title": "Things that were hard",
    "fields": [
     {
      "id": "hardExperiences",
      "kind": "multi",
      "label": "Has anything here been part of your life?"
     },
     {
      "id": "hardNotes",
      "kind": "long",
      "label": "Anything you want your practitioner to know before you meet"
     },
     {
      "id": "stillAffects",
      "kind": "scale",
      "label": "How much does it still reach you today?",
      "max": 4,
      "ends": [
       "Not at all",
       "A great deal"
      ]
     }
    ]
   }
  ]
 },
 "ayurveda": {
  "label": "Ayurveda",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "concern",
    "title": "What brings you here",
    "fields": [
     {
      "id": "concern",
      "kind": "long",
      "label": "What would you like help with?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been there?"
     },
     {
      "id": "treatedBefore",
      "kind": "bool",
      "label": "Have you been treated for this before?"
     },
     {
      "id": "currentMedicines",
      "kind": "long",
      "label": "Anything you are taking now"
     }
    ]
   },
   {
    "id": "prakriti",
    "title": "Your constitution",
    "fields": [
     {
      "id": "frame",
      "kind": "choice",
      "label": "Your build"
     },
     {
      "id": "skin",
      "kind": "choice",
      "label": "Your skin"
     },
     {
      "id": "hair",
      "kind": "choice",
      "label": "Your hair"
     },
     {
      "id": "appetite",
      "kind": "choice",
      "label": "Your appetite"
     },
     {
      "id": "temperature",
      "kind": "choice",
      "label": "Weather you cannot bear"
     },
     {
      "id": "sleepQuality",
      "kind": "choice",
      "label": "Your sleep"
     },
     {
      "id": "temperament",
      "kind": "choice",
      "label": "Under pressure you become"
     },
     {
      "id": "memory",
      "kind": "choice",
      "label": "Your memory"
     }
    ]
   },
   {
    "id": "agni",
    "title": "Digestion",
    "fields": [
     {
      "id": "digestion",
      "kind": "choice",
      "label": "After a full meal you feel"
     },
     {
      "id": "koshta",
      "kind": "choice",
      "label": "Your bowel movement"
     },
     {
      "id": "water",
      "kind": "choice",
      "label": "Water in a day"
     },
     {
      "id": "tastes",
      "kind": "multi",
      "label": "Tastes you reach for"
     }
    ]
   },
   {
    "id": "dinacharya",
    "title": "Your daily rhythm",
    "fields": [
     {
      "id": "wakeTime",
      "kind": "choice",
      "label": "You usually wake"
     },
     {
      "id": "sleepTime",
      "kind": "choice",
      "label": "You usually sleep"
     },
     {
      "id": "mealRegularity",
      "kind": "choice",
      "label": "Your meals"
     },
     {
      "id": "movement",
      "kind": "choice",
      "label": "Movement or exercise"
     },
     {
      "id": "stressLevel",
      "kind": "scale",
      "label": "Your stress, most days",
      "max": 4,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     }
    ]
   },
   {
    "id": "artava",
    "title": "Cycle and reproductive health",
    "fields": [
     {
      "id": "cycleRegularity",
      "kind": "choice",
      "label": "Your cycle"
     },
     {
      "id": "flow",
      "kind": "choice",
      "label": "Your flow"
     },
     {
      "id": "cyclePain",
      "kind": "scale",
      "label": "Period pain",
      "max": 4,
      "ends": [
       "None",
       "Severe"
      ]
     },
     {
      "id": "gynaeNotes",
      "kind": "long",
      "label": "Anything else about your reproductive health"
     }
    ]
   }
  ]
 },
 "yoga": {
  "label": "Yoga",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "goals",
    "title": "What are you hoping for?",
    "fields": [
     {
      "id": "yogaGoals",
      "kind": "multi",
      "label": "Pick what fits"
     },
     {
      "id": "yogaBefore",
      "kind": "choice",
      "label": "Have you done yoga before?"
     },
     {
      "id": "move",
      "kind": "choice",
      "label": "How active are you?"
     }
    ]
   },
   {
    "id": "body",
    "title": "Your body",
    "fields": [
     {
      "id": "sore",
      "kind": "multi",
      "label": "Trouble with any of these?"
     },
     {
      "id": "yogaSafety",
      "kind": "multi",
      "label": "Do any of these apply?"
     },
     {
      "id": "pregState",
      "kind": "choice",
      "label": "Pregnancy"
     },
     {
      "id": "yogaNote",
      "kind": "long",
      "label": "Anything else your teacher should know?"
     }
    ]
   }
  ]
 },
 "reiki": {
  "label": "Reiki",
  "sections": [
   {
    "id": "safety",
    "title": "First, is this an emergency?",
    "fields": [
     {
      "id": "redFlags",
      "kind": "multi",
      "label": "Is any of this happening right now?"
     }
    ]
   },
   {
    "id": "goals",
    "title": "What would you like from it?",
    "fields": [
     {
      "id": "reikiGoals",
      "kind": "multi",
      "label": "Pick what fits"
     },
     {
      "id": "reikiWhy",
      "kind": "long",
      "label": "Anything you want the practitioner to know?"
     }
    ]
   },
   {
    "id": "now",
    "title": "How are you these days?",
    "fields": [
     {
      "id": "stressNow",
      "kind": "scale",
      "label": "Stress",
      "max": 10,
      "ends": [
       "Settled",
       "Overwhelming"
      ]
     },
     {
      "id": "energyNow",
      "kind": "scale",
      "label": "Energy",
      "max": 10,
      "ends": [
       "Empty",
       "Full"
      ]
     },
     {
      "id": "sleepNow",
      "kind": "choice",
      "label": "Sleep"
     }
    ]
   },
   {
    "id": "care",
    "title": "Your safety and comfort",
    "fields": [
     {
      "id": "treatment",
      "kind": "long",
      "label": "Medical treatment you are having now"
     },
     {
      "id": "limits",
      "kind": "text",
      "label": "Any position or movement that hurts?"
     },
     {
      "id": "pregNow",
      "kind": "bool",
      "label": "Are you pregnant?"
     },
     {
      "id": "touch",
      "kind": "choice",
      "label": "Would you like a session with touch?"
     },
     {
      "id": "avoidAreas",
      "kind": "text",
      "label": "Areas to avoid"
     }
    ]
   }
  ]
 },
 "counselling": {
  "label": "Samadhana counselling",
  "sections": [
   {
    "id": "background",
    "title": "A little about your days",
    "fields": [
     {
      "id": "education",
      "kind": "text",
      "label": "Education"
     },
     {
      "id": "occupation",
      "kind": "text",
      "label": "Occupation"
     }
    ]
   },
   {
    "id": "problem",
    "title": "What brings you here",
    "fields": [
     {
      "id": "problem",
      "kind": "long",
      "label": "What is troubling you?"
     },
     {
      "id": "duration",
      "kind": "choice",
      "label": "How long has it been this way?"
     },
     {
      "id": "onset",
      "kind": "long",
      "label": "How did it start? Was there an event, or a strain?"
     }
    ]
   },
   {
    "id": "stress",
    "title": "What is pressing on you",
    "fields": [
     {
      "id": "stressFactors",
      "kind": "multi",
      "label": "What weighs on your mind most?"
     },
     {
      "id": "stressNote",
      "kind": "long",
      "label": "Anything you would rather write than tick?"
     }
    ]
   },
   {
    "id": "physical",
    "title": "Your body",
    "fields": [
     {
      "id": "physicalIllness",
      "kind": "bool",
      "label": "Do you have any physical illness?"
     },
     {
      "id": "physicalWhat",
      "kind": "text",
      "label": "If yes, what?"
     }
    ]
   },
   {
    "id": "family",
    "title": "Your family",
    "fields": [
     {
      "id": "familyDetails",
      "kind": "long",
      "label": "Tell us about the people you live with"
     },
     {
      "id": "familyHistory",
      "kind": "bool",
      "label": "Has anyone in your family had a mental health difficulty?"
     }
    ]
   },
   {
    "id": "previous",
    "title": "Have you looked for help before?",
    "fields": [
     {
      "id": "earlierConsult",
      "kind": "bool",
      "label": "Have you consulted anyone about this before?"
     },
     {
      "id": "earlierWhere",
      "kind": "text",
      "label": "If yes, where, and roughly when?"
     },
     {
      "id": "earlierMedicines",
      "kind": "long",
      "label": "What medicines were you given, if any?"
     }
    ]
   },
   {
    "id": "srq",
    "title": "Twenty short questions",
    "fields": [
     {
      "id": "srq1",
      "kind": "bool",
      "label": "Do you often have headaches?"
     },
     {
      "id": "srq2",
      "kind": "bool",
      "label": "Is your appetite less?"
     },
     {
      "id": "srq3",
      "kind": "bool",
      "label": "Do you have trouble sleeping — not falling asleep, or waking through the night?"
     },
     {
      "id": "srq4",
      "kind": "bool",
      "label": "Are you frightened by small things?"
     },
     {
      "id": "srq5",
      "kind": "bool",
      "label": "Do your hands and legs tremble?"
     },
     {
      "id": "srq6",
      "kind": "bool",
      "label": "Do you feel tense or anxious, or worry a great deal?"
     },
     {
      "id": "srq7",
      "kind": "bool",
      "label": "Is your digestion poor?"
     },
     {
      "id": "srq8",
      "kind": "bool",
      "label": "Do you find it hard to think clearly and easily?"
     },
     {
      "id": "srq9",
      "kind": "bool",
      "label": "Do you feel low or unhappy?"
     },
     {
      "id": "srq10",
      "kind": "bool",
      "label": "Do you get angry more than usual?"
     },
     {
      "id": "srq11",
      "kind": "bool",
      "label": "Is your daily work suffering?"
     },
     {
      "id": "srq12",
      "kind": "bool",
      "label": "Do you find it difficult to make decisions?"
     },
     {
      "id": "srq13",
      "kind": "bool",
      "label": "Do you feel your family does not care for you properly?"
     },
     {
      "id": "srq14",
      "kind": "bool",
      "label": "Do you feel unable to play a useful part in life?"
     },
     {
      "id": "srq15",
      "kind": "bool",
      "label": "Have you lost interest in things?"
     },
     {
      "id": "srq16",
      "kind": "bool",
      "label": "Do you feel that you are useless or worthless?"
     },
     {
      "id": "srq17",
      "kind": "bool",
      "label": "Has the thought of ending your life been on your mind?"
     },
     {
      "id": "srq18",
      "kind": "bool",
      "label": "Do you feel tired all the time?"
     },
     {
      "id": "srq19",
      "kind": "bool",
      "label": "Do you have an uncomfortable feeling in your stomach?"
     },
     {
      "id": "srq20",
      "kind": "bool",
      "label": "Do you have severe weakness, or pain in your limbs or body?"
     }
    ]
   }
  ]
 }
};
