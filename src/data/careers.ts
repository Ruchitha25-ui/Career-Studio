import type { CareerDefinition, SchoolSubject, SkillPillar } from '../types/career';

export const SCHOOL_SUBJECTS: {
  name: SchoolSubject;
  focusLabel: string;
  plainIntro: string;
  imageUrl: string;
  intermediateTopics: string[];
}[] = [
  {
    name: 'Physics',
    focusLabel: 'Motion, Electricity & Forces',
    plainIntro:
      'Explains how machines transfer force, how electricity flows safely through wires, and how rockets overcome gravity and air resistance.',
    imageUrl: '/src/assets/images/subject_physics_optics_1796303416414.jpg',
    intermediateTopics: [
      'Newton’s Laws, Torque & Gear Motion',
      'Ohm’s Law & Household Circuits',
      'Semiconductors & Digital Switching',
      'Aerodynamics, Lift & Drag',
      'Statics, Balance & Optics',
    ],
  },
  {
    name: 'Mathematics',
    focusLabel: 'Geometry, Calculus & Logic',
    plainIntro:
      'Gives you the exact tools to measure building spaces, calculate launch angles, scale gear speeds, and write bug-free conditions.',
    imageUrl: '/src/assets/images/subject_math_geometry_1796303417058.jpg',
    intermediateTopics: [
      'Geometry, Area & Floorplan Scale',
      'Trigonometry & Sun/Launch Angles',
      'Calculus & Rate of Change',
      'Boolean Logic & Inequalities',
      'Ratios, Proportions & Budgeting',
    ],
  },
  {
    name: 'Chemistry',
    focusLabel: 'Reactions, Buffers & Materials',
    plainIntro:
      'Helps doctors read blood acidity, biotech teams keep reactions productive, and engineers pick heat-safe materials.',
    imageUrl: '/src/assets/images/studio_aerospace_biotech_1796302699040.jpg',
    intermediateTopics: [
      'Acids, Bases & Blood pH Buffers',
      'Reaction Speed & Temperature Curves',
      'Electrolytes & Ion Balance',
      'Biochemistry & Protein Stability',
    ],
  },
  {
    name: 'Biology',
    focusLabel: 'Human Body, DNA & Cells',
    plainIntro:
      'Powers medical diagnosis by showing how lungs, hearts, and cells work—and lets scientists edit genes to make medicines.',
    imageUrl: '/src/assets/images/studio_biotech_crispr_1796303416609.jpg',
    intermediateTopics: [
      'Breathing, Oxygen & Heart Physiology',
      'Body Balance (Homeostasis)',
      'DNA & RNA Base Pairing',
      'Enzymes & Cell Growth',
    ],
  },
  {
    name: 'Computer Science',
    focusLabel: 'Coding, Logic & Microchips',
    plainIntro:
      'Teaches step-by-step problem solving, finding bugs in software, and wiring microscopic logic gates inside computer chips.',
    imageUrl: '/src/assets/images/studio_chip_designer_1796302698128.jpg',
    intermediateTopics: [
      'Loops, Conditions & Code Tracing',
      'Fast Searching & Edge-Case Testing',
      'Logic Gates (AND, OR, XOR) & Binary',
      'Timing & System Reliability',
    ],
  },
];

export const SKILL_PILLAR_LABELS: Record<SkillPillar, { label: string; description: string }> = {
  analytical: {
    label: 'Problem-Solving Logic',
    description: 'Finding errors step by step and testing edge cases.',
  },
  spatial: {
    label: 'Space & Layout Design',
    description: 'Arranging rooms, daylight, and physical structures.',
  },
  systems: {
    label: 'Circuits & Machines',
    description: 'Working with electrical wiring, gears, and chip hardware.',
  },
  lifescience: {
    label: 'Health & Life Sciences',
    description: 'Reading body vitals, lab results, and DNA/protein science.',
  },
  optimization: {
    label: 'Fine-Tuning & Balance',
    description: 'Hitting targets while staying within safety and heat limits.',
  },
};

export const CAREERS: CareerDefinition[] = [
  {
    id: 'doctor',
    title: 'Doctor',
    roleSubtitle: 'Clinical Diagnostician',
    category: 'Healthcare & Medicine',
    summary:
      'Check patient vitals, choose smart lab tests, figure out what is causing their symptoms, and pick the safest treatment.',
    simulationTitle: 'Patient Checkup & Diagnosis Lab',
    simulationGoal:
      'Use up to 3 lab tests to find the real cause behind the symptoms, then select the right diagnosis and treatment.',
    quickSteps: [
      'Read the patient’s story and watch their live heart & oxygen numbers.',
      'Order up to 3 lab tests that give the clearest clues.',
      'Pick the matching diagnosis and treatment, then click Confirm.',
    ],
    imageUrl: '/src/assets/images/studio_doctor_diagnostics_1796302696558.jpg',
    skillWeights: {
      analytical: 0.25,
      spatial: 0.05,
      systems: 0.1,
      lifescience: 0.45,
      optimization: 0.15,
    },
    primarySubjects: ['Biology', 'Chemistry'],
    subjectConnections: [
      {
        subject: 'Biology',
        gradeTag: 'Grades 10–12 Biology',
        topic: 'Breathing, Heart & Oxygen Delivery',
        howUsedOnJob:
          'Doctors check blood oxygen (SpO2) and breathing rate to see if air is reaching the lungs properly.',
        formulaOrConcept: 'Hb + 4O2 ⇌ Hb(O2)4',
      },
      {
        subject: 'Chemistry',
        gradeTag: 'Grades 11–12 Chemistry',
        topic: 'Blood pH & Acid-Base Balance',
        howUsedOnJob:
          'Reading blood pH and electrolytes tells doctors if the body’s chemical balance is off.',
        formulaOrConcept: 'pH = 6.1 + log([HCO3⁻] / 0.03·PaCO2)',
      },
    ],
    outlookNote: 'Great if you enjoy helping people directly and solving medical mysteries.',
    dailyTasks: [
      'Check heart rate, blood pressure, oxygen level, and temperature',
      'Choose the most helpful lab tests without wasting time',
      'Pick safe treatments tailored to each patient',
    ],
  },
  {
    id: 'architect',
    title: 'Architect',
    roleSubtitle: 'Building & Space Designer',
    category: 'Architecture & Design',
    summary:
      'Plan building floorplans on a grid so rooms fit together smoothly, get plenty of natural sunlight, and stay structurally safe.',
    simulationTitle: 'Floorplan & Sunlight Studio',
    simulationGoal:
      'Place all required rooms, connect them cleanly, add south-facing windows, and use columns if a roof span gets too wide.',
    quickSteps: [
      'Pick a room type above the grid and click squares to place it.',
      'Click the bottom wall buttons to add sunny windows.',
      'Watch the checklist on the right turn green, then click Submit.',
    ],
    imageUrl: '/src/assets/images/studio_architect_drafting_1796302695789.jpg',
    skillWeights: {
      analytical: 0.15,
      spatial: 0.45,
      systems: 0.15,
      lifescience: 0.05,
      optimization: 0.2,
    },
    primarySubjects: ['Mathematics', 'Physics'],
    subjectConnections: [
      {
        subject: 'Mathematics',
        gradeTag: 'Grades 9–12 Geometry & Trig',
        topic: 'Room Areas, Scale & Sun Angles',
        howUsedOnJob:
          'Measuring square meters for every room and angling windows to catch winter sunlight.',
        formulaOrConcept: 'tan(θ) = Opposite / Overhang Depth',
      },
      {
        subject: 'Physics',
        gradeTag: 'Grades 11–12 Physics',
        topic: 'Balance & Weight Support (Statics)',
        howUsedOnJob:
          'Placing support columns so wide roofs do not sag or overload.',
        formulaOrConcept: 'ΣF = 0, Στ = 0',
      },
    ],
    outlookNote: 'Great if you like drawing spaces, geometry, and blending art with structure.',
    dailyTasks: [
      'Organize entrances, work rooms, and utilities so people move easily',
      'Bring natural daylight into the rooms people use most',
      'Place structural support columns safely',
    ],
  },
  {
    id: 'software-engineer',
    title: 'Software Engineer',
    roleSubtitle: 'Code & App Problem Solver',
    category: 'Software & Tech',
    summary:
      'Step through code line by line, watch how numbers change in real time, and fix the broken logic so every test passes.',
    simulationTitle: 'Code Stepper & Bug Fixer',
    simulationGoal:
      'Trace how the program runs, spot the buggy line, and choose the clean code fix that passes all 4 tests.',
    quickSteps: [
      'Click "Step Execution" to watch the variables change line by line.',
      'Notice where the highlighted "Suspect line" makes the wrong choice.',
      'Choose the best replacement line on the right and click Run Test Suite.',
    ],
    imageUrl: '/src/assets/images/studio_software_engineer_1796303416138.jpg',
    skillWeights: {
      analytical: 0.45,
      spatial: 0.1,
      systems: 0.2,
      lifescience: 0.0,
      optimization: 0.25,
    },
    primarySubjects: ['Computer Science', 'Mathematics'],
    subjectConnections: [
      {
        subject: 'Computer Science',
        gradeTag: 'Grades 10–12 CS',
        topic: 'Loops, Conditions & Testing',
        howUsedOnJob:
          'Checking off-by-one bugs and tricky edge cases before apps go out to users.',
        formulaOrConcept: 'O(log n) vs O(n²)',
      },
      {
        subject: 'Mathematics',
        gradeTag: 'Grades 10–12 Discrete Math',
        topic: 'Logic & Inequalities (<, <=, AND, OR)',
        howUsedOnJob:
          'Writing exact comparisons so programs handle empty lists and boundary numbers.',
        formulaOrConcept: '¬(A ∧ B) ≡ (¬A) ∨ (¬B)',
      },
    ],
    outlookNote: 'Great if you enjoy logic puzzles, step-by-step thinking, and building digital tools.',
    dailyTasks: [
      'Follow how data moves through code to spot errors',
      'Fix edge-case bugs without breaking existing features',
      'Run automated test checks before shipping updates',
    ],
  },
  {
    id: 'mechanical-engineer',
    title: 'Mechanical Engineer',
    roleSubtitle: 'Machines & Motion Designer',
    category: 'Mechanical Engineering',
    summary:
      'Connect interlocking gears and choose strong metals to turn motor speed into lifting power without overheating.',
    simulationTitle: 'Gearbox & Strength Lab',
    simulationGoal:
      'Adjust the 4 gear sliders and pick a shaft metal so output force, speed, strength, and temperature all stay in target.',
    quickSteps: [
      'Slide the gear teeth numbers to balance speed (RPM) and twisting force (Torque).',
      'Pick a shaft metal strong enough for the load (Safety Factor ≥ 1.5×).',
      'Check that all 4 targets look good, then click Run Dynamometer Test.',
    ],
    imageUrl: '/src/assets/images/studio_mechanical_gears_1796302697437.jpg',
    skillWeights: {
      analytical: 0.15,
      spatial: 0.2,
      systems: 0.35,
      lifescience: 0.0,
      optimization: 0.3,
    },
    primarySubjects: ['Physics', 'Mathematics'],
    subjectConnections: [
      {
        subject: 'Physics',
        gradeTag: 'Grades 11–12 Physics',
        topic: 'Torque, Spinning Speed & Heat',
        howUsedOnJob:
          'Trading high motor speed for strong lifting force using interlocking gears.',
        formulaOrConcept: 'τ_out = τ_in · (N2/N1) · (N4/N3)',
      },
      {
        subject: 'Mathematics',
        gradeTag: 'Grades 9–12 Algebra & Calculus',
        topic: 'Ratios & Safety Margins',
        howUsedOnJob:
          'Multiplying gear ratios and checking how much extra strength a metal part has.',
        formulaOrConcept: 'Safety Factor = Material Limit / Load',
      },
    ],
    outlookNote: 'Great if you love machines, robotics, cars, and figuring out how moving parts work.',
    dailyTasks: [
      'Design gear trains for robots, conveyors, and electric vehicles',
      'Pick metals that handle heavy forces safely',
      'Prevent moving parts from getting too hot',
    ],
  },
  {
    id: 'electrician',
    title: 'Electrician',
    roleSubtitle: 'Wiring & Power Specialist',
    category: 'Electrical Trades & Power',
    summary:
      'Wire outlets safely, measure voltage and current on a meter, and split appliances across circuit breakers so nothing trips.',
    simulationTitle: 'Breaker Panel & Wiring Lab',
    simulationGoal:
      'Select Parallel wiring and assign each appliance to Breaker A or Breaker B so neither circuit goes over its safe amperage.',
    quickSteps: [
      'Select "Parallel Bus" so every outlet receives full 120V power.',
      'Click Breaker A or Breaker B next to each appliance to balance the load.',
      'Watch the meter stay green ("NOMINAL"), then click Run Safety Inspection.',
    ],
    imageUrl: '/src/assets/images/studio_electrician_workbench_1796303415390.jpg',
    skillWeights: {
      analytical: 0.2,
      spatial: 0.15,
      systems: 0.45,
      lifescience: 0.0,
      optimization: 0.2,
    },
    primarySubjects: ['Physics', 'Mathematics'],
    subjectConnections: [
      {
        subject: 'Physics',
        gradeTag: 'Grades 10–12 Physics',
        topic: 'Parallel Circuits & Ohm’s Law',
        howUsedOnJob:
          'Wiring outlets in parallel keeps voltage steady at 120V while preventing overloaded wires.',
        formulaOrConcept: 'Power = Voltage × Current (P = V·I)',
      },
      {
        subject: 'Mathematics',
        gradeTag: 'Grades 9–11 Algebra',
        topic: 'Adding Loads & 80% Safety Limits',
        howUsedOnJob:
          'Adding up amps across appliances to keep each breaker under 80% of its max limit.',
        formulaOrConcept: 'Total Amps = Sum of (Watts / 120V)',
      },
    ],
    outlookNote: 'Great if you like hands-on electrical troubleshooting, safety, and real-world tools.',
    dailyTasks: [
      'Plan safe wiring routes for lights and heavy appliances',
      'Test voltage and current using a digital multimeter',
      'Balance electrical panels so breakers never trip',
    ],
  },
  {
    id: 'chip-designer',
    title: 'Chip Designer',
    roleSubtitle: 'Microchip Logic Architect',
    category: 'Semiconductors & Hardware',
    summary:
      'Combine tiny digital logic gates on silicon to match a target binary truth table within a strict speed budget.',
    simulationTitle: 'Logic Gate & Chip Speed Lab',
    simulationGoal:
      'Pick the right logic gates (AND, OR, XOR, NAND, NOR) so every row in the truth table matches and signal delay stays under the limit.',
    quickSteps: [
      'Click gate buttons (AND, OR, XOR, etc.) in each Stage box on the left.',
      'Watch the Truth Table on the right—rows turn green when "Your Out" matches "Target".',
      'Keep Critical Path Delay under the clock limit, then click Verify Silicon Timing.',
    ],
    imageUrl: '/src/assets/images/studio_chip_designer_1796302698128.jpg',
    skillWeights: {
      analytical: 0.35,
      spatial: 0.15,
      systems: 0.3,
      lifescience: 0.0,
      optimization: 0.2,
    },
    primarySubjects: ['Computer Science', 'Physics'],
    subjectConnections: [
      {
        subject: 'Computer Science',
        gradeTag: 'Grades 11–12 CS',
        topic: 'Binary Truth Tables & Logic Gates',
        howUsedOnJob:
          'Building the math and decision blocks inside CPUs using 1s and 0s.',
        formulaOrConcept: 'A XOR B = (A AND NOT B) OR (NOT A AND B)',
      },
      {
        subject: 'Physics',
        gradeTag: 'Grade 12 Semiconductor Physics',
        topic: 'Transistor Switching Speed',
        howUsedOnJob:
          'Choosing fast gates so electrical signals finish before the next processor tick.',
        formulaOrConcept: 'Max Clock Speed = 1 / Total Delay',
      },
    ],
    outlookNote: 'Great if you are curious how smartphones, graphics cards, and AI processors actually think.',
    dailyTasks: [
      'Test every 0/1 input combination in truth tables',
      'Shorten the longest signal path to make chips faster',
      'Use fewer, simpler gates to save silicon space and power',
    ],
  },
  {
    id: 'aerospace-engineer',
    title: 'Aerospace Engineer',
    roleSubtitle: 'Rocket & Flight Designer',
    category: 'Aerospace & Flight',
    summary:
      'Tune rocket engine power, fuel weight, nose cone shape, and launch angle to reach target altitude safely.',
    simulationTitle: 'Rocket Trajectory & Flight Lab',
    simulationGoal:
      'Aim the flight arc into the green target altitude band while keeping G-forces and air pressure (Max-Q) within safe limits.',
    quickSteps: [
      'Move the Thrust, Fuel, and Pitch Angle sliders to shape the launch arc.',
      'Pick a streamlined Nose Fairing to cut through the air with less drag.',
      'Line up the arc inside the green altitude band, then click Simulate Launch.',
    ],
    imageUrl: '/src/assets/images/studio_aerospace_flight_1796303415466.jpg',
    skillWeights: {
      analytical: 0.25,
      spatial: 0.2,
      systems: 0.25,
      lifescience: 0.0,
      optimization: 0.3,
    },
    primarySubjects: ['Physics', 'Mathematics'],
    subjectConnections: [
      {
        subject: 'Physics',
        gradeTag: 'Grades 11–12 Physics',
        topic: 'Rocket Thrust, Gravity & Air Drag',
        howUsedOnJob:
          'Balancing upward engine push against gravity and air resistance at high speed.',
        formulaOrConcept: 'Net Force = Thrust − Weight − Air Drag',
      },
      {
        subject: 'Mathematics',
        gradeTag: 'Grades 11–12 Calculus & Vectors',
        topic: 'Launch Angles & Curved Paths',
        howUsedOnJob:
          'Using sine and cosine of the launch angle to predict peak altitude and landing distance.',
        formulaOrConcept: 'Vertical Speed = v·sin(θ) − g·t',
      },
    ],
    outlookNote: 'Great if you are excited by spacecraft, planes, physics equations, and flight simulation.',
    dailyTasks: [
      'Test how weight and engine thrust change peak altitude',
      'Shape aircraft and rocket noses to lower air resistance',
      'Keep peak forces safe for onboard instruments',
    ],
  },
  {
    id: 'biotech-researcher',
    title: 'Biotech Researcher',
    roleSubtitle: 'Genetics & Lab Scientist',
    category: 'Biotechnology & Genetics',
    summary:
      'Match RNA sequences to target DNA strands and dial in bioreactor temperature and acidity (pH) to grow useful proteins.',
    simulationTitle: 'DNA Pairing & Bioreactor Lab',
    simulationGoal:
      'Pair all 8 RNA bases accurately with the DNA target, then adjust temperature and pH for high protein yield without overheating.',
    quickSteps: [
      'Click the bottom letter buttons to pair RNA with DNA (A↔U, T↔A, C↔G, G↔C).',
      'Slide Temperature and pH to raise the Protein Yield bar above 82%.',
      'Make sure it does not overheat ("DENATURED"), then click Harvest & Measure Yield.',
    ],
    imageUrl: '/src/assets/images/studio_biotech_crispr_1796303416609.jpg',
    skillWeights: {
      analytical: 0.25,
      spatial: 0.05,
      systems: 0.1,
      lifescience: 0.45,
      optimization: 0.15,
    },
    primarySubjects: ['Biology', 'Chemistry'],
    subjectConnections: [
      {
        subject: 'Biology',
        gradeTag: 'Grades 11–12 Molecular Biology',
        topic: 'DNA & RNA Base Pairing',
        howUsedOnJob:
          'Matching exact genetic letters so CRISPR tools target the right gene.',
        formulaOrConcept: 'DNA A-T-C-G → RNA U-A-G-C',
      },
      {
        subject: 'Chemistry',
        gradeTag: 'Grades 11–12 Chemistry',
        topic: 'Temperature, pH & Enzyme Speed',
        howUsedOnJob:
          'Keeping liquid cultures at the sweet spot where reactions run fast without damaging proteins.',
        formulaOrConcept: 'Reaction Rate rises with T until unfolding',
      },
    ],
    outlookNote: 'Great if you love biology labs, genetics, chemistry, and discovering new medicines.',
    dailyTasks: [
      'Design matching genetic guide sequences',
      'Tune temperature and pH inside lab bioreactors',
      'Measure and improve active medicine or protein output',
    ],
  },
];

export function getCareerById(id: string): CareerDefinition | undefined {
  return CAREERS.find((c) => c.id === id);
}
