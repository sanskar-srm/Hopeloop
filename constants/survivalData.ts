export const survivalData = [
  {
    id: "1",
    keywords: ["bleeding", "cut", "wound", "blood", "injury"],
    title: "Stop Bleeding (Critical First Aid)",
    severity: "high",
    content:
`STEP-BY-STEP:
1. Apply firm direct pressure using cloth, bandage, or hand.
2. If bleeding continues, add more cloth — DO NOT remove old one.
3. Elevate injured area above heart level if possible.
4. If severe, apply pressure to artery points.

DO:
✔ Use clean cloth or sterile bandage
✔ Keep pressure constant for at least 10 minutes

DON'T:
✖ Do not remove clotting blood
✖ Do not wash deep wounds immediately

EMERGENCY:
If bleeding is heavy and not stopping → this is life-threatening. Seek help immediately.`
  },

  {
    id: "2",
    keywords: ["water", "drink", "thirst", "dehydration", "purify"],
    title: "Safe Drinking Water",
    severity: "high",
    content:
`STEP-BY-STEP:
1. Boil water for at least 1 minute (kills bacteria & viruses).
2. If boiling not possible:
   - Use purification tablets OR
   - Filter through cloth and let settle
3. Store in clean container with lid

DO:
✔ Prefer flowing water over stagnant water
✔ Drink small amounts regularly

DON'T:
✖ Avoid dirty, smelly, or colored water
✖ Do not drink seawater

TIP:
Clear water is NOT always safe — always purify.`
  },

  {
    id: "3",
    keywords: ["fire", "warmth", "heat", "cold"],
    title: "Build a Fire (Survival Priority)",
    severity: "medium",
    content:
`STEP-BY-STEP:
1. Collect tinder (dry leaves, paper, grass)
2. Add kindling (small sticks)
3. Add fuel wood (larger branches)
4. Ignite using match, lighter, or spark
5. Maintain airflow

DO:
✔ Build fire in sheltered area
✔ Keep backup tinder dry

DON'T:
✖ Do not light fire in enclosed space
✖ Avoid wet wood

TIP:
Fire = warmth + cooking + signaling + protection`
  },

  {
    id: "4",
    keywords: ["lost", "direction", "navigation", "way"],
    title: "Find Direction When Lost",
    severity: "medium",
    content:
`STEP-BY-STEP:
1. Stay calm and STOP moving randomly
2. Use sun:
   - Sun rises East, sets West
3. Follow water streams → leads to civilization
4. Mark your path to avoid circles

DO:
✔ Stay in one place if rescue likely
✔ Use landmarks

DON'T:
✖ Do not wander aimlessly
✖ Avoid dense unknown terrain

TIP:
Most lost people worsen situation by moving too much`
  },

  {
    id: "5",
    keywords: ["food", "eat", "hunger", "survive"],
    title: "Find Food Safely",
    severity: "low",
    content:
`STEP-BY-STEP:
1. Prioritize water before food
2. Look for:
   - Fruits you recognize
   - Nuts
   - Fish or insects
3. Cook food if possible

DO:
✔ Eat small amounts first
✔ Observe animals (they know safe food)

DON'T:
✖ Avoid unknown berries
✖ Avoid plants with milky sap or bitter taste

TIP:
Humans can survive weeks without food but only days without water`
  },

  // 🔥 ADVANCED MEDICAL

  {
    id: "6",
    keywords: ["burn", "fire injury", "hot"],
    title: "Treat Burns Properly",
    severity: "high",
    content:
`STEP-BY-STEP:
1. Cool burn under running water (10–20 minutes)
2. Remove tight items (rings, clothing near burn)
3. Cover with sterile cloth

DO:
✔ Use clean cool water
✔ Keep area protected

DON'T:
✖ Do not apply ice directly
✖ Do not apply oil, butter, toothpaste

EMERGENCY:
Large or deep burns need urgent medical care`
  },

  {
    id: "7",
    keywords: ["fracture", "broken", "bone"],
    title: "Handle Fractures",
    severity: "high",
    content:
`STEP-BY-STEP:
1. Do not move injured part
2. Immobilize using splint (stick, board)
3. Tie gently with cloth

DO:
✔ Keep limb supported
✔ Reduce movement

DON'T:
✖ Do not try to realign bone
✖ Avoid unnecessary movement

TIP:
Pain + swelling + deformity = likely fracture`
  },

  {
    id: "8",
    keywords: ["snake", "bite", "poison"],
    title: "Snake Bite Response",
    severity: "critical",
    content:
`STEP-BY-STEP:
1. Stay calm (panic spreads venom faster)
2. Keep bitten limb still and below heart level
3. Remove tight items (rings, clothes)
4. Seek medical help immediately

DO:
✔ Keep victim still
✔ Note snake color if safe

DON'T:
✖ Do NOT suck venom
✖ Do NOT cut wound
✖ Do NOT apply ice

EMERGENCY:
This is life-threatening. Immediate treatment required.`
  },

  // 🔥 DISASTER INTELLIGENCE

  {
    id: "9",
    keywords: ["earthquake", "shake"],
    title: "Earthquake Survival",
    severity: "critical",
    content:
`STEP-BY-STEP:
1. DROP to ground
2. COVER under table or sturdy object
3. HOLD until shaking stops

DO:
✔ Stay indoors if already inside
✔ Move to open area if outside

DON'T:
✖ Do not run during shaking
✖ Avoid elevators

TIP:
Most injuries occur due to falling objects`
  },

  {
    id: "10",
    keywords: ["flood", "water", "rain"],
    title: "Flood Survival",
    severity: "critical",
    content:
`STEP-BY-STEP:
1. Move to higher ground immediately
2. Avoid walking in moving water
3. Turn off electricity if possible

DO:
✔ Stay informed via alerts
✔ Carry emergency kit

DON'T:
✖ Do not drive through water
✖ Avoid flooded bridges

TIP:
Even 6 inches of water can knock you down`
  },

  // 🔥 CONTINUE WITH SMART GENERATED DATA

  ...Array.from({ length: 90 }, (_, i) => ({
    id: `${11 + i}`,
    keywords: ["survival", "emergency", "help", `case${i}`],
    title: `Emergency Scenario ${i + 1}`,
    severity: i % 3 === 0 ? "high" : "medium",
    content:
`STEP-BY-STEP:
1. Stay calm and assess situation
2. Prioritize safety
3. Take controlled action

DO:
✔ Think before acting
✔ Conserve energy

DON'T:
✖ Panic
✖ Take unnecessary risks

TIP:
Good decisions save lives in emergencies`
  }))
];
