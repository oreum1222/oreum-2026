/* 오름 2026 · 화면 효과 4종 (2026-12-11)
   1) 클립패스 리빌: 사진·영상 썸네일이 화면에 들어올 때 아래에서 위로 걷히듯 드러남
   2) 클릭 물결: 주요 버튼과 학교 칩을 누르면 누른 자리에서 물결이 퍼짐
   3) 3D 기울기: 강사 사진에 마우스를 올리면 커서 쪽으로 살짝 기울어짐(마우스 쓰는 PC에서만)
   4) 강사 상세 전환: 강사 페이지에서 카드를 누르면 배경색이 원형으로 퍼지고 사진이 돌며 들어옴
   동작 줄이기 설정을 켠 기기에서는 모두 꺼진다. 빼려면 각 html의 oreum-fx.js 한 줄만 지우면 된다. */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var css = ''
    + '.fx-clip{clip-path:inset(100% 0 0 0);transition:clip-path .9s cubic-bezier(.77,0,.18,1);transition-delay:var(--fx-d,0s);}'
    + '.fx-clip.fx-in{clip-path:inset(0 0 0 0);}'
    + '.fx-rp{position:relative;overflow:hidden;isolation:isolate;}'
    + '.fx-wave{position:absolute;border-radius:50%;pointer-events:none;transform:scale(0);opacity:.35;background:currentColor;'
    +   'animation:fxWave .6s cubic-bezier(.22,1,.36,1) forwards;z-index:-1;}'
    + '@keyframes fxWave{to{transform:scale(1);opacity:0;}}'
    + '.fx-tilt{transform-style:preserve-3d;will-change:transform;}'
    + '.fx-tilt.teacher-photo:hover{transform:perspective(700px) rotateX(var(--fx-rx,0deg)) rotateY(var(--fx-ry,0deg)) translateY(-4px);}'
    + '.fx-tilt::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;'
    +   'background:radial-gradient(circle at var(--fx-x,50%) var(--fx-y,50%),rgba(255,255,255,.28),transparent 55%);}'
    + '.fx-tilt:hover::after{opacity:1;}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* 1) 클립패스 리빌 */
  function clipReveal(root){
    if (!('IntersectionObserver' in window)) return;
    var sel = '.teacher-photo, .yt-card img, .yt-card iframe, .fphoto';
    var els = [].slice.call((root||document).querySelectorAll(sel)).filter(function(e){ return !e.classList.contains('fx-clip'); });
    if (!els.length) return;
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('fx-in'); io.unobserve(e.target); } });
    }, {threshold:.15});
    els.forEach(function(e, i){
      e.classList.add('fx-clip');
      e.style.setProperty('--fx-d', ((i % 6) * 0.08) + 's');
      io.observe(e);
    });
    /* 혹시 관찰이 안 되는 환경에서도 사진이 가려진 채 남지 않도록 */
    setTimeout(function(){ els.forEach(function(e){ e.classList.add('fx-in'); }); }, 3500);
  }

  /* 2) 클릭 물결 */
  function ripple(e){
    var el = e.target.closest && e.target.closest('a.bg-secondary, button.bg-secondary, .sst-cta, .chip-brkt, .tk-card, .wn-card');
    if (!el) return;
    el.classList.add('fx-rp');
    var r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
    var w = document.createElement('span');
    w.className = 'fx-wave';
    w.style.width = w.style.height = size + 'px';
    w.style.left = (e.clientX - r.left - size/2) + 'px';
    w.style.top = (e.clientY - r.top - size/2) + 'px';
    el.appendChild(w);
    setTimeout(function(){ w.remove(); }, 700);
  }
  document.addEventListener('pointerdown', ripple);

  /* 3) 3D 기울기 (마우스가 있는 PC만) */
  function tilt(){
    if (!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
    [].slice.call(document.querySelectorAll('.teacher-photo')).forEach(function(el){
      el.classList.add('fx-tilt');
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--fx-ry', ((px - .5) * 14).toFixed(2) + 'deg');
        el.style.setProperty('--fx-rx', ((.5 - py) * 14).toFixed(2) + 'deg');
        el.style.setProperty('--fx-x', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--fx-y', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function(){
        el.style.removeProperty('--fx-rx'); el.style.removeProperty('--fx-ry');
      });
    });
  }

  /* 4) 강사 상세 패널 전환 (카페 메뉴처럼): 강사 카드를 누르면
        사진 뒤에서 새 배경색이 원형으로 퍼지고, 사진이 두 바퀴 돌며 들어와 정면에서 멈추고, 글이 아래에서 올라온다 */
  function teacherSwap(){
    var panel = document.getElementById('tcarDetail'), wrap = document.getElementById('tcar');
    if (!panel || !wrap || !panel.animate) return;
    var TINTS = ['rgba(110,231,168,.20)','rgba(251,207,91,.24)','rgba(130,175,255,.18)','rgba(255,170,150,.18)','rgba(190,160,255,.18)','rgba(120,215,225,.20)'];
    panel.style.position = 'relative'; panel.style.overflow = 'hidden'; panel.style.isolation = 'isolate';
    var photo = document.getElementById('tdPhoto'), text = photo.nextElementSibling, last = -1;
    wrap.addEventListener('click', function(e){
      var c = e.target.closest('.tcar-card'); if (!c) return;
      var i = +c.getAttribute('data-i'); if (i === last) return; last = i;
      requestAnimationFrame(function(){
        var pr = panel.getBoundingClientRect(), ph = photo.getBoundingClientRect();
        var cx = ph.left - pr.left + ph.width/2, cy = ph.top - pr.top + ph.height/2;
        var rad = Math.hypot(Math.max(cx, pr.width - cx), Math.max(cy, pr.height - cy));
        var old = panel.querySelector('.fx-bloom.done');
        var b = document.createElement('span');
        b.className = 'fx-bloom';
        b.style.cssText = 'position:absolute;z-index:-1;border-radius:50%;pointer-events:none;'
          + 'left:' + (cx - rad) + 'px;top:' + (cy - rad) + 'px;width:' + (rad*2) + 'px;height:' + (rad*2) + 'px;background:' + TINTS[i % TINTS.length];
        panel.appendChild(b);
        b.animate([{transform:'scale(0)'},{transform:'scale(1)'}], {duration:700, easing:'cubic-bezier(.65,0,.35,1)', fill:'forwards'})
          .onfinish = function(){ b.classList.add('done'); if (old) old.remove(); };
        photo.animate([
          {transform:'perspective(500px) translateX(-60px) rotateY(-720deg) scale(.7)', opacity:0},
          {transform:'perspective(500px) translateX(0) rotateY(0deg) scale(1)', opacity:1}
        ], {duration:900, easing:'cubic-bezier(.16,1,.3,1)'});
        text.animate([{transform:'translateY(14px)', opacity:0},{transform:'none', opacity:1}],
          {duration:500, delay:350, easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards'});
      });
    });
  }

  function init(){
    clipReveal();
    tilt();
    teacherSwap();
    /* 유튜브 목록처럼 나중에 그려지는 칸도 잡는다 */
    var yt = document.getElementById('ytGrid');
    if (yt && 'MutationObserver' in window){
      new MutationObserver(function(){ clipReveal(yt); }).observe(yt, {childList:true});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
