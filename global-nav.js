(()=>{
  if(document.getElementById("fm-bottom-app-nav")) return;
  const base="/FoodMitra/";
  const apps=[
    {icon:"🛍️",label:"Customer",url:base+"customer/",match:["/FoodMitra","/FoodMitra/","/FoodMitra/customer","/FoodMitra/customer/index.html"]},
    {icon:"🍳",label:"Restaurant",url:base+"restaurant/",match:["/FoodMitra/restaurant","/FoodMitra/restaurant/index.html"]},
    {icon:"🛵",label:"Delivery",url:base+"delivery/",match:["/FoodMitra/delivery","/FoodMitra/delivery/index.html"]},
    {icon:"🛡️",label:"Admin",url:base+"admin/partners/",match:["/FoodMitra/admin/partners","/FoodMitra/admin/partners/index.html"]},
    {icon:"🤝",label:"Join Restaurant",url:base+"partner/",match:["/FoodMitra/partner","/FoodMitra/partner/index.html","/FoodMitra/register.html"]}
  ];
  const path=window.location.pathname.replace(/\\/+$/,"")||"/";
  const active=apps.find(app=>app.match.includes(path));
  const style=document.createElement("style");
  style.id="fm-bottom-app-nav-style";
  style.textContent=`
    body{padding-bottom:calc(86px + env(safe-area-inset-bottom))!important}
    #fm-bottom-app-nav{position:fixed;left:0;right:0;bottom:0;z-index:10000;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:rgba(255,253,247,.97);border-top:1px solid #e8dfd1;box-shadow:0 -7px 24px rgba(15,45,31,.13);backdrop-filter:blur(14px);font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif}
    #fm-bottom-app-nav a{min-width:0;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:5px 2px;border-radius:12px;color:#52645a;text-decoration:none;font-size:11px;font-weight:750;line-height:1.15;text-align:center;overflow-wrap:anywhere}
    #fm-bottom-app-nav a .fm-app-icon{font-size:20px;line-height:1.1}
    #fm-bottom-app-nav a[aria-current=page]{background:#e7f3e9;color:#145b38;box-shadow:inset 0 0 0 1px #c6dfcb}
    #fm-bottom-app-nav a:focus-visible{outline:3px solid #f28b35;outline-offset:2px}
    @media(max-width:380px){#fm-bottom-app-nav{gap:1px;padding-left:4px;padding-right:4px}#fm-bottom-app-nav a{font-size:9px}#fm-bottom-app-nav a .fm-app-icon{font-size:18px}}
    @media(min-width:900px){#fm-bottom-app-nav{padding-left:max(18px,calc((100vw - 1100px)/2));padding-right:max(18px,calc((100vw - 1100px)/2))}#fm-bottom-app-nav a{font-size:12px;min-height:58px}}
  `;
  document.head.appendChild(style);
  const nav=document.createElement("nav");nav.id="fm-bottom-app-nav";nav.setAttribute("aria-label","FoodMitra apps");
  for(const app of apps){
    const a=document.createElement("a");a.href=app.url;
    if(active===app)a.setAttribute("aria-current","page");
    const icon=document.createElement("span");icon.className="fm-app-icon";icon.setAttribute("aria-hidden","true");icon.textContent=app.icon;
    const label=document.createElement("span");label.textContent=app.label;
    a.append(icon,label);nav.appendChild(a);
  }
  document.body.appendChild(nav);
})();
