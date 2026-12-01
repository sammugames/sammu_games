import os, re, shutil

BASE = os.path.expanduser('~/sammu_games')
MULTI_PATH = os.path.join(BASE, 'multi_servers.js')

bak = MULTI_PATH + '.pre_sf_2part_bak'
if os.path.exists(bak):
    shutil.copy2(bak, MULTI_PATH)

with open(MULTI_PATH, 'r', encoding='utf-8') as f:
    code = f.read()

code = re.sub(r'<style id="sfMobile[^"]*">[\s\S]*?</script>', '', code)
code = re.sub(r'<script id="sammuFlipV2Addon">[\s\S]*?</script>', '', code)

PART1_CSS = r"""
const SAMMU_ANIMATOR_MOBILE_CSS = `
<style id="sfMobileProStyles">
  #sfArenaModal {
    position: fixed !important; inset: 0 !important;
    height: 100dvh !important; max-height: 100dvh !important; width: 100vw !important;
    background: #060913 !important; display: none;
    flex-direction: column !important; justify-content: space-between !important;
    overflow: hidden !important; z-index: 9999995 !important;
  }
  #sfArenaModal .sf-top {
    padding: 5px 6px !important; gap: 5px !important;
    background: #0c1220 !important; border-bottom: 1px solid #1e293b !important;
    flex-wrap: nowrap !important; overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important; scrollbar-width: none !important;
  }
  #sfArenaModal .sf-top::-webkit-scrollbar { display: none; }
  #sfArenaModal .sf-top > span:first-child { display: none !important; }
  #sfMobileTabs {
    display: grid; grid-template-columns: repeat(4, 1fr);
    background: #090e1a; border-bottom: 1px solid #1e293b;
    padding: 4px 6px; gap: 4px; flex-shrink: 0;
  }
  .sf-mtab {
    background: #151f33; color: #94a3b8; border: 1px solid #26324d;
    border-radius: 8px; padding: 6px 2px; font-size: 11px; font-weight: 800;
    cursor: pointer; text-align: center;
  }
  .sf-mtab.active {
    background: linear-gradient(90deg, #00f5d4, #0284c7);
    color: #04131c; border-color: #00f5d4;
  }
  #sfArenaModal .sf-bar {
    padding: 5px 6px !important; gap: 5px !important; min-height: 38px !important;
    align-items: center !important; flex-wrap: nowrap !important;
    overflow-x: auto !important; -webkit-overflow-scrolling: touch !important;
    background: #101829 !important;
  }
  #sfArenaModal .sf-btn, #sfArenaModal .sf-sel {
    padding: 6px 9px !important; font-size: 11px !important;
    border-radius: 8px !important; flex-shrink: 0 !important;
  }
  #sfArenaModal .sf-swatch { width: 24px !important; height: 24px !important; flex-shrink: 0 !important; }
  #sfArenaModal .sf-stage {
    flex: 1 1 auto !important; min-height: 0 !important; padding: 6px !important;
    display: flex !important; align-items: center !important; justify-content: center !important;
    background: radial-gradient(circle, #131c31 0%, #050811 100%) !important;
  }
  #sfCanvasBox {
    width: 100% !important; max-width: min(96vw, calc((100dvh - 210px) * 1.77)) !important;
    aspect-ratio: 16 / 9 !important; height: auto !important; max-height: 100% !important;
    border: 2px solid #00f5d4 !important; border-radius: 10px !important;
  }
  #sfArenaModal .sf-dock {
    padding: 5px 6px calc(6px + env(safe-area-inset-bottom)) 6px !important;
    background: #0c1220 !important; border-top: 1px solid #1e293b !important;
    gap: 4px !important; flex-shrink: 0 !important;
  }
  #sfArenaModal .sf-thumb { width: 52px !important; height: 32px !important; }
</style>
`;
"""

target = "body = body.replace('</body>', SAMMU_ANIMATOR_ARENA_UI + '\\n</body>');"
if target in code and 'SAMMU_ANIMATOR_MOBILE_CSS' not in code:
    code = code.replace(
        target,
        PART1_CSS + "\n            body = body.replace('</body>', SAMMU_ANIMATOR_ARENA_UI + SAMMU_ANIMATOR_MOBILE_CSS + '\\n</body>');"
    )

with open(MULTI_PATH, 'w', encoding='utf-8') as f:
    f.write(code)
print("✅ Part 1/2 Done: Clean CSS injected!")
