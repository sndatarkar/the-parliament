// "The chief guest is you": the email that asks members to sign the inauguration stone.
// Its own layout, not emailShell, because it repeats the look of the /inauguration page.
// No pictures, so it survives mail apps that block them.
export const INVITE_SUBJECT = "The chief guest is you"

export function inviteEmail(unsubscribeUrl: string): { subject: string; text: string; html: string } {
  return {
    subject: INVITE_SUBJECT,
    text: `Dear Navodian,

Our alumni website, nnawca.org, is open. Every inauguration needs a chief guest, and we did not want just one. So we are asking you.

Open the page, cut the ribbon and write your name. It is then engraved on our inauguration stone with your own inaugurator number, next to your fellow Navodians.

You do not need an account or a login.

Add your name to the stone: https://nnawca.org/inauguration

Already signed? Thank you. Please forward this to your batchmates, and see everyone who has signed: https://nnawca.org/inaugurators

With warm regards,
NNAWCA

Nagpur Navodaya Alumni Welfare and Charitable Association
Nagpur, Maharashtra, India
admin@nnawca.org
Unsubscribe: ${unsubscribeUrl}`,
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>The chief guest is you</title>
<style>@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&family=Poppins:wght@400;700&family=Tiro+Devanagari+Marathi&display=swap");</style>
<style>@media (max-width:480px){.h{font-size:36px!important}.site{font-size:44px!important}.pad{padding-left:22px!important;padding-right:22px!important}}</style></head>
<body style="margin:0;padding:0;background:#e0f4ff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Cut the ribbon on nnawca.org and sign your name on the stone. No login needed.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e0f4ff" style="background:#e0f4ff"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td align="center" style="font-family:'Plus Jakarta Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:800;color:#17171f;padding-bottom:16px">NNAWCA</td></tr>
<tr><td align="center" style="padding:0 8px 28px"><h1 class="h" style="margin:0;font-family:'Plus Jakarta Sans','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:46px;line-height:1.1;font-weight:800;letter-spacing:-.02em;color:#17171f">The chief<br>guest is you.</h1></td></tr>
<tr><td bgcolor="#17161a" style="background:#17161a;border-radius:5px 5px 0 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:40px 16px 28px"><p class="site" style="margin:0;font-family:'Tiro Devanagari Marathi',Georgia,'Times New Roman',serif;font-size:60px;line-height:1;color:#f0c75e"><a href="https://nnawca.org/inauguration" style="color:#f0c75e;text-decoration:none">nnawca.org</a></p><p style="margin:14px 0 0;font-family:'Tiro Devanagari Marathi',Georgia,'Times New Roman',serif;font-size:20px;line-height:1.3;color:#f0c75e">was inaugurated by</p></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="9" bgcolor="#5a9bd5" style="height:9px;font-size:0;line-height:0;background:#5a9bd5">&nbsp;</td></tr><tr><td height="9" bgcolor="#70ad47" style="height:9px;font-size:0;line-height:0;background:#70ad47">&nbsp;</td></tr><tr><td height="9" bgcolor="#e8503a" style="height:9px;font-size:0;line-height:0;background:#e8503a">&nbsp;</td></tr><tr><td height="9" bgcolor="#ffe135" style="height:9px;font-size:0;line-height:0;background:#ffe135">&nbsp;</td></tr><tr><td height="9" bgcolor="#ff9933" style="height:9px;font-size:0;line-height:0;background:#ff9933">&nbsp;</td></tr><tr><td height="9" bgcolor="#e75480" style="height:9px;font-size:0;line-height:0;background:#e75480">&nbsp;</td></tr></table></td></tr>
<tr><td align="center" style="padding:32px 16px 22px"><table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td align="center" bgcolor="#007bb8" style="border-radius:5px;background:#007bb8"><a href="https://nnawca.org/inauguration" style="display:inline-block;padding:17px 44px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:5px">Cut the ribbon</a></td></tr></table></td></tr>
<tr><td align="center" style="padding:0 16px 34px;font-family:'Tiro Devanagari Marathi',Georgia,'Times New Roman',serif;font-size:17px;line-height:1.4;color:#f0c75e">Alumni Meet 2026, JNV Navegaon Khairi</td></tr>
</table></td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="background:#ffffff;padding:34px 44px 30px;border-radius:0 0 5px 5px">
<p style="margin:0 0 16px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">Dear Navodian,</p>
<p style="margin:0 0 16px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">Our alumni website, nnawca.org, is open. Every inauguration needs a chief guest, and we did not want just one. So we are asking you.</p>
<p style="margin:0 0 16px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">Open the page, cut the ribbon and write your name. It is then engraved on our inauguration stone with your own inaugurator number, next to your fellow Navodians.</p>
<p style="margin:0 0 16px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">You do not need an account or a login.</p>
<p style="margin:0 0 16px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a"><a href="https://nnawca.org/inauguration" style="color:#005c8c;font-weight:700">Add your name to the stone</a></p>
<p style="margin:0 0 24px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">Already signed? Thank you. Please forward this to your batchmates, and <a href="https://nnawca.org/inaugurators" style="color:#005c8c">see everyone who has signed</a>.</p>
<p style="margin:0 0 0px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2d2d3a">With warm regards,<br><strong>NNAWCA</strong></p>
</td></tr>
<tr><td align="center" style="padding:24px 16px 0;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.7;color:#43506b">Nagpur Navodaya Alumni Welfare and Charitable Association<br>Nagpur, Maharashtra, India<br><a href="mailto:admin@nnawca.org" style="color:#43506b">admin@nnawca.org</a> &nbsp; <a href="${unsubscribeUrl}" style="color:#43506b">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`,
  }
}
