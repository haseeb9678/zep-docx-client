const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const origin = process.env.ZEP_UI_ORIGIN || "http://localhost:4200";
const output = path.resolve(__dirname, "../../docs/ui-redesign");
const owner = { id:"a0000000-0000-4000-8000-000000000001", firstName:"Maya", lastName:"Chen", email:"maya@example.test", emailVerifiedAt:"2026-12-01T00:00:00Z", avatarUrl:null };
const id = "a0000000-0000-4000-8000-000000000002";
const now = "2026-12-08T00:00:00Z";
const recipient = { id:"signer", name:"Eli Morgan", email:"eli@example.test", role:"SIGNER", status:"PENDING", signingOrder:1 };
const doc = { id, title:"Internship agreement", subject:"Please review and sign", status:"DRAFT", signingMode:"SEQUENTIAL", creatorId:owner.id, recipients:[recipient], createdAt:now, updatedAt:now, currentRevisionId:null, structuralVersion:1, configurationVersion:1, document:{ id:"document", sourceAssetId:"pdf", name:"Internship agreement.pdf", pageCount:1, fields:[] } };
const reported = [];
function fixturePdf() {
  const stream = "BT /F1 21 Tf 52 700 Td (INDEPENDENT CONSULTING AGREEMENT) Tj /F1 11 Tf 0 -34 Td (Prepared for Eli Morgan) Tj 0 -34 Td (This sample agreement is provided for interface verification.) Tj 0 -20 Td (Project scope, milestones, and delivery dates are listed below.) Tj 0 -56 Td (Recipient signature) Tj ET";
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream"];
  let pdf = "%PDF-1.4\n", offsets = [0];
  objects.forEach((object, i) => { offsets.push(pdf.length); pdf += (i+1) + " 0 obj\n" + object + "\nendobj\n"; });
  const xref = pdf.length;
  pdf += "xref\n0 6\n0000000000 65535 f \n" + offsets.slice(1).map(n => String(n).padStart(10,"0") + " 00000 n \n").join("") + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  return pdf;
}
const statuses = [{status:"DRAFT",count:3},{status:"SENT",count:2},{status:"IN_PROGRESS",count:2},{status:"FINALIZING",count:1},{status:"COMPLETED",count:4}];
const info = { recipient, revisionId:"revision", revisionNumber:1, title:doc.title, senderName:"Maya Chen", consentRequired:false, consentAccepted:true, consentPolicyVersion:"1", document:{ name:doc.document.name,pageCount:1 }, permissions:{ canView:true,canEditDraftFields:true,canSubmit:true,canDecline:true,canApprove:false }, progress:{ requiredFields:1, completedRequiredFields:0 } };
const field = { fieldId:"sample-signature", recipientId:recipient.id, type:"SIGNATURE", label:"Signature", pageNumber:1, x:.12,y:.36,width:.32,height:.06,required:true,readOnly:false,assignedToViewer:true,valueSource:"MANUAL",status:"DRAFT" };
const pdfResponse = { downloadUrl:origin+"/__redesign_fixture.pdf", expiresAt:"2030-01-01T00:00:00Z" };
async function main() {
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({executablePath:"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--no-sandbox","--disable-gpu"]});
  try {
    const context = await browser.newContext({reducedMotion:"reduce",colorScheme:"light",acceptDownloads:true});
    let authenticated = false, requireOtp = false;
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.href === pdfResponse.downloadUrl) return route.fulfill({body:fixturePdf(),contentType:"application/pdf"});
      if (url.origin === origin) return route.continue();
      const headers = {"access-control-allow-origin":origin,"access-control-allow-credentials":"true","access-control-allow-methods":"POST,GET,OPTIONS","access-control-allow-headers":"*"};
      if (request.method() === "OPTIONS") return route.fulfill({status:204,headers});
      if (url.pathname === "/health") return route.fulfill({json:{status:"ok"},headers});
      let body;
      try {body = request.postDataJSON();} catch {}
      const op = body?.operationName || body?.query?.match(/(?:mutation|query)\s+(\w+)/)?.[1];
      const pageInfo = {hasNextPage:false,endCursor:null};
      const payload = {
        RefreshToken: {refreshToken:{accessToken:"fixture",user:owner}},
        Me:{me:owner}, EnvelopeDetail:{envelope:doc},
        MyEnvelopes:{myEnvelopes:{items:[doc],pageInfo,totalCount:1}},
        MyTemplates:{myTemplates:{items:[{id:"template",name:"New hire agreement",subject:"Welcome",status:"ACTIVE",updatedAt:now,signingMode:"SEQUENTIAL",configurationVersion:1}],pageInfo}},
        RequestFileDownload:{requestFileDownload:pdfResponse},
        ExchangeSigningInvitation:{exchangeSigningInvitation:{signingCredential:"fixture-signing-credential",revisionId:"revision",revisionRecipientId:"signer"}},
        SigningContext:{signingContext:info}, SigningFields:{signingFields:[field]}, SigningDocumentDownloadUrl:{signingDocumentDownloadUrl:pdfResponse},
      };
      if (op === "MyEnvelopeDashboard") {
        const range = body.variables.range;
        const days = Array.from({length:Math.round((Date.parse(range.through)-Date.parse(range.from))/86400000)+1},(_,i)=>({day:new Date(Date.parse(range.from)+i*86400000).toISOString().slice(0,10),created:i%7 === 0 ? 2 : 0,sent:i%7===0 ? 1 : 0, completed:i%14===0 ? 1 : 0}));
        reported.push(["dashboard",range]);
        payload[op] = {myEnvelopeDashboard:{total:12,issued:9,completed:4,templateCount:1,durationSamples:4,averageCompletionHours:28,statuses,days}};
      }
      if (op === "SignIn") {
        reported.push(["sign-in", requireOtp ? "unverified" : "verified"]);
        if (!requireOtp) authenticated = true;
        payload[op] = {signIn:requireOtp ? {session:null,challenge:{challengeId:"a0000000-0000-4000-8000-000000000005",emailDeliveryStatus:"QUEUED"}} : {session:{accessToken:"fixture",user:owner,emailDeliveryStatus:"NOT_SENT"},challenge:null}};
      }
      if ((!authenticated && op === "RefreshToken") || !payload[op]) return route.fulfill({headers,json:{errors:[{message:"Fixture operation unavailable",extensions:{code:"UNAUTHENTICATED",statusCode:401}}]}});
      return route.fulfill({headers,json:{data:payload[op]}});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const widths = [320,375,390,430,640,768,1024,1280,1440,1920];
    async function checkWidths(name) {
      for (const width of widths) {
        await page.setViewportSize({width,height:950});
        await page.waitForTimeout(90);
        const actual = await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth));
        assert(actual <= width+1, name+" overflows at "+width+" to "+actual);
      }
      reported.push([name,widths]);
    }
    async function shot(name, fullPage=false) {
      for (const [device,width,height] of [["desktop",1440,1000],["mobile",390,844]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(()=>scrollTo(0,0));
        await page.waitForTimeout(200);
        await page.screenshot({path:path.join(output,name+"-"+device+".png"),fullPage});
      }
    }
    async function go(url) {const response=await page.goto(origin+url); assert(response?.ok(), url+" "+response?.status());}
    await page.setViewportSize({width:1440,height:1000});
    await go("/");
    await page.locator("h1").waitFor();
    await checkWidths("landing");
    await shot("landing");
    await page.getByRole("button",{name:"Open navigation"}).click();
    const mobileNav = page.getByRole("navigation",{name:"Mobile site navigation"});
    await mobileNav.getByRole("button",{name:"Product"}).click();
    await mobileNav.getByRole("link",{name:/Explore the demo/}).waitFor();
    await mobileNav.getByRole("button",{name:"Solutions"}).click();
    assert.equal(await mobileNav.getByRole("button",{name:"Product"}).getAttribute("aria-expanded"),"false");
    await page.keyboard.press("Escape");
    await page.getByRole("navigation",{name:"Footer navigation"}).getByRole("button",{name:"Resources"}).click();
    await page.getByRole("navigation",{name:"Footer navigation"}).getByRole("link",{name:"Accessibility"}).waitFor();
    await page.getByRole("button",{name:"Accessibility preferences"}).click();
    await page.getByRole("button",{name:"Increase text size"}).click();
    await page.getByRole("button",{name:"dark",exact:true}).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(()=>document.documentElement.classList.contains("dark")),true);
    await page.reload();
    await page.getByRole("button",{name:"Accessibility preferences"}).click();
    await page.getByText("112.5%",{exact:true}).waitFor();
    await page.getByRole("button",{name:"Reset all preferences"}).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Launch demo"}).click();
    await page.getByRole("button",{name:"Use sample PDF"}).click();
    await page.getByRole("button",{name:"Maya Chen",exact:true}).click();
    await page.getByRole("button",{name:"Eli Morgan",exact:true}).click();
    await page.getByRole("button",{name:"Continue",exact:true}).click();
    await page.getByRole("button",{name:"Below name",exact:true}).click();
    await page.getByRole("button",{name:"Review",exact:true}).click();
    await page.getByRole("button",{name:"Send demo agreement"}).click();
    assert.equal(await page.getByRole("button",{name:"Sign as Eli Morgan"}).isEnabled(),false);
    await page.getByRole("button",{name:"Sign as Maya Chen"}).click();
    await page.getByRole("button",{name:"Sign as Eli Morgan"}).click();
    await page.getByRole("button",{name:"View downloads"}).click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button",{name:"Signed PDF",exact:true}).click()]);
    assert.equal(download.suggestedFilename(),"sample-agreement.pdf");
    reported.push(["demo","sequential signing and local PDF download"]);
    for (const url of ["/developers","/accessibility","/login","/signup","/forgot-password","/reset-password","/verify-email","/oauth/callback","/completed","/robots.txt","/sitemap.xml"]) await go(url);
    requireOtp = true;
    await go("/login");
    await page.getByLabel("Email address").fill("eli@example.test");
    await page.locator("#password").fill("test-password");
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await page.getByText("Verification code",{exact:true}).waitFor();
    await context.clearCookies();
    await page.evaluate(()=>sessionStorage.clear());
    requireOtp = false;
    await go("/login?next=%2Fdashboard");
    await page.getByLabel("Email address").fill("maya@example.test");
    await page.locator("#password").fill("test-password");
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await page.waitForURL("**/dashboard");
    await page.getByRole("heading",{name:"Welcome, Maya"}).waitFor();
    await page.getByText("Total envelopes",{exact:true}).waitFor();
    await page.locator(".recharts-area").first().waitFor({state:"attached"});
    await checkWidths("dashboard");
    await shot("dashboard");
    await page.getByRole("combobox",{name:"Period"}).click();
    await page.getByRole("option",{name:"Custom range"}).click();
    await page.getByLabel("From",{exact:true}).fill("2026-12-02");
    await page.getByLabel("Through",{exact:true}).fill("2026-12-08");
    await page.getByRole("button",{name:"Apply range"}).click();
    await page.waitForTimeout(400);
    assert(reported.some(([key,value])=>key==="dashboard" && (Date.parse(value.through)-Date.parse(value.from))/86400000===6));
    await page.keyboard.press("Control+k");
    await page.getByRole("dialog").getByRole("link",{name:"Draft documents"}).click();
    const filter = page.getByRole("combobox",{name:"Status"});
    await filter.waitFor();
    assert.match(await filter.innerText(),/Draft/);
    await page.getByRole("table",{name:"Documents and signing status"}).waitFor();
    await checkWidths("documents");
    await shot("documents");
    await page.getByRole("button",{name:"Open workspace navigation"}).click();
    const sidebar = page.getByRole("dialog").getByRole("navigation",{name:"Workspace navigation"});
    await sidebar.getByRole("button",{name:"Settings"}).click();
    await sidebar.getByRole("link",{name:"Active sessions"}).waitFor();
    await page.keyboard.press("Escape");
    await go("/templates?create=1");
    await page.getByText("Create template",{exact:true}).waitFor();
    await go("/envelopes/"+id+"/prepare");
    await page.getByRole("button",{name:"Fit width"}).waitFor();
    await page.locator("canvas").first().waitFor({timeout:50000});
    await checkWidths("editor");
    await shot("editor");
    await page.getByRole("button",{name:"Fields",exact:true}).click();
    await page.getByLabel("Assign new field to").waitFor();
    await go("/sign/fixture-invitation");
    await page.getByRole("button",{name:"Start signing"}).click();
    await page.getByRole("heading",{name:doc.title}).waitFor();
    await page.locator("canvas").first().waitFor({timeout:50000});
    await checkWidths("signing");
    await shot("signing");
    await page.getByRole("button",{name:"Next required"}).click();
    await page.getByRole("button",{name:"Fill selected field"}).click();
    await page.getByRole("heading",{name:"Create your signature"}).waitFor();
    await page.getByRole("button",{name:"Draw",exact:true}).click();
    await page.getByLabel("Draw signature").waitFor();
    await page.getByRole("button",{name:"Upload",exact:true}).click();
    reported.push(["signature","opened type, draw, and upload controls"]);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(reported));
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
