'use strict';
// A deterministic, untrained, two-block decoder. Each token occupies one row.
const Model = (() => {
  const width = 8, heads = 2, size = width / heads;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const dot = (a,b) => a.reduce((sum,x,i) => sum + x*b[i], 0);
  const transpose = a => a[0].map((_,i) => a.map(row => row[i]));
  function multiply(a,b) {
    const columns = transpose(b);
    return a.map(row => columns.map(column => dot(row,column)));
  }
  const plus = (a,b) => a.map((row,i) => row.map((v,j) => v + b[i][j]));
  function norm(row) {
    const mean = row.reduce((a,b)=>a+b,0) / row.length;
    const centered = row.map(x => x-mean);
    const divisor = Math.sqrt(dot(centered,centered)/row.length + 1e-5);
    return centered.map(x => x/divisor);
  }
  function softmax(row, temperature=1) {
    const max = Math.max(...row);
    const exp = row.map(x => Math.exp((x-max)/temperature));
    const total = exp.reduce((a,b)=>a+b,0);
    return exp.map(x => x/total);
  }
  function vector(key,n) {
    let seed = 2166136261;
    for (const ch of key) seed = Math.imul(seed ^ ch.codePointAt(0),16777619);
    return range(n, () => {
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
      return seed/2147483648 - 1;
    });
  }
  const matrix = (key,m,n) => range(m,i => vector(key+'/'+i,n).map(x=>x*Math.sqrt(3/m)));
  function tokenize(text) {
    const tokens = text.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*|[^\s]/gu) || [];
    if (!tokens.length || tokens.length>12) throw Error('Enter 1–12 tokens, including punctuation.');
    return tokens;
  }
  function block(input, layer, mask, temperature) {
    const project = (key,n) => multiply(input,matrix(layer+key,width,n));
    const attention = range(heads,h => {
      const q=project('Q'+h,size), k=project('K'+h,size), v=project('V'+h,size);
      const raw=multiply(q,transpose(k)).map(row=>row.map(x=>x/Math.sqrt(size)));
      const scores=raw.map((row,i)=>row.map((x,j)=> mask && j>i ? -Infinity : x));
      const weights=scores.map(row=>softmax(row,temperature));
      return {q,k,v,raw,scores,weights,context:multiply(weights,v)};
    });
    const concat=input.map((_,i)=>attention.flatMap(a=>a.context[i]));
    const mix=multiply(concat,matrix(layer+'O',width,width));
    const residual=plus(input,mix);
    const hidden=residual.map(norm);
    const relu=multiply(hidden,matrix(layer+'up',width,16)).map(row=>row.map(x=>Math.max(0,x)));
    const ff=multiply(relu,matrix(layer+'down',16,width));
    const output=plus(hidden,ff).map(norm);
    return {input,attention,mix,residual,hidden,relu,ff,output};
  }
  function run(text,mask=true,temperature=1) {
    if (!(temperature>=0.25 && temperature<=2)) throw Error('Temperature out of range');
    const tokens=tokenize(text);
    const vocab=[...new Set(tokens)];
    const ids=tokens.map(t=>vocab.indexOf(t));
    const table=vocab.map(t=>vector('embed/'+t,width));
    const embeddings=ids.map(i=>table[i]);
    const positions=tokens.map((_,p)=>range(width,j=>{
      const phase=p/10000**(2*Math.floor(j/2)/width);
      return j%2 ? Math.cos(phase) : Math.sin(phase);
    }));
    const input=plus(embeddings,positions);
    const first=block(input,1,mask,temperature);
    const second=block(first.output,2,mask,temperature);
    const logits=multiply(second.output,transpose(table));
    const probabilities=logits.map(row=>softmax(row));
    return {tokens,vocab,ids,embeddings,positions,input,blocks:[first,second],logits,probabilities};
  }
  return {run,tokenize,softmax,norm,multiply,dot};
})();
if(typeof module!=='undefined') module.exports=Model;
