// Google Apps Script. Emails the text to your own Gmail only.
const KEY = 'change-me';

function doPost(e) {
  const reply = o => ContentService.createTextOutput(JSON.stringify(o));
  const d = JSON.parse(e.postData.contents);
  if (d.key !== KEY) return reply({ ok: false, error: 'wrong key' });
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
    'Screen Scribe ' + new Date().toLocaleString(), String(d.text).slice(0, 100000));
  return reply({ ok: true });
}
