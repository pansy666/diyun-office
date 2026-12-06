"""Generate the Word downloads from the same article data the app retrieves."""
import json
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent
data = json.loads((ROOT / "knowledge.json").read_text(encoding="utf-8-sig"))


def new_document(title, intro):
    doc = Document()
    page = doc.sections[0]
    page.page_width, page.page_height = Inches(8.5), Inches(11)
    page.top_margin = page.bottom_margin = page.left_margin = page.right_margin = Inches(1)
    for name, size in [("Normal", 12), ("Title", 19), ("Heading 1", 15), ("Heading 2", 12)]:
        style = doc.styles[name]
        style.font.name = "Times New Roman"
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
        style.paragraph_format.line_spacing = 1.1
        style.paragraph_format.space_after = Pt(6)
    title_style = doc.styles["Title"]
    for border in title_style.element.xpath("./w:pPr/w:pBdr/w:bottom"):
        border.getparent().remove(border)
    doc.core_properties.title = title
    doc.core_properties.author = "智能办公agent"
    doc.add_heading(title, 0)
    doc.add_paragraph(f'{data["version"]}　虚构公司演示资料')
    doc.add_paragraph(intro)
    return doc


output = ROOT / "knowledge"
output.mkdir(exist_ok=True)
for filename, title, intro in [
    ("office-policies.docx", "办公制度与凭证清单", "用于演示费用报销、请假及会议申请的办理和审批。金额、日期与材料由申请人核对。报销按授权条款自动处理或转交主管，请假和会议由主管审批。"),
    ("office-cases.docx", "模拟历史审批案例", "以下为虚构单据及处理记录。使用时先核对现行条款，再参考类似案例的处理与补件要求。"),
]:
    document = new_document(title, intro)
    for source in data["documents"]:
        if source["file"] != filename:
            continue
        if source["type"] != "模拟案例":
            document.add_heading(source["title"], 1)
        for article in source["sections"]:
            document.add_heading(article["id"] + "　" + article["title"], 2)
            document.add_paragraph(article["text"])
    document.save(output / filename)

