(()=>{
  if(document.getElementById("fm-side-app-nav")) return;
  const base="/FoodMitra/";
  const apps=[
    {icon:"🛍️",label:"Customer app",url:base+"customer/",match:["/FoodMitra","/FoodMitra/","/FoodMitra/customer","/FoodMitra/customer/index.html"]},
    {icon:"🍳",label:"Restaurant dashboard",url:base+"restaurant/",match:["/FoodMitra/restaurant","/FoodMitra/restaurant/index.html"]},
    {icon:"🛵",label:"Delivery partner",url:base+"delivery/",match:["/FoodMitra/delivery","/FoodMitra/delivery/index.html"]},
    {icon:"🛡️",label:"Admin app",url:base+"admin/partners/",match:["/FoodMitra/admin/partners","/FoodMitra/admin/partners/index.html"]},
    {icon:"🤝",label:"Join as restaurant",url:base+"partner/",match:["/FoodMitra/partner","/FoodMitra/partner/index.html","/FoodMitra/register.html"]}
  ];
  const path=window.location.pathname.replace(/\/+$/,"")||"/";
  const active=apps.find(app=>app.match.includes(path));
  const style=document.createElement("style");
  style.id="fm-side-app-nav-style";
  style.textContent=`
    #fm-side-app-nav-trigger{margin-left:auto;flex:0 0 auto;border:1px solid #ffffff45;border-radius:11px;background:#ffffff18;color:inherit;padding:10px 13px;font:800 14px system-ui;cursor:pointer;min-height:42px}
    #fm-side-app-nav-shade{position:fixed;inset:0;z-index:20000;background:#0b1912a8;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s,visibility .2s}
    #fm-side-app-nav-shade.fm-open{opacity:1;visibility:visible;pointer-events:auto}
    #fm-side-app-nav-panel{position:absolute;right:0;top:0;height:100%;height:100dvh;width:min(350px,88vw);overflow-y:auto;background:#fff;color:#1c3025;padding:18px;box-shadow:-12px 0 35px #0002;transform:translateX(105%);transition:transform .24s ease;padding-bottom:calc(22px + env(safe-area-inset-bottom))}
    #fm-side-app-nav-shade.fm-open #fm-side-app-nav-panel{transform:translateX(0)}
    .fm-side-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:18px}
    .fm-side-head strong{font:900 20px system-ui;color:#123b2d}
    #fm-side-app-nav-close{border:0;border-radius:10px;background:#edf4ee;color:#123b2d;padding:9px 12px;font-weight:800}
    .fm-side-label{font:850 11px system-ui;letter-spacing:1.2px;color:#77847b;margin:17px 0 8px}
    .fm-side-app-link{display:flex;align-items:center;gap:12px;padding:14px 12px;margin:7px 0;border:1px solid #e7eee8;border-radius:13px;background:#f8fbf8;color:#183c2b;text-decoration:none;font:750 14px system-ui}
    .fm-side-app-link[aria-current=page]{background:#e7f3e9;border-color:#c5dfca;color:#145b38}
    .fm-side-app-link:focus-visible,#fm-side-app-nav-trigger:focus-visible,#fm-side-app-nav-close:focus-visible{outline:3px solid #f28b35;outline-offset:2px}
    .fm-side-icon{font-size:21px;width:27px;text-align:center}
    .fm-side-note{font:12px/1.5 system-ui;color:#78847c;margin:16px 4px}
    @media(min-width:850px){#fm-side-app-nav-panel{width:370px}}
  `;
  document.head.appendChild(style);
  const shade=document.createElement("div");shade.id="fm-side-app-nav-shade";
  shade.innerHTML='<aside id="fm-side-app-nav-panel" role="dialog" aria-modal="true" aria-label="FoodMitra menu"><div class="fm-side-head"><strong>FoodMitra Menu</strong><button id="fm-side-app-nav-close" type="button" aria-label="Close menu">✕ Close</button></div><div class="fm-side-label">SWITCH APP</div><div id="fm-side-app-links"></div><p class="fm-side-note">Choose an app to open its workspace. Your account and app data remain in their respective sections.</p></aside>';
  const links=shade.querySelector("#fm-side-app-links");
  for(const app of apps){
    const a=document.createElement("a");a.className="fm-side-app-link";a.href=app.url;
    if(active===app)a.setAttribute("aria-current","page");
    const icon=document.createElement("span");icon.className="fm-side-icon";icon.setAttribute("aria-hidden","true");icon.textContent=app.icon;
    const label=document.createElement("span");label.textContent=app.label;
    a.append(icon,label);links.appendChild(a);
  }
  document.body.appendChild(shade);
  const existingTrigger=document.querySelector("header .menuBtn, header #fm-side-app-nav-trigger");
  if(!existingTrigger){
    const trigger=document.createElement("button");trigger.id="fm-side-app-nav-trigger";trigger.type="button";trigger.textContent="☰ Menu";trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls",shade.id);
    const header=document.querySelector("header");
    if(header)header.appendChild(trigger);else document.body.insertBefore(trigger,document.body.firstChild);
    trigger.addEventListener("click",()=>openMenu(trigger));
  }else if(existingTrigger.classList.contains("menuBtn")){
    // Keep the delivery app's own menu trigger; append the universal app switcher there.
    const drawer= document.querySelector("#drawerShade .drawer");
    if(drawer){
      const label=document.createElement("div");label.className="fm-side-label";label.textContent="SWITCH FOODMITRA APP";
      drawer.appendChild(label);
      for(const app of apps){const a=document.createElement("a");a.href=app.url;a.textContent=app.icon+" "+app.label;drawer.appendChild(a)}
    }
  }
  function openMenu(trigger){shade.classList.add("fm-open");if(trigger)trigger.setAttribute("aria-expanded","true");document.body.style.overflow="hidden";shade.querySelector("#fm-side-app-nav-close").focus()}
  function closeMenu(){shade.classList.remove("fm-open");document.body.style.overflow="";const t=document.getElementById("fm-side-app-nav-trigger");if(t){t.setAttribute("aria-expanded","false");t.focus()}}
  shade.addEventListener("click",e=>{if(e.target===shade)closeMenu()});
  shade.querySelector("#fm-side-app-nav-close").addEventListener("click",closeMenu);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&shade.classList.contains("fm-open"))closeMenu()});
  const trigger=document.getElementById("fm-side-app-nav-trigger");
  if(trigger)trigger.addEventListener("click",()=>openMenu(trigger));
  document.querySelectorAll("#fm-bottom-app-nav").forEach(n=>n.remove());
})();