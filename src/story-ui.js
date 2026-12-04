import { majors, majorById } from './majors.js';
import { completeObjective, creditsToGraduate, curriculum, dorms, genders, newStory,
  objective, readStory, report, semesters, storyKey } from './story.js';

export function campusStory({open,start,near,route,travel,clearRoute}){
  const get=id=>document.getElementById('story-'+id);
  const setup=get('setup'),journal=get('journal'),profile=get('profile'),quiz=get('quiz');
  const resume=get('resume'), resumeGender=resume.elements.gender;
  const lecture=get('lecture'), lectureForm=get('lecture-form');
  const fields=profile.elements, launch=get('start'), hint=get('hint');
  let save=readStory(localStorage), story=null, schedule=null, next=null, feedback='', saved=true;

  function persist(){
    try{
      localStorage.setItem(storyKey,JSON.stringify(story));
      save=story;
    }catch{saved=false;}
  }
  function updateTitle(){
    launch.textContent=save?'Continue Story':'Story Mode';
  }
  function showSetup(){
    resume.hidden=!save;
    const needsGender=!!save&&!genders.includes(save.gender);
    get('resume-gender').hidden=resumeGender.disabled=!needsGender;
    profile.hidden=!!save;
    get('back').hidden=!save;
    get('replace').hidden=!save;
    if(save)get('resume-summary').textContent=save.name+' · '+majorById(save.major).name+' · '+(save.graduated?'Graduated':'Semester '+report(save).semester);
  }
  function begin(record){
    story=record;
    schedule=curriculum(story.major);
    persist();
    setup.close();
    get('button').hidden=hint.hidden=false;
    start(story.dorm,story.major);
    syncHint();
  }
  for(const select of [fields.gender,resumeGender]){
    const prompt=new Option('Select gender','');
    prompt.disabled=prompt.hidden=true;
    select.add(prompt);
    for(const gender of genders)select.add(new Option(gender,gender));
    select.value='';
  }
  for(const major of majors)fields.major.add(new Option(major.name,major.id));
  for(const dorm of dorms)fields.dorm.add(new Option(dorm,dorm));
  updateTitle();
  launch.onclick=()=>{
    showSetup();
    const previous=document.getElementById('title-major').value;
    if(majorById(previous)&&previous!=='undecided')fields.major.value=previous;
    open(setup);
  };
  resume.onsubmit=event=>{
    event.preventDefault();
    if(save)begin({...save,gender:resumeGender.disabled?save.gender:resumeGender.value});
  };
  get('new').onclick=()=>{
    resume.hidden=true;
    profile.hidden=false;
    fields.name.focus();
  };
  get('back').onclick=showSetup;
  fields.name.oninput=()=>fields.name.setCustomValidity('');
  profile.onsubmit=event=>{
    event.preventDefault();
    if(!fields.name.value.trim()){
      fields.name.setCustomValidity('Enter a name with at least one character.');
      fields.name.reportValidity();
      return;
    }
    begin(newStory(Object.fromEntries(new FormData(profile))));
  };

  function syncHint(){
    if(!story)return;
    const task=objective(story,schedule);
    const label=task?report(story).semester+' / '+semesters+' · '+task.label:'Graduated · Open journal';
    if(hint.textContent!==label)hint.textContent=label;
  }
  function renderClasses(){
    const list=get('classes');
    list.replaceChildren();
    for(const [i,term] of schedule.entries()){
      for(const [j,lesson] of term.entries()){
        const index=i*2+j;
        const row=document.createElement('li');
        if(j===0)row.classList.add('story-course-term');
        const grade=story.grades[index];
        row.textContent=(j===0?'Semester '+(i+1)+' · ':'')+lesson.title+(grade?' · '+grade:index===story.grades.length?' · In progress':'');
        list.append(row);
      }
    }
  }
  function renderQuestion(form,question,heading,answers){
    form.reset();
    heading.textContent=question[0];
    const labels=question.slice(1).map((answer,index)=>{
      const radio=document.createElement('input');
      radio.name='answer';radio.type='radio';radio.required=true;
      radio.value=String(index);
      const label=document.createElement('label');
      label.append(radio,answer);
      return label;
    });
    // Vary where the correct option appears between courses and tasks.
    const shift=(story.grades.length+story.step)%labels.length;
    answers.replaceChildren(...labels.slice(shift),...labels.slice(0,shift));
  }
  function render(){
    const {semester,credits,gpa}=report(story);
    next=objective(story,schedule);
    get('identity').textContent=[story.name,story.gender,majorById(story.major).name,story.dorm].join(' · ');
    get('term').textContent=semester+' / '+semesters;
    get('credits').textContent=credits+' / '+creditsToGraduate;
    get('progress').max=creditsToGraduate;get('progress').value=credits;
    get('gpa').textContent=gpa===null?'—':gpa.toFixed(2);
    get('feedback').textContent=[feedback,saved?'':'This browser could not save progress. Keep this tab open to continue.'].filter(Boolean).join(' ');
    get('objective').textContent=next?(next.lesson?.title||'Commencement'):'Graduated';
    get('destination').textContent=next?next.label+' · '+next.place:'You earned your degree. Keep exploring campus.';
    const ready=next&&near(next.place);
    const isLecture=next?.lesson&&story.step===0;
    const notes=next?.lesson&&story.step>0?next.lesson.topic:'';
    get('notes').hidden=!notes;get('notes').textContent=notes;
    get('travel').hidden=!next||!!ready;
    get('warp').hidden=!!isLecture;
    quiz.hidden=!ready||!next?.question;
    if(!quiz.hidden)renderQuestion(quiz,next.question,get('question'),get('answers'));
    const action=get('action');
    action.hidden=!isLecture&&(!ready||!!next?.question);
    action.textContent=next?.label??'';
    const affiliation=get('affiliation');
    affiliation.hidden=!story.affiliation;
    affiliation.textContent=story.affiliation?'Chapter · '+story.affiliation:'';
    renderClasses();syncHint();
  }
  function show(){
    if(!story)return;
    if(journal.open){journal.close();return;}
    render();
    open(journal);
  }
  function finish(correct){
    if(!next||!near(next.place))return;
    feedback=completeObjective(story,correct);
    clearRoute();persist();render();
    get('objective').tabIndex=-1;
    get('objective').focus();
  }
  quiz.onsubmit=event=>{
    event.preventDefault();
    const choice=new FormData(quiz).get('answer');
    if(choice!==null)finish(choice==='0');
  };
  function enterLecture(){
    const lesson=next.lesson;
    const {briefing,question,source}=lesson.lecture;
    get('lecture-title').textContent=lesson.title;
    get('lecture-place').textContent=lesson.place;
    get('lecture-brief').textContent=briefing;
    get('lecture-result').textContent='';
    const link=get('lecture-source');
    link.hidden=!source;
    if(source)link.href=source;
    renderQuestion(lectureForm,question,get('lecture-question'),get('lecture-answers'));
    journal.close();
    open(lecture);
  }
  lectureForm.onsubmit=event=>{
    event.preventDefault();
    if(!lecture.open||story.step!==0)return;
    const choice=new FormData(lectureForm).get('answer');
    if(choice===null)return;
    const correct=choice==='0';
    feedback=completeObjective(story,correct);
    if(!correct){
      get('lecture-result').textContent=feedback;
      lectureForm.querySelector('input:checked').focus();
      return;
    }
    const place=next.place;
    persist();
    lecture.close();
    travel(place);
    show();
  };
  get('action').onclick=()=>{
    if(next?.lesson&&story.step===0)enterLecture();
    else finish();
  };
  get('button').onclick=hint.onclick=()=>show();
  function startRoute(place){
    if(!place)return;
    const error=route(place);
    if(error){feedback=error;render();}
    else journal.close();
  }
  get('route').onclick=()=>startRoute(next?.place);
  get('warp').onclick=()=>{if(next){travel(next.place);journal.close();}};
  return {
    get active(){return !!story;},
    get modal(){return setup.open||journal.open||lecture.open;},
    get lesson(){return lecture.open?next.lesson:null;},
    close(){if(journal.open)journal.close();if(lecture.open)lecture.close();},
    show,
  };
}
