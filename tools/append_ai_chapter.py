# -*- coding: utf-8 -*-
"""往《决赛路演材料修改建议》追加「AI 黑客松专项对齐」章节"""
import sys
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

sys.stdout.reconfigure(encoding="utf-8")
DOC = r"D:\黑客松\docs\决赛路演材料修改建议.docx"
doc = Document(DOC)

RED = RGBColor(0x8F, 0x2F, 0x1D)
GREY = RGBColor(0x7A, 0x6E, 0x60)
GREEN = RGBColor(0x2F, 0x54, 0x45)


def rich(parts, indent=False):
    p = doc.add_paragraph()
    if indent:
        p.paragraph_format.left_indent = Cm(0.6)
    for text, bold, color in parts:
        r = p.add_run(text)
        r.bold = bold
        if color:
            r.font.color.rgb = color
        r.font.name = "微软雅黑"
        r._element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑")
    return p


def bullet(text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.font.name = "微软雅黑"
    r._element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑")
    return p


def table(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = ""
        p = c.paragraphs[0]
        r = p.add_run(h)
        r.bold = True
        r.font.size = Pt(9.5)
        r.font.name = "微软雅黑"
        r._element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑")
        shd = OxmlElement("w:shd")
        shd.set(qn("w:fill"), "F2ECE1")
        c._tc.get_or_add_tcPr().append(shd)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            r = p.add_run(str(v))
            r.font.size = Pt(9)
            r.font.name = "微软雅黑"
            r._element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑")
    if widths:
        total = sum(widths)
        scale = (17.0 / total) if total > 17.0 else 1.0
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w * scale)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


# =====================================================================
doc.add_page_break()
doc.add_heading("八、AI 黑客松专项对齐（这一章最该补）", level=1)

rich([("坦白说，前面七章的修改建议，把它们拿去投任何一个创业比赛都能用——这是问题。", True, RED)])
rich([("这是「知乎黑客松 · AI 出海赛道」。评委关心的第一件事不是排版，是："
       "你们真的用了 AI 吗？用的是不是知乎的 AI？技术含量在哪？"
       "现在两份材料里，AI 只出现在「AI 统一处理生成结构化词典」这一句，而且是被动语态。", False, None)])

doc.add_heading("8.1 你们手里有什么 AI 事实（这些现在一条都没讲）", level=2)
table(
    ["AI 能力", "我们实际做了什么", "证据（可现场展示）"],
    [
        ["知乎站内检索",
         "zhihu_search 按主题拉原帖（每主题 5 条），只取有作者、有点赞、有正文的真帖",
         "抽取结果里「素材 5 条 / 真原帖 5 条」"],
        ["知乎直答（LLM）",
         "chat/completions + zhida-fast-1p5，把长文抽成结构化食疗条目（JSON，含食材/做法/禁忌/来源）",
         "一次抽取约 20 秒出结果"],
        ["官方接口做核验",
         "question_answers 逐条验证「这条原帖还在不在」，而不是靠猜或爬",
         "12 条来源被判不可引用，界面标「原帖已删」"],
        ["AI 复核（五项）",
         "模型逐条判：引用是否对得上 / 合规 / 重复 / 禁忌够不够 / 可信",
         "89 条已判：22 通过 / 41 待看 / 26 不通过"],
        ["AI 自我返修",
         "判不过的，把审核意见喂回去让模型改一版（只许改文本，不许动食材和用量），改完再审",
         "27 条返修记录，10 条由不通过转为通过"],
        ["批量与成本控制",
         "每批 8 条，429 退避 15s→40s，内容指纹缓存（没变过的条目不重判）",
         "缓存 82 条 → 日常跑一轮只花 0–2 次直答"],
        ["模型可替换",
         "封装了统一模型层：知乎直答 / 任意 OpenAI 兼容端点，一个环境变量切换",
         "lib/llm.js"],
    ],
    widths=[3.6, 9.0, 4.6],
)

rich([("这一张表，比 PPT 里任何一句形容词都有说服力。建议直接做成 P9 之后的一页。", True, GREEN)])

doc.add_heading("8.2 你们的 AI 主张应该是一句话：我们不让模型直接生成方子", level=2)
rich([("现在稿子里的 AI 叙事是：「AI 统一处理生成结构化词典」。"
       "这句话技术上没错，但它把自己放进了「用模型生成内容」这一类——而这正是所有 AI 应用被质疑的地方。", False, None)])
rich([("你们真正做的事，恰好是反过来的：", True, RED)])
bullet("不让模型自由写方子，只让它从原帖里抽（grounded extraction）")
bullet("抽完再用规则核一遍（六项抽检：可点回原帖、医疗红线、安全性、可信度、重复、完整性）")
bullet("模型自己再判一遍（五项复核），判不过就自己改，改完再判")
bullet("最后一步永远是人签字，不署名不能发布")
rich([("这是一条「模型被关在笼子里」的流水线。在 AI 黑客松里，这比「我们用了大模型」高级得多——"
       "因为它回答的是所有评委都会问的那个问题：AI 会胡说，你们怎么办？", True, GREEN)])

doc.add_heading("8.3 需要新增的三页（AI 黑客松的硬通货）", level=2)
table(
    ["新页", "内容", "为什么 AI 黑客松必须有"],
    [
        ["P-A 技术架构一页图",
         "四层：知乎数据层（search / question_answers）→ 抽取层（直答 + JSON schema）→ "
         "审核层（规则六项 + AI 五项 + 返修）→ 产品层（双语 + 地区适配 + 热榜）。"
         "每层标注「模型 / 规则 / 人」三种角色。",
         "评委要判断技术含量，一页架构图比十句形容词有效"],
        ["P-B AI 治理一页（四道闸门）",
         "规则抽检 → AI 复核 → AI 返修 → 人签；配真实数字：89 条判定分布、27 条返修、10 条翻盘、76 条待审。",
         "这是你们唯一别人当场复制不了的东西"],
        ["P-C 评测一页",
         "① 转化层命中率：35/35 条中文口语说法；英文 18/20（另 2 条判到更贴的体质方向）。"
         "② 数据规模：64 方案 / 29 证型 / 44 来源，来源可引用 50 / 不可引用 13。"
         "③ 成本：一轮全量复核 8 次直答，缓存后日常 0–2 次。",
         "AI 项目没有评测数字，等于没做工程"],
    ],
    widths=[3.4, 9.4, 4.4],
)

doc.add_heading("8.4 和「知乎 + AI 出海」两条赛事线索的对应关系", level=2)
table(
    ["赛事关注点", "我们现在讲成了什么", "应该改成"],
    [
        ["用了知乎的 AI 能力",
         "「知乎上真实的食疗经验」——听起来像爬虫",
         "「知乎开放平台三件套：检索取原帖、直答抽结构、官方接口验存活」"],
        ["AI 的深度用法",
         "「AI 统一处理生成词典」——像是在用模型做数据清洗",
         "「模型只做抽取与判定，不做创作；判定不通过就让它自己返修」"],
        ["出海工具箱（赛道名）",
         "讲成一个 App（给海外用户看食谱）",
         "强调「这是一条可复用的内容流水线」：换掉食疗这件事，换成中药、茶饮、瑜伽饮食，审核层完全复用"],
        ["可验证性",
         "「每条附知乎原帖链接」",
         "「每条都有抽检记录：六项规则 + 五项 AI 判定 + 人工签字，现场可查」"],
        ["技术护城河",
         "「非知乎不可」——内容层面的偏好",
         "「非知乎不可」——技术上依赖长文论证密度做抽取；换来源需重做抽取层"],
    ],
    widths=[3.6, 6.6, 6.8],
)

doc.add_heading("8.5 现场必须有的一个「AI 时刻」", level=2)
rich([("现在 5 分钟里没有任何一段是「AI 正在工作」的画面。视频是剪辑的，流程是讲的，观众看不到模型在动。", False, None)])
rich([("建议在四步闭环那 60 秒里，插一个 20 秒的真机操作：后台 → AI 抽取 → 输入「便秘」→ 点开始 → 出结果。"
       "这 20 秒能证明三件事：AI 是真的、知乎 API 是真的、我们的后台是真的。", True, RED)])
rich([("风险与备案：如果现场网络不稳，事先录一段 20 秒屏录，作为备播；口播改成「这段是我们两分钟前跑的」。", False, GREY)])

doc.add_heading("8.6 三句可以背下来的话（评委只记得住三句）", level=2)
for s in [
    "「我们不翻译病名，我们翻译一种能被验证的吃法。」",
    "「AI 在我们这里不是作者，是编辑——它抽取、它复核、它改稿，最后签字的永远是人。」",
    "「别人的 AI 内容是终点，我们的 AI 内容只是初稿。」",
]:
    rich([("· ", True, RED), (s, True, GREEN)])

doc.save(DOC)
print("已追加第八章:", DOC)
