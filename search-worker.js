importScripts('corpus.js');
let pendingIndex;
async function loadIndex() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),30000);
  try {
    const response = await fetch('search-index.json',{signal:controller.signal});
    if (!response.ok) throw Error('Index download failed');
    return await response.json();
  } finally { clearTimeout(timer); }
}
function verseIds(encoded) {
  const ids = [];
  let id = 0, delta = 0, shift = 0;
  for (const char of atob(encoded)) {
    const byte = char.charCodeAt(0);
    delta += (byte & 127) << shift;
    if (byte & 128) { shift += 7; continue; }
    id += delta;
    ids.push(id);
    delta = shift = 0;
  }
  return ids;
}
function reference(id) {
  for (const [book,lengths] of Object.entries(chapterLengths)) {
    for (let c=0;c<lengths.length;c++) {
      if (id<lengths[c]) return book+' '+(c+1)+':'+(id+1);
      id-=lengths[c];
    }
  }
  throw Error('Invalid verse number');
}
self.onmessage = async ({data:{id,words}}) => {
  try {
    pendingIndex ??= loadIndex();
    const index = await pendingIndex;
    let refs=[];
    if (words.length && words.every(word=>Object.hasOwn(index,word))) {
      const lists=words.map(word=>verseIds(index[word])).sort((a,b)=>a.length-b.length);
      const others=lists.slice(1).map(list=>new Set(list));
      for(const candidate of lists[0]){
        if(others.every(ids=>ids.has(candidate))) refs.push(reference(candidate));
        if(refs.length===2) break;
      }
    }
    self.postMessage({id,refs});
  } catch {
    pendingIndex=undefined;
    self.postMessage({id,error:true});
  }
};
