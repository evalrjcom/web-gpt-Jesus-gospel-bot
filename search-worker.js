// The worker owns its index. Fetching here avoids cloning a full Bible on the UI thread.
let index;
async function buildIndex() {
  const response = await fetch('bible.json');
  if (!response.ok) throw Error('Bible download failed');
  const books = await response.json();
  return books.flatMap(book => book.chapters.flatMap((chapter,c) =>
    chapter.map((verse,v) => ({
      text:' '+verse.replaceAll('[JESUS]','').toLowerCase().replace(/æ/g,'ae')
        .replace(/[^a-z0-9]+/g,' ').trim()+' ',
      ref:book.name+' '+(c+1)+':'+(v+1)
    }))));
}
self.onmessage = async ({data:{id,words}}) => {
  try {
    index ??= buildIndex();
    const refs = [];
    for (const verse of await index) {
      if (words.every(word => verse.text.includes(' '+word+' '))) refs.push(verse.ref);
      if (refs.length === 2) break;
    }
    self.postMessage({id,refs});
  } catch {
    index = undefined;
    self.postMessage({id,error:true});
  }
};
