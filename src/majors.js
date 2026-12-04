const major=(id,name,complaints,replies)=>({id,name,complaints,replies});

export const majors=[
  major('fye','First-Year Engineering',[
    'ENGR 131 is two credits. Somebody tell my calendar.',
    'Our ENGR 132 group made four versions of the code. Somehow none of them run.',
  ],['I booked a WALC room to get everyone in one place. Now we just need everyone to show up.','I spend half my time on the project and the other half reading the rubric again.']),
  major('me','Mechanical Engineering',[
    'ME 200 gave me a steam table and trust issues.',
    'Manufacturing lab ends at four, unless the part is off by a millimeter. Then it ends whenever it ends.',
  ],['I finally drew the system boundary before touching the equations. Turns out that helps.','I was doing Thermo until the lights in the study room turned themselves off.']),
  major('ee','Electrical Engineering',[
    'My 2K7 circuit worked right up until the TA walked over.',
    'I had the right answer in 2K1 until I decided to flip the current arrow.',
  ],['The lab took two hours. Explaining the lab took my entire evening.','I’m heading to office hours with a breadboard and a very specific grudge.']),
  major('cmpe','Computer Engineering',[
    'ECE 270 went from breadboards to Verilog while I was still untangling wires.',
    'I fixed one bit and the whole thing started working. I’m scared to find out why.',
  ],['It passed the simulation. The board has its own opinion.','I can debug somebody else’s code or somebody else’s wiring. Please pick one.']),
  major('aae','Aeronautical and Astronautical Engineering',[
    'I told my roommate AAE 251 was one assignment. I left out how many hours.',
    'We lost an evening to a sign error in the airplane math.',
  ],['My design team has a standing reservation in the aero lab at this point.','I still like rockets. Ask me again after I finish this problem set.']),
  major('ce','Civil Engineering',[
    'We finished the bridge model. Then we remembered the deck had to fit on it.',
    'Surveying at eight means standing outside at seven forty-five, waiting for the last person with the tripod.',
  ],['Our group finally agreed on a load case. Getting everybody free at the same time was harder.','I can’t walk down State Street without staring at the storm drains now.']),
  major('che','Chemical Engineering',[
    'The recycle stream comes back. So does the mistake I made on line three.',
    'I did a whole mass balance before checking whether my units matched.',
  ],['If I get home before the heat exchanger converges, I’m calling it a good night.','My group started bringing dinner to the design meeting. That tells you how long it takes.']),
  major('ie','Industrial Engineering',[
    'Our simulation says the queue is fine. The line at the Union disagrees.',
    'I optimized everyone’s shift schedule and forgot to leave myself time for lunch.',
  ],['It took longer to clean the spreadsheet than it took to model the system.','My group has modeled the same line three ways. All three agree we need another register.']),
  major('bme','Biomedical Engineering',[
    'We finally got a clean sensor reading, and then somebody bumped the table.',
    'The prototype looks great in CAD. Now we have to make one that fits a person.',
  ],['I can explain the biology or the circuit. The hard part is explaining where they meet.','I’m on my third trip back to the lab for the one measurement we forgot.']),
  major('mse','Materials Engineering',[
    'My sample finally polished flat. Then I found out I mounted it upside down.',
    'Two samples looked identical until the stress-strain curves went completely different directions.',
  ],['The microscope booking is the only thing in my week that starts on time.','We’re going back to the lab to see whether that grain boundary was real or just a scratch.']),
  major('cm','Construction Management',[
    'I finished my quantity takeoff right before we got a new set of drawings.',
    'One delayed delivery turned our tidy construction schedule into a whole new assignment.',
  ],[
    'I’m meeting my group to check the dimensions against the plans before we redo the estimate.',
    'We’re rebuilding the schedule around what can actually happen on site while we wait.',
  ]),
  major('cs','Computer Science',[
    'My CS 251 project passes the tiny tests. The big test just sits there and judges me.',
    'I got to CS office hours early and still ended up behind half the class.',
  ],['I had the right data structure. I was just updating it in the worst possible place.','I’m bringing the smallest example I can reproduce. Last time I brought my whole project.']),
  major('ds','Data Science',[
    'The data visualization took fifteen minutes. Figuring out what the missing values meant took two days.',
    'My model looked fantastic until I realized the split leaked data from the same week.',
  ],['If one more column is a date disguised as text, I’m closing my laptop.','We’re spending the next meeting on how to explain the chart without reading the legend out loud.']),
  major('econ','Economics',[
    'I got the 7:30 section for ECON 251. Demand for that seat makes perfect sense to me now.',
    'I thought I understood elasticity until every answer choice looked plausible.',
  ],['Our ECON 251 group chat is half practice questions and half people asking when the exam is.','I’m going to the Union to sketch supply and demand graphs until one sticks.']),
  major('nursing','Nursing',[
    'Clinical starts before my roommate even thinks about going to bed.',
    'I practiced the skills check all week. As soon as somebody watched, I forgot where I put my gloves.',
  ],['I’m packing breakfast tonight. There is no version of tomorrow where I have time in the morning.','I’m taking the long way home. I’ve been standing inside all morning and could use the air.']),
  major('psych','Psychology',[
    'Our study needs twenty more participants and everyone we know has already done it.',
    'I came here for psychology and somehow I’m debugging a statistics assignment.',
  ],['The methods section is longer than the part where we explain what happened.','I’m at WALC trying to make the survey shorter without throwing out the useful questions.']),
  major('av','Professional Flight',[
    'My flight block got pushed for weather. My other deadlines did not.',
    'Everyone asks if the flight is the hard part. They should see the preflight planning.',
  ],['I had my route and weight-and-balance done before breakfast. Now I’m watching the winds.','I went to the airport early so I could check everything without rushing.']),
];
export const undeclared={id:'undecided',name:'Undecided'};
const byId=new Map([undeclared,...majors].map(major=>[major.id,major]));
export const majorById=id=>byId.get(id);

const studentMajors=['fye','me','ee','cmpe','aae','ce','che','ie','bme','mse',
  'fye','me','ee','cmpe','aae','ce','me','cm','cs','ds','econ','nursing','psych','av'];
const names=['Avery','Sam','Jordan','Riley','Alex','Jesse','Morgan','Cameron','Taylor','Reese','Casey','Jamie',
  'Micah','Rowan','Drew','Emerson','Quinn','Marlowe','Parker','Blair','Adrian','Remy','Arden','Skyler'];

export function studentProfile(index){
  const major=byId.get(studentMajors[(index*7)%studentMajors.length]);
  const variation=Math.floor(index/studentMajors.length)%major.complaints.length;
  return {name:names[(index*5+Math.floor(index/studentMajors.length))%names.length],major,
    complaint:major.complaints[variation],reply:major.replies[variation]};
}
