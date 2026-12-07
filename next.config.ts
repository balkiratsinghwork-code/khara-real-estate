import type { NextConfig } from "next";

const preview = process.env.PREVIEW_ORIGIN ? new URL(process.env.PREVIEW_ORIGIN) : null;
const codexPreview = preview?.protocol === "https:" && preview.hostname.endsWith("--preview.chatgpt.site");
const frameAncestors = codexPreview ? "'self' https://chatgpt.com https://*.chatgpt.com" : "'none'";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  experimental: { serverActions: { allowedOrigins: preview ? [preview.host] : [] } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        ...(codexPreview ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ...(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ? [{key:"Strict-Transport-Security",value:"max-age=31536000"}]:[]),
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: `frame-ancestors ${frameAncestors}; object-src 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com` },
      ],
    }];
  },
};
export default config;
