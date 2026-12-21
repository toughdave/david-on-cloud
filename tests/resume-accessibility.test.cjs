const { execFileSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

// Use the same pypdf installation as the public résumé audit. A marked flag
// alone does not establish a reading order or connect links to their labels.
test('the public résumé and printable case studies expose ordered text, bookmarks and labelled PDF links', () => {
    execFileSync('python3', ['-c', String.raw`
import json
import re
from pathlib import Path
from pypdf import PdfReader


def data(name):
    return json.loads(Path("js", name + ".json").read_text(encoding="utf-8"))


def check_document(path, headings, link_count):
    reader = PdfReader(path, strict=True)
    catalog = reader.trailer["/Root"]
    page, = reader.pages
    assert catalog["/Lang"] == "en-CA" and catalog["/MarkInfo"]["/Marked"].value, path
    assert catalog["/ViewerPreferences"]["/DisplayDocTitle"].value and reader.metadata.title, path
    assert page["/Tabs"] == "/S", path
    tree = catalog["/StructTreeRoot"]
    nums = tree["/ParentTree"]["/Nums"]
    parents = dict(zip(nums[::2], nums[1::2]))
    blocks = parents[page["/StructParents"]]
    roles = [ref.get_object()["/S"] for ref in blocks]
    assert roles[0] == "/H1" and roles.count("/H1") == 1, path
    assert roles.count("/H2") == len(headings), path
    assert [entry.title for entry in reader.outline] == headings, path

    ordered = []
    def walk(ref):
        node = ref.get_object()
        if node.get("/Type") == "/OBJR":
            return
        if node.get("/S") == "/LI":
            assert [k.get_object()["/S"] for k in node["/K"]] == ["/Lbl", "/LBody"], path
        for kid in node["/K"]:
            if isinstance(kid, int):
                assert blocks[kid] == ref, path
                ordered.append(kid)
            else:
                walk(kid)
    walk(tree["/K"][0])
    assert ordered == list(range(len(blocks))), path
    marks = [(args[1]["/MCID"], args[0]) for args, op in page.get_contents().operations if op == b"BDC"]
    assert marks == list(enumerate(roles)), path
    assert roles.count("/Link") == len(page["/Annots"]) == link_count, path
    for ref in page["/Annots"]:
        annotation = ref.get_object()
        link = parents[annotation["/StructParent"]].get_object()
        assert link["/S"] == "/Link" and link["/Alt"] == annotation["/Contents"], path
        assert link["/Alt"] and annotation["/A"]["/URI"], path
        assert link["/K"][1].raw_get("/Obj") == ref, path
    # Verify actual decoded characters rather than relying on a console code page.
    text = page.extract_text()
    assert "\ufffd" not in text + reader.metadata.title + reader.metadata.subject, path
    if "/Lbl" in roles:
        assert reader.metadata.subject == "Résumé | Application Support Analyst", path
        assert text.count("•") == roles.count("/Lbl"), path
        assert all(term in text for term in ("Ticket queues", "incident triage", "troubleshooting",
                                             "SLA", "PowerShell", "Git", "ticketing system")), path
        dates = []
        def check_date(run, cm, tm, font, size):
            if re.fullmatch(r"[A-Za-z]+ [0-9]{4} - [A-Za-z]+ [0-9]{4}", run.strip()):
                assert font["/BaseFont"].endswith("ArialMT") and size == 11, (path, run, font, size)
                dates.append(run.strip())
        page.extract_text(visitor_text=check_date)
        assert len(dates) == roles.count("/H3"), path
    return roles, " ".join(text.split())


roles, text = check_document(data("hero")["resumePath"].lstrip("/"),
                             ["Profile", "Technical skills", "Experience", "Education"],
                             2 + len(data("contact")["socialLinks"]))
assert roles.count("/H3") == len(data("experience")["entries"])
assert "/Lbl" in roles
assert "Cloud Computing (coursework)" in text

cases = [p for p in data("projects")["projects"] if p.get("pdf", "").startswith("docs/case-studies/")]
assert cases
for case in cases:
    sections = []
    for block in Path(case["link"]).read_text(encoding="utf-8").split("\n## ")[1:]:
        title, body = block.strip().split("\n", 1)
        if title != "Related material":
            sections.append((title, " ".join(body.split())))
    _, text = check_document(case["pdf"], [title for title, _ in sections], 2)
    for title, body in sections:
        assert body in text, (case["pdf"], title)
`], { cwd: path.resolve(__dirname, '..') });
});
