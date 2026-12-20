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
for (const name of ['data/bank_sam','data/bank_nt','data/bank_extra','data/bank_extra2','data/bank_extra3','data/verses','data/book_verses','engine']) {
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
test('cinci teste pe carte, fără exerciții sau versete repetate în serie', () => {
  for(const c of CATS)for(let b=0;b<3;b++){
    const list=testsFor(c.id).filter(t=>t.bookIndex===b);
    assert.equal(list.length,5);
    assert.equal(new Set(list.flatMap(t=>[...t.tf,...t.mc,t.mt,...t.ms].map(q=>q.id))).size,120);
    assert.equal(new Set(list.flatMap(t=>t.ov.map(v=>v.ref))).size,15);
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
    assert.equal(list.length,60);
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
        const expected=['1 Samuel','2 Samuel',c.ntName][Math.floor((t.n-46)/5)];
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
