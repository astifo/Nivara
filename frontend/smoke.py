"""Run after both builds with Playwright for Python and Chrome installed."""
import os
import tempfile
import subprocess
import time
from pathlib import Path
from http.client import HTTPConnection, HTTPException
from contextlib import ExitStack, closing
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
env = dict(os.environ, PORT="4000", NODE_ENV="production", NEXT_TELEMETRY_DISABLED="1")

def start(stack, folder, args, port):
    process = subprocess.Popen(["node", *args], cwd=root / folder, env=env)
    stack.callback(process.wait, timeout=10)
    stack.callback(process.terminate)
    for _ in range(60):
        time.sleep(.2)
        assert process.poll() is None, "Service exited. Check for occupied ports."
        try:
            with closing(HTTPConnection("127.0.0.1", port, timeout=1)) as conn:
                conn.request("GET", "/health" if port == 4000 else "/")
                if conn.getresponse().status == 200:
                    return
        except (OSError, HTTPException):
            pass
    raise RuntimeError("Service did not start")

with ExitStack() as stack:
    tmp = Path(stack.enter_context(tempfile.TemporaryDirectory()))
    env["DB_PATH"] = str(tmp / "smoke.sqlite")
    subprocess.run(["node", str(root / "backend/setup.cjs"), "create", "operator", "RELIEF_ADMIN"],
                   cwd=tmp, env=env, check=True)
    key = (tmp / ".env.operator.personal").read_text().strip()
    start(stack, "backend", ["dist/server.js"], 4000)
    start(stack, "frontend", ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3100"], 3100)
    pw = stack.enter_context(sync_playwright())
    browser = pw.chromium.launch(channel="chrome",headless=True)
    stack.callback(browser.close)
    page = browser.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:3100",wait_until="networkidle")
    page.get_by_label("Username").fill("operator")
    page.get_by_label("Personal key").fill(key)
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    code = subprocess.check_output(["node","-e",
        "const secret=require('fs').readFileSync(process.argv[1],'utf8').trim();process.stdout.write(new (require('otpauth').TOTP)({secret}).generate())",
        str(tmp / ".env.operator.personal.totp")],cwd=root/"backend",text=True)
    page.get_by_label("Authenticator code").fill(code)
    click("Sign in")
    page.get_by_label("Perungudi",exact=False).first.check()
    click("Assign team")
    click("Resolve & release team")
    expect(page.get_by_text("Resolved · Marina 01")).to_be_visible()
    click("Resources")
    page.locator("summary").last.click()
    page.locator('[name="delta"]').last.fill("-5")
    page.locator('[name="reason"]').last.fill("Clinic drill")
    click("Save change")
    expect(page.get_by_text("30",exact=True)).to_be_visible()
    page.set_viewport_size({"width":375,"height":812})
    click("New incident")
    for name,value in dict(area="Guindy",latitude="13.01",longitude="80.21",people="4",description="Exercise only").items():
        page.locator(f'form [name="{name}"]').fill(value)
    click("Register incident")
    expect(page.locator(".queue").get_by_text("Guindy",exact=True)).to_be_visible()
    page.reload()
    page.get_by_label("Search incidents").fill("Guindy")
    expect(page.locator(".queue button")).to_have_count(1)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    click("Activity")
    expect(page.get_by_text("Registered #6 · Guindy")).to_be_visible()
    click("Chennai")
    cookies = page.context.cookies()
    assert any(c["name"]=="__Host-nivara" and c["secure"] and c["httpOnly"] and c["sameSite"]=="Strict" for c in cookies)
    expect(page.get_by_role("status")).to_contain_text("215 records")
    page.get_by_role("combobox", name="Register", exact=True).select_option("Monsoon inundation")
    expect(page.get_by_role("status")).to_contain_text("75 records")
    page.get_by_label("Place or ward").fill("Echankuzhi")
    expect(page.get_by_text("Chinna Echankuzhi")).to_be_visible()
    click("operator · RELIEF ADMIN")
    expect(page.get_by_label("Personal key")).to_be_visible()
    assert not errors, errors
    print("Chrome desktop and mobile flow passed")
