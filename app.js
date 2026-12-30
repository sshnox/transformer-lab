'use strict';
const $ = id => document.getElementById(id);
const el = (tag,text) => {
  const node = document.createElement(tag);
  if(text != null) node.textContent = text;
  return node;
};
const fixed = n => Number.isFinite(n) ? n.toFixed(3) : '−∞';
const pct = x => x>0 && x<.0005 ? '<0.1%' : (100*x).toFixed(1)+'%';
const best = row => row.indexOf(Math.max(...row));
const initial = $('prompt').value;
let data, token, key, stage=3, timer, score=0, round=0, solved=false, question;
const names=['Tokens','Embedding','Position','Attention','Add & norm','Feed-forward','Output'];
const notes=[
  'Split words and punctuation, then number each distinct token in order of first appearance. Repeated tokens reuse the same ID.',
  'Look up eight values for each token. This small, fixed vocabulary table is generated deterministically from each token.',
  'Add a sinusoidal position vector to each embedding. The same word at a different position now has different coordinates.',
  'Each row is a query. Columns are keys. Select a cell to follow its score and weight, including attention to itself.',
  'Join both heads, project back to eight dimensions, then add the block input and normalize each row.',
  'Process each token independently with a shared 8 → 16 → 8 network. A second residual and normalization finish the block.',
  'Project the last block onto the input vocabulary. These are illustrative probabilities from untrained weights, not language predictions.'
];
const formulas=['IDs = index in local vocabulary','E = table[ID]','X = E + PE(position)','A = softmax((QKᵀ / √4 + mask) / T) · V',
  'H = LayerNorm(X + Concat(heads) Wₒ)','Y = LayerNorm(H + ReLU(H W₁) W₂)','P = softmax(Y₂ Eᵀ)'];
const choices=['ids','embeddings','positions','input','q','k','v','raw','scores','weights','context','mix','residual','hidden','relu','ff','output','logits','probabilities'];
const block=()=>data.blocks[Number($('layer').value)];
const head=()=>block().attention[Number($('head').value)];
const label=i=>data.tokens[i]+' ['+(i+1)+']';
function matrices(){
  const {input,mix,residual,hidden,relu,ff,output}=block();
  const {embeddings,positions,logits,probabilities}=data;
  return {ids:data.ids.map(id=>[id]),embeddings,positions,input,...head(),mix,residual,hidden,relu,ff,output,logits,probabilities};
}
function compute(text){
  data=Model.run(text,$('mask').checked,Number($('temp').value));
  $('value').textContent=Number($('temp').value).toFixed(2);
  key=best(head().weights[token] || head().weights.at(-1));
}
function buttons(node,items,action,selected=-1){
  node.replaceChildren(...items.map((text,i)=>{
    const b=el('button',text);
    b.onclick=()=>action(i);
    if(selected>=0)b.setAttribute('aria-pressed',String(i===selected));
    return b;
  }));
}
function selectToken(i){
  token=i;
  key=best(head().weights[i]);
  render();
}
function matrixView(m){
  if($('advanced').hidden)return;
  const name=$('matrix').value, rows=m[name], table=el('table');
  $('shape').textContent=rows.length+' × '+rows[0].length;
  table.setAttribute('aria-label',name+' matrix');
  const header=el('tr');
  header.append(el('th','Token'));
  rows[0].forEach((_,i)=>{
    const column=['scores','raw','weights'].includes(name)?label(i):
      ['logits','probabilities'].includes(name)?data.vocab[i]:i+1;
    header.append(el('th',column));
  });
  table.append(header);
  rows.forEach((row,i)=>{
    const tr=el('tr');
    if(i===token)tr.className='selected';
    tr.append(el('th',label(i)),...row.map(x=>el('td',fixed(x))));
    table.append(tr);
  });
  $('table').replaceChildren(table);
  $('math').textContent='Block '+(Number($('layer').value)+1)+' · Head '+(Number($('head').value)+1)+
    ' · Q['+(token+1)+'] · K['+(key+1)+'] = '+fixed(Model.dot(m.q[token],m.k[key]))+
    ' → scaled score '+fixed(m.raw[token][key])+' → masked score '+fixed(m.scores[token][key])+
    ' → weight '+pct(m.weights[token][key])+'. Input is the selected block’s input. Logits and probabilities always use block 2.';
}
function attention(m){
  const map=el('div'), n=data.tokens.length;
  map.className='map'+(n>8?' dense':'');
  map.style.gridTemplateColumns='minmax(42px,1.6fr) repeat('+n+',minmax(0,1fr))';
  map.append(el('span','Q ↓ K →'));
  data.tokens.forEach((t,i)=>{
    const title=el('span',n>8?i+1:t);
    title.title=label(i);
    map.append(title);
  });
  const detail=el('div');
  detail.className='readout';
  detail.setAttribute('aria-live','polite');
  function inspect(i,j){
    token=i;key=j;
    const hidden=!Number.isFinite(m.scores[i][j]);
    detail.textContent=label(i)+' → '+label(j)+' · '+(hidden?'Masked future token · 0%':
      fixed(Model.dot(m.q[i],m.k[j]))+' / √4 = '+fixed(m.raw[i][j])+' → '+pct(m.weights[i][j]));
    map.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i*n+j)));
    map.querySelectorAll('.row-label').forEach((l,k)=>l.classList.toggle('selected',k===i));
    markTokens();
    matrixView(m);
    paintScene(m);
  }
  m.weights.forEach((row,i)=>{
    const caption=el('span',label(i));
    caption.className='row-label'; caption.title=label(i); map.append(caption);
    row.forEach((x,j)=>{
      const masked=!Number.isFinite(m.scores[i][j]);
      const b=el('button',masked?'·':Math.round(100*x));
      b.title=label(i)+' → '+label(j)+' · '+(masked?'Masked':pct(x));
      b.setAttribute('aria-label',b.title);
      b.style.setProperty('--p',Math.sqrt(x)*100+'%');
      b.style.setProperty('--ink',x>.21?'#041e29':'var(--text)');
      if(masked)b.className='masked';
      b.onclick=()=>inspect(i,j);
      map.append(b);
    });
  });
  $('visual').append(map,el('small','Weights in % · Each row sums to 100% before rounding · Dots are masked.'),detail);
  inspect(token,key);
}
function vector(m){
  const rows=[m.ids,m.embeddings,m.positions,m.weights,m.hidden,m.output,m.probabilities][stage];
  const values=rows[token], max=Math.max(...values.map(Math.abs),.001);
  const list=el('div');list.className='vector';
  $('visual').append(el('small',label(token)+' · '+(stage===6?'Vocabulary probabilities':stage===0?'Local token ID':'Cyan positive · Violet negative')));
  values.forEach((x,i)=>{
    const row=el('div'), track=el('i'), fill=el('b');
    const title=stage===6?data.vocab[i]:stage===0?'Token ID':'Dim '+(i+1);
    const tag=el('span',title);tag.title=title;
    fill.style.width=(100*Math.abs(x)/(stage===6?1:max))+'%';
    if(x<0)fill.className='neg';
    track.append(fill);
    row.append(tag,track,el('span',stage===6?pct(x):stage===0?x:fixed(x)));
    list.append(row);
  });
  $('visual').append(list);
}
function markTokens(){
  [...$('tokens').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===token)));
}
function paintScene(m){
  const layers=[m.ids,m.embeddings,m.positions,m.weights,m.hidden,m.output,m.probabilities];
  Scene.render(names.map((name,i)=>({name,values:layers[i]})),stage,token);
}
function render(){
  const m=matrices();
  markTokens();
  [...$('stages').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));
  $('title').textContent=names[stage];
  $('lesson').textContent=notes[stage];
  $('formula').textContent=formulas[stage];
  $('visual').replaceChildren();
  if(stage===3)attention(m);
  else { vector(m);matrixView(m);paintScene(m); }
  $('back').disabled=stage===0;
  $('next').disabled=stage===6;
}
function stop(){
  clearInterval(timer);timer=null;
  $('play').textContent=stage===6?'↻ Replay':'▶ Run pass';
}
function go(i){
  stage=i;stop();
  $('matrix').value=['ids','embeddings','positions','weights','hidden','output','probabilities'][stage];
  render();
}
function ask(){
  const n=data.tokens.length;
  const target=n-1-Math.floor(round/2)%Math.max(1,n-1);
  const weights=head().weights[target];
  const output=round%2===1;
  const row=output?data.probabilities[target]:weights;
  const items=output?data.vocab:data.tokens.map((_,i)=>label(i));
  question={row,items,target,output,answer:best(row)};
  $('question').textContent=output?'Which vocabulary item has the highest output probability at '+label(target)+'?':
    'Which key gets the most attention from '+label(target)+' in this head?';
  buttons($('answers'),items,answer);
  $('feedback').textContent=solved?'Round complete. Choose Next question to continue.':'';
  if(n===1)$('feedback').textContent='Enter two or more tokens to unlock the quiz.';
  [...$('answers').children].forEach(b=>b.disabled=solved||n===1);
  $('score').textContent=score+' pts';
}
function answer(i){
  if(solved||data.tokens.length<2)return;
  const {row,items,answer:winner}=question;
  if(row[i]!==row[winner]){
    $('feedback').textContent=items[i]+' has '+pct(row[i])+'. Look for a larger value.';
    return;
  }
  solved=true;score+=10;
  $('feedback').textContent='Correct · '+items[i]+' has '+pct(row[i])+'. +10 points';
  $('score').textContent=score+' pts';
  [...$('answers').children].forEach(b=>b.disabled=true);
}
function apply(){
  try{compute($('prompt').value);}
  catch(e){$('error').textContent=e.message;return;}
  $('error').textContent='';
  token=data.tokens.length-1;
  key=best(head().weights[token]);
  buttons($('tokens'),data.tokens,(i)=>{stop();selectToken(i);},token);
  [...$('tokens').children].forEach((b,i)=>b.setAttribute('aria-label',label(i)));
  $('count').textContent=data.tokens.length+' tokens · '+data.vocab.length+' unique';
  round=0;solved=false;score=0;
  go(3);ask();
}
$('entry').onsubmit=e=>{e.preventDefault();apply();};
$('example').onchange=()=>{if($('example').value){$('prompt').value=$('example').value;apply();}};
$('new').onclick=()=>{
  round++;solved=false;ask();
  token=question.target;key=best(head().weights[token]);
  go(question.output?6:3);
};
$('reset').onclick=()=>{
  $('prompt').value=initial;$('example').value='';
  $('layer').value=$('head').value=0;
  $('mask').checked=true;$('temp').value=1;Scene.reset();apply();
};
$('play').onclick=()=>{
  if(timer){stop();$('play').textContent='▶ Continue';return;}
  if($('play').textContent!=='▶ Continue'){go(0);}
  $('play').textContent='Ⅱ Pause';
  timer=setInterval(()=>{
    stage++;
    $('matrix').value=['ids','embeddings','positions','weights','hidden','output','probabilities'][stage];
    render();if(stage===6)stop();
  },1400);
};
$('back').onclick=()=>go(Math.max(0,stage-1));
$('next').onclick=()=>go(Math.min(6,stage+1));
for(const id of ['head','layer','mask','temp'])$(id).oninput=()=>{
  stop();compute(data.tokens.join(' '));render();ask();
};
$('mode').onclick=()=>{
  $('advanced').hidden=!$('advanced').hidden;
  $('mode').setAttribute('aria-pressed',String(!$('advanced').hidden));
  matrixView(matrices());
};
$('theme').onclick=()=>document.documentElement.classList.toggle('light');
$('guide').onclick=()=>$('book').showModal();
$('matrix').onchange=()=>matrixView(matrices());
choices.forEach(name=>$('matrix').add(new Option(name,name)));
buttons($('stages'),names,go);
names.forEach((name,i)=>$('glossary').append(el('strong',name),el('p',notes[i])));
apply();
