(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))i(t);new MutationObserver(t=>{for(const l of t)if(l.type==="childList")for(const f of l.addedNodes)f.tagName==="LINK"&&f.rel==="modulepreload"&&i(f)}).observe(document,{childList:!0,subtree:!0});function s(t){const l={};return t.integrity&&(l.integrity=t.integrity),t.referrerPolicy&&(l.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?l.credentials="include":t.crossOrigin==="anonymous"?l.credentials="omit":l.credentials="same-origin",l}function i(t){if(t.ep)return;t.ep=!0;const l=s(t);fetch(t.href,l)}})();const re=document.querySelector("#app");re.innerHTML=`
  <main class="game-shell">
    <header class="topbar">
      <div class="score-header">
        <div class="current-score" id="score">0</div>
        <div class="best-score">👑 <span id="best">0</span></div>
      </div>
    </header>

    <section class="arena-wrap">
      <div class="arena" id="arena">
        <div class="game-start-overlay" id="gameStartOverlay">
          <button type="button" class="game-start-center" id="gameStartCenter">
            🦟 게임 시작하기!
          </button>
        </div>

        <div class="room-decor decor-plant">🪴</div>
        <div class="room-decor decor-window">☀️</div>
        <div class="room-decor decor-lamp">💡</div>

        <div class="hint-bubble" id="hint">숫자 모기를 골라보세요!</div>
        <div class="mosquito-layer" id="mosquitoLayer"></div>
        <div class="float-layer" id="floatLayer"></div>
      </div>
    </section>

    <footer class="game-footer">
      <button class="settings-btn" id="settingsBtn" aria-label="설정 열기">⚙</button>

      <div class="sum-display" id="sum">
        0 <small>/ 10</small>
      </div>

      <div class="timer-area">
        <div class="timer-heading">
          <span>남은 시간</span>
          <strong id="timer">60초</strong>
        </div>
        <div class="time-track">
          <div class="time-gauge" id="timeGauge"></div>
        </div>
      </div>
    </footer>
  </main>

  <div class="settings-modal hidden" id="settingsModal">
    <div class="settings-card">
      <button class="settings-close" id="settingsCloseBtn" aria-label="닫기">✕</button>
      <div class="settings-emoji">⚙️</div>
      <h2>게임 설정</h2>

      <div class="setting-row">
        <span>🔔 효과음</span>
        <button class="toggle-btn active" id="effectSoundToggle">ON</button>
      </div>

      <div class="setting-row">
        <span>🎵 배경음</span>
        <button class="toggle-btn active" id="bgmToggle">ON</button>
      </div>

      <button class="settings-restart-btn" id="settingsRestartBtn">
        ↻ 게임 다시 시작
      </button>
    </div>
  </div>

  <div class="modal hidden" id="modal">
    <div class="modal-card">
      <div class="modal-emoji" id="modalEmoji">🦟</div>
      <div class="modal-kicker" id="modalKicker">GAME OVER</div>
      <h2 id="modalTitle">게임 종료!</h2>
      <p id="modalText">모기 퇴치 대작전이 끝났어요!</p>
      <div class="modal-score hidden" id="finalScore"></div>
      <button class="main-btn" id="modalBtn">다시 시작하기 <span>→</span></button>
    </div>
  </div>
`;const a=e=>document.querySelector(e),g=a("#arena"),Q=a("#mosquitoLayer"),U=a("#floatLayer"),X=a("#modal"),J=a("#score"),Y=a("#best"),K=a("#timer"),W=a("#timeGauge"),N=a("#sum"),H=a("#hint"),ce=a("#gameStartOverlay"),p=a("#settingsModal");let d=[],o=[],y=0,u=60,c=!1,r=!1,O=null,A=null,T=null,$=0,h=!0,m=!0,L=null,B=null,R=0;const Z=60,oe=15;let M=Number(localStorage.getItem("mosquitoBest")||0);Y.textContent=M;function v(e,n){return Math.random()*(n-e)+e}function q(){return o.reduce((e,n)=>e+n.value,0)}function ee(){if(!L){const e=window.AudioContext||window.webkitAudioContext;if(!e)return null;L=new e}return L.state==="suspended"&&L.resume().catch(()=>{}),L}function E(e,n="square",s=.07){if(!h)return;const i=ee();i&&e.forEach(([t,l,f=0])=>{const b=i.createOscillator(),S=i.createGain();b.type=n,b.frequency.value=t;const C=i.currentTime+f;S.gain.setValueAtTime(s,C),S.gain.exponentialRampToValueAtTime(.001,C+l),b.connect(S),S.connect(i.destination),b.start(C),b.stop(C+l)})}function te(){E([[560,.08]],"sine",.045)}function de(){E([[360,.08]],"sine",.04)}function ue(){E([[250,.13],[180,.18,.12]],"triangle",.06)}function fe(){E([[520,.12],[660,.12,.1],[820,.2,.2]],"sine",.07)}function me(){E([[440,.2],[350,.25,.2],[260,.35,.45]],"triangle",.055)}const _=[392,494,587,494,440,523,659,523];function z(){if(!m||!c||r)return;const e=ee();if(!e)return;const n=_[R%_.length];R++;const s=e.createOscillator(),i=e.createGain();s.type="sine",s.frequency.value=n;const t=e.currentTime;i.gain.setValueAtTime(.012,t),i.gain.exponentialRampToValueAtTime(.001,t+.16),s.connect(i),i.connect(e.destination),s.start(t),s.stop(t+.17)}function V(){w(),!(!m||!c||r)&&(R=0,z(),B=setInterval(z,420))}function w(){B&&(clearInterval(B),B=null)}function x(){const e=q();N.innerHTML=`${e} <small>/ 10</small>`,N.classList.toggle("sum-complete",e===10),N.classList.toggle("sum-over",e>10)}function P(){K.textContent=`${u}초`;const e=Math.max(0,u/Z*100);W.style.width=`${e}%`,K.classList.toggle("urgent",u<=10),W.classList.toggle("urgent",u<=10)}function G(e,n=!1){H.textContent=e,H.classList.toggle("show",n),n||H.classList.remove("show")}function ne(e){const n=document.createElement("button");n.type="button",n.className="mosquito",n.setAttribute("aria-label",`숫자 ${e} 모기`),n.innerHTML=`
    <span class="wing wing-left"></span>
    <span class="wing wing-right"></span>
    <span class="bug-body">
      <span class="bug-face">•ᴗ•</span>
      <b>${e}</b>
    </span>
    <span class="bug-legs">⌁⌁</span>
  `;const s=g.getBoundingClientRect(),i={element:n,value:e,x:v(15,Math.max(20,s.width-75)),y:v(65,Math.max(80,s.height-80)),vx:v(-.45,.45),vy:v(-.4,.4),phase:v(0,Math.PI*2),selected:!1};return n.style.transform=`translate(${i.x}px, ${i.y}px)`,n.addEventListener("click",()=>{!c||r||pe(i)}),Q.appendChild(n),d.push(i),i}function se(){const e=Math.random();return e<.13?1:e<.2?9:e<.27?8:Math.floor(v(2,8))}function F(){!c||r||d.length>=oe||ne(se())}function ge(e){const n=d.indexOf(e);n!==-1&&d.splice(n,1),e.element.remove()}function D(e,n,s,i=""){const t=document.createElement("div");t.className=`float-text ${i}`,t.textContent=e,t.style.left=`${n}px`,t.style.top=`${s}px`,U.appendChild(t),setTimeout(()=>t.remove(),900)}function pe(e){if(e.selected){e.selected=!1,e.element.classList.remove("selected"),o=o.filter(s=>s!==e),de(),x();return}const n=q()+e.value;if(n>10){o.forEach(s=>{s.selected=!1,s.element.classList.remove("selected")}),o=[],x(),G("앗! 10을 넘었어요. 다시 골라보세요!",!0),ue();return}if(e.selected=!0,e.element.classList.add("selected"),o.push(e),te(),x(),n===10){const s=[...o],i=s.length*10+10;y+=i,J.textContent=y,s.forEach(t=>{const l=t.x+25,f=t.y+10;t.element.classList.add("popped"),D("팡! ✨",l,f,"pop-score")}),D(`+${i}점`,g.clientWidth/2,g.clientHeight/2,"big-score"),setTimeout(()=>{s.forEach(ge)},260),o=[],x(),fe(),G("잡았다! 참 잘했어요! 🎉",!0),d.length<13&&(setTimeout(F,300),setTimeout(F,550))}else G("숫자의 합을 10으로 만들어 보세요!")}function ae(e){if(!c||r)return;const n=$?Math.min(e-$,32):16;$=e;const s=g.clientWidth,i=g.clientHeight;d.forEach(t=>{t.selected||(t.phase+=n*.003,t.x+=t.vx*(n/16),t.y+=t.vy*(n/16),t.x+=Math.sin(t.phase)*.35,t.y+=Math.cos(t.phase*1.3)*.3,(t.x<0||t.x>s-58)&&(t.vx*=-1,t.x=Math.max(0,Math.min(s-58,t.x))),(t.y<55||t.y>i-65)&&(t.vy*=-1,t.y=Math.max(55,Math.min(i-65,t.y))),t.element.style.transform=`translate(${t.x}px, ${t.y}px) rotate(${Math.sin(t.phase)*7}deg)`)}),T=requestAnimationFrame(ae)}function I(){O&&clearInterval(O),A&&clearInterval(A),T&&cancelAnimationFrame(T),O=null,A=null,T=null}function ie(){I(),O=setInterval(()=>{!c||r||(u=Math.max(0,u-1),P(),u<=0&&xe())},1e3),A=setInterval(F,2100),$=0,T=requestAnimationFrame(ae)}function ve(){!c||r||(r=!0,I(),w())}function he(){!c||!r||(r=!1,ie(),V())}function j(){I(),w(),d.forEach(e=>e.element.remove()),d=[],o=[],y=0,u=Z,c=!0,r=!1,J.textContent="0",x(),P(),Q.innerHTML="",U.innerHTML="",G("숫자 모기를 골라보세요!"),ce.classList.add("hidden"),X.classList.add("hidden"),p.classList.add("hidden");for(let e=0;e<8;e++)ne(se());ie(),V()}function xe(){c&&(c=!1,r=!1,I(),w(),y>M&&(M=y,localStorage.setItem("mosquitoBest",String(M)),Y.textContent=M),a("#modalEmoji").textContent="🏆",a("#modalKicker").textContent="GAME OVER",a("#modalTitle").textContent="게임 종료!",a("#modalText").textContent="오늘도 모기 퇴치에 성공했나요?",a("#finalScore").textContent=`${y}점`,a("#finalScore").classList.remove("hidden"),a("#modalBtn").innerHTML="다시 도전하기 <span>→</span>",X.classList.remove("hidden"),me())}function ye(){const e=c&&!r;p.dataset.wasRunning=e?"true":"false",e&&ve(),p.classList.remove("hidden")}function le(){p.classList.add("hidden"),p.dataset.wasRunning==="true"&&he()}function k(e,n){e.textContent=n?"ON":"OFF",e.classList.toggle("active",n),e.setAttribute("aria-pressed",String(n))}a("#gameStartCenter").addEventListener("click",j);a("#modalBtn").addEventListener("click",j);a("#settingsBtn").addEventListener("click",ye);a("#settingsCloseBtn").addEventListener("click",le);p.addEventListener("click",e=>{e.target===p&&le()});a("#effectSoundToggle").addEventListener("click",()=>{h=!h,k(a("#effectSoundToggle"),h),h&&te()});a("#bgmToggle").addEventListener("click",()=>{m=!m,k(a("#bgmToggle"),m),m&&c&&!r?V():w()});a("#settingsRestartBtn").addEventListener("click",j);window.addEventListener("resize",()=>{const e=g.clientWidth,n=g.clientHeight;d.forEach(s=>{s.x=Math.max(0,Math.min(e-58,s.x)),s.y=Math.max(55,Math.min(n-65,s.y))})});x();P();k(a("#effectSoundToggle"),h);k(a("#bgmToggle"),m);
