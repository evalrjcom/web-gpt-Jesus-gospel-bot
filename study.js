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
function renderAnswer(reply,message,books) {
  reply.replaceChildren();
  for(const block of message.split('\n\n')){
    const text=document.createElement('span');
    text.className='passage';
    text.textContent=block;
    reply.append(text);
    const ref=block.match(/^(.+? \d+:\d+(?:-\d+)?) — /);
    if(ref && books)reply.append(contextControl(ref[1],books));
  }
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
    section.append(title,body,contextControl(ref,books)); output.append(section);
  }
}
for(const name of Object.keys(events)) $('event').add(new Option(name,name));
$('compare').onclick=compareEvent;
$('event').onchange=compareEvent;
