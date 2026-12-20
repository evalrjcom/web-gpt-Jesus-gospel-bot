const topics = [
  ["who is jesus|identity|son of god|divine|messiah|who was jesus", "John introduces Jesus as the Word who was with God and became flesh. Peter confesses him as the Christ, the Son of the living God.", "John 1:1", "John 1:14", "Matthew 16:16"],
  ["follow|disciple|obedience", "Jesus calls his followers to take up their cross daily. He gives them a visible mark of discipleship in the love they show one another.", "Luke 9:23", "John 13:35"],
  ["today|intercede|now|still do", "Hebrews describes Jesus as living to intercede for those who come to God through him. In Matthew, Jesus promises his disciples his continuing presence.", "Hebrews 7:25", "Matthew 28:20"],
  ["know jesus|knowing jesus|know him|eternal life", "In prayer, Jesus describes eternal life as knowing the Father and Jesus Christ whom he sent.", "John 17:3"],
  ["loving jesus|love jesus|love him|commandments", "Jesus connects love for him with keeping his commandments, and asks his disciples to love each other as he has loved them.", "John 14:15", "John 15:12"],
  ["birth|born|bethlehem|christmas", "Luke places Jesus’ birth in Bethlehem and recounts the angel’s announcement to the shepherds.", "Luke 2:4", "Luke 2:7", "Luke 2:11"],
  ["cross|crucified|death|die|atonement", "Paul describes Christ’s death for our sins and his resurrection as central to the gospel he received and passed on.", "1 Corinthians 15:3", "1 Corinthians 15:4"],
  ["resurrection|risen|rise|empty tomb|easter", "Luke recounts the announcement at the empty tomb and the risen Jesus inviting his disciples to see his hands and feet.", "Luke 24:6", "Luke 24:39"],
  ["forgive|forgiveness|repent|sin", "Jesus calls people to repentance and teaches his disciples to forgive. First John speaks of God’s forgiveness when people confess their sins.", "Mark 1:15", "Luke 17:3", "1 John 1:9"],
  ["salvation|saved|believe|grace|gospel", "John presents eternal life as God’s gift through his Son. Ephesians describes salvation as a gift received through faith.", "John 3:16", "Ephesians 2:8"],
  ["prayer|pray", "Jesus teaches his disciples to address God as Father and to ask for daily bread, forgiveness, and deliverance.", "Matthew 6:9", "Matthew 6:11", "Matthew 6:12", "Matthew 6:13"],
  ["anxious|weary|worry|rest|burden", "Jesus invites the weary to come to him for rest and to learn from his gentleness.", "Matthew 11:28", "Matthew 11:29"],
  ["miracle|heal|blind", "Mark recounts Jesus restoring Bartimaeus’s sight. Bartimaeus then follows him on the road.", "Mark 10:51", "Mark 10:52"],
  ["ascension|ascend|heaven", "Acts describes Jesus being taken up before the disciples and records the promise of his return.", "Acts 1:9", "Acts 1:11"],
  ["baptism|baptized", "Mark describes Jesus being baptized by John in the Jordan and the voice from heaven identifying him as the beloved Son.", "Mark 1:9", "Mark 1:11"],
  ["greatest commandment|love god|neighbor|neighbour", "Jesus names love for God and love for one’s neighbor as the two great commandments.", "Matthew 22:37", "Matthew 22:39"],
  ["holy spirit|comforter", "Jesus tells his disciples that the Father will send the Holy Spirit to teach them and remind them of his words.", "John 14:26"]
];
const $ = id => document.getElementById(id);
const synth = window.speechSynthesis;
let voiceOn = Boolean(synth), recognition, listening = false, speechId = 0;
const bible = fetch('bible.json').then(response => {
  if (!response.ok) throw Error();
  return response.json();
}).catch(() => null);
const clean = str => str.toLowerCase().replace(/æ/g,'ae').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function lookup(books, ref) {
  const m = ref.trim().match(/^(.*?)\s+(\d+):(\d+)(?:[-–](\d+))?$/);
  if (!m) return null;
  const book = books.find(b => b.name.toLowerCase() === m[1].toLowerCase().replace(/^psalm$/, 'psalms'));
  const chapter = book?.chapters[Number(m[2])-1];
  const first = Number(m[3]), last = Number(m[4] || first);
  if (!chapter || first < 1 || last < first || last > chapter.length) return null;
  return ref.trim() + ' — ' + chapter.slice(first-1,last).join(' ').replace(/\{([^{}]*?):[^{}]*?\}/g,'').replace(/\s+/g,' ').trim();
}
function answer(q, books) {
  if (!books) return 'The Bible text could not load. Reload the page to try again.';
  if (/\d+:\d+/.test(q)) {
    const match = q.match(/((?:[123] )?[A-Za-z]+(?: of [A-Za-z]+)? \d+:\d+(?:[-–]\d+)?)/i);
    return (match && lookup(books,match[1])) || 'I couldn’t find that passage. Try a reference such as John 15:12.';
  }
  const query = ' '+clean(q)+' ';
  const candidates = topics.map(([keys,...data]) => ({
    score: Math.max(0,...keys.split('|').filter(k => query.includes(' '+k+' ')).map(k => k.length)), data
  })).sort((a,b) => b.score-a.score);
  if (candidates[0].score) {
    const [summary,...refs] = candidates[0].data;
    return summary+'\n\n'+refs.map(r => lookup(books,r)).join('\n\n');
  }
  const stop = new Set('what when where which about does did has have that this with from tell bible jesus says said say the and how can who why was were for please would could should explain'.split(' '));
  const words = [...new Set(clean(q).split(' ').filter(w => w.length>2 && !stop.has(w)))];
  const hits = [];
  if (words.length) for (const book of books) {
    for (const [c,chapter] of book.chapters.entries()) {
      for (const [v,verse] of chapter.entries()) {
        const line = ' '+clean(verse)+' ';
        if (words.every(w => line.includes(' '+w+' '))) hits.push(book.name+' '+(c+1)+':'+(v+1));
        if (hits.length === 2) break;
      }
      if (hits.length === 2) break;
    }
    if (hits.length === 2) break;
  }
  return hits.length ? 'These passages contain your search terms. Read them in context as you consider your question.\n\n'+hits.map(r => lookup(books,r)).join('\n\n') : 'I couldn’t locate a passage for that wording. Try a name, a phrase from the King James Bible, or a verse reference.';
}
function append(name, message) {
  const article=document.createElement('article'), title=document.createElement('b'), p=document.createElement('p');
  title.textContent=name; p.textContent=message;
  if(name==='You') article.className='you';
  article.append(title,p); $('history').append(article); article.scrollIntoView({block:'nearest'});
}
function state(label, talking=false) {
  $('guideState').textContent='●  '+label;
  document.querySelector('.portrait').classList.toggle('talking',talking);
}
function stopSpeech() { speechId++; synth?.cancel(); state('Ready to listen'); }
function speak(message) {
  stopSpeech();
  if(!voiceOn || !synth) return;
  const id=speechId;
  const parts=message.match(/[^.!?\n]+[.!?]?/g)||[message];
  function next() {
    if(id!==speechId) return;
    if(!parts.length) {state('Ready to listen');return;}
    const u=new SpeechSynthesisUtterance(parts.shift());
    const voices=synth.getVoices().filter(v=>/^en/i.test(v.lang));
    u.voice=voices.find(v=>/David|Daniel|George|Guy|Alex\b/i.test(v.name))||voices[0]||null;
    u.lang='en-US';u.rate=.95;
    u.onstart=()=>{if(id===speechId)state('Speaking',true);};
    u.onend=next; u.onerror=()=>{if(id===speechId){state('Ready to listen');$('status').textContent='Audio unavailable. Read the reply above.';}};
    synth.speak(u);
  } next();
}
async function ask(q) {
  q=q.trim(); if(!q)return;
  if(listening) recognition.abort();
  stopSpeech(); $('question').value=''; append('You',q);
  const msg=answer(q,await bible); append('Elias',msg); speak(msg);
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();ask($('question').value);};
$('choices').onclick=e=>{if(e.target.tagName==='BUTTON')ask(e.target.textContent);};
function soundLabel(){ $('sound').textContent=voiceOn?'◖))  Voice on':'◖  Voice off';$('sound').setAttribute('aria-pressed',String(voiceOn));}
soundLabel();
$('sound').onclick=()=>{if(!synth){$('status').textContent='Spoken replies are unavailable in this browser.';return;}voiceOn=!voiceOn;stopSpeech();soundLabel();};
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
$('mic').onclick=()=>{
  if(!Recognition){$('status').textContent='Microphone input is unavailable here. Type your question above.';$('question').focus();return;}
  if(listening){recognition.stop();return;}
  stopSpeech();recognition=new Recognition();recognition.lang='en-US';
  recognition.onstart=()=>{listening=true;$('mic').textContent='Stop listening';$('status').textContent='Listening…';state('Listening');};
  recognition.onresult=e=>{const q=e.results[0][0].transcript;listening=false;ask(q);};
  recognition.onerror=e=>{$('status').textContent=e.error==='not-allowed'?'Microphone access was denied. Type your question or allow access.':'No question received. Try again or type below.';};
  recognition.onend=()=>{listening=false;$('mic').textContent='Use microphone';if($('status').textContent==='Listening…')$('status').textContent='';if($('guideState').textContent.includes('Listening'))state('Ready to listen');};
  try {recognition.start();} catch {$('status').textContent='Microphone unavailable. Type your question above.';}
};
