const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const read = f => readFileSync(join(__dirname, '../public/js', f), 'utf8');
const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const name of ['data/bank_sam','data/bank_nt','data/bank_extra','data/bank_extra2','data/bank_extra3','data/verses','data/book_verses','data/bank_extra4','data/book_practice','engine']) {
  vm.runInContext(read(name + '.js'), sandbox);
}
const { CATS, testsFor, makeSession, scoreAll, countItems, makeVerseSession, prep, passages } = sandbox.TIN;
const books = {p:"Iuda", c23:"Iuda", c45:"1 Petru", c67:"Filipeni", c89:"Galateni", c1011:"Evrei", a1835:"Evrei", a35:"Evrei"};
const bible = {};
const all = Object.keys(sandbox.BANK).flatMap(b => Object.values(prep(b)).flat());
const reference = ref => {
  const blocks = passages(ref);
  if (!blocks.length) return assert.ok(Object.values(books).includes(ref), ref);
  for (const {book,chapter,verses} of blocks) {
    const text = bible[book] ??= JSON.parse(read('data/bib/' + book + '.json'));
    assert.ok(text[chapter-1], ref);
    for (const v of verses || []) assert.ok(text[chapter-1][v-1], ref);
  }
};
test('toate trimiterile și variantele din bancă', () => {
  assert.equal(new Set(all.map(q=>q.id)).size,all.length);
  for (const q of all) {
    reference(q.ref);
    if (q.type==='tf') {
      assert.equal(typeof q.ans,'boolean',q.id);
      if (!q.ans) assert.ok(q.fix,q.id);
    } else if (q.type==='mt') {
      assert.equal(q.pairs.length,5,q.id);
      for (const i of [0,1]) assert.equal(new Set(q.pairs.map(row=>row[i].trim().toLowerCase())).size,5,q.id);
    } else {
      assert.equal(q.opts.length,3,q.id);
      assert.equal(new Set(q.opts.map(s=>s.trim().toLowerCase())).size,3,q.id);
      if (q.type==='ms') {
        assert.ok(q.cor.every(x=>Number.isInteger(x)&&x>=0&&x<=2),q.id);
        assert.equal(q.cor.length,new Set(q.cor).size,q.id);
      }
    }
  }
  assert.equal(all.filter(q=>q.w===3).length,94);
});
test('testele 1–35 păstrează întrebările, ordinea și cheile de răspuns dinaintea Setului 3', () => {
  const legacy = CATS.map(c => testsFor(c.id).slice(0,35).map(t => makeSession(c.id,t.n).items
    .map(it => [it.q.id??it.q.ref,it.correct??it.q.ans,it.order,it.rorder])));
  assert.equal(createHash('sha256').update(JSON.stringify(legacy)).digest('hex'),'01926c8d97a39ad60ccd30c054146b1c03d5498c2fe4d9cf414ec751916d9781');
});
test('toate cele 360 de teste deja publicate rămân identice', () => {
  const prior = CATS.map(c=>testsFor(c.id).slice(0,45).map(t=>makeSession(c.id,t.n).items));
  assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),'033e102c84373d452304885356a2bc9d68407ae9789138856860ba316b0e1663');
});
test('primele 60 de teste din fiecare categorie își păstrează conținutul și cheia de răspuns', () => {
  const prior=CATS.map(c=>testsFor(c.id).slice(0,60).map(t=>makeSession(c.id,t.n).items));
  assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),'206fc3159c9a68237202dfc0b240e2d72e9f4ee4b84b406221f18818d43f4a46');
});
test('Testul 6 folosește doar banca nouă și toate cele șapte cărți sunt acoperite', () => {
  const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const old=new Set(all.filter(q=>q.w<4).map(q=>norm(q.text)));
  const added=all.filter(q=>q.w===4);
  assert.equal(added.length,168);
  assert.equal(new Set(added.map(q=>norm(q.text))).size,168);
  for(const q of added){
    assert.ok(!old.has(norm(q.text)),q.id);
    assert.ok(passages(q.ref).every(p=>p.verses?.length),q.ref);
  }
  const used=new Set(),verses=new Set();
  for(const c of CATS){
    const list=testsFor(c.id);
    for(const [index,t] of list.slice(0,63).entries()){
      assert.equal(t.n,index+1);
      const questions=[...t.tf,...t.mc,t.mt,...t.ms];
      if(t.n<=60){assert.ok(questions.every(q=>q.w<4)); continue;}
      assert.equal(t.number,6);
      assert.equal(t.bookIndex,t.n-61);
      assert.equal(t.tf.filter(q=>q.ans).length,5);
      assert.ok(questions.every(q=>q.w===4));
      questions.forEach(q=>used.add(q.id));
      t.ov.forEach(v=>verses.add(v.ref));
    }
  }
  assert.deepEqual([...new Set(added.filter(q=>q.type==='ms').map(q=>q.cor.length))].sort(),[0,1,2,3]);
  assert.equal(used.size,168);
  assert.equal(verses.size,21);
});
test('cele 224 de versete folosite de Testul 6 corespund verificării VDCC', () => {
  // Amprenta a fost calculată din modulul VDCC SWORD. Nu includem modulul în aplicație.
  const source=new Map();
  for(const c of CATS)for(const t of testsFor(c.id).slice(60,63)){
    for(const {q} of makeSession(c.id,t.n).items){
      for(const {book,chapter,verses} of passages(q.ref))for(const num of verses){
        const k=[book,chapter,num].join('.');
        const text=bible[book] ??= JSON.parse(read('data/bib/'+book+'.json'));
        source.set(k,text[chapter-1][num-1].toLowerCase().normalize('NFD')
          .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim());
      }
    }
  }
  assert.equal(source.size,224);
  assert.equal(createHash('sha256').update(JSON.stringify([...source])).digest('hex'),'6edc486f04cf033e50516c55cd8f410cdc2d69c31a3ba1d9ac4e3909d22d2b07');
});
test('primele șase teste pe carte, fără exerciții sau versete repetate în serie', () => {
  for(const c of CATS)for(let b=0;b<3;b++){
    const list=testsFor(c.id).filter(t=>t.bookIndex===b && t.number<=6);
    assert.equal(list.length,6);
    assert.equal(new Set(list.flatMap(t=>[...t.tf,...t.mc,t.mt,...t.ms].map(q=>q.id))).size,144);
    assert.equal(new Set(list.flatMap(t=>t.ov.map(v=>v.ref))).size,18);
  }
});
function answer(it) {
  if (it.sec==='tf') return it.q.ans;
  if (it.sec==='ms') return {none:!it.correct.length,sel:it.correct};
  if (it.sec==='or') return it.parts.map((_,i)=>it.order.indexOf(i));
  return it.correct;
}
test('toate testele, simulările și exercițiile pe versete se notează corect', () => {
  assert.equal(CATS.length,8);
  for (const c of CATS) {
    const list=testsFor(c.id),seen=new Set();
    assert.equal(list.length,105);
    assert.equal(c.ntName,books[c.id]);
    const memory=sandbox.VERSES[c.verses];
    assert.equal(new Set(memory.map(v=>v.ref)).size,10);
    for (const t of list) {
      const id=c.id+' / '+t.n;
      const {items}=makeSession(c.id,t.n);
      assert.equal(countItems(items,[]).total,31,id);
      const answers=items.map(answer);
      assert.equal(countItems(items,answers).done,31,id);
      assert.equal(scoreAll(items,answers).total,100,id);
      assert.equal(scoreAll(items,[]).total,0,id);
      assert.equal(t.ov.length,3,id);
      if(!t.book){
        assert.ok(t.ov.every(v=>memory.includes(v)),id);
        assert.ok(t.books.includes(c.ntName),id);
      }
      const questions=items.filter(it=>it.sec!=='or').map(it=>it.q);
      assert.equal(new Set(questions.map(q=>q.text)).size,24,id);
      for(const q of questions) {
        reference(q.ref);
        assert.ok(['sam',c.nt].includes(q.src),id);
      }
      if(t.n>45){
        const expected=['1 Samuel','2 Samuel',c.ntName][t.n>60 ? (t.n-61)%3 : Math.floor((t.n-46)/5)];
        assert.equal(t.book,expected,id);
        assert.deepEqual(Array.from(t.books),[expected]);
        for(const it of items){
          const ps=passages(it.q.ref);
          assert.ok(it.q.ref===expected || ps.length && ps.every(p=>p.name===expected),id+' / '+it.q.ref);
          if(it.sec==='or'){
            const {book,chapter,verses}=ps[0];
            const txt=bible[book] ??= JSON.parse(read('data/bib/'+book+'.json'));
            assert.equal(it.q.text,txt[chapter-1][verses[0]-1],id);
          }
        }
        continue;
      }
      if(t.n<=35)continue;
      assert.equal(t.set,3,id);
      assert.equal(t.books.length,3,id);
      for(const group of [t.tf,t.mc,t.ms])for(const name of ['1 Samuel','2 Samuel',c.ntName]) {
        assert.ok(group.some(q=>q.ref.startsWith(name)),id+' '+name);
      }
      assert.equal(new Set([...t.tf,...t.mc,...t.ms].map(q=>q.ref)).size,23,id);
      assert.ok(questions.filter(q=>q.w===3).length>=3,id);
      for(const q of questions) {
        assert.ok(!seen.has(q.id),id+' / '+q.id);
        seen.add(q.id);
      }
    }
    assert.equal(seen.size,240);
    for (const mode of [1,2,3,4]) {
      const {items}=makeVerseSession(c.id,mode);
      assert.equal(items.length,10);
      assert.equal(scoreAll(items,items.map(answer)).total,100);
      assert.equal(scoreAll(items,[]).total,0);
    }
  }
});

test('primele 504 teste sunt identice cu versiunea cu 63 de teste pe categorie', () => {
  const prior = CATS.map(c => testsFor(c.id).slice(0,63).map(t => makeSession(c.id,t.n).items));
  assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),
    '1e0d09428373860f545c730fd776e9dee9cd4069f866212ba86af396ff72c834');
});

test('105 teste pe categorie, cu 20 pe fiecare carte și 8 exerciții noi în testele 7–20', () => {
  assert.equal(sandbox.TIN.TOTAL_TESTS,840);
  const added = all.filter(q=>q.w===5);
  const normalize = s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  const old = new Set(all.filter(q=>q.w<5).map(q=>normalize(q.text)));
  assert.equal(new Set(added.map(q=>normalize(q.text))).size,784);
  for (const q of added) assert.ok(!old.has(normalize(q.text)),q.text);
  const used = new Set(), source = new Map();
  for(const c of CATS) {
    const list=testsFor(c.id);
    assert.equal(list.filter(t=>t.set===3).length,10);
    for(let b=0;b<3;b++){
      const group=list.filter(t=>t.bookIndex===b);
      assert.deepEqual(Array.from(group,t=>t.number),Array.from({length:20},(_,i)=>i+1));
      const seen = new Set();
      for(const t of group.slice(6)){
        assert.equal(t.n,64+(t.number-7)*3+b);
        assert.equal(t.tf.filter(q=>q.ans).length,5);
        assert.equal(new Set(t.ov.map(v=>v.ref)).size,3);
        const fresh=[...t.tf,...t.mc,t.mt,...t.ms].filter(q=>q.w===5);
        assert.equal(fresh.length,8);
        for(const q of fresh) {
          assert.ok(!seen.has(q.id),q.id);
          seen.add(q.id);
          used.add(q.id);
        }
      }
    }
    for(const t of list.slice(63))for (const {q} of makeSession(c.id,t.n).items) {
      for (const {name,book,chapter,verses} of passages(q.ref)) for(const num of verses){
        const txt = bible[book] ??= JSON.parse(read('data/bib/'+book+'.json'));
        source.set([name,chapter,num].join('.'),normalize(txt[chapter-1][num-1]));
      }
    }
  }
  assert.equal(used.size,784);
  // Amprenta selecției din VDCC, fără diferențe de punctuație sau diacritice.
  assert.equal(source.size,1312);
  assert.equal(createHash('sha256').update(JSON.stringify([...source])).digest('hex'),
    '932ef122d7237e729dd07f7eadf6e22eebaea708ee21a319cc9348b6602e4858');
});

test('cheile pentru fragmente, ordinea cuvintelor și referințele noi se verifică în pasaj', () => {
  const tokens = s => ' '+s.toLowerCase().replace(/[^\p{L}\d-]+/gu,' ').trim()+' ';
  const verse = ({book,chapter,verses}) => {
    const txt = bible[book] ??= JSON.parse(read('data/bib/'+book+'.json'));
    assert.equal(verses.length,1);
    return tokens(txt[chapter-1][verses[0]-1]);
  };
  for (const q of all.filter(q=>q.w===5)){
    const lines = passages(q.ref).map(verse);
    const contains = s => lines[0].includes(tokens(s));
    const quotes = Array.from(q.text.matchAll(/„([^”]+)”/g),m=>m[1]);
    if (q.type==='mt') {
      assert.equal(lines.length,5);
      q.pairs.forEach(([left,right],i)=>{
        assert.ok(lines[i].includes(tokens(left+' '+right)),q.ref);
        for(const [,other] of q.pairs)if(right!==other)
          assert.ok(!lines.some(s=>s.includes(tokens(left+' '+other))),q.ref);
      });
    } else if (q.type==='tf'){
      assert.equal(contains(quotes.join(' ')),q.ans,q.text);
      if(!q.ans)assert.ok(contains(quotes[0]+' '+q.fix.match(/„([^”]+)”/)[1]),q.text);
    } else if(q.type==='ms'){
      q.opts.forEach((s,i)=>assert.equal(contains(s),q.cor.includes(i),q.ref+' '+s));
    } else if(q.text.startsWith('Ce cuvânt lipsește din ')){
      q.opts.forEach((s,i)=>assert.equal(contains(quotes[0].replace('____',s)),i===0,q.text));
    } else if(q.text.startsWith('Cum continuă ')){
      q.opts.forEach((s,i)=>assert.equal(contains(quotes[0]+' '+s),i===0,q.text));
    } else if(q.text.startsWith('În ce verset găsești ')){
      q.opts.forEach((ref,i)=>assert.equal(verse(passages(ref)[0]).includes(tokens(quotes[0])),i===0,q.text));
    }
  }
});

test('previzualizarea rezultatului arată cartea și numărul corect până la 105',()=>{
  const share = require('../api/share.js');
  for(const c of CATS)for(const t of testsFor(c.id)){
    const code = Buffer.from([c.id,t.n,90].join('|')).toString('hex');
    let html;
    share({query:{code},headers:{}},{setHeader(){},end(s){html=s;}});
    const label = t.book ? t.title : t.set===3 ? 'Simularea '+(t.n-35) : 'Testul '+t.n;
    assert.ok(html.includes('90/100 la '+label+'</title>'),c.id+' '+t.n);
  }
});
