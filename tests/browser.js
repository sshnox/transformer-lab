try {
  const check=(v,msg)=>{if(!v)throw Error(msg);};
  const click=id=>document.getElementById(id).click();
  const change=(id,value)=>{ $(id).value=value;$(id).dispatchEvent(new Event('input')); };
  check(document.querySelectorAll('.map button').length===64,'8 by 8 map');
  check(document.documentElement.scrollWidth<=innerWidth,'page width');
  check($('scene').querySelectorAll('g').length===7,'stage count');
  $('answers').children[question.answer].click();
  check(score===10,'quiz');
  click('play');click('play');click('play');
  $('answers').children[question.answer].click();
  check(score===10 && $('matrix').value==='ids','replay');click('reset');
  check(!timer && score===0,'reset');
  click('mode');change('head',1);change('layer',1);change('temp',2);
  check($('table').querySelectorAll('tr').length===9,'matrix');
  click('mask');
  check(!document.querySelector('.masked'),'unmasked');
  $('prompt').value='a b c d e f g h i j k l';$('entry').requestSubmit();
  check(document.querySelectorAll('.map button').length===144,'12 tokens');
  check(document.documentElement.scrollWidth<=innerWidth,'long sequence width');
  click('new');check(stage===6,'output question');
  click('mode');click('reset');click('theme');click('theme');
  document.body.dataset.result='pass';
} catch(error){document.body.dataset.error=error.message;}
