(()=>{
  if(document.getElementById("fm-side-app-nav-shade")) return;
  // Create the menu trigger immediately so it remains visible even if a later
  // optional enhancement in this shared script fails.
  const earlyHeader=document.querySelector("header");
  if(earlyHeader&&!document.getElementById("fm-side-app-nav-trigger")){
    const earlyTrigger=document.createElement("button");
    earlyTrigger.id="fm-side-app-nav-trigger";earlyTrigger.type="button";earlyTrigger.textContent="☰ More";
    earlyTrigger.setAttribute("aria-expanded","false");earlyTrigger.setAttribute("aria-label","Open FoodMitra menu");
    earlyTrigger.style.cssText="display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto;position:relative;z-index:6;min-height:44px;margin-left:8px;padding:10px 14px;border:1px solid #ffffff80;border-radius:11px;background:#ffffff20;color:#ffffff;font:800 14px system-ui;white-space:nowrap;cursor:pointer;visibility:visible;opacity:1";
    (earlyHeader.querySelector(".nav")||earlyHeader).appendChild(earlyTrigger);
    earlyTrigger.addEventListener("click",()=>{const menu=document.getElementById("fm-side-app-nav-shade");if(menu){menu.classList.add("fm-open");earlyTrigger.setAttribute("aria-expanded","true");document.body.style.overflow="hidden";}});
  }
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
  style.textContent += `
    #fm-promo-strip{max-width:1200px;margin:14px auto;padding:0 14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif}
    .fm-promo-card{min-height:118px;position:relative;overflow:hidden;border-radius:16px;padding:15px;color:#f4e8d8;background:linear-gradient(125deg,#123b2d,#26744f);box-shadow:0 8px 22px #173b2818}
    .fm-promo-card:nth-child(2){background:linear-gradient(125deg,#9a4d20,#e98b45)}
    .fm-promo-card:nth-child(3){background:linear-gradient(125deg,#244d72,#3b8c9a)}
    .fm-promo-card .fm-promo-tag{display:block;font:850 9px system-ui;letter-spacing:1.4px;text-transform:uppercase;color:#ffe0b9;margin-bottom:7px}
    .fm-promo-card strong{display:block;font:850 16px/1.2 system-ui;max-width:85%}
    .fm-promo-card p{font:12px/1.45 system-ui;color:#f4f7f4;margin:6px 0 0;max-width:90%}
    .fm-promo-card .fm-promo-icon{position:absolute;right:10px;bottom:4px;font-size:40px;opacity:.85}
    @media(max-width:650px){#fm-promo-strip{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 12px 5px}.fm-promo-card{flex:0 0 82%;scroll-snap-align:start;min-height:108px}}
  `;

  const designThemes=[
    {match:apps[0].match,css:`
      body{background:linear-gradient(180deg,#fff9ed 0%,#f4fbf5 55%,#fff 100%)!important;color:#183c2b!important}
      header{background:linear-gradient(115deg,#075b3b,#159568)!important;color:#f4e8d8!important;box-shadow:0 8px 28px #075b3b24!important}
      main{color:#183c2b}
      main section,main article,.card,.menu-card,.food-card,.restaurant-card,.profile-card{border-radius:20px!important;border:1px solid #e5eee5!important;box-shadow:0 10px 30px #164c2a0c!important}
      button,.btn,[type=submit]{border-radius:14px!important;font-weight:800!important;box-shadow:0 5px 14px #075b3b18}
      input,select,textarea{border-radius:12px!important;border-color:#d8e6dc!important}
    `},
    {match:apps[1].match,css:`
      body{background:radial-gradient(ellipse at 90% 0%,#233b60 0%,transparent 35%),linear-gradient(145deg,#101a2c,#18263b 65%,#111b2d)!important;color:#edf3ff!important}
      header{background:linear-gradient(110deg,#111d32,#263d5f)!important;color:#f4e8d8!important;border-bottom:1px solid #ffffff18!important;box-shadow:0 10px 30px #050b16!important}
      main{color:#edf3ff}
      main section,main article,.card,.menu-card,.order-card,.dashboard-card{background:#202f46!important;color:#f4f7ff!important;border:1px solid #ffffff16!important;border-radius:18px!important;box-shadow:0 12px 30px #050b183d!important}
      button,.btn,[type=submit]{background:linear-gradient(120deg,#f2a33a,#ffd078)!important;color:#1d293b!important;border:0!important;border-radius:12px!important;font-weight:850!important}
      input,select,textarea{background:#17253a!important;color:#f4e8d8!important;border:1px solid #536781!important;border-radius:11px!important}
      input::placeholder,textarea::placeholder{color:#b2bfd1!important}
    `},
    {match:apps[2].match,css:`
      body{background:linear-gradient(145deg,#eaf3ff,#f5f8ff 48%,#f4ffe9)!important;color:#172d50!important}
      header{background:linear-gradient(110deg,#153f8c,#2775d5)!important;color:#f4e8d8!important;box-shadow:0 9px 28px #153f8c30!important}
      main{color:#172d50}
      main section,main article,.card,.delivery-card,.job-card,.profile-card{background:#fff!important;border:1px solid #dce8f8!important;border-radius:22px!important;box-shadow:0 12px 28px #1c4c8d12!important}
      button,.btn,[type=submit]{background:linear-gradient(120deg,#174b9c,#347fe0)!important;color:#f4e8d8!important;border:0!important;border-radius:13px!important;font-weight:850!important}
      input,select,textarea{border-radius:12px!important;border:1px solid #cbdcf2!important;background:#fff!important}
    `},
    {match:apps[3].match,css:`
      body{background:linear-gradient(135deg,#111827,#211b3b 60%,#15172b)!important;color:#f4f1ff!important}
      header{background:linear-gradient(110deg,#17172b,#453078)!important;color:#f4e8d8!important;box-shadow:0 10px 30px #080615!important}
      main{color:#f4f1ff}
      main section,main article,.card,.admin-card,.dashboard-card,.table-wrap{background:#24233d!important;color:#f5f2ff!important;border:1px solid #ffffff18!important;border-radius:18px!important;box-shadow:0 12px 30px #07061155!important}
      table{color:#f5f2ff!important}th{background:#393258!important;color:#fff!important}td{border-color:#ffffff18!important}
      button,.btn,[type=submit]{background:linear-gradient(120deg,#8056d9,#b28af7)!important;color:#f4e8d8!important;border:0!important;border-radius:12px!important;font-weight:850!important}
      input,select,textarea{background:#19182d!important;color:#f4e8d8!important;border:1px solid #595176!important;border-radius:11px!important}
    `},
    {match:apps[4].match,css:`
      body{background:radial-gradient(circle at 8% 0%,#ffe0c6 0%,transparent 32%),linear-gradient(145deg,#fff5ed,#fffaf4 55%,#f9eee6)!important;color:#542b20!important}
      header{background:linear-gradient(115deg,#873d2c,#c86a43)!important;color:#f4e8d8!important;box-shadow:0 9px 26px #873d2c28!important}
      main{color:#542b20}
      main section,main article,.card,.form-card,.partner-card{background:#fff!important;border:1px solid #f1d9cb!important;border-radius:22px!important;box-shadow:0 12px 30px #783c2710!important}
      button,.btn,[type=submit]{background:linear-gradient(120deg,#9d482f,#d77a4f)!important;color:#f4e8d8!important;border:0!important;border-radius:14px!important;font-weight:850!important}
      input,select,textarea{border-radius:12px!important;border:1px solid #e8cabc!important;background:#fffdfb!important}
    `}
  ];

  const typographyThemes=[
    {match:apps[0].match,css:"body{font-family:'Trebuchet MS',Arial,sans-serif!important;font-size:15px;line-height:1.6;letter-spacing:.08px;background-attachment:fixed!important}h1,h2,h3,h4{font-family:Georgia,serif!important;color:#14583d!important;letter-spacing:-.6px!important;line-height:1.18!important}h1{font-size:clamp(28px,5vw,42px)!important}h2{font-size:clamp(22px,4vw,30px)!important}h3{font-size:19px!important}p,li,label{line-height:1.65}small{font-size:12px!important}button,.btn,[type=submit]{font-family:'Trebuchet MS',Arial,sans-serif!important;font-size:14px!important;letter-spacing:.25px!important}"},
    {match:apps[1].match,css:"body{font-family:'Segoe UI',Arial,sans-serif!important;font-size:14px;line-height:1.58;letter-spacing:.12px;background-attachment:fixed!important}h1,h2,h3,h4{font-family:'Segoe UI',Arial,sans-serif!important;color:#f4c477!important;letter-spacing:-.7px!important;font-weight:850!important;line-height:1.18!important}h1{font-size:clamp(27px,4.8vw,40px)!important}h2{font-size:clamp(21px,3.8vw,29px)!important}h3{font-size:18px!important}p,li,label{line-height:1.6}small{font-size:12px!important;color:#b9c8dc!important}button,.btn,[type=submit]{font-family:'Segoe UI',Arial,sans-serif!important;font-size:13px!important;letter-spacing:.4px!important}"},
    {match:apps[2].match,css:"body{font-family:Verdana,'Segoe UI',sans-serif!important;font-size:14px;line-height:1.62;letter-spacing:.1px;background-attachment:fixed!important}h1,h2,h3,h4{font-family:Verdana,sans-serif!important;color:#173f7d!important;letter-spacing:-.6px!important;font-weight:850!important;line-height:1.2!important}h1{font-size:clamp(28px,5vw,41px)!important}h2{font-size:clamp(22px,4vw,30px)!important}h3{font-size:18px!important}p,li,label{line-height:1.65}small{font-size:12px!important;color:#637894!important}button,.btn,[type=submit]{font-family:Verdana,sans-serif!important;font-size:13px!important;letter-spacing:.35px!important}"},
    {match:apps[3].match,css:"body{font-family:'Segoe UI',Tahoma,sans-serif!important;font-size:14px;line-height:1.6;letter-spacing:.15px;background-attachment:fixed!important}h1,h2,h3,h4{font-family:'Segoe UI',Tahoma,sans-serif!important;color:#d6c4ff!important;letter-spacing:-.7px!important;font-weight:850!important;line-height:1.18!important}h1{font-size:clamp(27px,4.8vw,40px)!important}h2{font-size:clamp(21px,3.8vw,29px)!important}h3{font-size:18px!important}p,li,label{line-height:1.65}small{font-size:12px!important;color:#bdb7d3!important}button,.btn,[type=submit]{font-family:'Segoe UI',Tahoma,sans-serif!important;font-size:13px!important;letter-spacing:.45px!important}"},
    {match:apps[4].match,css:"body{font-family:Georgia,'Times New Roman',serif!important;font-size:15px;line-height:1.68;letter-spacing:.05px;background-attachment:fixed!important}h1,h2,h3,h4{font-family:Georgia,serif!important;color:#8a3f2b!important;letter-spacing:-.65px!important;font-weight:800!important;line-height:1.18!important}h1{font-size:clamp(29px,5vw,43px)!important}h2{font-size:clamp(23px,4vw,31px)!important}h3{font-size:19px!important}p,li,label{line-height:1.7}small{font-family:Arial,sans-serif!important;font-size:12px!important;color:#987467!important}button,.btn,[type=submit]{font-family:Arial,sans-serif!important;font-size:14px!important;letter-spacing:.25px!important}"}
  ];
  const typography=typographyThemes.find(x=>x.match.includes(path));
  if(typography)style.textContent+=typography.css+"body{min-height:100vh!important;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}main{max-width:1200px;margin-left:auto!important;margin-right:auto!important;padding-left:clamp(12px,3vw,24px)!important;padding-right:clamp(12px,3vw,24px)!important}main h1{margin:18px 0 12px!important}main h2{margin:22px 0 12px!important}button,.btn,[type=submit],input,select,textarea{min-height:42px}input,select,textarea{font:inherit!important}:focus-visible{outline:3px solid #f4a340!important;outline-offset:2px}@media(max-width:600px){body{font-size:14px!important}main{padding-top:10px!important}}";


  // Contrast-safe text and surface rules: keep every important label readable.
  const contrastThemes=[
    {match:apps[0].match,css:`
      body,main,main p,main li,main label,main span,main strong,main b,main td,main th{color:#183c2b}
      main section,main article,.card,.menu-card,.food-card,.restaurant-card,.profile-card{background-color:#f4e8d8!important;color:#183c2b!important}
      main h1,main h2,main h3,main h4{color:#14583d!important}
      main .hint,main small,.muted,.subtext{color:#52665a!important}
      input,select,textarea{background:#fff!important;color:#183c2b!important}
      input::placeholder,textarea::placeholder{color:#66776c!important;opacity:1}
      button,.btn,[type=submit]{color:#fff!important}
      button.light,.light,button.secondary,.secondary{background:#e8f1eb!important;color:#183c2b!important;border:1px solid #c8d8ce!important}
    `},
    {match:apps[1].match,css:`
      body,main{color:#f2f5fb!important}
      main p,main li,main label,main span,main strong,main b,main td{color:#edf2fa}
      main section,main article,.card,.menu-card,.order-card,.dashboard-card,.panel,.order{background:#202f46!important;color:#f2f5fb!important}
      main h1,main h2,main h3,main h4{color:#ffd27f!important}
      main .hint,main small,.muted,.subtext{color:#c3cede!important}
      table,th,td{color:#edf2fa!important}
      input,select,textarea{background:#101d30!important;color:#fff!important}
      input::placeholder,textarea::placeholder{color:#c0cada!important;opacity:1}
      button,.btn,[type=submit]{color:#18243a!important}
      button.light,.light,button.secondary,.secondary{background:#40536d!important;color:#f4e8d8!important;border:1px solid #71839a!important}
    `},
    {match:apps[2].match,css:`
      body,main{color:#172d50!important}
      main p,main li,main label,main span,main strong,main b,main td,main th{color:#203653}
      main section,main article,.card,.delivery-card,.job-card,.profile-card,.panel,.job,.metric,.perk,.rateitem{background:#fff!important;color:#172d50!important}
      main h1,main h2,main h3,main h4{color:#174b91!important}
      main .hint,main small,.muted,.subtext{color:#536983!important}
      input,select,textarea{background:#fff!important;color:#172d50!important}
      input::placeholder,textarea::placeholder{color:#63758c!important;opacity:1}
      button,.btn,[type=submit]{color:#fff!important}
      button.light,.light,button.secondary,.secondary{background:#e8f0fb!important;color:#173f7d!important;border:1px solid #c5d8f1!important}
    `},
    {match:apps[3].match,css:`
      body,main{color:#f4f1ff!important}
      main p,main li,main label,main span,main strong,main b,main td{color:#eeeafd}
      main section,main article,.card,.admin-card,.dashboard-card,.table-wrap,.panel{background:#24233d!important;color:#f4f1ff!important}
      main h1,main h2,main h3,main h4{color:#ddcaff!important}
      main .hint,main small,.muted,.subtext{color:#c7c1dc!important}
      table,th,td{color:#f2efff!important}
      input,select,textarea{background:#17172c!important;color:#fff!important}
      input::placeholder,textarea::placeholder{color:#c3bdd7!important;opacity:1}
      button,.btn,[type=submit]{color:#fff!important}
      button.light,.light,button.secondary,.secondary{background:#403a5c!important;color:#f4e8d8!important;border:1px solid #71678f!important}
    `},
    {match:apps[4].match,css:`
      body,main{color:#542b20!important}
      main p,main li,main label,main span,main strong,main b,main td,main th{color:#603b2e}
      main section,main article,.card,.form-card,.partner-card,.panel{background:#fff!important;color:#542b20!important}
      main h1,main h2,main h3,main h4{color:#873d2c!important}
      main .hint,main small,.muted,.subtext{color:#795b50!important}
      input,select,textarea{background:#fff!important;color:#542b20!important}
      input::placeholder,textarea::placeholder{color:#806b61!important;opacity:1}
      button,.btn,[type=submit]{color:#fff!important}
      button.light,.light,button.secondary,.secondary{background:#f8e9df!important;color:#713b2b!important;border:1px solid #e6c9b8!important}
    `}
  ];
  const contrast=contrastThemes.find(x=>x.match.includes(path));
  if(contrast)style.textContent+=contrast.css+`
    :disabled{opacity:.68!important;cursor:not-allowed!important}
    a{ text-underline-offset:3px }
    :focus-visible{outline:3px solid #f0a13a!important;outline-offset:2px}
    .pill,.badge,.status,.tag{font-weight:800!important}
  `;
  const theme=designThemes.find(x=>x.match.includes(path));
  if(theme){style.textContent+=theme.css;document.body?.classList.add("fm-app-design");}
  const textHeader=apps[0].match.includes(path)?"#e5f7e9":apps[1].match.includes(path)?"#f6d79e":apps[2].match.includes(path)?"#dceaff":apps[3].match.includes(path)?"#e8dcff":"#ffe1d2";
  const textButton=apps[0].match.includes(path)?"#eaffef":apps[1].match.includes(path)?"#26344a":apps[2].match.includes(path)?"#e4efff":apps[3].match.includes(path)?"#f0e7ff":"#fff0e7";
  style.textContent+=
    "header,header b,header strong,header small,header a{color:"+textHeader+"!important}"+
    "button,.btn,[type=submit]{color:"+textButton+"!important}"+
    "#fm-promo-strip .fm-promo-card{color:#f7eddb!important}"+
    "#fm-promo-strip .fm-promo-card strong{color:#fff0d8!important}"+
    "#fm-promo-strip .fm-promo-card p{color:#f4e9d9!important}"+
    "#fm-promo-strip .fm-promo-card .fm-promo-tag{color:#ffe0b9!important}"+
    "#fm-side-app-nav-panel,#fm-side-app-nav-panel *{color:#183c2b}"+
    "#fm-side-app-nav-panel button,#fm-side-app-nav-panel a{color:#183c2b!important}"+
    "input::placeholder,textarea::placeholder{opacity:1}";


  // Keep text itself transparent; surfaces belong to cards/controls, not individual text spans.
  style.textContent += `
    p,span,strong,b,em,i,small,label,li,dt,dd,figcaption,legend,caption{background-color:transparent!important;background-image:none!important;text-decoration-color:currentColor}
    p::before,p::after,span::before,span::after,strong::before,strong::after{background-color:transparent!important}
    #fm-side-app-nav-panel p,#fm-side-app-nav-panel span,#fm-side-app-nav-panel strong{background:transparent!important}
    mark{background:transparent!important;color:inherit!important;padding:0!important}
  `;
  style.textContent += `#fm-cursor-tip{position:fixed;z-index:30000;display:none;max-width:min(310px,calc(100vw - 24px));padding:10px 13px;border-radius:11px;background:#14251e;color:#fff4df;border:1px solid #ffffff30;box-shadow:0 10px 30px #0004;font:600 12px/1.45 system-ui;pointer-events:none}
#fm-cursor-tip.fm-visible{display:block}
@media(hover:none),(pointer:coarse){#fm-cursor-tip{display:none!important}}
.fm-promo-card{min-height:160px!important;position:relative;overflow:hidden;background-size:cover!important;background-position:center!important;display:flex;flex-direction:column;justify-content:flex-end}
.fm-promo-card:before{content:"";position:absolute;inset:0;z-index:0;background:linear-gradient(0deg,#101b18e8,#101b1830)}
.fm-promo-card>*{position:relative;z-index:1}
.fm-promo-card .fm-promo-icon{display:none}
.fm-promo-video{grid-column:1/-1;position:relative;overflow:hidden;min-height:190px;border-radius:18px;background:#172d24}
.fm-promo-video video,.fm-promo-video img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.fm-promo-video:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#081b15d9,#081b1566 58%,#081b1510)}
.fm-promo-video-copy{position:absolute;z-index:2;left:clamp(16px,4vw,34px);top:50%;transform:translateY(-50%);max-width:500px;color:#fff4df}
.fm-promo-video-copy span{font:850 10px system-ui;letter-spacing:1.5px;color:#ffd18d}
.fm-promo-video-copy strong{display:block;font:900 clamp(21px,3vw,32px)/1.12 system-ui;color:#fff4df;margin:8px 0}
.fm-promo-video-copy p{font:500 13px/1.5 system-ui;color:#fff4df;margin:0}
@media(max-width:650px){.fm-promo-video{flex:0 0 88%;min-height:165px}.fm-promo-card{min-height:145px!important}}`;
  style.textContent += "\nheader #installAppBtn,header #installPartnerApp,header #accountBtn,header #signOut,header #logout,header #signOutBtn{display:none!important}\nbody:has(#ordersPage) .tabs,body:has(#ordersPage) #bottomNav,body:has(#availableTab) #bottomNav,body:has(#drawerShade) #bottomNav{display:none!important}\n";
  style.textContent += `
    /* FoodMitra navigation and contrast */
    #fm-side-app-nav-trigger{display:inline-flex!important;align-items:center;justify-content:center;min-height:44px;margin-left:8px;padding:10px 14px;border:1px solid #ffffff80;border-radius:11px;background:#ffffff20;color:#fff!important;font:800 14px system-ui;white-space:nowrap;cursor:pointer;visibility:visible;opacity:1;position:relative;z-index:10}
    #fm-side-app-nav-shade{position:fixed;inset:0;z-index:20000;background:#0b1912a8;opacity:0;visibility:hidden;pointer-events:none}
    #fm-side-app-nav-shade.fm-open{opacity:1;visibility:visible;pointer-events:auto}
    #fm-side-app-nav-panel{background:#17251f!important;color:#f7fbf8!important}
    #fm-side-app-nav-panel .fm-side-head strong,#fm-side-app-nav-panel .fm-side-label,#fm-side-app-nav-panel .fm-side-note{color:#e4eee7!important}
    #fm-side-app-nav-panel .fm-side-app-link{background:#263a30!important;border-color:#40584a!important;color:#fff!important}
    #fm-side-app-nav-panel .fm-side-app-link[aria-current=page]{background:#345a43!important;color:#fff!important}
    #fm-app-settings{background:#1d3328!important;border-color:#42604d!important;color:#fff!important}
    #fm-settings-content{background:#203a2d!important;color:#fff!important}
    #fm-settings-content :is(p,label,span,strong,small,h1,h2,h3){color:#fff!important}
    #fm-settings-content :is(input,select,textarea),input,select,textarea{background:#fff!important;color:#000!important;border-color:#aebbb1!important}
    input::placeholder,textarea::placeholder{color:#555!important}
    #fm-side-app-nav-panel.fm-settings-mode .fm-side-label,
    #fm-side-app-nav-panel.fm-settings-mode #fm-side-quick-links,
    #fm-side-app-nav-panel.fm-settings-mode #fm-side-app-links,
    #fm-side-app-nav-panel.fm-settings-mode #fm-install-app,
    #fm-side-app-nav-panel.fm-settings-mode #fm-install-help,
    #fm-side-app-nav-panel.fm-settings-mode .fm-side-note{display:none!important}
    #fm-side-app-nav-panel.fm-settings-mode #fm-app-settings{display:block!important}
    body{background:linear-gradient(145deg,#101a15 0%,#17251e 55%,#101b18 100%)!important;color:#f4f7f4!important}
    main{color:#f4f7f4!important}
    main section:not(.admin-home),main article,.card,.menu-card,.food-card,.restaurant-card,.profile-card,.order-card,.dashboard-card,.delivery-card,.job-card,.form-card,.partner-card,.table-wrap,.panel,.application,.stat,.empty,.dialog,.login,.admin-shortcut{background:#1e2d25!important;color:#f4f7f4!important;border-color:#3a5144!important;box-shadow:0 12px 30px #0004!important}
    main section:not(.admin-home) :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),main article :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),.card :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),.panel :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div){color:#f4f7f4!important}
    .hint,.muted,.details,.fm-side-note{color:#c4d0c8!important}
    [style*="background:#fff"],[style*="background: #fff"],[style*="background:white"],[style*="background: white"]{color:#000!important}
    [style*="background:#fff"] :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),[style*="background: #fff"] :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),[style*="background:white"] :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div),[style*="background: white"] :is(h1,h2,h3,h4,p,span,strong,small,label,a,li,td,th,div){color:#000!important}
    .admin-home{background:linear-gradient(135deg,#17152f 0%,#302451 48%,#6246a2 100%)!important;color:#fff!important}
    .admin-home :is(h1,p,span,strong,small,div){color:#fff!important}
  `;
  document.head.appendChild(style);
  const campaignSets=[
    {match:apps[0].match,cards:[
      ["LOCAL FOOD PICKS","Home-style food around your neighbourhood","Discover meals and snacks from nearby kitchens.","🍲"],
      ["DISH SPOTLIGHT","Chole Bhature & everyday favourites","Explore the menu and check item availability.","🥘"],
      ["ORDER WITH EASE","Choose your food and delivery details","Review your cart before placing an order.","🛍️"]
    ]},
    {match:apps[1].match,cards:[
      ["RESTAURANT PARTNERS","Your orders, in one workspace","Review incoming orders and update their status.","🍳"],
      ["MENU SHOWCASE","Put your popular dishes first","Keep item names, prices and availability accurate.","🍽️"],
      ["GROW LOCALLY","Serve nearby FoodMitra customers","Keep your restaurant profile and operating status updated.","📍"]
    ]},
    {match:apps[2].match,cards:[
      ["DELIVERY PARTNERS","Local delivery opportunities","Serve the Kapra, Sainikpuri and AS Rao Nagar pilot areas.","🛵"],
      ["PILOT RATE CARD","₹30 base per completed delivery","Current base rate; additional distance or peak incentives are not configured.","💰"],
      ["TRACK YOUR WORK","Manage active and completed deliveries","Check assigned orders and your delivery history.","📊"]
    ]},
    {match:apps[3].match,cards:[
      ["ADMIN WORKSPACE","Review partner applications","Check restaurant requests before onboarding.","🛡️"],
      ["RIDER APPROVALS","Manage delivery partner access","Review applications and approve eligible riders.","🛵"],
      ["PILOT OPERATIONS","Keep rates and setup transparent","Check current rate settings and operational readiness.","📋"]
    ]},
    {match:apps[4].match,cards:[
      ["RESTAURANT ONBOARDING","Bring your kitchen to FoodMitra","Apply to join the local food network.","🤝"],
      ["SHOW YOUR SPECIALITIES","Tell customers what you serve","Share your cuisine, address and popular dishes.","🍛"],
      ["REVIEW BEFORE LAUNCH","A clear onboarding process","FoodMitra reviews your application before your listing goes live.","✅"]
    ]}
  ];
  const campaigns=campaignSets.find(x=>x.match.includes(path));
  const header=document.querySelector("header");
  if(campaigns&&header&&!document.getElementById("fm-promo-strip")){
    const strip=document.createElement("section");strip.id="fm-promo-strip";strip.setAttribute("aria-label","FoodMitra promotions");

    const video=document.createElement("div");video.className="fm-promo-video";
    const poster=document.createElement("img");poster.alt="Freshly prepared food promotion";poster.src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1600&q=88";
    const movie=document.createElement("video");movie.muted=true;movie.autoplay=true;movie.loop=true;movie.playsInline=true;movie.preload="metadata";movie.poster=poster.src;
    const source=document.createElement("source");source.src="https://videos.pexels.com/video-files/4253335/4253335-hd_1920_1080_25fps.mp4";source.type="video/mp4";movie.appendChild(source);movie.addEventListener("error",()=>movie.remove());
    const copy=document.createElement("div");copy.className="fm-promo-video-copy";copy.innerHTML="<span>FOODMITRA LOCAL FOOD STORIES</span><strong>Good food. Local kitchens. Happy moments.</strong><p>Discover nearby favourites and support neighbourhood food partners.</p>";video.append(poster,movie,copy);strip.appendChild(video);
    campaigns.cards.forEach(card=>{

      const tile=document.createElement("article");tile.className="fm-promo-card";
      const tag=document.createElement("span");tag.className="fm-promo-tag";tag.textContent=card[0];
      const title=document.createElement("strong");title.textContent=card[1];
      const desc=document.createElement("p");desc.textContent=card[2];
      const icon=document.createElement("span");icon.className="fm-promo-icon";icon.setAttribute("aria-hidden","true");icon.textContent=card[3];

      const photo=document.createElement("img");photo.className="fm-promo-photo";photo.alt=card[1];photo.loading="lazy";
      const photoChoices=["https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85","https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85","https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=85"];
      photo.src=photoChoices[campaigns.cards.indexOf(card)%photoChoices.length];tile.append(photo,tag,title,desc,icon);strip.appendChild(tile);

    });
    document.body.appendChild(strip);
  }

  // Unified premium FoodMitra visual system across every app.
  style.textContent += `
    :root{color-scheme:dark;--fm-bg:#101a20;--fm-surface:#18262e;--fm-raised:#21333c;--fm-border:#344750;--fm-text:#f4f7f6;--fm-muted:#b6c4c0;--fm-green:#15966a;--fm-green-dark:#0d7652;--fm-gold:#d6a84f}
    html,body{background:#101a20!important;color:#f4f7f6!important}
    body{background:radial-gradient(ellipse at 85% -10%,#1b493b 0%,transparent 36%),linear-gradient(145deg,#101a20,#14232a 58%,#101a20)!important;color:#f4f7f6!important}
    header,.top{background:linear-gradient(110deg,#102b29,#174a3c 72%,#1c5b48)!important;color:#f4f7f6!important;border-bottom:1px solid #ffffff18!important;box-shadow:0 8px 28px #07110f66!important}
    header :is(a,b,strong,small,span),.top :is(a,b,strong,small,span){color:#f4f7f6!important}
    main,.wrap{color:#f4f7f6!important}
    main :is(section,article,.card,.panel,.login,.order,.metric,.job,.application,.restaurant,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.table-wrap,.form-card,.intro,.rateitem,.empty,.dialog,.reg-dialog){background:#18262e!important;color:#f4f7f6!important;border:1px solid #344750!important;box-shadow:0 12px 30px #050c1055!important}
    main :is(h1,h2,h3,h4,h5,h6){color:#f5f7f6!important}
    main :is(p,li,label,span,strong,b,td,th,small,legend,dt,dd){color:inherit}
    main :is(.hint,.muted,.sub,.subtext,.details,.order-details,.empty,.section-head p){color:#b6c4c0!important}
    main :is(a){color:#65d6a7}
    main :is(input,select,textarea){background:#f7faf8!important;color:#17251f!important;border:1px solid #9aada5!important;border-radius:11px!important}
    main :is(input,select,textarea)::placeholder{color:#687a72!important;opacity:1}
    main :is(button,.btn,[type=submit]),button,.btn,[type=submit]{background:#15966a!important;color:#fff!important;border:1px solid #20aa7b!important;border-radius:12px!important;box-shadow:0 5px 15px #071b1455!important;font-weight:800!important}
    main :is(button:hover,.btn:hover,[type=submit]:hover),button:hover,.btn:hover,[type=submit]:hover{background:#0d7652!important}
    main :is(button.light,.light,button.secondary,.secondary,.neutral){background:#263941!important;color:#f4f7f6!important;border:1px solid #52656b!important}
    main :is(button.red,.red,.reject){background:#8f3438!important;color:#fff!important;border-color:#b64a4e!important}
    main :is(button.orange,.orange,.primary){background:#15966a!important;color:#fff!important;border-color:#20aa7b!important}
    main :is(.pill,.badge,.status){background:#24483d!important;color:#a9f0cf!important;border:1px solid #3b755f!important}
    main :is(.newpill){background:#57452a!important;color:#ffe0a3!important}
    main :is(.tabs button,.bottom button){background:#1b2b33!important;color:#dce6e2!important;border:1px solid #344750!important}
    main :is(.tabs button.active,.bottom button.active){background:#15966a!important;color:#fff!important;border-color:#20aa7b!important}
    main :is(.hero,.admin-home,.intro){background:linear-gradient(120deg,#123c32,#17664c 70%,#1b493f)!important;color:#fff!important}
    main :is(.hero h1,.hero h2,.hero h3,.admin-home h1,.intro h1){color:#fff!important}
    main :is(.hero p,.admin-home p,.intro p){color:#e0eee8!important}
    main :is(.stat,.home-pills span){background:#213a35!important;color:#eaf7f0!important;border:1px solid #3a5b50!important}
    main :is(.order.new){border-left:5px solid #d6a84f!important}
    main :is(.bottom){background:#14232aee!important;border-color:#344750!important}
    #fm-promo-strip .fm-promo-card{border:1px solid #ffffff20!important}
    /* Consistent white-and-green drawer across all apps; every label uses black text. */
    #fm-side-app-nav-panel{background:#fff!important;color:#111!important;border-left:1px solid #cfe3d3!important}
    #fm-side-app-nav-panel *{color:#111!important}
    #fm-side-app-nav-panel .fm-side-head{background:#e2f2e5!important;border-bottom:1px solid #c8dfce!important}
    #fm-side-app-nav-panel .fm-side-label{background:#e2f2e5!important;color:#111!important;border-radius:8px;padding:8px 10px}
    #fm-side-app-nav-panel .fm-side-app-link{background:#f7fbf7!important;color:#111!important;border:1px solid #d7e8da!important}
    #fm-side-app-nav-panel .fm-side-app-link[aria-current=page]{background:#cfead5!important;color:#111!important;border-color:#91c69d!important}
    #fm-side-app-nav-panel :is(button,select,input){background:#e7f4e9!important;color:#111!important;border:1px solid #b9d8c0!important}
    #fm-side-app-nav-panel :is(button:hover,.fm-side-app-link:hover){background:#cfead5!important;color:#111!important}
    #fm-side-app-nav-panel :is(p,.fm-side-note){color:#111!important}
    #fm-side-app-nav-panel #fm-settings-content :is(div,section,article){color:#111!important}
    #fm-side-app-nav-trigger{background:#ffffff20!important;color:#fff!important;border:1px solid #ffffff80!important}
    :focus-visible{outline:3px solid #d6a84f!important;outline-offset:3px}
    @media(prefers-reduced-motion:no-preference){main :is(.card,.panel,.order,.job,.application){transition:background-color .18s,border-color .18s,box-shadow .18s}}
  `;

  const shade=document.createElement("div");shade.id="fm-side-app-nav-shade";
  shade.innerHTML='<aside id="fm-side-app-nav-panel" role="dialog" aria-modal="true" aria-label="FoodMitra menu"><div class="fm-side-head"><strong>FoodMitra</strong><button id="fm-side-app-nav-close" type="button" aria-label="Close menu">✕ Close</button></div><div id="fm-side-quick-links"></div><div class="fm-side-label">SWITCH APP</div><div id="fm-side-app-links"></div><div class="fm-side-label">INSTALL THIS APP</div><button id="fm-install-app" type="button" class="fm-side-app-link" style="width:100%;text-align:left;cursor:pointer">📲 Install FoodMitra app</button><p id="fm-install-help" class="fm-side-note" aria-live="polite">Add this app to your home screen for quick access.</p><p class="fm-side-note">Choose an app to open its workspace. Your account and app data remain in their respective sections.</p></aside>';
  // Mount the drawer as soon as its shell exists; later optional settings
  // enhancements must not prevent the menu from opening.
  document.body.appendChild(shade);
  shade.addEventListener("click",event=>{if(event.target===shade){shade.classList.remove("fm-open");document.body.style.overflow="";const t=document.getElementById("fm-side-app-nav-trigger");if(t)t.setAttribute("aria-expanded","false");}});
  shade.querySelector("#fm-side-app-nav-close").addEventListener("click",()=>{shade.classList.remove("fm-open");document.body.style.overflow="";const t=document.getElementById("fm-side-app-nav-trigger");if(t)t.setAttribute("aria-expanded","false");});
  const quickLinks=shade.querySelector("#fm-side-quick-links");
  // Customer-only profile entry at the top of the side drawer.
  if(active?.label==="Customer app"){
    const profile=document.createElement("button");profile.type="button";profile.id="fm-customer-profile-entry";
    profile.style.cssText="display:flex;align-items:center;gap:13px;width:100%;padding:15px 12px;margin:4px 0 16px;border:1px solid #dce9df;border-radius:16px;background:#f4faf5;text-align:left;cursor:pointer";
    profile.innerHTML='<span style="width:48px;height:48px;flex:0 0 48px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#ffe0b8,#f2a15a);font-size:23px;color:#56351d">👤</span><span style="display:flex;flex-direction:column;gap:3px"><strong style="font:850 15px system-ui;color:#153c2b">Customer profile</strong><small id="fm-customer-profile-subtitle" style="font:12px system-ui;color:#64746a">View your details and account</small></span><span style="margin-left:auto;font-size:20px;color:#42634f">›</span>';
    profile.addEventListener("click",()=>{const overlay=document.getElementById("authOverlay");if(overlay){overlay.classList.add("show");document.body.style.overflow="hidden";}shade.classList.remove("fm-open");const trigger=document.getElementById("fm-side-app-nav-trigger");if(trigger)trigger.setAttribute("aria-expanded","false");if(typeof window.refreshCustomerAuth==="function")window.refreshCustomerAuth();});
    shade.querySelector("#fm-side-app-nav-panel").insertBefore(profile,quickLinks);
    const updateProfileLabel=async()=>{try{const {data:{user}}=await supabaseClient.auth.getUser();const sub=document.getElementById("fm-customer-profile-subtitle");if(sub)sub.textContent=user?(user.user_metadata?.full_name||user.email||"Signed in"):"Sign in to view your details";}catch(e){}};
    setTimeout(updateProfileLabel,0);if(typeof supabaseClient!=="undefined")supabaseClient.auth.onAuthStateChange(()=>setTimeout(updateProfileLabel,0));
  }
  // Rider profile entry in the delivery-partner side drawer.
  if(active?.label==="Delivery partner"){
    const profile=document.createElement("button");profile.type="button";profile.id="fm-rider-profile-entry";
    profile.style.cssText="display:flex;align-items:center;gap:13px;width:100%;padding:15px 12px;margin:4px 0 16px;border:1px solid #dce9df;border-radius:16px;background:#f4faf5;text-align:left;cursor:pointer;color:#183c2b";
    profile.innerHTML='<span style="width:48px;height:48px;flex:0 0 48px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#d8eaff,#82b8f4);font-size:23px;color:#173f7d">🛵</span><span style="display:flex;flex-direction:column;gap:3px"><strong style="font:850 15px system-ui;color:#153c2b">Rider profile</strong><small id="fm-rider-profile-subtitle" style="font:12px system-ui;color:#64746a">View rider details and service areas</small></span><span style="margin-left:auto;font-size:20px;color:#42634f">›</span>';
    profile.addEventListener("click",()=>{shade.classList.remove("fm-open");document.body.style.overflow="";const trigger=document.getElementById("fm-side-app-nav-trigger");if(trigger)trigger.setAttribute("aria-expanded","false");if(typeof window.showTab==="function")window.showTab("profile");const tab=document.getElementById("profileTab");if(tab)tab.scrollIntoView({behavior:"smooth",block:"start"});});
    shade.querySelector("#fm-side-app-nav-panel").insertBefore(profile,quickLinks);
    const updateRiderProfileLabel=()=>{const sub=document.getElementById("fm-rider-profile-subtitle");const name=document.getElementById("driverStatus")?.textContent?.trim();if(sub&&name)sub.textContent=name;};
    setTimeout(updateRiderProfileLabel,0);
  }
  // Only Settings remains in this drawer section.
  const quickItems=[["⚙️","Settings",()=>{}]];
  const authMenuButtons={};
  quickItems.forEach(([icon,label,action])=>{
    const button=document.createElement("button");button.type="button";button.className="fm-side-app-link";button.style.cssText="width:100%;text-align:left;cursor:pointer";
    const glyph=document.createElement("span");glyph.className="fm-side-icon";glyph.setAttribute("aria-hidden","true");glyph.textContent=icon;
    const title=document.createElement("span");title.textContent=label;button.append(glyph,title);
    button.addEventListener("click",()=>{if(label==="Settings"){const panel=shade.querySelector("#fm-side-app-nav-panel");if(!panel)return;if(!settingsBox.hidden&&settingsBox.parentElement===panel){panel.classList.remove("fm-settings-mode");quickLinks.style.removeProperty("display");settingsBox.hidden=true;settingsContent.hidden=true;settingsTitle.setAttribute("aria-expanded","false");settingsTitle.textContent="⚙️ Settings  ▾";panel.insertBefore(settingsBox,quickLinks);panel.scrollTop=0;return;}panel.classList.add("fm-settings-mode");panel.style.setProperty("overflow-y","auto","important");panel.style.setProperty("max-height","100dvh","important");if(settingsBox.parentElement!==panel)panel.appendChild(settingsBox);quickLinks.style.setProperty("display","none","important");settingsBox.hidden=false;settingsBox.removeAttribute("hidden");settingsBox.style.setProperty("display","block","important");settingsBox.style.setProperty("visibility","visible","important");settingsBox.style.setProperty("opacity","1","important");settingsBox.style.setProperty("min-height","60vh","important");settingsContent.hidden=false;settingsContent.removeAttribute("hidden");settingsContent.style.setProperty("display","block","important");settingsContent.style.setProperty("visibility","visible","important");settingsContent.style.setProperty("opacity","1","important");settingsContent.style.setProperty("min-height","55vh","important");settingsContent.style.setProperty("height","auto","important");panel.scrollTop=0;return;}closeMenu();action()});quickLinks.appendChild(button);
  });
  // Keep account actions in the drawer synchronized with the real Supabase session.
  let fmAuthClient=null;
  try{
    if(window.supabase?.createClient){
      fmAuthClient=window.supabase.createClient("https://pfsxkrmuldhujkyglylx.supabase.co","sb_publishable_6Vo20o4i2noIpusOyz4nPQ_BHRE5qwF");
      const syncAuthMenu=async(session)=>{
        const signedIn=!!session?.user;
        if(authMenuButtons.signin)authMenuButtons.signin.style.setProperty("display",signedIn?"none":"flex","important");
        if(authMenuButtons.signout)authMenuButtons.signout.style.setProperty("display",signedIn?"flex":"none","important");
        const settingsSignIn=document.getElementById("fm-settings-signin"),settingsSignOut=document.getElementById("fm-settings-signout");
        if(settingsSignIn)settingsSignIn.style.display=signedIn?"none":"block";
        if(settingsSignOut)settingsSignOut.style.display=signedIn?"block":"none";
        const accountBtn=document.getElementById("accountBtn");
        if(accountBtn&&apps[0].match.includes(path)){
          const text=accountBtn.querySelector("span:last-child");if(text)text.textContent=signedIn?"My account":"Sign in";
        }
        const authPanel=document.getElementById("authPanel");
        if(authPanel&&apps[2].match.includes(path))authPanel.classList.toggle("hide",signedIn);
      };
      fmAuthClient.auth.getSession().then(({data})=>syncAuthMenu(data?.session));
      fmAuthClient.auth.onAuthStateChange((_event,session)=>syncAuthMenu(session));
    }
  }catch(e){console.warn("FoodMitra account menu sync unavailable",e)}
  const links=shade.querySelector("#fm-side-app-links");
  for(const app of apps){
    const a=document.createElement("a");a.className="fm-side-app-link";a.href=app.url;
    if(active===app)a.setAttribute("aria-current","page");
    const icon=document.createElement("span");icon.className="fm-side-icon";icon.setAttribute("aria-hidden","true");icon.textContent=app.icon;
    const label=document.createElement("span");label.textContent=app.label;
    a.append(icon,label);links.appendChild(a);
  }

  const cursorTip=document.createElement("div");cursorTip.id="fm-cursor-tip";cursorTip.setAttribute("role","tooltip");document.body.appendChild(cursorTip);
  let hoveredText=null;
  function hideCursorTip(){cursorTip.classList.remove("fm-visible");hoveredText=null;}
  document.addEventListener("pointerover",event=>{
    if(event.pointerType!=="mouse"||window.matchMedia("(hover:none),(pointer:coarse)").matches)return;
    const el=event.target.closest("h1,h2,h3,h4,p,li,label,span,strong,b,small,a,td,th,legend");
    if(!el||el.closest("#fm-cursor-tip,#fm-side-app-nav-panel,button,input,select,textarea,script,style")||el===hoveredText)return;
    const value=(el.innerText||el.textContent||"").replace(/\s+/g," ").trim();if(!value||value.length<2)return;
    hoveredText=el;cursorTip.textContent=value.length>150?value.slice(0,147)+"…":value;cursorTip.classList.add("fm-visible");
  });
  document.addEventListener("pointermove",event=>{
    if(!cursorTip.classList.contains("fm-visible"))return;
    const gap=16,rect=cursorTip.getBoundingClientRect();let x=event.clientX+gap,y=event.clientY+gap;
    if(x+rect.width>window.innerWidth-8)x=event.clientX-rect.width-gap;
    if(y+rect.height>window.innerHeight-8)y=event.clientY-rect.height-gap;
    cursorTip.style.left=Math.max(8,x)+"px";cursorTip.style.top=Math.max(8,y)+"px";
  });
  document.addEventListener("pointerout",event=>{if(hoveredText&&(!event.relatedTarget||!hoveredText.contains(event.relatedTarget)))hideCursorTip();});
  document.addEventListener("scroll",hideCursorTip,{passive:true});


  // Ten original, louder FoodMitra order-alert melodies. No copyrighted film audio.
  const toneNames=["Grand Romance","Heroic Arrival","Dreamy Love Theme","Royal Celebration","Emotional Strings","Bhojpuri Dhol Blast","Desi Brass Band","Victory Drums","Festival Shehnai","Power Notification"];
  const toneSelect=document.createElement("select");toneSelect.id="fm-tone-select";toneSelect.setAttribute("aria-label","Choose order alert music");
  toneSelect.style.cssText="width:100%;padding:12px;border:1px solid #d8e2dc;border-radius:11px;background:#fff;color:#183c2b;font-weight:700;margin:6px 0";
  toneNames.forEach((name,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=(i+1)+". "+name;toneSelect.appendChild(o)});
  toneSelect.value=localStorage.getItem("fm_alert_tone")||"0";
  const toneBox=document.createElement("div");toneBox.style.cssText="padding:12px;margin:12px 0;border:1px solid #e5eee8;border-radius:14px;background:#f7fbf7";
  const toneTitle=document.createElement("button");toneTitle.type="button";toneTitle.textContent="🔊 Order alert music · 10 loud tones  ▾";toneTitle.setAttribute("aria-expanded","false");toneTitle.style.cssText="width:100%;padding:10px 0;border:0;background:transparent;text-align:left;color:#183c2b;font:850 14px system-ui;cursor:pointer";
  const toneHelp=document.createElement("p");toneHelp.textContent="Choose and preview a loud original alert. Set alert volume below. Your selection is shared across FoodMitra apps on this device.";
  toneHelp.style.cssText="font:12px/1.45 system-ui;color:#63746a;margin:5px 0";
  const preview=document.createElement("button");preview.type="button";preview.textContent="▶ Preview selected alert";preview.style.cssText="width:100%;padding:10px;border:0;border-radius:10px;background:#e4efe7;color:#183c2b;font-weight:800";
  const alertVolumeLabel=document.createElement("label");alertVolumeLabel.textContent="Alert volume";alertVolumeLabel.style.cssText="display:block;font:700 12px system-ui;color:#52665a;margin:8px 0 3px";
  const alertVolume=document.createElement("input");alertVolume.type="range";alertVolume.min="0.1";alertVolume.max="1";alertVolume.step="0.05";alertVolume.value=localStorage.getItem("fm_alert_volume")||"0.9";alertVolume.style.cssText="width:100%;min-height:24px";
  const alertVolumeValue=document.createElement("span");alertVolumeValue.textContent=Math.round(Number(alertVolume.value)*100)+"%";alertVolumeValue.style.cssText="font:700 12px system-ui;color:#52665a";
  toneSelect.addEventListener("change",()=>localStorage.setItem("fm_alert_tone",toneSelect.value));
  alertVolume.addEventListener("input",()=>{localStorage.setItem("fm_alert_volume",alertVolume.value);alertVolumeValue.textContent=Math.round(Number(alertVolume.value)*100)+"%"});
  preview.addEventListener("click",()=>window.fmPlayTonePreview?.(Number(toneSelect.value)));
  const toneContent=document.createElement("div");toneContent.hidden=true;toneContent.append(toneHelp,toneSelect,preview,alertVolumeLabel,alertVolume,alertVolumeValue);toneTitle.addEventListener("click",()=>{toneContent.hidden=!toneContent.hidden;toneTitle.setAttribute("aria-expanded",String(!toneContent.hidden));toneTitle.textContent="🔊 Order alert music · 10 loud tones  "+(toneContent.hidden?"▾":"▴")});toneBox.append(toneTitle,toneContent);

  // Shared Settings panel available in every FoodMitra workspace.
  const settingsBox=document.createElement("section");
  settingsBox.id="fm-app-settings";
  settingsBox.style.cssText="padding:0;margin:12px 0;border:1px solid #dce9df;border-radius:14px;background:#f5faf6;color:#183c2b;overflow:hidden";
  const settingsTitle=document.createElement("button");
  settingsTitle.type="button";settingsTitle.id="fm-settings-toggle";
  settingsTitle.textContent="⚙️ Settings  ▾";
  settingsTitle.setAttribute("aria-expanded","false");
  settingsTitle.style.cssText="display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px;border:0;background:#edf6ef;color:#183c2b;text-align:left;font:900 15px system-ui;cursor:pointer";
  const settingsContent=document.createElement("div");
  settingsContent.id="fm-settings-content";
  settingsContent.hidden=true;settingsContent.style.cssText="padding:12px;border-top:1px solid #42604d";
  const settingsBack=document.createElement("button");settingsBack.type="button";settingsBack.textContent="← Back to menu";settingsBack.style.cssText="display:block;width:100%;padding:11px 13px;margin:0 0 12px;border:1px solid #587462;border-radius:10px;background:#294735;color:#fff;font:800 13px system-ui;cursor:pointer";
  settingsBack.addEventListener("click",()=>{const panel=document.getElementById("fm-side-app-nav-panel");if(panel){panel.classList.remove("fm-settings-mode");quickLinks.style.removeProperty("display");panel.insertBefore(settingsBox,quickLinks);}settingsBox.hidden=true;settingsContent.hidden=true;});
  settingsContent.appendChild(settingsBack);
  settingsTitle.addEventListener("click",()=>{const panel=document.getElementById("fm-side-app-nav-panel");if(panel){panel.classList.remove("fm-settings-mode");quickLinks.style.removeProperty("display");panel.insertBefore(settingsBox,quickLinks);panel.scrollTop=0;}settingsBox.hidden=true;settingsContent.hidden=true;settingsTitle.setAttribute("aria-expanded","false");settingsTitle.textContent="⚙️ Settings  ▾";});
  const settingsIntro=document.createElement("p");
  settingsIntro.textContent="Manage this app on your device and check for the latest version.";
  settingsIntro.style.cssText="font:12px/1.5 system-ui;color:#63746a;margin:4px 0 10px";
  const settingsVersion=document.createElement("p");
  settingsVersion.textContent="FoodMitra · App settings";
  settingsVersion.style.cssText="font:700 12px system-ui;color:#52665a;margin:8px 0";
  const updateButton=document.createElement("button");
  updateButton.type="button";updateButton.textContent="↻ Check for updates";
  updateButton.style.cssText="display:block;width:100%;padding:12px;border:0;border-radius:10px;background:#176344;color:#fff;font-weight:850;margin:8px 0";
  const updateStatus=document.createElement("p");
  updateStatus.setAttribute("aria-live","polite");
  updateStatus.style.cssText="font:12px/1.5 system-ui;color:#52665a;margin:6px 0";
  updateButton.addEventListener("click",async()=>{
    updateButton.disabled=true;updateButton.textContent="Checking…";updateStatus.textContent="Checking for the newest FoodMitra files.";
    try{
      if(!("serviceWorker" in navigator)){updateStatus.textContent="Please close and reopen this app from Chrome to load the latest version.";return}
      const registrations=await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(async registration=>{
        try{await registration.update();if(registration.waiting)registration.waiting.postMessage({type:"SKIP_WAITING"});}catch(e){console.warn("FoodMitra update check",e)}
      }));
      updateStatus.textContent="Update check complete. Reloading the latest FoodMitra app…";
      setTimeout(()=>location.reload(),700);
    }catch(e){updateStatus.textContent="Could not check updates. Please open the app in Chrome and try again.";}
    finally{updateButton.disabled=false;updateButton.textContent="↻ Check for updates";}
  });
  const authSettings=document.createElement("div");
  authSettings.style.cssText="margin:12px 0;padding:12px;border:1px solid #dce9df;border-radius:12px;background:#fff";
  const authHeading=document.createElement("strong");authHeading.textContent="🔐 Account access";authHeading.style.cssText="display:block;margin-bottom:8px;color:#183c2b;font:850 14px system-ui";
  const settingsSignIn=document.createElement("button");settingsSignIn.id="fm-settings-signin";settingsSignIn.type="button";settingsSignIn.textContent="🔐 Sign in";settingsSignIn.style.cssText="display:none;width:100%;padding:12px;border:1px solid #dce9df;border-radius:10px;background:#eef7ef;color:#183c2b;font-weight:800;text-align:left";
  settingsSignIn.addEventListener("click",()=>{closeMenu();if(apps[0].match.includes(path)){document.getElementById("authOverlay")?.classList.add("show");return;}const target=apps[1].match.includes(path)?document.getElementById("loginPanel"):apps[2].match.includes(path)?document.getElementById("authPanel"):document.getElementById("login");if(target){target.scrollIntoView?.({behavior:"smooth",block:"center"});}else document.getElementById("partnerForm")?.scrollIntoView({behavior:"smooth",block:"center"});});
  const settingsSignOut=document.createElement("button");settingsSignOut.id="fm-settings-signout";settingsSignOut.type="button";settingsSignOut.textContent="↪ Sign out";settingsSignOut.style.cssText="display:none;width:100%;padding:12px;margin-top:8px;border:1px solid #f0d8d3;border-radius:10px;background:#fff1ee;color:#9d352a;font-weight:800;text-align:left";
  settingsSignOut.addEventListener("click",async()=>{try{if(fmAuthClient?.auth)await fmAuthClient.auth.signOut();else if(typeof window.signOut==="function")await window.signOut();else if(typeof window.signOutUser==="function")await window.signOutUser();else{const status=document.getElementById("loginMessage")||document.getElementById("message");if(status)status.textContent="Sign out is not available on this screen.";}}catch(e){alert("Could not sign out: "+(e.message||"Please try again."));}});
  authSettings.append(authHeading,settingsSignIn,settingsSignOut);
  // Functional shared Settings panel used by Customer, Restaurant, Rider, Admin and Partner apps.
  const accountEditor=document.createElement("section");
  accountEditor.style.cssText="margin:12px 0;padding:13px;border:1px solid #dce9df;border-radius:12px;background:#fff;color:#183c2b";
  const accountTitle=document.createElement("strong");accountTitle.textContent="👤 Account details";accountTitle.style.cssText="display:block;margin-bottom:10px;font:850 14px system-ui;color:#183c2b";
  const settingsName=document.createElement("input");settingsName.type="text";settingsName.autocomplete="name";settingsName.placeholder="Full name";settingsName.setAttribute("aria-label","Full name");settingsName.style.cssText="display:block;width:100%;box-sizing:border-box;padding:11px;margin:7px 0;border:1px solid #cbd8ce;border-radius:9px;background:#fff;color:#111";
  const settingsPhone=document.createElement("input");settingsPhone.type="tel";settingsPhone.autocomplete="tel";settingsPhone.placeholder="Phone number";settingsPhone.setAttribute("aria-label","Phone number");settingsPhone.style.cssText="display:block;width:100%;box-sizing:border-box;padding:11px;margin:7px 0;border:1px solid #cbd8ce;border-radius:9px;background:#fff;color:#111";
  const settingsEmail=document.createElement("p");settingsEmail.textContent="Email: Sign in to view";settingsEmail.style.cssText="margin:8px 0;font:12px system-ui;color:#34483b;overflow-wrap:anywhere";
  const detailStatus=document.createElement("p");detailStatus.setAttribute("aria-live","polite");detailStatus.style.cssText="margin:8px 0;font:12px/1.5 system-ui;color:#34483b";
  const detailSave=document.createElement("button");detailSave.type="button";detailSave.textContent="Save account details";detailSave.style.cssText="display:block;width:100%;padding:11px;margin-top:8px;border:0;border-radius:9px;background:#176344;color:#fff;font-weight:800";
  const loadSettingsAccount=async()=>{try{const {data,error}=await fmAuthClient.auth.getUser();if(error)throw error;const user=data?.user;if(!user){settingsEmail.textContent="Email: Not signed in";detailStatus.textContent="Sign in to save account details.";return;}settingsEmail.textContent="Email: "+(user.email||"Not available");settingsName.value=user.user_metadata?.full_name||user.user_metadata?.name||"";settingsPhone.value=user.user_metadata?.phone||user.phone||"";}catch(e){detailStatus.textContent="Could not load account details. Please sign in again.";}}; 
  detailSave.addEventListener("click",async()=>{if(!fmAuthClient?.auth){detailStatus.textContent="Account service is unavailable on this screen.";return;}detailSave.disabled=true;detailSave.textContent="Saving…";try{const {data,error}=await fmAuthClient.auth.updateUser({data:{full_name:settingsName.value.trim(),phone:settingsPhone.value.trim()}});if(error)throw error;settingsEmail.textContent="Email: "+(data?.user?.email||"Not available");detailStatus.textContent="Account details saved successfully."; }catch(e){detailStatus.textContent="Could not save details: "+(e.message||"Please try again.");}finally{detailSave.disabled=false;detailSave.textContent="Save account details";}});
  accountEditor.append(accountTitle,settingsName,settingsPhone,settingsEmail,detailSave,detailStatus);
  loadSettingsAccount();

  const preferenceBox=document.createElement("section");preferenceBox.style.cssText="margin:12px 0;padding:13px;border:1px solid #dce9df;border-radius:12px;background:#fff;color:#183c2b";
  const preferenceTitle=document.createElement("strong");preferenceTitle.textContent="🔔 App preferences";preferenceTitle.style.cssText="display:block;margin-bottom:9px;font:850 14px system-ui;color:#183c2b";
  const soundLabel=document.createElement("label");soundLabel.style.cssText="display:flex;align-items:center;gap:9px;padding:9px 0;font:13px system-ui;color:#183c2b";
  const soundToggle=document.createElement("input");soundToggle.type="checkbox";soundToggle.checked=localStorage.getItem("fm_settings_order_sound")!=="off";soundToggle.style.cssText="width:18px;height:18px;min-height:18px";
  soundLabel.append(soundToggle,document.createTextNode("Enable order alert sounds"));
  soundToggle.addEventListener("change",()=>{localStorage.setItem("fm_settings_order_sound",soundToggle.checked?"on":"off");detailStatus.textContent="Order sound preference saved on this device.";});
  const languageLabel=document.createElement("label");languageLabel.textContent="Preferred language";languageLabel.style.cssText="display:block;font:700 12px system-ui;color:#34483b;margin:8px 0 4px";
  const languageSelect=document.createElement("select");languageSelect.style.cssText="width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd8ce;border-radius:9px;background:#fff;color:#111;font:14px system-ui";
  [["en","English"],["hi","हिन्दी"],["te","తెలుగు"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;languageSelect.appendChild(option);});
  languageSelect.value=localStorage.getItem("fm_settings_language")||"en";
  languageSelect.addEventListener("change",()=>{localStorage.setItem("fm_settings_language",languageSelect.value);detailStatus.textContent="Language preference saved on this device.";});
  const notificationButton=document.createElement("button");notificationButton.type="button";notificationButton.textContent="Enable notifications";notificationButton.style.cssText="width:100%;padding:11px;margin-top:10px;border:1px solid #cbd8ce;border-radius:9px;background:#edf6ef;color:#183c2b;font-weight:800;text-align:left";
  const notificationStatus=document.createElement("p");notificationStatus.style.cssText="margin:6px 0;font:12px/1.5 system-ui;color:#34483b";
  const syncNotificationStatus=()=>{if(!("Notification" in window)){notificationStatus.textContent="Notifications are not supported by this browser.";return;}notificationStatus.textContent="Notification permission: "+Notification.permission;notificationButton.textContent=Notification.permission==="granted"?"Notifications enabled":"Enable notifications";};syncNotificationStatus();
  notificationButton.addEventListener("click",async()=>{if(!("Notification" in window)){syncNotificationStatus();return;}try{const permission=await Notification.requestPermission();notificationStatus.textContent=permission==="granted"?"Notifications enabled for this app.":permission==="denied"?"Notifications are blocked. Change permission in your browser settings.":"Notification permission was not granted.";syncNotificationStatus();}catch(e){notificationStatus.textContent="Could not request notification permission on this device."; }});
  preferenceBox.append(preferenceTitle,soundLabel,languageLabel,languageSelect,notificationButton,notificationStatus);

  const securityBox=document.createElement("section");securityBox.style.cssText="margin:12px 0;padding:13px;border:1px solid #dce9df;border-radius:12px;background:#fff;color:#183c2b";
  const securityTitle=document.createElement("strong");securityTitle.textContent="🔐 Privacy & security";securityTitle.style.cssText="display:block;margin-bottom:8px;font:850 14px system-ui;color:#183c2b";
  const privacyButton=document.createElement("button");privacyButton.type="button";privacyButton.textContent="Reset password by email";privacyButton.style.cssText="width:100%;padding:11px;border:1px solid #cbd8ce;border-radius:9px;background:#edf6ef;color:#183c2b;font-weight:800;text-align:left";
  privacyButton.addEventListener("click",async()=>{if(!fmAuthClient?.auth){detailStatus.textContent="Account service is unavailable on this screen.";return;}try{const {data,error}=await fmAuthClient.auth.getUser();if(error)throw error;const email=data?.user?.email;if(!email){detailStatus.textContent="Please sign in before requesting a password reset.";return;}const {error:resetError}=await fmAuthClient.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});if(resetError)throw resetError;detailStatus.textContent="Password reset email sent to "+email+". Check your inbox and spam folder.";}catch(e){detailStatus.textContent="Could not send reset email: "+(e.message||"Please try again.");}});
  securityBox.append(securityTitle,privacyButton);

  const aboutBox=document.createElement("section");aboutBox.style.cssText="margin:12px 0;padding:13px;border:1px solid #dce9df;border-radius:12px;background:#fff;color:#183c2b";
  const aboutTitle=document.createElement("strong");aboutTitle.textContent="ℹ️ About FoodMitra";aboutTitle.style.cssText="display:block;margin-bottom:6px;font:850 14px system-ui;color:#183c2b";
  const aboutText=document.createElement("p");aboutText.textContent="FoodMitra · Har Bite Mein Ghar Ka Pyaar";aboutText.style.cssText="margin:0;font:12px/1.5 system-ui;color:#34483b";
  aboutBox.append(aboutTitle,aboutText);

  settingsContent.append(settingsIntro,settingsVersion,updateButton,updateStatus,authSettings,accountEditor,preferenceBox,securityBox,aboutBox);
  if(apps[1].match.includes(path)){const restaurantSettings=document.getElementById("settingsPage");if(restaurantSettings){restaurantSettings.classList.remove("page","active");restaurantSettings.id="settingsPage";restaurantSettings.style.display="block";settingsContent.appendChild(restaurantSettings);}}
  if(apps[2].match.includes(path)){const riderPreferences=document.getElementById("riderPreferences");if(riderPreferences){languageLabel.remove();languageSelect.remove();settingsContent.appendChild(riderPreferences);}}
  fmAuthClient?.auth.getSession().then(({data})=>{const signedIn=!!data?.session?.user;settingsSignIn.style.display=signedIn?"none":"block";settingsSignOut.style.display=signedIn?"block":"none";}).catch(()=>{});
  settingsTitle.hidden=false;
  settingsBox.append(settingsTitle,settingsContent);
  const drawerPanel=shade.querySelector("#fm-side-app-nav-panel");if(drawerPanel){settingsContent.appendChild(toneBox);drawerPanel.insertBefore(settingsBox,quickLinks);settingsBox.hidden=true;settingsContent.hidden=true;}
  // Do not call the legacy account-loader here: account editing is intentionally inside Settings and the old helper is not defined.

  let fmAudio=null,fmToneTimer=null;
  const melodies=[
    [392,523,659,784,880,784,659,587,523],
    [330,494,659,880,784,659,784,988,880],
    [523,659,784,988,880,784,659,587,523],
    [392,523,659,784,1047,988,784,659,523],
    [440,554,659,740,880,740,659,554,440],
    [294,392,494,587,784,587,494,392,294],
    [349,440,523,698,784,698,523,440,349],
    [220,330,440,659,880,659,440,330,220],
    [392,494,587,784,988,784,587,494,392],
    [523,784,1047,784,659,988,1175,988,784]
  ];
  function playPhrase(index){
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      fmAudio=fmAudio||new C();if(fmAudio.state==="suspended")fmAudio.resume();
      const notes=melodies[((index%melodies.length)+melodies.length)%melodies.length],now=fmAudio.currentTime;
      const master=fmAudio.createGain();master.gain.value=Number(localStorage.getItem("fm_alert_volume")||0.9);master.connect(fmAudio.destination);
      notes.forEach((hz,i)=>{
        const start=now+i*.19,osc=fmAudio.createOscillator(),gain=fmAudio.createGain(),filter=fmAudio.createBiquadFilter();
        osc.type=index%3===0?"sawtooth":index%2===0?"triangle":"square";osc.frequency.setValueAtTime(hz,start);
        filter.type="lowpass";filter.frequency.setValueAtTime(3600,start);
        gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.16,start+.025);
        gain.gain.exponentialRampToValueAtTime(.0001,start+.34);
        osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+.36);
        if(i%3===0){const bass=fmAudio.createOscillator(),bg=fmAudio.createGain();bass.type="triangle";bass.frequency.value=hz/2;bg.gain.setValueAtTime(.0001,start);bg.gain.exponentialRampToValueAtTime(.075,start+.025);bg.gain.exponentialRampToValueAtTime(.0001,start+.32);bass.connect(bg);bg.connect(master);bass.start(start);bass.stop(start+.34);}
      });
      setTimeout(()=>{try{master.disconnect()}catch(e){}},2400);
    }catch(e){console.warn("FoodMitra alert tone unavailable",e)}
  }
  window.fmPlayTonePreview=index=>playPhrase(Number.isFinite(index)?index:0);
  window.fmStartAlertTone=()=>{window.fmStopAlertTone?.();const index=Number(localStorage.getItem("fm_alert_tone")||0);playPhrase(index);fmToneTimer=setInterval(()=>playPhrase(index),2100)};
  window.fmStopAlertTone=()=>{if(fmToneTimer)clearInterval(fmToneTimer);fmToneTimer=null};

  // Original app background music (not notification chimes or copyrighted film songs).
  const musicNames=["Bollywood Romance","Bhojpuri Celebration","Royal Cinematic","Peaceful Flute","Festive Energy"];
  const musicSelect=document.createElement("select");musicSelect.id="fm-bg-music-select";musicSelect.setAttribute("aria-label","Choose background music");
  musicSelect.style.cssText="width:100%;padding:11px;border:1px solid #d8e2dc;border-radius:11px;background:#fff;color:#183c2b;font-weight:700;margin:6px 0";
  musicNames.forEach((name,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=(i+1)+". "+name;musicSelect.appendChild(o)});
  musicSelect.value=localStorage.getItem("fm_bg_music")||"0";
  const musicBox=document.createElement("div");musicBox.style.cssText="padding:12px;margin:12px 0;border:1px solid #e5eee8;border-radius:14px;background:#f7fbf7";
  const musicTitle=document.createElement("strong");musicTitle.textContent="🎼 App background music";
  const musicHelp=document.createElement("p");musicHelp.textContent="Original Bollywood- and Bhojpuri-inspired instrumental ambience. Starts automatically when allowed; if autoplay is blocked, your first tap or keypress starts it. Stops when you leave or close the app.";
  musicHelp.style.cssText="font:12px/1.45 system-ui;color:#63746a;margin:5px 0";
  const musicButtons=document.createElement("div");musicButtons.style.cssText="display:flex;gap:8px";
  const musicPlay=document.createElement("button");musicPlay.type="button";musicPlay.textContent="▶ Play music";musicPlay.style.cssText="flex:1;padding:10px;border:0;border-radius:10px;background:#dcefe2;color:#183c2b;font-weight:800";
  const musicStop=document.createElement("button");musicStop.type="button";musicStop.textContent="■ Stop";musicStop.style.cssText="flex:1;padding:10px;border:0;border-radius:10px;background:#f3e5df;color:#713b2b;font-weight:800";
  const volumeLabel=document.createElement("label");volumeLabel.textContent="Volume";volumeLabel.style.cssText="display:block;font:700 12px system-ui;color:#52665a;margin:8px 0 3px";
  const volume=document.createElement("input");volume.type="range";volume.min="0";volume.max="0.18";volume.step="0.01";volume.value=localStorage.getItem("fm_bg_volume")||"0.07";volume.style.cssText="width:100%;min-height:24px";
  const musicStatus=document.createElement("p");musicStatus.textContent="Music is off";musicStatus.setAttribute("aria-live","polite");musicStatus.style.cssText="font:12px system-ui;color:#52665a;margin:5px 0 0";
  musicButtons.append(musicPlay,musicStop);musicBox.append(musicTitle,musicHelp,musicSelect,musicButtons,volumeLabel,volume,musicStatus);
  const musicDrawer=shade.querySelector("#fm-side-app-nav-panel");if(musicDrawer)musicDrawer.appendChild(musicBox);
  const zedgeLink=document.createElement("a");
  zedgeLink.href="https://www.zedge.net/ringtones/8f648163-c59d-4e64-9ba4-ccb0ade4fad8";
  zedgeLink.target="_blank";zedgeLink.rel="noopener noreferrer";
  zedgeLink.className="fm-side-app-link";
  zedgeLink.style.cssText="display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin-top:10px;text-decoration:none";
  zedgeLink.textContent="🎧 Play Bhojpuri ringtone on Zedge ↗";
  const zedgeNote=document.createElement("p");
  zedgeNote.className="fm-side-note";
  zedgeNote.textContent="Opens the Bhojpuri ringtone by ItisWhiteDevil on Zedge. It is not streamed inside FoodMitra; in-app playback requires the creator's permission or a suitable licence.";
  if(musicDrawer)musicDrawer.append(zedgeLink,zedgeNote);
  let bgCtx=null,bgTimer=null,bgMaster=null,bgStep=0;
  const musicPatterns=[
    {scale:[261.63,329.63,392,493.88,523.25,493.88,392,329.63],bass:[130.81,146.83,164.81,146.83],wave:"sine",pace:650},
    {scale:[293.66,349.23,440,523.25,587.33,523.25,440,349.23],bass:[146.83,164.81,174.61,164.81],wave:"triangle",pace:520},
    {scale:[220,277.18,329.63,440,493.88,440,329.63,277.18],bass:[110,130.81,146.83,130.81],wave:"sine",pace:720},
    {scale:[349.23,392,440,523.25,587.33,523.25,440,392],bass:[174.61,196,220,196],wave:"sine",pace:820},
    {scale:[261.63,329.63,392,440,523.25,587.33,523.25,440],bass:[130.81,164.81,196,164.81],wave:"triangle",pace:480}
  ];
  function bgNote(freq,start,duration,level,wave){
    const osc=bgCtx.createOscillator(),gain=bgCtx.createGain(),filter=bgCtx.createBiquadFilter();
    osc.type=wave;osc.frequency.setValueAtTime(freq,start);
    filter.type="lowpass";filter.frequency.setValueAtTime(1500,start);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,level),start+.12);
    gain.gain.setTargetAtTime(.0001,start+duration*.62,.22);
    osc.connect(filter);filter.connect(gain);gain.connect(bgMaster);osc.start(start);osc.stop(start+duration);
  }
  function bgTick(){
    if(!bgCtx||!bgMaster)return;
    const idx=Number(musicSelect.value)||0,p=musicPatterns[idx],now=bgCtx.currentTime;
    const note=p.scale[bgStep%p.scale.length],bass=p.bass[Math.floor(bgStep/2)%p.bass.length];
    bgNote(note,now,1.15,.023,p.wave);
    if(bgStep%2===0){bgNote(note*2,now+.04,.7,.008,"sine");bgNote(bass,now,.95,.018,"sine");}
    if(bgStep%8===0)bgNote(p.scale[(bgStep+3)%p.scale.length]*.5,now,.9,.007,"sine");
    bgStep++;
  }
  async function startBackgroundMusic(){
    try{
      const C=window.AudioContext||window.webkitAudioContext;if(!C){musicStatus.textContent="Background audio is not supported by this browser.";return}
      stopBackgroundMusic();
      bgCtx=bgCtx||new C();if(bgCtx.state==="suspended")await bgCtx.resume();
      bgMaster=bgCtx.createGain();bgMaster.gain.value=Number(volume.value);bgMaster.connect(bgCtx.destination);
      bgStep=0;bgTick();bgTimer=setInterval(bgTick,musicPatterns[Number(musicSelect.value)||0].pace);
      musicPlay.textContent="♫ Playing";musicStatus.textContent="Playing "+musicNames[Number(musicSelect.value)||0];
      localStorage.setItem("fm_bg_music",musicSelect.value);
    }catch(e){musicStatus.textContent="Could not start music. Tap Play again.";console.warn("FoodMitra background music",e)}
  }
  function stopBackgroundMusic(){
    if(bgTimer){clearInterval(bgTimer);bgTimer=null}
    if(bgMaster){try{bgMaster.gain.setTargetAtTime(.0001,bgCtx.currentTime,.08)}catch(e){}try{bgMaster.disconnect()}catch(e){}}
    bgMaster=null;musicPlay.textContent="▶ Play music";musicStatus.textContent="Music is off";
  }
  musicPlay.addEventListener("click",startBackgroundMusic);
  musicStop.addEventListener("click",stopBackgroundMusic);
  // Start on app open where autoplay is permitted. If blocked, retry once
  // from the first real user interaction (required by Chrome/Safari policies).
  let fmAutoMusicStarted=false, fmAutoMusicAttempting=false;
  async function tryAutoStartMusic(){
    if(fmAutoMusicStarted||fmAutoMusicAttempting)return;
    fmAutoMusicAttempting=true;
    try{
      await startBackgroundMusic();
      if(bgCtx&&bgCtx.state==="running"&&bgMaster){
        fmAutoMusicStarted=true;
        musicStatus.textContent="Background music is playing while this app is open.";
        document.removeEventListener("pointerdown",tryAutoStartMusic,true);
        document.removeEventListener("keydown",tryAutoStartMusic,true);
        document.removeEventListener("touchstart",tryAutoStartMusic,true);
      }
    }catch(e){console.warn("FoodMitra auto music start",e)}
    finally{fmAutoMusicAttempting=false}
  }
  document.addEventListener("pointerdown",tryAutoStartMusic,true);
  document.addEventListener("keydown",tryAutoStartMusic,true);
  document.addEventListener("touchstart",tryAutoStartMusic,true);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tryAutoStartMusic,{once:true});
  else setTimeout(tryAutoStartMusic,0);
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden&&fmAutoMusicStarted&&bgCtx?.state==="suspended")bgCtx.resume().catch(()=>{});
  });
  musicSelect.addEventListener("change",()=>{localStorage.setItem("fm_bg_music",musicSelect.value);if(bgTimer)startBackgroundMusic()});
  volume.addEventListener("input",()=>{localStorage.setItem("fm_bg_volume",volume.value);if(bgMaster)bgMaster.gain.setTargetAtTime(Number(volume.value),bgCtx.currentTime,.08)});
  window.addEventListener("pagehide",stopBackgroundMusic);

  const existingTrigger=document.querySelector("header .menuBtn, header #fm-side-app-nav-trigger");
  if(!existingTrigger){
    const trigger=document.createElement("button");trigger.id="fm-side-app-nav-trigger";trigger.type="button";trigger.textContent="☰ Menu";trigger.setAttribute("aria-expanded","false");trigger.setAttribute("aria-controls",shade.id);
    const header=document.querySelector("header");
    if(header)(header.querySelector(".nav")||header).appendChild(trigger);else document.body.insertBefore(trigger,document.body.firstChild);
  }else if(existingTrigger.classList.contains("menuBtn")){
    // Keep the delivery app's own menu trigger; append the universal app switcher there.
    const drawer= document.querySelector("#drawerShade .drawer");
    if(drawer){
      const label=document.createElement("div");label.className="fm-side-label";label.textContent="SWITCH FOODMITRA APP";
      drawer.appendChild(label);
      for(const app of apps){const a=document.createElement("a");a.href=app.url;a.textContent=app.icon+" "+app.label;drawer.appendChild(a)}
      const install=document.createElement("button");install.type="button";install.id="fm-install-app-delivery";install.textContent="📲 Install FoodMitra app";install.style.cssText="display:block;width:100%;padding:13px;margin-top:12px;border-radius:12px;border:1px solid #d8e2ef;background:#f2f7ff;color:#173f7d;font-weight:800;text-align:left";
      drawer.appendChild(install);
      drawer.append(toneBox,musicBox);drawer.appendChild(zedgeLink.cloneNode(true));drawer.appendChild(zedgeNote.cloneNode(true));
      install.addEventListener("click",()=>installFoodMitraApp());
    }
  }
  let deferredInstallPrompt=null;
  const installHelp=shade.querySelector("#fm-install-help");
  const installButton=shade.querySelector("#fm-install-app");
  window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();deferredInstallPrompt=event;});
  window.addEventListener("appinstalled",()=>{deferredInstallPrompt=null;if(installHelp)installHelp.textContent="FoodMitra has been installed on this device.";});
  function installFoodMitraApp(){
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(choice=>{
        if(installHelp)installHelp.textContent=choice.outcome==="accepted"?"Installation started.":"You can install FoodMitra later from this menu.";
        deferredInstallPrompt=null;
      }).catch(()=>{if(installHelp)installHelp.textContent="To install, open your browser menu and choose Add to Home screen or Install app.";});
      return;
    }
    const standalone=window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
    if(standalone){if(installHelp)installHelp.textContent="FoodMitra is already installed on this device.";return;}
    const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
    if(installHelp)installHelp.textContent=ios?"On Safari, tap Share, then choose Add to Home Screen.":"Open your browser menu (⋮) and choose Install app or Add to Home screen. If it is not shown, this app may not yet meet your browser's install requirements.";
  }
  if(installButton)installButton.addEventListener("click",installFoodMitraApp);
  function openMenu(trigger){shade.classList.add("fm-open");if(trigger)trigger.setAttribute("aria-expanded","true");document.body.style.overflow="hidden";shade.querySelector("#fm-side-app-nav-close").focus()}
  function closeMenu(){shade.classList.remove("fm-open");document.body.style.overflow="";const t=document.getElementById("fm-side-app-nav-trigger");if(t){t.setAttribute("aria-expanded","false");t.focus()}}
  shade.addEventListener("click",e=>{if(e.target===shade)closeMenu()});
  shade.querySelector("#fm-side-app-nav-close").addEventListener("click",closeMenu);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&shade.classList.contains("fm-open"))closeMenu()});
  const trigger=document.getElementById("fm-side-app-nav-trigger");
  if(trigger)trigger.addEventListener("click",()=>openMenu(trigger));
  document.querySelectorAll("#fm-bottom-app-nav").forEach(n=>n.remove());

  // User-requested universal black typography with light, readable surfaces.
  style.textContent += `
    :root{color-scheme:light!important}
    html,body{background:#f5f8f5!important;color:#000!important}
    body{background:linear-gradient(145deg,#f5f8f5,#edf5ef)!important;color:#000!important}
    body *{color:#000!important}
    body *::before,body *::after{color:#000!important}
    header,.top{background:#c9e8ce!important;color:#000!important;border-bottom:1px solid #a9d2b1!important;box-shadow:0 5px 18px #0000000c!important}
    header :is(a,b,strong,small,span),.top :is(a,b,strong,small,span){color:#000!important}
    main,.wrap{color:#000!important}
    main :is(section,article,.card,.panel,.login,.order,.metric,.job,.application,.restaurant,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.table-wrap,.form-card,.intro,.rateitem,.empty,.dialog,.reg-dialog){background:#fff!important;color:#000!important;border:1px solid #dce7de!important;box-shadow:0 8px 22px #183c2b0b!important}
    main :is(h1,h2,h3,h4,h5,h6,p,li,label,span,strong,b,td,th,small,legend,dt,dd,a){color:#000!important}
    main :is(.hint,.muted,.sub,.subtext,.details,.order-details,.section-head p){color:#000!important;opacity:.82}
    main a{color:#000!important;text-decoration-color:#15966a}
    main :is(input,select,textarea){background:#fff!important;color:#000!important;border:1px solid #b9cdbd!important}
    main :is(input,select,textarea)::placeholder{color:#000!important;opacity:.65}
    button,.btn,[type=submit],main button,main .btn,main [type=submit]{background:#d2efd7!important;color:#000!important;border:1px solid #91c69b!important;box-shadow:0 3px 10px #163b2410!important}
    button *, .btn *,[type=submit] *{color:#000!important}
    #fm-promo-strip .fm-promo-card{background:#c9e8ce!important;color:#000!important;border:1px solid #a9d2b1!important}
    #fm-promo-strip .fm-promo-card :is(strong,p,.fm-promo-tag){color:#000!important}
    #fm-side-app-nav-panel,#fm-side-app-nav-panel *,#drawerShade .drawer,#drawerShade .drawer *{color:#000!important}
    #fm-side-app-nav-panel{background:#fff!important}
    #fm-side-app-nav-panel button,#fm-side-app-nav-panel a,#drawerShade .drawer button,#drawerShade .drawer a{background:#dff1e3!important;color:#000!important}
    table,thead,tbody,tr,th,td{color:#000!important}
  `;


  // Ensure text inside every app section and its nested controls is black.
  style.textContent += `
    body :is(section,article,aside,main,form,fieldset,dialog,[role=dialog],.card,.panel,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.order-card,.delivery-card,.job-card,.admin-card,.form-card,.table-wrap,#fm-app-settings,#fm-settings-content,#settingsPage,#riderPreferences),
    body :is(section,article,aside,main,form,fieldset,dialog,[role=dialog],.card,.panel,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.order-card,.delivery-card,.job-card,.admin-card,.form-card,.table-wrap,#fm-app-settings,#fm-settings-content,#settingsPage,#riderPreferences) *{color:#000!important}
    body :is(section,article,aside,main,form,fieldset,dialog,[role=dialog],.card,.panel,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.order-card,.delivery-card,.job-card,.admin-card,.form-card,.table-wrap,#fm-app-settings,#fm-settings-content,#settingsPage,#riderPreferences) :is(input,select,textarea){background:#fff!important;color:#000!important}
    body :is(section,article,aside,main,form,fieldset,dialog,[role=dialog],.card,.panel,.menu-card,.food-card,.restaurant-card,.profile-card,.dashboard-card,.order-card,.delivery-card,.job-card,.admin-card,.form-card,.table-wrap,#fm-app-settings,#fm-settings-content,#settingsPage,#riderPreferences) :is(input,textarea)::placeholder{color:#000!important;opacity:.65!important}
  `;

})();