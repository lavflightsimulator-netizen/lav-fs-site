// LFS bug-report relay: a Google Apps Script web app that emails each report, with the
// attached zip or screenshot, to the Google account that owns the script.
// Free, no card, no domain. Setup steps are in README.md ("Bug reports: own relay").

var MAX_FILE_BYTES = 10 * 1024 * 1024;   // same limit the page checks
var MAX_PER_DAY = 60;                    // stops a flood from using up the mail quota
var ALLOWED = /\.(zip|png|jpe?g)$/i;

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var f = d.fields || {};
    if (f._honey) return out({ ok: true });                 // bot: pretend it worked

    var props = PropertiesService.getScriptProperties();
    var today = Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd');
    var n = props.getProperty('day') === today ? Number(props.getProperty('n') || 0) : 0;
    if (n >= MAX_PER_DAY) return out({ ok: false, error: 'busy' });
    props.setProperty('day', today);
    props.setProperty('n', String(n + 1));

    var rows = '', text = '';
    Object.keys(f).slice(0, 30).forEach(function (k) {
      var v = String(f[k]).slice(0, 5000);
      text += k + ': ' + v + '\n';
      rows += '<tr><th align="left" valign="top">' + esc(k) + '</th><td>' +
              esc(v).replace(/\n/g, '<br>') + '</td></tr>';
    });

    var mail = {
      to: Session.getEffectiveUser().getEmail(),
      subject: 'LFS 1.0.0 bug report: ' + String(f.summary || '(no summary)').slice(0, 100),
      body: text,
      htmlBody: '<table cellpadding="6" border="1" style="border-collapse:collapse">' + rows + '</table>',
      name: 'LFS bug reports'
    };
    var em = String(f.email || '');
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) mail.replyTo = em;

    if (d.file && d.file.data) {
      var name = String(d.file.name || 'attachment').replace(/[^\w.\- ]/g, '_');
      if (!ALLOWED.test(name)) return out({ ok: false, error: 'file type' });
      var bytes = Utilities.base64Decode(d.file.data);
      if (bytes.length > MAX_FILE_BYTES) return out({ ok: false, error: 'file size' });
      mail.attachments = [Utilities.newBlob(bytes, 'application/octet-stream', name)];
    }
    MailApp.sendEmail(mail);
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function doGet() { return out({ ok: true, service: 'LFS bug relay' }); }

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
