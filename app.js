const topics = [
  ["who is jesus|identity|son of god|divine|messiah|who was jesus", "John introduces Jesus as the Word who was with God and became flesh. Peter confesses him as the Christ, the Son of the living God.", "John 1:1", "John 1:14", "Matthew 16:16"],
  ["follow|disciple|obedience", "Jesus calls his followers to take up their cross daily. He gives them a visible mark of discipleship in the love they show one another.", "Luke 9:23", "John 13:35"],
  ["jesus do today|jesus doing today|jesus doing now|jesus do now|intercede|intercedes|still do", "Hebrews describes Jesus as living to intercede for those who come to God through him. In Matthew, Jesus promises his disciples his continuing presence.", "Hebrews 7:25", "Matthew 28:20"],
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
const canSpeak = Boolean(synth && window.SpeechSynthesisUtterance);
let voiceOn = canSpeak;
let recognition = null;
let speechId = 0;
let turn = 0;
let pendingBible;
let searchWorker;
let requestId = 0;
const searches = new Map();
function searchBible(words) {
  if (!searchWorker) {
    searchWorker = new Worker('search-worker.js');
    searchWorker.onmessage = ({data}) => {
      const request = searches.get(data.id);
      if (!request) return;
      searches.delete(data.id);
      if (data.error) request.reject(); else request.resolve(data.refs);
    };
    searchWorker.onmessageerror = searchWorker.onerror = () => {
      searchWorker.terminate();
      searchWorker = null;
      for (const request of searches.values()) request.reject();
      searches.clear();
    };
  }
  return new Promise((resolve,reject) => {
    const id = ++requestId;
    searches.set(id,{resolve,reject});
    try { searchWorker.postMessage({id,words}); }
    catch (error) { searches.delete(id); reject(error); }
  });
}
function loadBible() {
  // Share an in-flight request, but allow the next question to retry a failed download.
  pendingBible ??= fetchBooks().catch(() => { pendingBible = undefined; return null; });
  return pendingBible;
}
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
async function answer(q, books) {
  q = spokenReference(q);
  if (!books) return 'The Bible text could not load. Check your connection and ask again.';
  // Resolve the full book name and range, including numbered books and spaced dashes.
  if (/\d+\s*:/.test(q)) {
    const names = books.map(book => book.name).concat('Psalm').sort((a,b) => b.length-a.length);
    q = q.replace(/\s+/g,' '); // Dictation may insert extra space inside a book name.
    const pattern = new RegExp('\\b(' + names.join('|') + ')\\s+(\\d+)\\s*:\\s*(\\d+)(?:\\s*[-–—]\\s*(\\d+))?', 'ig');
    const matches = [...q.matchAll(pattern)];
    if (matches.length === 1) {
      const [whole, book, chapter, first, last] = matches[0];
      const prefix = q.slice(0, matches[0].index);
      const rest = q.slice(matches[0].index + whole.length);
      if ((q.match(/\d+\s*:/g) || []).length === 1 && !/\b(?:\d+|first|second|third|fourth)\s*$/i.test(prefix) &&
          !/^(?:[a-z0-9]|\s*[-–—:]|\s*[,;]\s*\d|\s+(?:and|to|through)\s+\d)/i.test(rest)) {
        const passage = lookup(books, book+' '+chapter+':'+first+(last ? '-'+last : ''));
        if (passage) return passage;
      }
    }
    return 'Enter one verse or a range within one chapter, such as John 15:12-13.';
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
  let hits;
  try { hits = words.length ? await searchBible(words) : []; }
  catch { return 'Verse search could not load. Try again or enter a verse reference.'; }
  return hits.length ? 'These passages contain your search terms. Read them in context as you consider your question.\n\n'+hits.map(r => lookup(books,r)).join('\n\n') : 'I couldn’t locate a passage for that wording. Try a name, a phrase from the King James Bible, or a verse reference.';
}
function append(name, message) {
  const article=document.createElement('article'), title=document.createElement('b'), p=document.createElement('div');
  title.textContent=name; p.textContent=message;
  if(name==='You') article.className='you';
  article.append(title,p); $('history').append(article); $('history').scrollTop=$('history').scrollHeight; return p;
}
function state(label, talking=false) {
  $('guideState').textContent=label;
  document.querySelector('.portrait').classList.toggle('talking',talking);
}
let activeUtterance;
let playbackTimer;
function stopSpeech() {
  speechId++;
  clearTimeout(playbackTimer);
  if (synth?.speaking || synth?.pending || activeUtterance) synth?.cancel();
  activeUtterance = null;
  state('Ready to listen');
}
function speak(message) {
  stopSpeech();
  if(!voiceOn || !synth) return;
  const id=speechId;
  // Keep punctuation and bound each utterance for engines with length limits.
  const parts=message.replaceAll('[JESUS]','').match(/.{1,180}(?:\s+|$)|.{1,180}/g)||[message];
  function next() {
    if(id!==speechId) return;
    if(!parts.length) {activeUtterance=null;state('Ready to listen');return;}
    const u=new SpeechSynthesisUtterance(parts.shift());
    activeUtterance=u; // Retain the current utterance through WebKit callbacks.
    const voices=synth.getVoices().filter(v=>/^en/i.test(v.lang));
    const preferred=voices.find(v=>/David|Daniel|George|Guy|Alex\b/i.test(v.name))||voices[0]||null;
    if (preferred) u.voice=preferred;
    u.lang=preferred?.lang || 'en-US';u.rate=.95;
    // A silent playback denial can omit both start and error on mobile.
    const failed = () => {
      if (activeUtterance !== u || id !== speechId) return;
      stopSpeech();
      $('status').textContent='Audio did not play. Tap Read aloud to retry.';
    };
    playbackTimer=setTimeout(failed,8000);
    u.onstart=()=>{
      if (activeUtterance !== u || id !== speechId) return;
      clearTimeout(playbackTimer);
      state('Speaking',true);
    };
    u.onend=()=>{
      if (activeUtterance !== u || id !== speechId) return;
      clearTimeout(playbackTimer);
      next();
    };
    u.onerror=failed;
    try { if (synth.paused) synth.resume(); synth.speak(u); } catch { u.onerror(); }
  } next();
}
function closeMic() {
  const session = recognition;
  recognition = null; // Invalidate callbacks before abort can emit end or error.
  if (session) { try { session.abort(); } catch { /* The native session may already be closed. */ } }
  $('mic').lastChild.textContent = ' Use microphone';
  $('mic').setAttribute('aria-pressed','false');
}
async function ask(input) {
  const q = input.trim().slice(0,500);
  if (!q) { $('question').focus(); return; }
  const current = ++turn;
  closeMic();
  stopSpeech();
  $('status').textContent = '';
  $('question').value = '';
  document.querySelector('.starters').open=false;
  append('You',q);
  // Reserve the reply in transcript order while the Bible is loading.
  const reply = append('Elias','Looking up Scripture…');
  const books = await loadBible();
  const message = await answer(q,books);
  renderAnswer(reply,message,books);
  if (canSpeak) {
    const read=document.createElement('button');
    read.type='button';
    read.className='read-aloud';
    read.textContent='Read aloud';
    read.onclick=()=>{
      ++turn;
      closeMic();
      voiceOn=true;
      soundLabel();
      $('status').textContent='';
      speak(message); // Start directly inside the tap, even after an asynchronous lookup.
    };
    reply.append(read);
  }
  if (current === turn) {
    const history = $('history');
    history.scrollTop += reply.parentElement.getBoundingClientRect().top - history.getBoundingClientRect().top;
    speak(message);
  }
}
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  ask($('question').value);
};
$('choices').onclick = event => {
  if (event.target.tagName === 'BUTTON') ask(event.target.textContent);
};
function soundLabel() {
  $('soundLabel').textContent = voiceOn ? 'Voice on' : 'Voice off';
  $('sound').setAttribute('aria-pressed',String(voiceOn));
}
soundLabel();
$('sound').onclick = () => {
  if (!canSpeak) { $('status').textContent='Audio is unavailable in this browser.'; return; }
  voiceOn = !voiceOn;
  if (!recognition) stopSpeech();
  soundLabel();
};
$('dictate').onclick = () => {
  ++turn;
  closeMic();
  stopSpeech();
  $('question').focus(); // iOS opens its keyboard only during a user gesture.
  $('status').textContent='Tap the microphone on your iPhone keyboard, dictate, then send. If it is missing, enable Dictation in Settings → General → Keyboard.';
};
// Stop capture and pending replies when Safari navigates away or caches this page.
window.addEventListener('pagehide', () => {
  ++turn;
  closeMic();
  stopSpeech();
  $('status').textContent='';
});
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
$('mic').onclick = () => {
  if (!Recognition) {
    $('status').textContent='Browser speech recognition is unavailable. Tap Keyboard dictation or type your question.';
    $('question').focus();
    return;
  }
  if (recognition) {
    closeMic();
    state('Ready to listen');
    $('status').textContent='';
    return;
  }
  ++turn;
  stopSpeech();
  try {
    // Claim the session during startup so rapid taps cannot create overlapping listeners.
    const session = new Recognition();
    recognition = session;
    session.lang='en-US';
    session.continuous=false;
    session.interimResults=false;
    $('mic').lastChild.textContent=' Cancel microphone';
    $('mic').setAttribute('aria-pressed','true');
    $('status').textContent='Starting microphone…';
    session.onstart = () => {
      if (recognition !== session) return;
      $('status').textContent='Listening…';
      state('Listening');
    };
    session.onresult = event => {
      if (recognition !== session) return;
      const q = event.results?.[event.resultIndex ?? 0]?.[0]?.transcript?.trim();
      if (q) {
        closeMic();
        state('Ready to listen');
        $('question').value=q.slice(0,500);
        $('question').focus();
        $('status').textContent='Review your transcript, then send your question.';
      }
      else $('status').textContent='No words received. Try again or type your question.';
    };
    session.onerror = event => {
      if (recognition !== session) return;
      closeMic();
      state('Ready to listen');
      const hints={
        'not-allowed':'Allow microphone access in Safari’s settings for this website, or tap Keyboard dictation.',
        'service-not-allowed':'Speech recognition is unavailable. Check that Siri is enabled, or tap Keyboard dictation.',
        'audio-capture':'Safari could not capture audio. Check your microphone or tap Keyboard dictation.',
        'no-speech':'No speech detected. Try again or tap Keyboard dictation.',
        'network':'Speech recognition could not connect. Try Keyboard dictation.'
      };
      $('status').textContent=hints[event.error] || 'Microphone unavailable. Try Keyboard dictation.';

    };
    session.onend = () => {
      if (recognition !== session) return;
      recognition=null;
      closeMic();
      state('Ready to listen');
      if (['Listening…','Starting microphone…'].includes($('status').textContent))
        $('status').textContent='No question received. Try again or type your question.';
    };
    session.start();
  } catch {
    recognition=null;
    closeMic();
    state('Ready to listen');
    $('status').textContent='Microphone unavailable. Type your question above.';
  }
};

$('expand').onclick=()=>{
  const expanded=$('history').classList.toggle('expanded');
  $('expand').setAttribute('aria-expanded',String(expanded));
  $('expand').textContent=expanded ? 'Collapse' : 'Expand';
};
