import { site, siteUrl, socialById } from "@/config/site";

/** Downloadable contact card (vCard 3.0), built only from the official details. */
export const dynamic = "force-static";

export function GET() {
  const instagram = socialById("instagram");
  const snapchat = socialById("snapchat");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;DEAA;;;",
    "FN:DEAA",
    `NOTE:${site.statement}`,
    `EMAIL;TYPE=INTERNET:${site.email}`,
    `TEL;TYPE=CELL:${site.whatsappNumber}`,
    `URL:${siteUrl()}`,
    instagram && `X-SOCIALPROFILE;TYPE=instagram:${instagram.url}`,
    snapchat && `X-SOCIALPROFILE;TYPE=snapchat:${snapchat.url}`,
    "END:VCARD",
  ].filter(Boolean);
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="DEAA.vcf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
