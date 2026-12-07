export function escapeHtml(text: string) {
  return text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
}
export function emailTemplate(brand: string, subject: string, body: string) {
  return `<!doctype html><html lang="en"><body style="margin:0;background:#f5f2eb;font-family:Arial,sans-serif;color:#202020"><main style="max-width:640px;margin:24px auto;background:#fff"><div style="background:#0c0d0e;padding:24px;color:#c6a76d;letter-spacing:3px;text-transform:uppercase">${escapeHtml(brand)}</div><div style="padding:28px"><h1 style="font-family:Georgia,serif;font-size:27px;font-weight:normal">${escapeHtml(subject)}</h1><p style="white-space:pre-wrap;line-height:1.65">${escapeHtml(body)}</p></div></main></body></html>`;
}
