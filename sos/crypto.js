window.SosCrypto = (() => {
  const ID_REGEX = /^[a-zA-Z0-9_-]{4,32}$/;
  const PIN_REGEX = /^[0-9]{4,6}$/;
  const ALLOWED_BLOOD = new Set(["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);

  function isValidCardId(id) {
    return typeof id === "string" && ID_REGEX.test(id.trim());
  }

  function isValidPin(pin) {
    return typeof pin === "string" && PIN_REGEX.test(pin.trim());
  }

  function cleanText(value, maxLen) {
    if (typeof value !== "string") return "";
    return value
      .replace(/[<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen);
  }

  function cleanPhone(value, maxLen = 25) {
    if (typeof value !== "string") return "";
    return value
      .replace(/[^0-9+\-\s()]/g, "")
      .trim()
      .slice(0, maxLen);
  }

  function cleanBlood(value) {
    const v = typeof value === "string" ? value.trim() : "";
    return ALLOWED_BLOOD.has(v) ? v : "";
  }

  async function hashPin(pin) {
    const normalized = pin.trim();
    const encoder = new TextEncoder();
    const data = encoder.encode(`dehesa3dsos:${normalized}`);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  return {
    isValidCardId,
    isValidPin,
    cleanText,
    cleanPhone,
    cleanBlood,
    hashPin
  };
})();
