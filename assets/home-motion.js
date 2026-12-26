(function(){
var root=document.documentElement;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function fmt(n,d,sep){var s=n.toFixed(d);return sep?Number(s).toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d}):s}
function count(el){
  var to=parseFloat(el.dataset.to),d=parseInt(el.dataset.decimals||'0',10),sep=el.dataset.sep==='1',suf=el.dataset.suffix||'';
  if(reduce){el.textContent=fmt(to,d,sep)+suf;return}
  var start=null,dur=700;
  function step(t){if(start===null)start=t;var p=Math.min((t-start)/dur,1),e=1-Math.pow(1-p,3);el.textContent=fmt(to*e,d,sep)+suf;if(p<1)requestAnimationFrame(step)}
  requestAnimationFrame(step);
}
if(!('IntersectionObserver' in window)){return}
root.classList.add('js');
if(!document.querySelector('.reveal')){
  document.querySelectorAll('main h1,main h2,.wm-card,.wm-faq,.project-card,.case-kpis>*,.experience-row,.wm-price,main figure,.dashboard .panel').forEach(function(el){el.classList.add('reveal')});
}
var io=new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if(!en.isIntersecting)return;
    var el=en.target;el.classList.add('is-in');io.unobserve(el);
    el.querySelectorAll('[data-count]').forEach(count);
    if(el.hasAttribute('data-count'))count(el);
  });
},{threshold:0,rootMargin:'0px 0px -40px 0px'});
document.querySelectorAll('.reveal').forEach(function(el,i){el.style.setProperty('--d',(i%4)*60+'ms');io.observe(el)});
})();
