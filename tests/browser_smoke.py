"""Smoke-test the Vite production build or a deployed dashboard over HTTP."""
import argparse
import asyncio

from playwright.async_api import async_playwright, expect


async def main(base_url):
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(channel="chromium")
        page = await browser.new_page(viewport={"width": 1510, "height": 950})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        await page.goto(base_url)
        await expect(page.locator(".card.kpi")).to_have_count(4)
        assert await page.locator("svg.lucide-icon").count() > 12

        health = await page.request.get(base_url + "/api/health")
        assert health.ok
        assert (await health.json())["db_records"] == 4461

        await expect(page.locator(".chart-current-label")).to_contain_text("กก./ไร่")
        await page.get_by_role("button", name="ดูตัวเลขรายปีทั้งหมด (2012–2025)").click()
        detail = page.locator(".trend-detail-table")
        await expect(detail.locator("tbody tr")).to_have_count(14)
        await expect(detail).to_contain_text("436.4")
        await page.get_by_role("button", name="ผลผลิตรวม", exact=True).click()
        await expect(page.locator(".chart-current-label")).to_contain_text("ล้านตัน")
        await page.get_by_role("button", name="ซ่อนตารางข้อมูลรายปี").click()

        await page.locator(".nav-item").filter(has_text="คาดการณ์ปี").click()
        await expect(page.locator(".coverage-explain")).to_be_visible()
        province = page.locator('select:has(option[value="หนองคาย"])')
        await province.select_option("หนองคาย")
        await expect(page.locator(".coverage-explain")).to_contain_text("หนองคาย")
        cards = page.locator(".grid4")
        await expect(cards).to_contain_text("229,697")
        await expect(cards).to_contain_text("9 / 9")

        row = page.locator(".table tbody tr").first
        district = await row.locator("td").nth(1).inner_text()
        shape = page.locator(".map-shape").filter(has_text=f"หนองคาย / {district}\n")
        await shape.first.click(force=True)
        await expect(page.locator(".selection-title")).to_have_text(f"หนองคาย · {district}")
        await page.get_by_role("button", name="ตรวจโมเดล A0 จากไฟล์ที่บันทึก").click()
        result = page.get_by_role("status")
        await expect(result).to_contain_text("ผลตรงกับค่าพยากรณ์ที่บันทึกไว้", timeout=30_000)
        await expect(result).to_contain_text("โมเดลคำนวณใหม่ 64,704 ตัน · 400.4 กก./ไร่")
        async with page.expect_download() as forecast_event:
            await page.get_by_role("link", name="ดาวน์โหลด CSV").click()
        forecast = await forecast_event.value
        assert forecast.suggested_filename == "forecast_2026_A0_reproducible.csv"
        assert "district_key" in (await forecast.path()).read_text(encoding="utf-8-sig").splitlines()[0]

        await page.locator(".nav-item").filter(has_text="ผลการทดลองโมเดล").click()
        selected_model = page.locator(".selection-model-name")
        await expect(selected_model).to_contain_text("A0")
        await expect(province).to_have_value("หนองคาย")
        await expect(page.locator(".table").first).to_contain_text("Persistence")
        before = await page.locator(".card.kpi").all_inner_texts()
        variant = page.locator('select:has(option[value="BASE"])')
        await variant.select_option("BASE")
        await expect(selected_model).to_contain_text("ปีก่อน")
        await expect(page.locator(".baseline-comparison")).to_contain_text("Baseline")
        await variant.select_option("A2")
        await expect(selected_model).to_contain_text("Gradient Boosting")
        assert await page.locator(".card.kpi").all_inner_texts() != before
        await expect(page.locator(".table tbody tr.row-selected")).to_have_count(1)
        await page.locator('select:has(option[value="Yield"])').select_option("Yield")
        await expect(cards).to_contain_text("กก./ไร่")

        await page.locator(".nav-item").filter(has_text="CHIRPS").click()
        await expect(page.get_by_role("heading", name="ตารางฝนรายปี")).to_be_visible()
        await page.locator(".nav-item").filter(has_text="คุณภาพข้อมูล").click()
        await expect(page.get_by_text("ข้อมูลที่รายงาน", exact=True)).to_be_visible()
        await province.select_option("")
        quality_total = page.locator(".card.kpi").first.locator(".kpi-value")
        await expect(quality_total).to_have_text("316")
        await page.locator('select:has(option[value="2024"])').select_option("2024")
        year_quality = await page.request.get(base_url + "/api/quality/summary?year=2024")
        assert year_quality.ok
        expected_rows = (await year_quality.json())["rows_total"]
        assert expected_rows != 316
        await expect(quality_total).to_have_text(f"{expected_rows:,}")

        assert not errors, errors
        await browser.close()
        print("Browser smoke passed: all five pages, Thai district inference, and CSV download.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000")
    asyncio.run(main(parser.parse_args().url.rstrip("/")))
