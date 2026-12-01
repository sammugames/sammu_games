import os, re, shutil

BASE = os.path.expanduser('~/sammu_games')
MULTI_PATH = os.path.join(BASE, 'multi_servers.js')

if os.path.exists(MULTI_PATH):
    shutil.copy2(MULTI_PATH, MULTI_PATH + '.pre_sf_2part_bak')
    with open(MULTI_PATH, 'r', encoding='utf-8') as f:
        code = f.read()

    # Clean out previous mobile/v2 patches so Part 1 + Part 2 install cleanly
    code = re.sub(r'<style id="sfMobileProStyles">[\s\S]*?</script>', '', code)
    code = re.sub(r'<script id="sammuFlipV2Addon">[\s\S]*?</script>', '', code)

    PART1_STYLES = """
<style id="sfMobilePart1Styles">
  #sfArenaModal {
    position: fixed !important;
    inset: 0 !important;
    height: 100dvh !important;
    max-height: 100dvh !important;
    width: 100vw !important;
    background: #060913 !important;
    display: none;
    flex-direction: column !important;
    justify-content: space-between !important;
    overflow: hidden !important;
    z-index: 9999995 !important;
  }
  /* Compact Single-Row Top Action Header */
  #sfArenaModal .sf-top {
    padding: 5px 6px !important;
    gap: 5px !important;
    background: #0c1220 !important;
    border-bottom: 1px solid #1e293b !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important;
    scrollbar-width: none !important;
  }
  #sfArenaModal .sf-top::-webkit-scrollbar { display: none; }
  #sfArenaModal .sf-top > span:first-child { display: none !important; }

  /* 4-Tab Mobile Switcher */
  #sfMobileTabs {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    background: #090e1a;
    border-bottom: 1px solid #1e293b;
    padding: 4px 6px;
    gap: 4px;
    flex-shrink: 0;
  }
  .sf-mtab {
    background: #151f33;
    color: #94a3b8;
    border: 1px solid #26324d;
    border-radius: 8px;
    padding: 6px 2px;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    text-align: center;
  }
  .sf-mtab.active {
    background: linear-gradient(90deg, #00f5d4, #0284c7);
    color: #04131c;
    border-color: #00f5d4;
  }

  /* Active Tool Drawer Bar */
  #sfArenaModal .sf-bar {
    padding: 5px 6px !important;
    gap: 5px !important;
    min-height: 38px !important;
    align-items: center !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important;
    background: #101829 !important;
  }
  #sfArenaModal .sf-btn, #sfArenaModal .sf-sel {
    padding: 6px 9px !important;
    font-size: 11px !important;
    border-radius: 8px !important;
    flex-shrink: 0 !important;
  }
  #sfArenaModal .sf-swatch {
    width: 24px !important;
    height: 24px !important;
    flex-shrink: 0 !important;
  }
</style>
"""

    if 'sfMobilePart1Styles' not in code:
        code = code.replace("</body>', SAMMU_ANIMATOR_ARENA_UI", "</body>', SAMMU_ANIMATOR_ARENA_UI + " + repr(PART1_STYLES) + " + '")

    with open(MULTI_PATH, 'w', encoding='utf-8') as f:
        f.write(code)
    print("✅ Part 1/2 Applied: Mobile Header, 4-Tab Bar & Tool Drawer Styles installed!")
