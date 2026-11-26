import asyncio, json, sys
from pathlib import Path
from fastapi.testclient import TestClient
from playwright.async_api import async_playwright
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root))
from backend.app import app
client=TestClient(app)

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
  page=await browser.new_page(viewport={'width':1510,'height':950},device_scale_factor=1)
  errors=[]; calls=[]
  page.on('pageerror',lambda err: errors.append(str(err)))
  async def mock_binding(source,url,method='GET'):
   calls.append((url,method))
   if 'geojson' in url:
    return json.loads((root/'frontend/assets/districts_simplified.geojson').read_text())
   resp=client.request(method,url)
   if resp.status_code>=400:
    raise RuntimeError(f'HTTP {resp.status_code} {url} {resp.text[:100]}')
   return resp.json()
  await page.expose_binding('__mockCall',mock_binding)
  await page.set_content('<!doctype html><html lang="th"><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>')
  await page.add_style_tag(path=str(root/'frontend/assets/styles.css'))
  await page.add_script_tag(path=str(root/'frontend/assets/react.production.min.js'))
  await page.add_script_tag(path=str(root/'frontend/assets/react-dom.production.min.js'))
  await page.add_script_tag(path=str(root/'frontend/assets/icons.js'))
  await page.evaluate('''() => { window.fetch=async (url,opts) => ({ok:true,status:200,json:async()=>await window.__mockCall(String(url),(opts&&opts.method)||'GET'),text:async()=>JSON.stringify(await window.__mockCall(String(url),(opts&&opts.method)||'GET'))});}''')
  await page.add_script_tag(path=str(root/'frontend/assets/app.js'))
  await page.wait_for_selector('.card.kpi')
  print('OVERVIEW',await page.locator('h1').inner_text(), 'SVG icons:',await page.locator('svg.lucide-icon').count())
  print('Overview KPIs',await page.locator('.kpi').all_inner_texts())
  assert await page.locator('svg.lucide-icon').count()>12
  # v4: Trend toggle and 14-year values must be available, no duplicate rounded Y ticks.
  assert await page.get_by_role('button',name='ผลผลิตเฉลี่ยต่อไร่').count()==1
  assert 'กก./ไร่' in await page.locator('.chart-current-label').inner_text()
  await page.get_by_role('button',name='ดูตัวเลขรายปีทั้งหมด (2012–2025)').click()
  assert await page.locator('.trend-detail-table tbody tr').count()==14
  assert '436.4' in await page.locator('.trend-detail-table').inner_text()
  await page.screenshot(path=str(root/'outputs/preview_overview_v4_yield.png'),full_page=True)
  await page.get_by_role('button',name='ผลผลิตรวม',exact=True).click()
  assert 'ล้านตัน' in await page.locator('.chart-current-label').inner_text()
  await page.screenshot(path=str(root/'outputs/preview_overview_v4_production.png'),full_page=True)
  await page.get_by_role('button',name='ซ่อนตารางข้อมูลรายปี').click()
  await page.screenshot(path=str(root/'outputs/preview_overview_v3.png'),full_page=True)
  await page.locator('button.nav-item').filter(has_text='คาดการณ์ปี').click()
  await page.wait_for_selector('.coverage-explain')
  print('FORECAST all', (await page.locator('.kpi').all_inner_texts()))
  print('Coverage info', (await page.locator('.coverage-explain').inner_text())[:240])
  await page.screenshot(path=str(root/'outputs/preview_forecast_v3.png'),full_page=True)
  await page.locator('select').filter(has=page.locator('option[value="หนองคาย"]')).select_option('หนองคาย')
  await page.wait_for_function("() => document.querySelector('.coverage-explain') && document.querySelector('.coverage-explain').innerText.includes('หนองคาย')")
  await page.wait_for_timeout(150)
  cards=await page.locator('.kpi').all_inner_texts()
  print('FORECAST Nong Khai',cards)
  assert any('229,697' in v for v in cards),cards
  assert any('9 / 9' in v for v in cards),cards
  assert not any('322 อำเภอ' in v for v in cards), cards
  await page.screenshot(path=str(root/'outputs/preview_forecast_province_v3.png'),full_page=True)
  await page.locator('button.nav-item').filter(has_text='ผลการทดลองโมเดล').click()
  await page.wait_for_selector('.selection-model-name')
  before=await page.locator('.kpi').all_inner_texts();print('MODEL A0 Nong Khai',before,'table',await page.locator('.table tbody tr').count())
  assert 'BASE' in await page.locator('.table').first.inner_text()
  assert 'Persistence' in await page.locator('.table').first.inner_text()
  await page.screenshot(path=str(root/'outputs/preview_model_v4_A0.png'),full_page=True)
  await page.locator('select').filter(has=page.locator('option[value="BASE"]')).select_option('BASE')
  await page.wait_for_function("() => document.querySelector('.selection-model-name') && document.querySelector('.selection-model-name').innerText.includes('BASE')")
  assert 'ปีก่อน' in await page.locator('.selection-model-name').inner_text()
  assert 'Baseline' in await page.locator('.baseline-comparison').inner_text()
  await page.screenshot(path=str(root/'outputs/preview_model_v4_baseline.png'),full_page=True)
  await page.locator('select').filter(has=page.locator('option[value="A0"]')).select_option('A0')
  await page.wait_for_function("() => document.querySelector('.selection-model-name') && document.querySelector('.selection-model-name').innerText.includes('A0')")
  await page.locator('select').filter(has=page.locator('option[value="A2"]')).select_option('A2')
  await page.wait_for_function("() => document.querySelector('.selection-model-name') && document.querySelector('.selection-model-name').innerText.includes('A2')")
  await page.wait_for_timeout(150)
  after=await page.locator('.kpi').all_inner_texts();print('MODEL A2 Nong Khai',after)
  assert before!=after,(before,after)
  assert 'Gradient Boosting' in await page.locator('.selection-model-name').inner_text()
  assert 'Random Forest' in await page.locator('.table').first.inner_text()
  assert await page.locator('.table tbody tr.row-selected').count()==1
  await page.screenshot(path=str(root/'outputs/preview_model_v3.png'),full_page=True)
  await page.locator('select').filter(has=page.locator('option[value="Yield"]')).select_option('Yield')
  await page.wait_for_timeout(180)
  print('MODEL A2 YIELD',await page.locator('.kpi').all_inner_texts())
  await page.screenshot(path=str(root/'outputs/preview_model_yield_v3.png'),full_page=True)
  print('page-errors',errors,'API calls',len(calls))
  assert not errors,errors
  await browser.close()

asyncio.run(main())
