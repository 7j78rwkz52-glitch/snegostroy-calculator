"""Run with Python Playwright, Chromium and optionally CHROMIUM set."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    print(browser.version)
    for w in [320,375,390,430,1220]:
        p = browser.new_page(viewport={"width":w,"height":850}, is_mobile=w<800, has_touch=w<800)
        p.set_default_timeout(2500)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
        p.on("request", lambda r: errors.append(r.url) if not r.url.startswith("file:") else None)
        p.goto(Path(__file__).with_name("index.html").resolve().as_uri())
        def check():
            assert not errors, errors
            assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
            assert p.evaluate("Array.from(document.querySelectorAll('input,select')).every(x=>x.labels.length)")
        check()
        assert p.inner_text("#count")=="184 шт."
        p.keyboard.press("Tab")
        if w<800:
            assert p.evaluate("document.activeElement.id")=="quick"
            p.keyboard.press("Enter")
            assert p.evaluate("document.activeElement.id")=="result"
            p.click('#result .jump')
            p.keyboard.press("Tab")
            p.keyboard.press("Tab")
        assert p.evaluate("document.activeElement.name")=="mode"
        p.keyboard.press("ArrowRight")
        p.fill("#l","2.16")
        p.fill("#w","1,68")
        assert p.inner_text("#count")=="184 шт."
        p.check('[value="240"]')
        assert "240 мм" in p.inner_text("#scheme")
        p.click("#window")
        assert p.locator("#scheme svg").count()==3
        p.select_option('[id="1-wall"]',"0")
        p.fill('[id="1-x"]',"0,83")
        assert p.is_hidden("#result") and "Пересечение" in p.inner_text("#error")
        check()
        p.click("#error button")
        assert p.evaluate("document.activeElement.id")=="1-x"
        p.fill('[id="1-x"]',"0")
        assert p.is_visible("#result")
        p.fill("#w","-1")
        assert p.is_hidden("#result")
        p.fill("#w","1,68")
        p.click("#copy")
        p.wait_for_selector("#status:not(:empty)")
        for _ in range(2):
            p.locator("#holes button").first.click()
        assert p.locator("#scheme svg").count()==1
        p.click("#door")
        p.click("summary")
        check()
        p.close()
        print(w,"OK")
    browser.close()
