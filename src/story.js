import { majors } from './majors.js';
import { majorLecture, sharedLectures } from './story-lectures.js';

export const storyKey='purdue-story-v1';
export const dorms=['Shreve Hall','Earhart Hall','Windsor Halls','Cary Quadrangle'];
export const genders=['Man','Woman'];
const legacyGenders=['Nonbinary','Another identity','Prefer not to say'];
export const houses=[
  {name:'Phi Delta Theta',group:'Fraternities'},
  {name:'Delta Tau Delta',group:'Fraternities'},
  {name:'Pi Kappa Phi',group:'Fraternities'},
  {name:'Chi Omega',group:'Sororities'},
  {name:'Zeta Tau Alpha',group:'Sororities'},
];
export const ceremony='Elliott Hall of Music';

function course(title,place,topic,assignment,exam){
  return {title,place,topic,assignment,exam};
}
const writing=course('Campus Writing','Stewart Center','A specific claim needs evidence a reader can check.',
  ['What should you collect before drafting a campus profile?','Observations and attributable sources','A longer title','A font for the bibliography'],
  ['Which revision makes your argument stronger?','Connect each claim to specific evidence','Repeat the claim in every paragraph','Remove the sources to save space']);
const stats=course('Statistics for Campus Research','WALC','A sample taken in one place may miss people with different routines.',
  ['How would you estimate bus ridership across Purdue?','Sample several routes and times','Watch one stop at midnight','Ask only your roommates'],
  ['Which sample best represents weekday campus activity?','Random time blocks across the week','The first five people outside one class','Only Saturday football fans']);
const science=course('Chemistry Lab Skills','Wetherill Laboratory of Chemistry','A fair comparison changes one variable and measures the result consistently.',
  ['What makes your lab trials comparable?','Use the same procedure and change one variable','Use a new method every time','Record only the best result'],
  ['Why include a control in the experiment?','To see what happens without the tested change','To make the sample larger automatically','To avoid recording units']);
const capstone=course('Senior Capstone','Purdue Memorial Union','A capstone needs a clear goal, a testable result, and a record of your decisions.',
  ['What belongs in your first team meeting?','Agree on a goal and a measurable success criterion','Pick a slide theme','Promise the final result before testing'],
  ['Your prototype misses the target. What should go in the final report?','The results, limits, and what you would change','Only successful trials','A number the team hoped to get']);

const tracks={
  fye:['ENGR 13100 · Transforming Ideas to Innovation I','ENGR 13200 · Transforming Ideas to Innovation II','WALC',
    ['What do you do before settling on a design?','Define the problem and constraints','Order the final parts','Choose team colors'],
    ['How do you decide if a design meets its goal?','Test it against measurable requirements','Count the pages in the report','Use the most expensive option']],
  me:['ME 20000 · Thermodynamics I','Mechanical Design Lab','Mechanical Engineering Building',
    ['What helps you start an energy balance?','Define the system boundary','Ignore the heat transfer','Guess the final pressure'],
    ['How should a prototype be evaluated?','Test it under its expected loads','Weigh the instruction manual','Test it with no loads at all']],
  ee:['Electrical Engineering Fundamentals','Circuit Measurements Lab','Brown Family Hall of Electrical Engineering',
    ['What do you need to label before applying Kirchhoff’s current law?','A node and the current directions','The price of the meter','The length of each label'],
    ['How is a voltmeter connected across a component?','In parallel','In series','To two points on the same wire']],
  cmpe:['ECE 27000 · Introduction to Digital System Design','Embedded Systems Lab','Brown Family Hall of Electrical Engineering',
    ['What describes a logic gate’s output for every input combination?','A truth table','A parts receipt','A resistor color chart'],
    ['What should you check when a board fails but simulation passes?','Pin assignments and timing on the board','The simulation window size','The color of the case']],
  aae:['Introduction to Aerospace Design','Flight Performance Lab','Neil Armstrong Hall of Engineering',
    ['What is an early step in sizing an aircraft?','Define payload and mission constraints','Paint the airframe','Ignore the weight'],
    ['Why test several angles of attack?','To see how lift and drag change','To change the units','To avoid measuring airflow']],
  ce:['Surveying Fundamentals','Structural Design Studio','Hampton Hall of Civil Engineering',
    ['What gives survey elevations a common reference?','A benchmark with a known elevation','A new ruler every time','The largest visible object'],
    ['What should a bridge load test compare against?','The expected design loads and deflection limits','The color of the deck','Only the bridge’s length']],
  che:['Material Balances','Process Design Studio','Forney Hall of Chemical Engineering',
    ['How do you check a steady-state material balance without reaction?','Total mass in equals total mass out','The largest input equals every output','Ignore the recycle stream'],
    ['What should a process comparison include?','Performance, energy, and safety constraints','Only the cheapest valve','The number of arrows in the diagram']],
  ie:['Operations Research','Simulation Modeling','Grissom Hall',
    ['What must a scheduling model include besides its goal?','Constraints that limit feasible schedules','The spreadsheet theme','A preferred answer'],
    ['How can you check a model of a Union lunch line?','Compare its wait times to real observations','Increase the simulated clock speed','Remove the busiest minutes']],
  bme:['Biomedical Design','Biosignals Lab','Martin C. Jischke Hall of Biomedical Engineering',
    ['What comes first when designing a wearable sensor?','Define the user need and measurement goal','Order the final enclosure','Skip testing with realistic movement'],
    ['How can you check whether movement affects a reading?','Compare readings with and without movement','Turn off the display','Throw away the baseline']],
  mse:['Materials Structure','Materials Characterization Lab','Neil Armstrong Hall of Engineering',
    ['What helps explain why two metals behave differently?','Their composition and microstructure','Their labels alone','The color of the sample holder'],
    ['What is a fair way to compare two tensile tests?','Use matching specimen geometry and loading conditions','Test at different speeds without recording them','Compare only the machine noise']],
  cm:['Construction Estimating','Construction Scheduling','Knoy Hall',
    ['What should a quantity takeoff start from?','Current drawings and specifications','The last project’s total','An aerial photo by itself'],
    ['What does the critical path tell you?','Which chain of tasks determines the earliest finish','Which crew has the most people','Which materials cost the most']],
  cs:['CS 18000 · Problem Solving and Object-Oriented Programming','CS 25100 · Data Structures and Algorithms','Lawson Hall',
    ['What groups state and behavior in an object-oriented program?','A class','A comment','A line number'],
    ['What data structure naturally handles first-in, first-out jobs?','A queue','A stack','A single counter']],
  ds:['Data Wrangling','Predictive Modeling','Lawson Hall',
    ['What should you do before replacing missing values?','Check why they are missing','Convert every value to zero','Sort by column name'],
    ['How do you check performance on unseen data?','Evaluate on a held-out test set','Score only training examples','Tune directly on the test results']],
  econ:['ECON 25100 · Microeconomics','Applied Economics','Krannert',
    ['What is an opportunity cost?','The value of your next best alternative','The amount of cash in your wallet','Every expense you have ever paid'],
    ['What usually happens to quantity demanded as price rises, all else equal?','It falls','It always stays the same','It rises automatically']],
  nursing:['Foundations of Nursing','Clinical Skills Lab','Lyles-Porter Hall',
    ['What should you verify before a simulated patient skills check?','The patient’s identity and the task instructions','The color of the practice kit','Only the room number'],
    ['How should you document a simulation observation?','Record what you observed and when','Fill gaps with guesses','Copy the last case']],
  psych:['Introductory Psychology','Research Methods','Stewart Center',
    ['What lets you test whether a claim holds?','A hypothesis you can check with evidence','An opinion you never revisit','A more confident title'],
    ['Two variables move together. What can you conclude from that alone?','They are associated','The first definitely causes the second','The second definitely causes the first']],
  av:['Ground School','Flight Planning Lab','Knoy Hall',
    ['What can require changing a planned departure?','Weather below the applicable limits','The color of the aircraft','The brand of the headset'],
    ['Why calculate weight and balance?','To verify weight and center of gravity are within limits','To predict the tail number','To avoid checking the weather']],
};

function specialization(title,place,topic,exam){
  return course(title,place,topic,
    ['How will you prepare for this course’s assessment?','Apply the lecture idea to a new example','Memorize the building name','Skip the practice problems'],exam);
}

export function curriculum(major){
  const [intro,advanced,place,start,finish]=tracks[major];
  const note=([,answer])=>answer+'.';
  const schedule=[
    [writing,specialization(intro,place,note(start),start)],
    [stats,science],
    [course('Design and Decision Making','WALC','Compare alternatives against the same measurable constraints.',
      ['What gives a design comparison a fair starting point?','Apply the same criteria to each option','Change the rules for each design','Pick the prettiest mockup'],
      ['What should decide a close design tradeoff?','Evidence about which option best fits the constraints','Whose idea came first','How long the option name is']),
      specialization(advanced,place,note(finish),finish)],
    [capstone,course('Campus Field Research','Hicks Undergraduate Library','Take consistent notes and keep interpretations separate from observations.',
      ['What belongs in field notes?','Time, place, and what you observe','Only conclusions','The conclusion you expected'],
      ['What helps another group repeat your study?','A written procedure and recording rules','An attractive cover','A list of nicknames'])],
  ];
  const lectures=[sharedLectures[0],majorLecture(major,0),sharedLectures[1],sharedLectures[2],
    sharedLectures[3],majorLecture(major,1),sharedLectures[4],sharedLectures[5]];
  return schedule.map((term,index)=>term.map((lesson,slot)=>{
    const [[briefing,...question],source]=lectures[index*2+slot];
    return {...lesson,lecture:{briefing,question,source}};
  }));
}

export const creditsToGraduate=24;
export const semesters=4;
const creditsPerCourse=3;
const grades={A:4,C:2};

export function newStory({name,gender,major,dorm}){
  return {name:name.trim().slice(0,32),gender,major,dorm,grades:[],step:0,assignmentPassed:false,
    graduated:false,rush:{status:'none',contacts:0}};
}

export function readStory(storage){
  try{
    const save=JSON.parse(storage.getItem(storyKey));
    if(!save||typeof save.name!=='string'||!save.name.trim()||save.name.length>32||
        !(genders.includes(save.gender)||legacyGenders.includes(save.gender))||!majors.some(major=>major.id===save.major)||!dorms.includes(save.dorm)||
        !Array.isArray(save.grades)||save.grades.length>semesters*2||!save.grades.every(grade=>Object.hasOwn(grades,grade))||
        ![0,1,2].includes(save.step)||typeof save.assignmentPassed!=='boolean'||typeof save.graduated!=='boolean'||
        (save.graduated&&save.grades.length!==semesters*2))return null;
    const rush=save.rush;
    if(!rush||!['none','offered','visiting','joined','declined'].includes(rush.status)||
        !Number.isInteger(rush.contacts)||rush.contacts<0||
        (['visiting','joined'].includes(rush.status)&&!houses.some(house=>house.name===rush.house)))return null;
    return save;
  }catch{return null;}
}

export function report(story){
  const count=story.grades.length;
  return {semester:Math.min(semesters,Math.floor(count/2)+1),credits:count*creditsPerCourse,
    gpa:count?story.grades.reduce((sum,grade)=>sum+grades[grade],0)/count:null};
}

export function objective(story,schedule){
  if(story.graduated)return null;
  const index=story.grades.length;
  if(index===semesters*2)return {label:'Attend commencement',place:ceremony};
  const lesson=schedule[Math.floor(index/2)][index%2];
  return [
    {label:'Attend lecture',place:lesson.place},
    {label:'Submit assignment',place:'WALC',question:lesson.assignment},
    {label:'Take final',place:lesson.place,question:lesson.exam},
  ].map(step=>({...step,lesson}))[story.step];
}

export function completeObjective(story,correct){
  if(story.grades.length===semesters*2){
    story.graduated=true;
    return 'You graduated. The campus is still yours to explore.';
  }
  if(story.step===0){
    if(!correct)return 'Try again. Read the lecture note and choose another answer.';
    story.step=1;
    return 'Correct. Lecture credit earned. Your assignment is next.';
  }
  if(story.step===1){
    story.assignmentPassed=correct;
    story.step=2;
    return correct?'Assignment submitted for full credit.':'Assignment missed. You can still pass by getting the final right.';
  }
  const grade=correct?(story.assignmentPassed?'A':'C'):null;
  story.step=0;
  story.assignmentPassed=false;
  if(!grade)return 'You missed the final. Retake the course to earn credit.';
  story.grades.push(grade);
  return 'Course passed with '+grade+'. You earned three credits.';
}

export function offerRush(story,inviter,random=Math.random){
  if(story.graduated||story.grades.length===semesters*2||story.rush.status!=='none')return false;
  story.rush.contacts++;
  if(story.rush.contacts<3&&random()>=.35)return false;
  story.rush={...story.rush,status:'offered',inviter};
  return true;
}
