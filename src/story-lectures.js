const writing='https://owl.purdue.edu/owl/general_writing/academic_writing/establishing_arguments/research_and_evidence.html';
const stats='https://www.stat.purdue.edu/academic_programs/undergraduate/index.php?semester=Spring&year=2026';
const design='https://engineering.purdue.edu/Engr/Academics/Undergraduate/first-year-engineering/First-Year-Engineering-Students/required-course-descriptions';
const capstone='https://engineering.purdue.edu/ENE/News/Academics/Undergrad/MDE/capstone';

export const sharedLectures=[
  [[
    'A campus profile works best when readers can check your evidence. A dated observation or an attributed quote gives them something specific to verify.',
    'Which sentence gives a reader the strongest evidence about a crowded café?',
    'The counter served 42 customers between noon and 12:30 on Tuesday.',
    'Everyone knows this café is always crowded.',
    'The café seemed busier than usual.',
  ],writing],
  [[
    'When a survey sample comes from a single place or time, some groups can be overrepresented. Spread your observations across the groups you want to describe.',
    'Who would a survey outside the first morning lecture most likely miss?',
    'Students whose classes start later',
    'Students entering that morning lecture',
    'The students who stopped to answer',
  ],stats],
  [[
    'A controlled experiment keeps the other conditions as similar as possible. That lets you connect an observed difference to the factor you changed.',
    'To test how temperature affects dissolving speed, what should you keep the same?',
    'The amount of solute and the stirring method',
    'Only the water temperature',
    'Nothing, as long as the samples look alike',
  ],stats],
  [[
    'Design trade-offs are easier to evaluate when you define measurable criteria before comparing prototypes.',
    'Two scooter racks hold the same number of scooters. Which measurement helps compare how much sidewalk they leave clear?',
    'The remaining unobstructed width',
    'The number of sketches in the design file',
    'The date each prototype was built',
  ],design],
  [[
    'A capstone team translates a need into a requirement it can test. At the final review, show the measurements and compare them against that requirement.',
    'Which requirement can a team verify with a timed test?',
    'A student can set up the prototype in under 90 seconds.',
    'The prototype feels easy to set up.',
    'The team considers setup an important issue.',
  ],capstone],
  [[
    'Field research starts with observations you can check later. Keep the time and conditions alongside the raw counts, then explain your interpretation separately.',
    'Which field note would another researcher be best able to verify?',
    'At 09:10, eleven people entered the north doors in five minutes.',
    'The building was unusually busy this morning.',
    'Most students probably preferred the north doors.',
  ],writing],
];

const trackSources={
  fye:design,
  me:['https://engineering.purdue.edu/ME200/','https://engineering.purdue.edu/ME/Undergraduate/Files/Courses/me263.pdf'],
  ee:'https://engineering.purdue.edu/ECE/Academics/Undergraduates/UGO/CourseInfo/coursesUndergrad',
  cmpe:['https://engineering.purdue.edu/ece270/','https://engineering.purdue.edu/ECE/Academics/Undergraduates/UGO/CourseInfo/coursesLab'],
  aae:'https://engineering.purdue.edu/SFPL/about/courses',
  ce:'https://engineering.purdue.edu/Engr/Academics/Undergraduate/majors/2026-27/majors/CE_curriculum_map',
  che:'https://engineering.purdue.edu/Engr/Academics/Undergraduate/majors/2026-27/majors/CHE_curriculum_map',
  ie:'https://engineering.purdue.edu/IE/academics/academics/undergraduate/courses',
  bme:'https://engineering.purdue.edu/Engr/Academics/Undergraduate/majors/2025-26/majors/BME_curriculum_map',
  mse:['https://engineering.purdue.edu/MSE/academics/abet/requirements.html','https://engineering.purdue.edu/MSE/academics/courses/MSE23500'],
  cm:'https://polytechnic.purdue.edu/academics/construction-management',
  cs:['https://sswis.mypurdue.purdue.edu/CourseInsights/content/showCoursePage/1816','https://cs.purdue.edu/undergraduate/curriculum/bachelor.html'],
  ds:'https://www.cs.purdue.edu/academic-programs/courses/canonical/cs24200.html',
  econ:'https://new.business.purdue.edu/undergraduate/current-students/upper-division.php',
  nursing:'https://hhs.purdue.edu/undergraduate-majors/nursing-bachelor-of-science/',
  psych:'https://hhs.purdue.edu/undergraduate-students/honors-program/psychological-sciences/',
  av:'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak',
};

const trackLectures={
  fye:[
    ['A constraint is a limit your design must meet. A preference helps rank designs that already meet the constraints.','Which is a constraint for a ramp at an existing doorway?','The ramp must fit within the available floor space.','It would be nice if the ramp matched the wall.','The team would prefer to finish early.'],
    ['Use measured performance to validate a model or prototype before relying on it.','A model predicts a cart will stop within two meters. What should the team do next?','Measure stopping distances under the expected conditions.','Check whether the cart looks like the drawing.','Publish the model prediction as a measured result.'],
  ],
  me:[
    ['Energy can cross a system boundary as heat or work. In a closed system, mass stays inside the boundary.','Can energy enter a sealed tank when it is heated?','Yes, energy can cross the tank wall as heat.','No, a fixed amount of mass rules out heat transfer.','Only if liquid leaves the tank.'],
    ['A component that sees repeated loads can fail even when it survives one load. Testing should reflect how the part will actually be used.','Which test best matches a bracket used thousands of times?','A repeated-load test','A single measurement of its color','A photograph of the unloaded bracket'],
  ],
  ee:[
    ['At a circuit node, charge cannot continuously accumulate. Total current entering equals total current leaving.','Three amps flow into a node and one amp leaves through the first branch. What leaves the other branch?','Two amps','Three amps','Four amps'],
    ['Choose a meter connection that measures the quantity you need. Voltage compares two points, while current flows through a branch.','Which measurement directly gives the potential difference across a resistor?','A voltage reading between its two terminals','A current reading in a separate branch','The voltage at one terminal with no reference point'],
  ],
  cmpe:[
    ['Combinational logic depends on the current inputs. An AND gate requires both inputs to be high for its output to be high.','What does a two-input AND gate output for inputs 1 and 0?','0','1','It remembers its previous output.'],
    ['Embedded software often depends on the electrical state of its pins as well as the program. Start by checking simple hardware conditions.','An input pin changes value randomly with no switch connected. What should you check?','Whether the input needs a pull-up or pull-down','Whether the editor uses dark mode','Whether the source file has a shorter name'],
  ],
  aae:[
    ['A design mission describes what the aircraft must carry and how far it must go. Those requirements constrain early design decisions.','Which mission change would directly affect fuel planning?','A longer required flight range','A different paint color','A new name for the aircraft'],
    ['As angle of attack changes, lift and drag change. Beyond the stall angle, flow separation reduces the wing’s ability to produce lift.','Can you assume lift will keep rising at every larger angle of attack?','No, the wing can stall.','Yes, at any angle.','Only if the paint is smooth.'],
  ],
  ce:[
    ['A surveying benchmark ties separate measurements to a known reference. This lets teams compare elevations taken on different days.','Two crews need compatible elevations. Where should both begin?','A common benchmark','A separate arbitrary zero for each crew','The first point they happen to measure'],
    ['Bridge loads travel through structural members into supports. A model should account for where a load enters and how it reaches the ground.','Where does a bridge deck normally transfer its load next?','Into its supporting structure','Into the road markings','Into the air above the deck'],
  ],
  che:[
    ['A material balance tracks how much mass enters, leaves, and accumulates. At steady state, accumulation is zero.','A tank receives 8 kg per minute at steady state and has one outlet. How much mass leaves each minute?','8 kg','0 kg','16 kg'],
    ['Process design compares alternatives against practical limits such as energy use, throughput, and safe operating conditions.','Which change deserves a review before adoption?','A higher temperature that exceeds the equipment rating','A new label on a diagram','A different font for the meeting notes'],
  ],
  ie:[
    ['An optimization problem has a goal and constraints. A schedule that breaks a staffing rule is infeasible even if it is cheap.','Which schedule must be ruled out immediately?','One leaving a required shift empty','One costing a little more but meeting every staffing rule','One that uses a different spreadsheet layout'],
    ['A simulation is useful only if it approximates the real process closely enough for the decision at hand. Compare model output with observations.','Which observation could validate a line model?','Actual customer wait times','The font of the simulation tool','The name of the person running the model'],
  ],
  bme:[
    ['Biomedical design starts with the person using the device. A sensor that measures accurately on a bench must still work during intended use.','Which is the best follow-up test for a wearable that will be used while walking?','Compare its readings during walking against a reference.','Test only while the person sits perfectly still.','Try a nicer case color.'],
    ['Unwanted movement can disturb a biosignal. Compare with a reference or a baseline to identify motion artifacts.','An apparent spike occurs every time the sensor moves. What should you investigate first?','A motion artifact','A change in the display brightness','A missing patient name'],
  ],
  mse:[
    ['Processing can change a material’s internal structure even when its chemical composition stays the same. Structure can affect mechanical behavior.','Two steel specimens have the same composition but different heat treatments. What might differ?','Their hardness and microstructure','The definition of a kilogram','Their chemical element symbols'],
    ['Reliable characterization compares samples prepared and tested under the same conditions. Otherwise the procedure may explain the difference.','Which makes a strength comparison more reliable?','Prepare and test specimens using the same method.','Use a different sample shape without recording it.','Keep only the higher reading.'],
  ],
  cm:[
    ['Estimators turn quantities shown on the current plans into material and labor estimates. A revised drawing can change the quantity or scope.','A revised plan extends a wall by ten feet. What should you update first?','The wall quantity takeoff','The title of the bid package','The project’s past invoices'],
    ['A critical-path task has no scheduling float. A delay on it can push the project’s finish if nothing else changes.','A critical task slips by one day and there is no recovery plan. What happens to the planned finish?','It slips by one day.','It stays the same automatically.','It moves one day earlier.'],
  ],
  cs:[
    ['In object-oriented programming a class describes common state and behavior. Individual objects can have different values for that state.','Two Scooter objects have different battery levels. What does each battery level represent?','The state of its particular Scooter object','Two different programming languages','A value every object must share'],
    ['A stack removes the most recently added entry first. A queue removes the oldest entry first.','Which structure fits an undo history?','A stack','A queue','A set with no order'],
  ],
  ds:[
    ['Data cleaning means checking what values represent before modifying them. A blank may mean missing information, while zero can be a real measurement.','A blank ridership count comes from a sensor outage. How should you treat it initially?','As missing data','As a verified count of zero','As the largest observed count'],
    ['Training data fits the model. Held-out data estimates how the model performs when it sees new examples.','Which score is better evidence that a model generalizes?','Its score on a held-out test set','Its score on the exact data used to fit it','Its score after tuning to the test set repeatedly'],
  ],
  econ:[
    ['An opportunity cost is the value of the best alternative you give up. It applies even when no money changes hands.','If you study instead of working a paid shift, what is one opportunity cost?','The wages from the shift you gave up','The price of a textbook you already bought','The amount in your bank account'],
    ['A change in price usually moves buyers along a demand curve. A change in preferences can shift the whole curve.','Students suddenly prefer coffee at every price. What changed?','Demand increased.','Only the price changed.','The supply curve must have disappeared.'],
  ],
  nursing:[
    ['In a training simulation, identity verification helps prevent mixing up patient records. Use the approved identifiers before beginning the exercise.','Two simulated patients have similar names. What should you do?','Verify the prescribed identifiers before proceeding.','Use whichever record appears first.','Assume the room number is enough.'],
    ['Good simulation records distinguish observation from interpretation and include the time of each check.','Which is the most useful observation to record?','At 09:15 the simulator displayed a pulse of 78.','The simulator seemed fine sometime earlier.','Its reading was probably the same as yesterday.'],
  ],
  psych:[
    ['A scientific hypothesis makes a prediction you can check against observations. Begin by defining what you will measure.','Which is a testable prediction?','Students who sleep longer will have faster measured reaction times.','Well-rested people are better in every way.','Sleep is good, whatever the data show.'],
    ['An association can reflect confounding. Two variables moving together does not tell you that one caused the other.','Coffee sales and late-night study both rise during finals. What could account for both?','The approaching exams','Proof that coffee causes exams','Proof that studying sets the price of coffee'],
  ],
  av:[
    ['Flight planning compares actual and forecast conditions with operational limits. Conditions can change between planning and departure.','The latest conditions are below the limits for a planned training flight. What is the appropriate decision?','Delay or revise the flight plan with the instructor.','Use the older forecast because it was better.','Depart on the original plan anyway.'],
    ['Weight and balance considers the location of loads as well as their total. Moving an item can shift the center of gravity without changing the aircraft’s weight.','What changes when baggage moves farther aft?','The center of gravity can move aft.','The total loaded weight automatically increases.','The fuel tank becomes larger.'],
  ],
};

export function majorLecture(major,index){
  const source=trackSources[major];
  return [trackLectures[major][index],Array.isArray(source)?source[index]:source];
}
