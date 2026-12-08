const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const origin = "http://127.0.0.1:4218";
const user = {id:"owner",email:"ada@example.test",firstName:"Ada",lastName:"Lovelace",emailVerifiedAt:"2026-12-08T00:00:00.000Z"};
async function configure(context){
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    const headers = {"access-control-allow-origin":origin,"access-control-allow-credentials":"true","access-control-allow-methods":"OPTIONS,POST,GET","access-control-allow-headers":"content-type,authorization"};
    if (request.method() === "OPTIONS") return route.fulfill({status:204,headers});
    if (url.pathname === "/health") return route.fulfill({status:200,headers,json:{ok:true}});
    const body = request.postDataJSON();
    const op = body.operationName || body.query.match(/(?:query|mutation)\s+(\w+)/)?.[1];
    const fixtures = {
      RefreshToken:{refreshToken:{accessToken:"fixture",user}},
      Me:{me:user},
      MySessions:{mySessions:[]},
      RequestPasswordResetCode:{requestPasswordResetCode:"reset-id"},
      VerifyPasswordResetCode:{verifyPasswordResetCode:"reset-grant"},
      ResetPassword:{resetPassword:true},
      RequestPasswordChangeCode:{requestPasswordChangeCode:"change-id"},
      ChangePassword:{changePassword:true},
    };
    if (op === "ChangePassword" && (body.variables.input.challengeId !== "change-id" || body.variables.input.code !== "123456")) {
      return route.fulfill({headers,json:{errors:[{message:"Invalid or expired verification code",extensions:{code:"BAD_USER_INPUT"}}]}});
    }
    const data = fixtures[op] ?? {};
    return route.fulfill({headers,json:{data}});
  });
}
(async () => {
  const browser = await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--no-sandbox"]});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:946}, permissions:["clipboard-read","clipboard-write"]});
    await configure(context);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(origin);
    const table = page.getByRole("table",{name:"Feature comparison across four signing products"});
    await table.waitFor();
    assert.deepEqual(await table.getByRole("columnheader").allTextContents(),["Zep docx","SignWell","Docusign","Dropbox Sign"]);
    assert.equal(await page.locator("#comparison").getByRole("combobox").count(),0);
    assert.equal(await table.locator("td.zep-column").count(),7);
    await page.locator("#comparison").screenshot({path:"dev-client/.redesign-cache/browser/comparison-preview.png", style:".marketing-header{visibility:hidden!important}"});
    for (const width of [320,375,390,430,640,768,1024,1280,1440,1920]) {
      await page.setViewportSize({width,height:946});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), "overflow at " + width);
    }
    const header = page.getByRole("banner").locator(".site-width");
    const footer = page.locator("footer");
    const footerBrandRow = footer.locator(":scope > div.site-width");
    assert.equal((await header.boundingBox()).width,(await footerBrandRow.boundingBox()).width);
    const strip = footer.getByRole("region",{name:"Developer tools"});
    await strip.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll(".showcase-items:not([aria-hidden]) img")).every(image=>image.complete && image.naturalWidth > 0));
    const track = strip.locator(".showcase-track");
    assert.equal(await track.evaluate(element=>getComputedStyle(element).animationPlayState),"running");
    assert.equal(await footer.getByRole("button",{name:/Pause logo animation|Resume logo animation/}).count(),0);
    await strip.hover();
    assert.equal(await track.evaluate(element=>getComputedStyle(element).animationPlayState),"paused");
    await strip.focus();
    await page.mouse.move(4,4);
    assert.equal(await track.evaluate(element=>getComputedStyle(element).animationPlayState),"paused");
    await page.locator("#developers a").first().focus();
    assert.equal(await track.evaluate(element=>getComputedStyle(element).animationPlayState),"running");
    console.log("Logo rail passed");
    const templateRail = page.getByRole("region",{name:"Sample agreement templates"});
    const templateTrack = templateRail.locator(".showcase-track");
    await templateRail.hover();
    assert.equal(await templateTrack.evaluate(element=>getComputedStyle(element).animationPlayState),"paused");
    const template = templateRail.getByRole("button",{name:/Employment agreement/});
    await template.focus();
    await page.mouse.move(4,4);
    assert.equal(await templateTrack.evaluate(element=>getComputedStyle(element).animationPlayState),"paused");
    await template.press("Enter");
    await page.getByRole("dialog").getByRole("heading",{name:"Employment agreement",level:2}).waitFor();
    await page.keyboard.press("Escape");
    console.log("Template rail passed");
    const cases = page.locator("#solutions");
    await cases.getByRole("tab",{name:"Legal",exact:true}).click();
    const panel = cases.getByRole("tabpanel");
    await panel.getByRole("heading",{name:"Non-disclosure agreement"}).waitFor();
    const box = await panel.boundingBox();
    assert(Math.abs(box.x + box.width / 2 - 960) < 3);
    for (const [device, width] of [["desktop",1440],["mobile",390]]) {
      await page.setViewportSize({width,height:946});
      await footer.screenshot({path:"dev-client/docs/ui-redesign/footer-"+device+".png",animations:"disabled",style:".marketing-header{visibility:hidden!important}"});
    }
    await page.setViewportSize({width:1440,height:946});

    console.log("Centered Use Cases passed");
    const developer = page.locator("#developers");
    await developer.getByRole("tab",{name:"GraphQL",exact:true}).click();
    assert(await developer.getByRole("tabpanel").locator('code [data-syntax="keyword"]').count() >= 1);
    await developer.getByRole("button",{name:"Copy request"}).click();
    await developer.getByRole("button",{name:"Copied",exact:true}).waitFor();
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^query AgreementStatus/);
    const linePositions = await developer.getByRole("tabpanel").locator("pre").first().locator(".code-line").evaluateAll(lines=>lines.map(line=>line.getBoundingClientRect().top));
    assert(linePositions.every((y,i)=>i===0 || y>linePositions[i-1]), "request should display one line per row");
    await developer.screenshot({path:"dev-client/.redesign-cache/browser/api-preview.png", style:".marketing-header{visibility:hidden!important}"});
    console.log("Developer samples passed");
    await page.goto(origin+"/settings/profile");
    await page.getByRole("heading",{name:"Profile",exact:true}).waitFor();
    assert(await page.locator("#workspace-sidebar").isVisible());
    assert.equal(await page.locator("#workspace-sidebar").evaluate(element=>getComputedStyle(element).position),"sticky");
    assert.equal(await page.getByRole("navigation",{name:"Account settings sections"}).count(),0);
    await page.locator("#workspace-sidebar").getByRole("link",{name:"Active sessions"}).click();
    await page.waitForURL("**/settings/sessions");
    const activeSubLink = page.locator("#workspace-sidebar").getByRole("link",{name:"Active sessions"});
    const activeRow = activeSubLink.locator("..");
    await page.waitForFunction(()=>document.querySelector("#workspace-sidebar li[data-progress=current]")?.innerText==="Active sessions");
    assert.equal(await activeSubLink.getAttribute("aria-current"),"page");
    assert.equal(await activeSubLink.evaluate(link=>getComputedStyle(link).backgroundColor),"rgba(0, 0, 0, 0)");
    assert.deepEqual(await activeRow.locator("..").locator(":scope > li").evaluateAll(rows=>rows.map(row=>row.dataset.progress ?? "")),["passed","passed","current",""]);
    await page.setViewportSize({width:390,height:844});
    assert(await page.getByRole("button",{name:"Open workspace navigation"}).isVisible());
    await page.getByRole("button",{name:"Open workspace navigation"}).click();
    await page.getByRole("dialog").getByRole("link",{name:"Profile"}).click();
    await page.waitForURL("**/settings/profile");
    await page.goto(origin+"/settings/security");
    console.log("Profile sidebar passed");
    await page.getByRole("link",{name:"Forgot your current password?"}).click();
    await page.waitForURL("**/settings/security/recover");
    const steps = page.getByRole("list",{name:"Authentication progress"});
    assert.equal(await steps.locator("li").count(),3);
    assert.equal(await page.getByLabel("Email address",{exact:true}).getAttribute("readonly"),"");
    await page.getByRole("button",{name:"Request reset code"}).click();
    async function enterCode(code) {
      for (const [i,digit] of Array.from(code).entries()) await page.getByRole("textbox",{name:"Digit "+(i+1),exact:true}).fill(digit);
      await page.getByRole("button",{name:"Verify and continue"}).click();
    }
    await enterCode("123456");
    await page.getByRole("heading",{name:"Choose a new password"}).waitFor();
    await page.getByLabel("New password",{exact:true}).fill("This is a new password!");
    await page.getByLabel("Confirm new password",{exact:true}).fill("This is a new password!");
    await page.getByRole("button",{name:"Update password"}).click();
    await page.getByRole("heading",{name:"Password updated",exact:true}).waitFor();

    await page.goto(origin+"/settings/security");
    console.log("In-panel recovery passed");
    assert.equal(await steps.locator("li").count(),2);
    await page.getByLabel("Current password",{exact:true}).fill("This is the old password!");
    await page.getByLabel("New password",{exact:true}).fill("This is a new password!");
    await page.getByLabel("Confirm new password",{exact:true}).fill("This is a new password!");
    await page.getByRole("button",{name:"Send verification code"}).click();
    await enterCode("000000");
    await page.getByText("That code is incorrect or expired. Check your email and try again.",{exact:true}).waitFor();
    await enterCode("123456");
    await page.getByRole("heading",{name:"Password updated",exact:true}).waitFor();
    assert.deepEqual(errors,[]);

    const reduced = await browser.newContext({reducedMotion:"reduce"});
    await configure(reduced);
    const reducedPage = await reduced.newPage();
    await reducedPage.goto(origin);
    assert.equal(await reducedPage.getByRole("region",{name:"Developer tools"}).locator(".showcase-track").evaluate(element=>getComputedStyle(element).animationName),"none");
    assert.equal(await reducedPage.getByRole("button",{name:"Pause logo animation"}).isVisible(),false);
    console.log("10 widths, comparison, footer gutters, hover/focus motion and reduced motion, centered use cases, syntax and clipboard, settings navigation, and both in-panel password flows passed.");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});