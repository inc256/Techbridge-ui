export const certificateTemplates = [
  {
    id: "techbridge-achievement",
    name: "TechBridge Certificate of Achievement",
    description: "The official A4 landscape TechBridge Skills Hub certificate.",
  },
] as const;

export type CertificateTemplateId = (typeof certificateTemplates)[number]["id"];

export type CertificateBranding = {
  company_slogan: string;
  logo_url: string | null;
  signature_url: string | null;
  signatory_name: string;
  signatory_title: string;
};

export const emptyCertificateBranding: CertificateBranding = {
  company_slogan: "",
  logo_url: null,
  signature_url: null,
  signatory_name: "",
  signatory_title: "",
};

export function normalizeCertificateTemplate(_value: unknown): CertificateTemplateId {
  return "techbridge-achievement";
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
  template?: CertificateTemplateId;
  studentName: string;
  courseName: string;
  date: string;
  year: string;
  certificateId?: string;
  verificationQrUrl?: string;
  branding?: Partial<CertificateBranding>;
};

export type IssuedCertificateArtworkData = CertificateArtworkData & {
  certificateId: string;
  verificationQrUrl: string;
};

const medal = `<svg class="medal" viewBox="0 0 200 200" aria-hidden="true">
<defs><linearGradient id="medal-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7e9b0"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#a5861f"/></linearGradient><linearGradient id="medal-green" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#007a46"/><stop offset=".5" stop-color="#00b36b"/><stop offset="1" stop-color="#007a46"/></linearGradient><linearGradient id="medal-fill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#f2f5f3"/><stop offset="1" stop-color="#dde4e0"/></linearGradient><path id="medal-top" d="M36 100a64 64 0 0 1 128 0"/><path id="medal-bottom" d="M164 100a64 64 0 0 1-128 0"/></defs>
<circle cx="100" cy="100" r="94" fill="#fff" stroke="url(#medal-gold)" stroke-width="1.8"/><circle cx="100" cy="100" r="90" fill="#fff" stroke="url(#medal-green)" stroke-width="3.5"/><circle cx="100" cy="100" r="82" fill="url(#medal-fill)" stroke="#b8c4be"/>
<g fill="#c7cec9" stroke="#9aa7a0" stroke-width=".8"><path d="M100 172c-35-4-60-32-62-72-2-28 12-50 30-62-10 17-18 36-16 62 2 30 20 54 48 64z"/><path d="M62 62C52 52 46 42 48 30c10 4 18 16 20 28z"/><path d="M50 82C38 74 32 64 34 52c10 6 20 18 22 28z"/><path d="M44 106c-12-4-18-14-16-26 10 6 20 18 22 28z"/><path d="M46 130c-12-2-18-12-16-24 10 6 20 16 22 26z"/><path d="M58 152c-12 0-18-8-16-20 10 4 20 12 22 22z"/><path d="M76 168c-10 2-18-4-16-16 10 2 20 8 22 16z"/><path d="M100 172c35-4 60-32 62-72 2-28-12-50-30-62 10 17 18 36 16 62-2 30-20 54-48 64z"/><path d="M138 62c10-10 16-20 14-32-10 4-18 16-20 28z"/><path d="M150 82c12-8 18-18 16-30-10 6-20 18-22 28z"/><path d="M156 106c12-4 18-14 16-26-10 6-20 18-22 28z"/><path d="M154 130c12-2 18-12 16-24-10 6-20 16-22 26z"/><path d="M142 152c12 0 18-8 16-20-10 4-20 12-22 22z"/><path d="M124 168c10 2 18-4 16-16-10 2-20 8-22 16z"/></g>
<circle cx="100" cy="100" r="54" fill="#f7f9f8" stroke="#b8c4be" stroke-width="1.2"/><circle cx="100" cy="100" r="50" fill="none" stroke="#00945a" stroke-width=".8" opacity=".5"/>
<g fill="#0a3b1e" font-family="Inter,Arial,sans-serif" font-weight="800" text-anchor="middle"><text font-size="8.2" letter-spacing="1.1"><textPath href="#medal-top" startOffset="50%">VERIFIED CERTIFICATE</textPath></text><text x="100" y="104" font-family="Cormorant Garamond,Georgia,serif" font-size="26" letter-spacing=".5">[YEAR]</text><text x="100" y="122" font-size="5.5" fill="#5a6772" letter-spacing="1.4">★ ★ ★</text><text font-size="5.6" fill="#4d5a64" letter-spacing="1.3"><textPath href="#medal-bottom" startOffset="50%">AUTHENTIC &amp; TRUSTED</textPath></text></g>
</svg>`;

const corner = `<svg class="corner" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 4h38M4 4v38" fill="none" stroke="#00945a" stroke-width="2.5"/><path d="M10 10h21M10 10v21" fill="none" stroke="#d4af37" stroke-width="1.5"/><circle cx="10" cy="10" r="3" fill="#00945a"/><path d="M16 4c13 8 19 21 19 36M4 16c8 13 21 19 36 19" fill="none" stroke="#cbe6d8" stroke-width="1.2"/></svg>`;

const ornaments = `<svg class="background-pattern" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="guilloche" width="150" height="150" patternUnits="userSpaceOnUse"><circle cx="75" cy="75" r="71" fill="none" stroke="#cbe6d8" stroke-width=".55" opacity=".5"/><circle cx="75" cy="75" r="55" fill="none" stroke="#cbe6d8" stroke-width=".4" opacity=".36"/><ellipse cx="75" cy="75" rx="71" ry="36" fill="none" stroke="#d8ece1" stroke-width=".45" opacity=".4"/><ellipse cx="75" cy="75" rx="36" ry="71" fill="none" stroke="#d8ece1" stroke-width=".45" opacity=".4"/><polygon points="75,15 127,105 23,105" fill="none" stroke="#e0efe7" stroke-width=".38" opacity=".4"/></pattern><radialGradient id="fade" cx="55%" cy="45%" r="68%"><stop stop-color="#fff" stop-opacity=".9"/><stop offset="70%" stop-color="#fff" stop-opacity=".84"/><stop offset="100%" stop-color="#fff" stop-opacity=".52"/></radialGradient></defs><rect width="1000" height="650" fill="url(#guilloche)"/><path d="M150 650C350 480 620 620 1000 400M180 650C380 500 640 640 1000 430M0 120C250 20 550 200 1000 80" fill="none" stroke="#cbe6d8" opacity=".4" stroke-width=".8"/><rect width="1000" height="650" fill="url(#fade)"/></svg>`;

export function renderCertificateMarkup(data: CertificateArtworkData) {
  const branding = { ...emptyCertificateBranding, ...data.branding };
  const logo = branding.logo_url
    ? `<img src="${escapeHtml(branding.logo_url)}" alt="Company logo">`
    : "<span>[COMPANY<br>LOGO]</span>";
  const signature = branding.signature_url
    ? `<img src="${escapeHtml(branding.signature_url)}" alt="Authorized signature">`
    : `<span class="placeholder sig-script">${escapeHtml(branding.signatory_name || "[Signatory Name]")}</span>`;
  const signatureName = branding.signature_url
    ? `<div class="sig-name${branding.signatory_name ? "" : " placeholder"}">${branding.signatory_name ? escapeHtml(branding.signatory_name) : "[Signatory Name]"}</div>`
    : "";
  const slogan = branding.company_slogan ? escapeHtml(branding.company_slogan) : "[COMPANY SLOGAN]";
  const sloganPlaceholder = branding.company_slogan ? "" : " placeholder";
  const signatoryTitle = branding.signatory_title
    ? escapeHtml(branding.signatory_title)
    : "[Signatory Title]";
  const titlePlaceholder = branding.signatory_title ? "" : " placeholder";
  const datePlaceholder = data.date.startsWith("[") ? " placeholder" : "";
  const recipientPlaceholder = data.studentName.startsWith("[") ? " placeholder" : "";
  const coursePlaceholder = data.courseName.startsWith("[") ? " placeholder" : "";
  const certificateId = data.certificateId || "[CERTIFICATE ID / REFERENCE NUMBER]";
  const certificateIdPlaceholder = certificateId.startsWith("[") ? " placeholder" : "";
  const qr = data.verificationQrUrl
    ? `<img class="qr" src="${escapeHtml(data.verificationQrUrl)}" alt="Certificate verification QR code">`
    : "";
  return `<div class="certificate"><div class="frame"><div class="inner">
${ornaments}${corner}<svg class="corner tr" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 4h38M4 4v38" fill="none" stroke="#00945a" stroke-width="2.5"/><path d="M10 10h21M10 10v21" fill="none" stroke="#d4af37" stroke-width="1.5"/><circle cx="10" cy="10" r="3" fill="#00945a"/><path d="M16 4c13 8 19 21 19 36M4 16c8 13 21 19 36 19" fill="none" stroke="#cbe6d8" stroke-width="1.2"/></svg><svg class="corner bl" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 4h38M4 4v38" fill="none" stroke="#00945a" stroke-width="2.5"/><path d="M10 10h21M10 10v21" fill="none" stroke="#d4af37" stroke-width="1.5"/><circle cx="10" cy="10" r="3" fill="#00945a"/><path d="M16 4c13 8 19 21 19 36M4 16c8 13 21 19 36 19" fill="none" stroke="#cbe6d8" stroke-width="1.2"/></svg><svg class="corner br" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 4h38M4 4v38" fill="none" stroke="#00945a" stroke-width="2.5"/><path d="M10 10h21M10 10v21" fill="none" stroke="#d4af37" stroke-width="1.5"/><circle cx="10" cy="10" r="3" fill="#00945a"/><path d="M16 4c13 8 19 21 19 36M4 16c8 13 21 19 36 19" fill="none" stroke="#cbe6d8" stroke-width="1.2"/></svg>
<aside class="sidebar"><div class="ribbon"></div>${medal.replace("[YEAR]", escapeHtml(data.year))}<div class="date-block"><div class="line"></div><div class="date${datePlaceholder}">${escapeHtml(data.date)}</div><div class="label">Date of Award</div></div></aside>
<main class="main"><header class="brand"><div class="brand-logo"><div class="logo-slot">${logo}</div><div class="brand-text"><span class="brand-name">TechBridge Skills Hub</span><span class="brand-divider"></span><span class="brand-slogan${sloganPlaceholder}">${slogan}</span></div></div></header>
<div class="cert-title">Certificate of Achievement</div><div class="preamble">This is to certify that</div><div class="recipient${recipientPlaceholder}">${escapeHtml(data.studentName)}</div>
<div class="award-text">has successfully completed all prescribed requirements, assessments, and learning outcomes of the course:</div><div class="course-name${coursePlaceholder}">${escapeHtml(data.courseName)}</div>
<div class="attestation">In recognition of dedication, demonstrated competence, and commitment to continuous professional development, this certificate is awarded with all rights and privileges pertaining thereto. This credential may be verified through the official registry using the reference number below.</div>
<div class="bottom-row"><div class="verify"><div class="verify-label">To verify</div>${qr}<div class="cert-id${certificateIdPlaceholder}">${escapeHtml(certificateId)}</div><div class="verify-caption">Scan to verify authenticity</div></div><div class="signature">${signature}<div class="sig-line"></div>${signatureName}<div class="sig-title${titlePlaceholder}">${signatoryTitle}</div></div></div></main>
</div></div></div>`;
}

export const certificateStyles = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Great+Vibes&family=Inter:wght@400;500;600;700;800&display=swap');
.certificate{width:297mm;height:210mm;background:#fff;position:relative;overflow:hidden;padding:6mm;box-shadow:0 16px 60px #0009;font-family:Inter,Arial,sans-serif;color:#1c2731;box-sizing:border-box;zoom:.38}
.certificate *{box-sizing:border-box}.frame{width:100%;height:100%;background:linear-gradient(140deg,#062512,#0a3b1e 48%,#0b4a27);padding:2.4mm;position:relative}.frame:before,.frame:after{content:"";position:absolute;inset:1mm;border:.38mm solid #d3b056d1;pointer-events:none;z-index:12}.frame:after{inset:1.55mm;border:.18mm solid #d3b05673}
.inner{width:100%;height:100%;background:#fff;position:relative;overflow:hidden;display:flex}.background-pattern{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
.corner{position:absolute;width:27mm;height:27mm;z-index:8;pointer-events:none;opacity:.92}.corner:not(.tr):not(.bl):not(.br){top:3.2mm;left:3.2mm}.corner.tr{top:3.2mm;right:3.2mm;transform:scaleX(-1)}.corner.bl{bottom:3.2mm;left:3.2mm;transform:scaleY(-1)}.corner.br{bottom:3.2mm;right:3.2mm;transform:scale(-1,-1)}
.sidebar{width:64mm;height:100%;background:linear-gradient(180deg,#f3f6f4,#e7ede9 62%,#e2e9e5);position:relative;z-index:2;flex-shrink:0;border-right:.5mm solid #d3ddd7}.sidebar:before{content:"";position:absolute;inset:0;background-image:repeating-linear-gradient(0deg,#00945a08 0,#00945a08 1px,transparent 1px,transparent 6px),repeating-linear-gradient(90deg,#00945a05 0,#00945a05 1px,transparent 1px,transparent 12px)}
.ribbon{position:absolute;top:0;left:50%;transform:translateX(-50%);width:14mm;height:67mm;background:linear-gradient(180deg,#00a866,#008751);z-index:3;box-shadow:0 1.2mm 3.5mm #0003}.ribbon:before{content:"";position:absolute;top:0;left:2mm;right:2mm;bottom:0;border-left:.25mm solid #ffffff42;border-right:.25mm solid #ffffff42}.ribbon:after{content:"";position:absolute;bottom:-9mm;left:0;border-left:7mm solid transparent;border-right:7mm solid transparent;border-top:9mm solid #008751}
.medal{position:absolute;top:23mm;left:50%;transform:translateX(-50%);width:41mm;height:41mm;z-index:4;filter:drop-shadow(0 1.4mm 2.4mm #0003)}
.date-block{position:absolute;bottom:24mm;left:50%;transform:translateX(-50%);text-align:center;width:48mm;z-index:4}.date-block .line{height:.45mm;background:linear-gradient(90deg,transparent,#2f3a42 12%,#2f3a42 88%,transparent);width:100%;margin-bottom:1.9mm}.date-block .date{font-size:9pt;font-weight:700;color:#1c2731;letter-spacing:.3pt}.date-block .label{font-size:6.5pt;color:#4d5a64;margin-top:1.2mm;font-weight:600;letter-spacing:.7pt;text-transform:uppercase}
.main{flex:1;min-width:0;position:relative;z-index:2;padding:13mm 15mm 11mm 17mm;display:flex;flex-direction:column}.brand{position:relative;margin-bottom:7.5mm;padding-bottom:4.5mm;border-bottom:.45mm solid #00945a47}.brand:after{content:"";position:absolute;bottom:-.78mm;left:0;width:34mm;height:1.1mm;background:linear-gradient(90deg,#00945a,#00b36b 70%,transparent)}.brand-logo{display:flex;align-items:center;gap:4mm}.logo-slot{width:16mm;height:13mm;position:relative;flex-shrink:0;display:flex;align-items:center;justify-content:center;border:.35mm dashed #00945a8c;border-radius:1.2mm;background:linear-gradient(145deg,#00945a12,#00945a05)}.logo-slot:before{content:"";position:absolute;inset:.9mm;border:.18mm solid #00945a38;border-radius:.6mm;pointer-events:none}.logo-slot span{font-size:4.6pt;font-weight:700;color:#008751;letter-spacing:.55pt;line-height:1.3;text-align:center;text-transform:uppercase}.logo-slot img{max-width:100%;max-height:100%;object-fit:contain}.brand-text{display:flex;flex-direction:column;justify-content:center;gap:1.1mm}.brand-name{font:700 21pt/1 'Cormorant Garamond',Georgia,serif;color:#172430;letter-spacing:.2pt}.brand-divider{width:22mm;height:.35mm;background:linear-gradient(90deg,#00945a,#00945a26);margin:.4mm 0}.brand-slogan{font-size:6.2pt;font-weight:600;color:#5a6772;letter-spacing:1.7pt;text-transform:uppercase}
.cert-title{font:700 18pt 'Cormorant Garamond',Georgia,serif;color:#25333f;letter-spacing:2.2pt;margin-bottom:3mm;display:flex;align-items:center;gap:3mm;text-transform:uppercase}.cert-title:after{content:"";flex:1;height:.25mm;background:linear-gradient(90deg,#00945a75,transparent)}.preamble{font:italic 7.6pt 'Cormorant Garamond',Georgia,serif;color:#5a6772;letter-spacing:.35pt;margin-bottom:3mm}.recipient{font-size:19pt;font-weight:800;color:#101b25;margin-bottom:2.5mm;letter-spacing:.15pt}.award-text{font-size:8.8pt;color:#4a5762;line-height:1.45;margin-bottom:4.5mm}.course-name{font-size:12.5pt;font-weight:700;color:#0a3b1e;margin-bottom:6mm;letter-spacing:.18pt;padding:2.2mm 4mm;background:linear-gradient(90deg,#00945a1a,#00945a04);border-left:1.3mm solid #00945a;display:inline-block}.attestation{font-size:7.6pt;color:#5a6772;line-height:1.45;margin-bottom:8mm;max-width:150mm}
.bottom-row{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:3mm;border-top:.25mm solid #00945a29}.verify{display:flex;flex-direction:column;align-items:flex-start;padding:2.6mm 3.2mm;background:#ffffffe0;border:.25mm solid #d2ddd6;border-radius:.9mm}.verify-label{font-size:5.9pt;color:#00945a;font-weight:700;margin-bottom:1.5mm;letter-spacing:.9pt;text-transform:uppercase}.qr{width:15mm;height:15mm;margin-bottom:1.7mm}.cert-id{font-size:6pt;color:#43505b;margin-bottom:.5mm;letter-spacing:.3pt;font-weight:600}.verify-caption{font-size:5.4pt;color:#75818a;letter-spacing:.2pt}.signature{text-align:right;width:60mm}.signature img{display:block;max-width:48mm;height:13mm;object-fit:contain;margin:0 0 1mm auto}.sig-script{font:19pt/1 'Great Vibes',cursive;color:#1a2732;display:inline-block;transform:rotate(-3deg);margin-bottom:1mm}.sig-line{height:.38mm;background:linear-gradient(90deg,transparent,#333 8%,#333 92%,transparent);width:100%;margin-bottom:1.2mm}.sig-name,.sig-title{font-size:6pt;color:#4d5a64;font-weight:600;letter-spacing:.45pt;text-transform:uppercase}.placeholder{border-bottom:.25mm dashed #00945a59;padding-bottom:.4mm}
@media print{@page{size:A4 landscape;margin:0}html,body{width:297mm!important;height:210mm!important;margin:0!important;padding:0!important;background:#fff!important;overflow:hidden!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{display:block!important}.certificate{margin:0;width:297mm!important;height:210mm!important;box-shadow:none!important;zoom:1!important;page-break-after:avoid;break-after:avoid}.certificate *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}
`;

export function buildCertificateDocument(data: IssuedCertificateArtworkData) {
  if (!data.verificationQrUrl.trim()) {
    throw new Error("Issued certificates require a verification QR URL.");
  }
  if (!data.certificateId.trim()) {
    throw new Error("Issued certificates require a certificate ID.");
  }
  const title = escapeHtml(`${data.courseName} certificate`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${certificateStyles}</style></head><body>${renderCertificateMarkup(data)}<script>window.addEventListener("load",()=>{const images=[...document.images];Promise.all(images.map(image=>image.decode().catch(()=>{}))).then(()=>document.fonts?.ready).then(()=>setTimeout(()=>{const qr=document.querySelector(".qr");if(!qr||!qr.naturalWidth){window.alert("The certificate verification QR code could not be loaded. Please try again.");return;}window.print();},150));});</script></body></html>`;
}
