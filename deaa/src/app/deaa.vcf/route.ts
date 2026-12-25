import { activeSocials, site } from "@/config/site";

/**
 * "Save my contact": a contact card the phone opens straight into its
 * address book. Only the real details in src/config/site.ts go in it.
 * Built once, at build time.
 */
export const dynamic = "force-static";

const esc = (v: string) => v.replace(/[\\,;]/g, (c) => `\\${c}`);

export function GET() {
  const social = (id: string) => activeSocials.find((s) => s.id === id)?.url;
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:;${esc(site.name)};;;`,
    `FN:${esc(site.name)}`,
    `TEL;TYPE=CELL:${site.whatsappNumber}`,
    `EMAIL;TYPE=INTERNET:${site.email}`,
    "ADR;TYPE=HOME:;;;Amman;;;Jordan",
    "NOTE:3D design and graphic design",
  ];
  const ig = social("instagram");
  const sc = social("snapchat");
  if (ig) lines.push(`URL;TYPE=Instagram:${ig}`, `X-SOCIALPROFILE;TYPE=instagram:${ig}`);
  if (sc) lines.push(`X-SOCIALPROFILE;TYPE=snapchat:${sc}`);
  lines.push("END:VCARD");
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="DEAA.vcf"',
    },
  });
}
