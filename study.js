const numberNames = new Map();
const units = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
for (let i=0;i<=176;i++) {
  const rem=i%100;
  const suffix=rem<20 ? units[rem] : [tens[Math.floor(rem/10)],units[rem%10]].filter(w=>w!=='zero').join(' ');
  const name=i<100 ? suffix : 'one hundred'+(rem?' '+suffix:'');
  numberNames.set(name,i);
}
function spokenReference(input) {
  // Restrict number conversion to chapter/verse requests so ordinary questions stay intact.
  // Normalize ordinal book names even when dictation already formatted the numbers as 1:9.
  input=input.replace(/\b(first|second|third|1st|2nd|3rd)\s+(?=(?:john|peter|samuel|kings|chronicles|corinthians|thessalonians|timothy)\b)/ig,
    (_,ordinal)=>({first:1,second:2,third:3,'1st':1,'2nd':2,'3rd':3}[ordinal.toLowerCase()]+' '));
  const start=input.trim().replace(/^(?:please\s+)?(?:read|show me|look up)\s+/i,'');
  const book=start.match(/^((?:(?:first|second|third|1st|2nd|3rd|[123])\s+)?(?:song of solomon|[a-z]+))\s+(?:chapter\s+)?(.+?)\s+verses?\s+(.+?)(?:\s+(?:through|to)\s+(.+))?[.!?]?$/i);
  if (!book) return input;
  const number=s=>/^\d+$/.test(s) ? Number(s) : numberNames.get(s.toLowerCase().replace(/-/g,' ').replace(/ hundred and /,' hundred ').trim());
  const nums=book.slice(2).filter(Boolean).map(number);
  if (nums.some(n=>n===undefined)) return input;
  return book[1]+' '+nums[0]+':'+nums[1]+(nums.length===3?'-'+nums[2]:'');
}
const events = {
  'The baptism of Jesus':['Matthew 3:13-17','Mark 1:9-11','Luke 3:21-22'],
  'Feeding the five thousand':['Matthew 14:13-21','Mark 6:30-44','Luke 9:10-17','John 6:1-15'],
  'The empty tomb':['Matthew 28:1-10','Mark 16:1-8','Luke 24:1-12','John 20:1-10']
};
function contextControl(ref,books) {
  const [,name,c,first,last]=ref.match(/^(.*?) (\d+):(\d+)(?:-(\d+))?$/);
  const book=books.find(b=>b.name.toLowerCase()===name.toLowerCase().replace(/^psalm$/,'psalms'));
  const verses=book.chapters[Number(c)-1];
  const details=document.createElement('details'), summary=document.createElement('summary');
  summary.textContent='Read in context · '+ref;
  details.append(summary);
  details.ontoggle=()=>{
    if (!details.open || details.children.length>1) return;
    for(let v=Math.max(1,Number(first)-2);v<=Math.min(verses.length,Number(last||first)+2);v++){
      const line=document.createElement('p');
      line.textContent=v+'  '+verses[v-1];
      if(v>=Number(first)&&v<=Number(last||first)) line.className='selected';
      details.append(line);
    }
  };
  return details;
}
function passageLink(ref) {
  const link=document.createElement('a');
  const url=new URL(location.href);
  url.searchParams.set('passage',ref);
  url.hash='shared';
  link.href=url.href;
  link.textContent='Passage link';
  link.setAttribute('aria-label','Open or share '+ref);
  return link;
}
function eventFor(ref) {
  const parse=value=>value.match(/^(.*?) (\d+):(\d+)(?:-(\d+))?$/);
  const [,book,chapter,start,end=start]=parse(ref);
  return Object.keys(events).find(name=>events[name].some(range=>{
    const [,other,c,first,last=first]=parse(range);
    return other.toLowerCase()===book.toLowerCase() && c===chapter &&
      Number(start)<=Number(last) && Number(end)>=Number(first);
  }));
}
function compareShortcut(name) {
  const button=document.createElement('button');
  button.textContent='Compare this event';
  button.onclick=()=>{
    $('event').value=name;
    compareEvent();
    $('event').focus();
  };
  return button;
}
async function openSharedPassage(){
  const ref=new URLSearchParams(location.search).get('passage');
  if(!ref)return;
  const section=$('shared');
  section.hidden=false;
  const books=await loadBible();
  if(!books){section.textContent='Bible download failed. Reload to retry.';return;}
  const canonical=ref.trim().replace(/–/g,'-').replace(/\s+/g,' ');
  const passage=lookup(books,canonical);
  if(!passage){section.textContent='This passage link has an invalid reference.';return;}
  renderAnswer(section,passage,books);
  section.querySelector('details').open=true;
  section.scrollIntoView();
}
function renderAnswer(reply,message,books) {
  reply.replaceChildren();
  const comparisons=new Set();
  for(const block of message.split('\n\n')){
    const text=document.createElement('span');
    text.className='passage';
    text.textContent=block;
    reply.append(text);
    const ref=block.match(/^(.+? \d+:\d+(?:-\d+)?) — /);
    if(ref && books){
      const citation=document.createElement('section');
      citation.className='citation';
      const heading=document.createElement('h3');
      heading.textContent=ref[1];
      text.textContent=block.slice(ref[0].length);
      citation.append(heading,text,contextControl(ref[1],books),passageLink(ref[1]));
      reply.append(citation);
      const name=eventFor(ref[1]);
      if(name)comparisons.add(name);
    }
  }
  for(const name of comparisons)reply.append(compareShortcut(name));
}
let comparisonTurn=0;
async function compareEvent(){
  const current=++comparisonTurn;
  const output=$('accounts');
  output.textContent='Loading passages…'; // Clear the previous event while the next one loads.
  const books=await loadBible();
  if(current!==comparisonTurn)return;
  output.replaceChildren();
  if(!books){output.textContent='Bible text unavailable. Select Compare to retry.';return;}
  for(const ref of events[$('event').value]){
    const section=document.createElement('section'), title=document.createElement('h3'), body=document.createElement('p');
    title.textContent=ref;
    body.textContent=lookup(books,ref).split(' — ').slice(1).join(' — ');
    section.append(title,body,contextControl(ref,books),passageLink(ref)); output.append(section);
  }
}
for(const name of Object.keys(events)) $('event').add(new Option(name,name));
$('compare').onclick=compareEvent;
$('event').onchange=compareEvent;

openSharedPassage();
