// Installed by the ArcForge 2.0 QA harness before any page script, including child frames.
// Keyboard, synthetic pointer movement, and button events continue to reach the application.
// Deliberately exposes neither a native pointer capture API nor a spoofed lock implementation.
(() => {
  const proto = typeof Element !== 'undefined' && Element.prototype;
  if (!proto) return;
  const existing = Object.getOwnPropertyDescriptor(proto, 'requestPointerLock');
  if (
    existing &&
    existing.value === undefined &&
    existing.writable === false &&
    existing.configurable === false
  ) {
    return;
  }
  Object.defineProperty(proto, 'requestPointerLock', {
    value: undefined,
    writable: false,
    configurable: false,
  });
})();
