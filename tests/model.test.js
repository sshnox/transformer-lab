const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../model');
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' differs from '+b);
const data=M.run('The cat saw the cat');
test('word, Unicode, punctuation and repeated token IDs',()=>{
  assert.deepEqual(M.tokenize("I didn't say سلام!"),['I',"didn't",'say','سلام','!']);
  assert.deepEqual(data.ids,[0,1,2,3,1]);
  assert.deepEqual(data.embeddings[1],data.embeddings[4]);
  assert.notDeepEqual(data.input[1],data.input[4]);
});
test('reject empty and oversize input',()=>{
  for(const x of ['  ','x '.repeat(13)])assert.throws(()=>M.run(x));
  assert.throws(()=>M.run('test',true,0));
});
test('matrix products and softmax match known values',()=>{
  assert.deepEqual(M.multiply([[1,2]],[[3,4],[5,6]]),[[13,16]]);
  close(M.softmax([1000,1000,-Infinity])[0],.5);
  close(M.softmax([0,Math.log(3)])[1],.75);
});
test('both blocks and both heads have normalized causal rows including self',()=>{
  for(const block of data.blocks)for(const h of block.attention){
    h.weights.forEach((row,i)=>{
      close(row.reduce((x,y)=>x+y),1);
      assert.ok(row[i]>0);
      assert.ok(row.slice(i+1).every(x=>x===0));
      close(h.raw[i][i],M.dot(h.q[i],h.k[i])/2);
      close(h.context[i][0],row.reduce((s,x,j)=>s+x*h.v[j][0],0));
    });
  }
});
test('changing the future cannot affect earlier causal hidden states',()=>{
  const alternative=M.run('The cat saw a bird');
  assert.deepEqual(data.blocks[1].output.slice(0,3),alternative.blocks[1].output.slice(0,3));
  assert.notDeepEqual(data.blocks[1].output[0],M.run('The cat saw the cat',false).blocks[1].output[0]);
});
test('temperature flattens first-block distributions',()=>{
  const peak=t=>Math.max(...M.run('a b c d',true,t).blocks[0].attention[0].weights[3]);
  assert.ok(peak(.25)>peak(1) && peak(1)>peak(2));
});
test('blocks chain, normalization is finite, vocabulary probabilities sum to one',()=>{
  assert.deepEqual(data.blocks[1].input,data.blocks[0].output);
  for(const b of data.blocks)for(const row of b.output){
    close(row.reduce((s,x)=>s+x,0),0);
    assert.equal(row.length,8);
  }
  for(const row of data.probabilities){
    assert.equal(row.length,4);
    close(row.reduce((s,x)=>s+x,0),1);
  }
  assert.deepEqual(M.run('a').probabilities,[[1]]);
  assert.deepEqual(data,M.run('The cat saw the cat'));
});
