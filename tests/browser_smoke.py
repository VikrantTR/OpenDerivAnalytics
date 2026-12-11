from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page(accept_downloads=True)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto("http://127.0.0.1:8000/")
    assert "BS premium" in page.locator("#metrics").inner_text()
    assert page.locator("#historyChart rect").count()>0
    page.locator("#csv").set_input_files({"name":"chain.csv","mimeType":"text/csv","buffer":b"strike,call_oi,put_oi\n100,10,20\n110,20,10"})
    page.wait_for_function("document.querySelector('#chain').rows.length===2")
    assert "PCR: 1.000" in page.locator("#chainstats").inner_text()
    page.locator("#multiPreset").select_option("Iron condor")
    page.locator("#multiLoad").click()
    assert page.locator("#multiRows tr").count()==4
    page.locator("#riskDemo").click()
    assert "Expected Shortfall" in page.locator("#riskMetrics").inner_text()
    assert page.locator("#riskStress tr").count()==7
    with page.expect_download() as d:
        page.locator("#riskExport").click()
    assert "portfolio-risk.csv"==d.value.suggested_filename
    page.locator("#riskSpot").fill("25100")
    assert page.locator("#riskExport").is_disabled()
    page.locator("#wsWatchAdd").click()
    page.locator("#wsName").fill("Smoke portfolio")
    page.locator("#wsSavePortfolio").click()
    page.locator("#tradeExpiry").fill("2027-01-28")
    page.locator("#wsTradeAdd").click()
    page.locator("#perfCapture").click()
    assert "mark" in page.locator("#perfStatus").inner_text()
    page.locator("#wsPositions input").fill("120")
    page.locator("#wsPositions input").press("Tab")
    page.locator("#perfCapture").click()
    assert page.locator("#perfRows tr").count()==1
    with page.expect_download() as d:
        page.locator("#perfExport").click()
    csv=Path(d.value.path()).read_text()
    assert len(csv.splitlines())==2,repr(csv)
    page.reload()
    assert page.locator("#wsWatchRows tr").count()==1
    assert page.locator("#wsSavedRows tr").count()==1
    assert page.locator("#perfRows tr").count()==1
    page.screenshot(path="dashboard.png",full_page=True)
    assert not errors,errors
    browser.close()
