(()=>{if(document.getElementById("fm-global-nav"))return;
const base="/FoodMitra/";
const links=[
["🛍️","Customer Ordering",base+"customer/"],
["🍳","Restaurant Dashboard",base+"restaurant/"],
["🛵","Delivery Boy App",base+"delivery/"],
["🛡️","Admin · Partner Applications",base+"admin/partners/"],
["🤝","Join as a Restaurant",base+"partner/"]
];
const style=document.createElement("style");style.textContent=`
#fm-nav-launch{position:fixed;right:16px;bottom:18px;z-index:9998;border:0;border-radius:999px;padding:13px 18px;background:#f28b35;color:#17271e;font:800 14px system-ui;box-shadow:0 8px 26px #07190f55;cursor:pointer}
#fm-nav-shade{position:fixed;inset:0;z-index:9999;background:#07190f9c;display:none;align-items:center;justify-content:center;padding:16px}
#fm-nav-shade.fm-open{display:flex}
#fm-nav-dialog{width:min(430px,100%);max-height:88vh;overflow:auto;background:#fffaf2;color:#18231e;border-radius:22px;padding:20px;box-shadow:0 24px 70px #0005;font-family:system-ui}
#fm-nav-dialog header{position:static;background:none;color:#173c2d;box-shadow:none;display:flex;align-items:center;justify-content:space-between;padding:0 0 14px;border-bottom:1px solid #eadfce}
#fm-nav-dialog h2{font-size:21px;margin:0}
#fm-nav-close{border:0;border-radius:9px;padding:8px 12px;background:#f0e6d8;font-size:18px;cursor:pointer}
#fm-nav-links{display:grid;gap:9px;padding-top:15px}
#fm-nav-links a{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid #eadfce;border-radius:13px;background:white;color:#173c2d;text-decoration:none;font-weight:750}
#fm-nav-links a:active,#fm-nav-links a:hover{background:#edf6ef;border-color:#a9cdb4}
#fm-nav-links a span{font-size:21px}
#fm-nav-note{font-size:11px;line-height:1.5;color:#68756e;margin:14px 2px 0}
@media(min-width:900px){#fm-nav-launch{bottom:24px;right:24px}}
`;document.head.appendChild(style);
const button=document.createElement("button");button.id="fm-nav-launch";button.type="button";button.textContent="↔ Switch FoodMitra App";button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-controls","fm-nav-dialog");
const shade=document.createElement("div");shade.id="fm-nav-shade";shade.innerHTML='<section id="fm-nav-dialog" role="dialog" aria-modal="true" aria-labelledby="fm-nav-title"><header><h2 id="fm-nav-title">FoodMitra · Quick Navigation</h2><button id="fm-nav-close" type="button" aria-label="Close">✕</button></header><nav id="fm-nav-links"></nav><p id="fm-nav-note">Choose a section to move between FoodMitra apps. Admin access remains protected by its own sign-in.</p></section>';
const navEl=shade.querySelector("#fm-nav-links");
const currentPath=window.location.pathname.replace(/\\/+$/,"")||"/";
const appPaths=[base+"customer",base+"restaurant",base+"delivery",base+"admin/partners",base+"partner"];
const currentApp=appPaths.find(p=>currentPath===p||currentPath===p+"/index.html");
links.filter(([, ,url])=>!currentApp||url.replace(/\\/+$/,"")!==currentApp).forEach(([icon,label,url])=>{const a=document.createElement("a");a.href=url;a.innerHTML='<span aria-hidden="true">'+icon+'</span><span>'+label+'</span>';navEl.appendChild(a)});
function close(){shade.classList.remove("fm-open");button.focus()}
button.addEventListener("click",()=>{shade.classList.add("fm-open");shade.querySelector("#fm-nav-close").focus()});
shade.querySelector("#fm-nav-close").addEventListener("click",close);
shade.addEventListener("click",e=>{if(e.target===shade)close()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&shade.classList.contains("fm-open"))close()});
document.body.append(button,shade);
// Customer-facing pre-launch notice: show on the storefront and customer ordering app only.
const path=window.location.pathname.replace(/\\/+$/,"")||"/";
if(path==="/"||path==="/FoodMitra"||path==="/FoodMitra/customer"||path==="/FoodMitra/customer/index.html"){
 const notice=document.createElement("aside");notice.id="fm-launch-notice";notice.setAttribute("role","status");
 notice.innerHTML='<strong>⚠️ Pre-launch notice</strong><p>Menu items and prices are sample estimates and will be confirmed before launch. Customer accounts and cash-on-delivery order saving are being finalized. Home delivery and online payments are not available yet.</p>';
 const noticeStyle=document.createElement("style");noticeStyle.textContent='#fm-launch-notice{box-sizing:border-box;width:min(1160px,calc(100% - 32px));margin:14px auto;padding:14px 17px;border:1px solid #edc98e;border-left:5px solid #df842f;border-radius:14px;background:linear-gradient(120deg,#fff0d8,#fff9ed);color:#68421f;font:13px/1.55 system-ui;box-shadow:0 7px 20px #8a5a1710}#fm-launch-notice strong{display:block;color:#75421b;font-size:14px;margin-bottom:3px}#fm-launch-notice p{margin:0}@media(max-width:600px){#fm-launch-notice{width:calc(100% - 24px);margin:10px auto;padding:12px 13px;font-size:12px}}';
 document.head.appendChild(noticeStyle);
 const header=document.querySelector('body>header');
 if(header)header.insertAdjacentElement('afterend',notice);else document.body.insertBefore(notice,document.body.firstChild);
}
})();