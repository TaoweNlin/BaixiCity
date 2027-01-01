"""The browser and its child frames must not capture the user's OS cursor."""
from pathlib import Path
GUARD = Path(__file__).with_name('no-pointer-lock.js').read_text(encoding='utf-8')

def offline_page(owner, **options):
    page = owner.new_page(**options)
    page.add_init_script(script=GUARD)
    # Verify in a fresh document before opening a game. An init script
    # alone does not retroactively protect the original blank document.
    page.goto('about:blank')
    protected=page.evaluate("""() => {
      const d=Object.getOwnPropertyDescriptor(Element.prototype,'requestPointerLock');
      return !!d&&!d.configurable&&!d.writable&&d.value===undefined&&!document.pointerLockElement
    }""")
    if not protected:
        page.close()
        raise RuntimeError('The offline test page must disable pointer lock before navigation.')
    return page
