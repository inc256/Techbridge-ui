export const certificateTemplates = [
  {
    id: "dark-gold-achievement",
    name: "Midnight Gold",
    description: "Dark navy panels with a gold award seal.",
  },
  {
    id: "classic-completion",
    name: "Navy & Gold",
    description: "Formal completion certificate with a gold border.",
  },
  {
    id: "blue-achievement",
    name: "Blue Achievement",
    description: "Modern blue geometric design with an award badge.",
  },
  {
    id: "navy-excellence",
    name: "Navy Excellence",
    description: "Navy and gold design with a centered seal.",
  },
  {
    id: "green-achievement",
    name: "Green Achievement",
    description: "Green and gold folded-corner design.",
  },
] as const;

export type CertificateTemplateId = (typeof certificateTemplates)[number]["id"];

export function normalizeCertificateTemplate(value: unknown): CertificateTemplateId {
  return certificateTemplates.some((template) => template.id === value)
    ? (value as CertificateTemplateId)
    : certificateTemplates[1].id;
}

function escapeHtml(value: string) {
  const escapedCharacters: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => escapedCharacters[character] ?? character);
}

export type CertificateArtworkData = {
  template: CertificateTemplateId;
  studentName: string;
  courseName: string;
  date: string;
  year: string;
  verificationQrUrl?: string;
};

export type IssuedCertificateArtworkData = CertificateArtworkData & {
  verificationQrUrl: string;
};

export function renderCertificateMarkup(data: CertificateArtworkData) {
  const name = escapeHtml(data.studentName);
  const course = escapeHtml(data.courseName);
  const date = escapeHtml(data.date);
  const year = escapeHtml(data.year);

  let markup: string;
  switch (data.template) {
    case "dark-gold-achievement":
      markup = `<div class="tb-cert tb-cert-midnight">
        <div class="midnight-panels"><i></i><i></i></div><div class="midnight-swirl"></div>
        <div class="midnight-seal"><span>${year}</span><b>AWARD</b></div>
        <main class="midnight-content"><h1>CERTIFICATE</h1><h2>OF ACHIEVEMENT</h2>
        <p class="eyebrow">PROUDLY PRESENTED TO</p><p class="script-name">${name}</p><div class="rule"></div>
        <p class="description"><strong>This certificate is proudly presented to ${name}</strong>
        for successfully completing <strong>${course}</strong> at TechBridge Skills Hub. The recipient has demonstrated exceptional dedication, technical proficiency, and a strong commitment to mastering modern skills.</p>
        <footer><span>${date}<i></i><b>DATE</b></span><span><i></i><b>SIGNATURE</b></span></footer></main>
      </div>`;
      break;
    case "classic-completion":
      markup = `<div class="tb-cert tb-cert-classic">
        <div class="classic-border"></div><i class="classic-tl"></i><i class="classic-br"></i>
        <div class="classic-header"><div class="classic-badge"><b>${year}</b><span>AWARD</span></div>
        <div><h1>CERTIFICATE</h1><h2>OF COMPLETION</h2></div>
        <div class="classic-logo"><b>◇</b><span>TECHBRIDGE<br>SKILLS HUB</span></div></div>
        <p class="eyebrow">PROUDLY PRESENTED TO</p><p class="classic-name">${name}</p>
        <p class="description">This certificate is proudly presented to <strong>${name}</strong> for successfully completing <strong>${course}</strong> at <strong>TechBridge Skills Hub</strong>. The recipient has demonstrated exceptional dedication, technical proficiency, and a strong commitment to mastering modern skills.</p>
        <footer><span>${date}<i></i><b>DATE</b></span><span><i></i><b>DIRECTOR</b></span></footer>
      </div>`;
      break;
    case "blue-achievement":
      markup = `<div class="tb-cert tb-cert-blue">
        <i class="blue-shape blue-top"></i><i class="blue-shape blue-bottom"></i>
        <header class="blue-header"><b class="brand-mark">▰▰ <span>TechBridge Skills Hub</span></b></header>
        <main class="blue-main"><h1>CERTIFICATE</h1><h2>OF ACHIEVEMENT</h2><p class="eyebrow">THIS CERTIFICATE IS PRESENTED TO</p>
        <p class="blue-name">${name}</p><p class="description">This certificate is proudly presented to <strong>${name}</strong> for successfully completing <strong>${course}</strong> at <strong>TechBridge Skills Hub</strong>. The recipient has demonstrated exceptional dedication, technical proficiency, and a strong commitment to mastering modern skills.</p></main>
        <div class="blue-badge"><span>★ ★ ★</span><b>BEST</b><small>AWARD</small><span>★ ★ ★</span></div>
        <footer><span>${date}<i></i><b>DATE</b></span><span><i></i><b>SIGNATURE</b></span></footer>
      </div>`;
      break;
    case "navy-excellence":
      markup = `<div class="tb-cert tb-cert-excellence">
        <div class="excellence-border"></div><div class="excellence-curves"><i></i><i></i><i></i></div>
        <div class="excellence-seal"><span>🌿</span><b>TECHBRIDGE</b></div>
        <main><h1>CERTIFICATE</h1><h2><i></i> OF EXCELLENCE <i></i></h2>
        <p class="eyebrow">THIS CERTIFICATE IS PROUDLY PRESENTED TO</p><p class="excellence-name">${name}</p>
        <p class="description"><strong>This certificate is proudly presented to ${name}</strong> for successfully completing <strong>${course}</strong> at TechBridge Skills Hub. The recipient has demonstrated exceptional dedication, technical proficiency, and a strong commitment to mastering modern skills.</p>
        <footer><span>${date}<i></i><b>DATE</b></span><span><i></i><b>SIGNATURE</b></span></footer></main>
      </div>`;
      break;
    case "green-achievement":
      markup = `<div class="tb-cert tb-cert-green">
        <div class="green-wash"></div><div class="green-corner green-top"></div><div class="green-corner green-bottom"></div>
        <div class="green-seal"><b>BEST</b><span>AWARD</span></div>
        <main><h1>CERTIFICATE</h1><h2>OF ACHIEVEMENT</h2><p class="eyebrow">PROUDLY PRESENTED TO</p>
        <p class="green-name">${name}</p><p class="description"><strong>This certificate is proudly presented to ${name}</strong> for successfully completing <strong>${course}</strong> at TechBridge Skills Hub. The recipient has demonstrated exceptional dedication, technical proficiency, and a strong commitment to mastering modern skills.</p>
        <footer><span>${date}<i></i><b>DATE</b></span><span><i></i><b>SIGNATURE</b></span></footer></main>
      </div>`;
      break;
    default:
      throw new Error("Unsupported certificate template.");
  }

  const openingTagEnd = markup.indexOf(">");
  if (openingTagEnd === -1) {
    throw new Error("Certificate markup is missing its root element.");
  }
  if (!data.verificationQrUrl) return markup;
  const qrUrl = escapeHtml(data.verificationQrUrl);
  const qrMarkup = `<div class="tb-cert-verification"><img src="${qrUrl}" alt="Scan to verify this certificate"><span>SCAN TO VERIFY</span></div>`;
  return `${markup.slice(0, openingTagEnd + 1)}${qrMarkup}${markup.slice(openingTagEnd + 1)}`;
}

export const certificateStyles = `
@import url('https://fonts.googleapis.com/css2?family=Great+Vibes&family=Montserrat:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap');
.tb-cert{position:relative;width:100%;aspect-ratio:297/210;overflow:hidden;background:#fff;color:#222;font-family:Montserrat,Arial,sans-serif;container-type:inline-size}
.tb-cert *{box-sizing:border-box}.tb-cert h1,.tb-cert h2,.tb-cert p{margin:0}.tb-cert h1{font-size:5.2cqw;line-height:1}.tb-cert h2{font-size:2cqw;letter-spacing:.35em}.tb-cert .eyebrow{font-size:1.15cqw;font-weight:600;letter-spacing:.25em}.tb-cert .description{font-size:1.12cqw;line-height:1.8;text-align:center}.tb-cert .description strong{font-weight:700}.tb-cert footer{display:flex;justify-content:space-between;gap:8%;width:70%;margin-top:auto}.tb-cert footer span{display:flex;flex:1;flex-direction:column;align-items:center;font-size:1.1cqw}.tb-cert footer i{width:100%;border-top:1px solid currentColor;margin:0 0 .7cqw}.tb-cert footer b{font-size:.9cqw;letter-spacing:.2em}
.tb-cert-midnight{display:flex;justify-content:flex-end;padding:6% 8%;background:#162133;color:#e0e0e0}.midnight-panels{position:absolute;inset:0 auto 0 0;width:43%;overflow:hidden}.midnight-panels i{position:absolute;left:-42%;top:-20%;width:125%;height:140%;border-radius:50%;background:#1c2a40}.midnight-panels i+ i{left:-20%;background:#223249}.midnight-swirl{position:absolute;bottom:-17%;left:-6%;width:49%;height:40%;border-radius:100% 0 0 0;background:#1c2a40;transform:rotate(-12deg)}.midnight-seal{position:absolute;z-index:2;top:13%;left:10%;width:14%;aspect-ratio:1;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(circle,#162133 48%,#d4af37 50%,#f3e5ab 72%,#d4af37);color:#f3e5ab}.midnight-seal span{font-size:2cqw;font-weight:700}.midnight-seal b{font-size:1cqw;letter-spacing:.2em}.midnight-content{position:relative;z-index:2;width:59%;display:flex;flex-direction:column;align-items:flex-start;padding-top:3%}.midnight-content h1{color:#d4af37;font-size:5.2cqw;letter-spacing:.05em}.midnight-content h2{margin:1% 0 8%;color:#e0e0e0;font-size:1.9cqw;letter-spacing:.35em}.midnight-content .eyebrow{color:#8a96a8}.tb-cert-midnight .script-name{font:9cqw/1.1 'Great Vibes',cursive;color:#d4af37;margin:2% 0}.midnight-content .rule{width:100%;border-top:1px solid #ffffff44;margin:2% 0 4%}.midnight-content .description{text-align:left;color:#aab3c0;margin-bottom:8%}.midnight-content .description strong{display:block;color:#f3e5ab}.tb-cert-midnight footer{width:84%;color:#aab3c0}
.tb-cert-classic{padding:9% 9% 8%;display:flex;flex-direction:column;align-items:center;text-align:center;color:#333}.classic-border{position:absolute;inset:5%;border:2px solid #f2c94c}.classic-tl,.classic-br{position:absolute;width:18%;height:7%;background:#00205b}.classic-tl{top:5%;left:5%;border-top:5px solid #f2c94c;border-left:5px solid #f2c94c}.classic-br{right:5%;bottom:5%;border-bottom:5px solid #f2c94c;border-right:5px solid #f2c94c}.classic-header{position:relative;z-index:1;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;margin-bottom:5%}.classic-header h1{font-size:4.2cqw;letter-spacing:.16em}.classic-header h2{font-size:1.5cqw;color:#777}.classic-badge{justify-self:start;display:grid;place-content:center;width:8cqw;aspect-ratio:1;border:3px solid #f2c94c;border-radius:50%;background:#00205b;color:#f2c94c}.classic-badge b{font-size:1.5cqw}.classic-badge span{font-size:1cqw}.classic-logo{justify-self:end;color:#00205b;font-size:1cqw;font-weight:700;letter-spacing:.1em}.classic-logo b{display:block;font-size:4cqw}.classic-name{margin:1.2% 0;font:8cqw/1.1 'Great Vibes',cursive;color:#00205b}.tb-cert-classic .description{position:relative;z-index:1;width:70%;color:#666;margin:0 auto 5%}.tb-cert-classic footer{position:relative;z-index:1;width:60%;margin-top:auto;color:#555}
.tb-cert-blue{padding:6% 7%;display:flex;flex-direction:column;color:#2a2a2a;background:linear-gradient(135deg,#f8fbff,#fff)}.blue-shape{position:absolute;pointer-events:none}.blue-top{right:-2%;top:-42%;width:44%;height:85%;border-radius:12%;transform:rotate(35deg);background:#2151e018;box-shadow:-12cqw 6cqw 0 #2151e00c}.blue-bottom{left:-13%;bottom:-45%;width:38%;aspect-ratio:1;border-radius:50%;background:#2151e033;box-shadow:5cqw -2cqw 0 #2151e022,-6cqw 4cqw 0 #2151e0}.blue-header{position:relative;z-index:2;font-size:1.6cqw;font-weight:700;color:#0e193b}.blue-main{position:relative;z-index:2;width:68%;margin:auto 0}.blue-main h1{font-size:7cqw;color:#2151e0}.blue-main h2{font-size:2.1cqw;color:#0e193b;letter-spacing:.05em;margin:1% 0 5%}.blue-main .eyebrow{color:#666;margin-bottom:3%}.blue-name{font-size:5cqw;font-weight:700;color:#2151e0;margin-bottom:5%!important}.blue-main .description{text-align:left;color:#666}.blue-badge{position:absolute;z-index:2;right:9%;top:30%;width:19%;aspect-ratio:1;border:4px double #79a4ed;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#2151e0;background:#fff;font-size:1.2cqw}.blue-badge b{font-size:3cqw}.blue-badge small{font-weight:700;letter-spacing:.2em}.tb-cert-blue footer{position:relative;z-index:2;width:72%;color:#555;margin-bottom:1%}
.tb-cert-excellence{display:flex;align-items:center;justify-content:center;padding:5% 12%;text-align:center;background:radial-gradient(circle,#fff 40%,#f0f2f5)}.excellence-border{position:absolute;inset:5%;border:2px solid #d4af37}.excellence-curves{position:absolute;inset:auto 0 0;height:32%;overflow:hidden}.excellence-curves i{position:absolute;bottom:-105%;left:-10%;width:120%;height:180%;border-radius:50% 50% 0 0;background:#0b1b36;transform:rotate(-3deg)}.excellence-curves i:nth-child(2){bottom:-124%;background:#d4af37}.excellence-curves i:nth-child(3){bottom:-144%;background:#fff}.excellence-seal{position:absolute;z-index:3;top:5%;right:12%;width:15%;aspect-ratio:1;border:1cqw solid #d4af37;border-radius:50%;background:#0b1b36;color:#f3e5ab;display:flex;flex-direction:column;align-items:center;justify-content:center}.excellence-seal span{font-size:5cqw}.excellence-seal b{font-size:.8cqw;letter-spacing:.1em}.tb-cert-excellence main{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;width:100%;height:100%;padding-top:2%}.tb-cert-excellence h1{font:700 5.3cqw 'Playfair Display',Georgia,serif;color:#0b1b36;letter-spacing:.06em}.tb-cert-excellence h2{display:flex;align-items:center;gap:1.5cqw;margin:1% 0 5%;font:600 1.8cqw 'Playfair Display',Georgia,serif;color:#aa8c2c}.tb-cert-excellence h2 i{width:6cqw;border-top:1px solid #aa8c2c}.tb-cert-excellence .eyebrow{color:#555;margin-bottom:2%}.excellence-name{font:italic 6cqw 'Playfair Display',Georgia,serif;color:#0b1b36;margin-bottom:2%!important}.tb-cert-excellence .description{max-width:76%;margin-bottom:5%;color:#555}.tb-cert-excellence .description strong{display:block;color:#aa8c2c}.tb-cert-excellence footer{position:relative;z-index:3;width:65%;margin-top:auto;margin-bottom:1%;color:#333}
.tb-cert-green{display:flex;align-items:center;justify-content:center;padding:6% 14%;text-align:center;color:#333}.green-wash{position:absolute;inset:0;background:linear-gradient(135deg,#f4f7f9,#fff 40%,#f4f7f9)}.green-corner{position:absolute;width:34%;height:30%;background:linear-gradient(135deg,#f3e5ab,#d4af37,#06432a);clip-path:polygon(0 0,100% 0,0 100%)}.green-top{top:0;left:0}.green-bottom{right:0;bottom:0;transform:rotate(180deg)}.green-seal{position:absolute;z-index:3;right:9%;top:9%;width:13%;aspect-ratio:1;border:.7cqw solid #d4af37;border-radius:50%;background:#06432a;color:#f3e5ab;display:flex;flex-direction:column;align-items:center;justify-content:center}.green-seal b{font-size:2cqw}.green-seal span{font-size:1.2cqw;letter-spacing:.2em}.tb-cert-green main{position:relative;z-index:2;width:100%;display:flex;flex-direction:column;align-items:center}.tb-cert-green h1{font-size:5.5cqw;color:#06432a;letter-spacing:.05em}.tb-cert-green h2{font-size:1.6cqw;letter-spacing:.35em;margin:1% 0 5%}.tb-cert-green .eyebrow{color:#666;margin-bottom:3%}.green-name{font:8cqw/1 'Great Vibes',cursive;color:#0d7a44;margin-bottom:4%!important}.tb-cert-green .description{max-width:84%;color:#666;margin-bottom:6%}.tb-cert-green .description strong{color:#333}.tb-cert-green footer{width:70%;color:#666}
.tb-cert-verification{position:absolute;z-index:5;right:4%;bottom:3%;display:flex;flex-direction:column;align-items:center;width:10%;padding:.4%;background:#fff;color:#111;font-size:.7cqw;font-weight:600;line-height:1.2;text-align:center}.tb-cert-verification img{display:block;width:100%;height:auto;aspect-ratio:1}.tb-cert-verification span{white-space:nowrap}
@media print{ @page{size:A4 landscape;margin:0} html,body{width:297mm!important;height:210mm!important;margin:0!important;padding:0!important;background:#fff!important;overflow:hidden!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{display:block!important}.tb-cert{width:297mm!important;height:210mm!important;aspect-ratio:auto!important;container-type:inline-size!important;page-break-after:avoid;break-after:avoid}.tb-cert *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important} }
`;

export function buildCertificateDocument(data: IssuedCertificateArtworkData) {
  if (!data.verificationQrUrl.trim()) {
    throw new Error("Issued certificates require a verification QR URL.");
  }
  const title = escapeHtml(`${data.courseName} certificate`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${certificateStyles}</style></head><body>${renderCertificateMarkup(data)}<script>window.addEventListener("load",()=>{const print=()=>{const qr=document.querySelector(".tb-cert-verification img");if(!qr||!qr.naturalWidth){window.alert("The certificate verification QR code could not be loaded. Please try again.");return;}window.print();};if(document.fonts?.ready){document.fonts.ready.then(()=>setTimeout(print,150));}else{setTimeout(print,300);}});</script></body></html>`;
}
