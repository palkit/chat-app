function doPost(event) {
  try {
    const request = JSON.parse(event.postData.contents || "{}");
    const email = String(request.email || "").trim().toLowerCase();
    const code = String(request.code || "");
    const timestamp = Number(request.timestamp);
    const signature = String(request.signature || "");
    const secret = PropertiesService.getScriptProperties().getProperty("RELAY_SECRET");

    if (!secret || !/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(code) ||
        !Number.isFinite(timestamp) || Math.abs(Date.now() - timestamp) > 120000) {
      return jsonResponse({ ok: false });
    }

    const message = `${timestamp}\n${email}\n${code}`;
    const expected = toHex(Utilities.computeHmacSha256Signature(message, secret));
    if (!constantTimeEqual(signature, expected)) return jsonResponse({ ok: false });

    const cache = CacheService.getScriptCache();
    const replayKey = `sent:${signature}`;
    if (cache.get(replayKey)) return jsonResponse({ ok: false });
    cache.put(replayKey, "1", 180);

    MailApp.sendEmail({
      to: email,
      subject: "Your Chat App verification code",
      body: `Your Chat App verification code is ${code}. It expires in 10 minutes.`,
      name: "Chat App",
    });
    return jsonResponse({ ok: true });
  } catch (_) {
    return jsonResponse({ ok: false });
  }
}

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function toHex(bytes) {
  return bytes.map(function (byte) {
    return (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, "0");
  }).join("");
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}
