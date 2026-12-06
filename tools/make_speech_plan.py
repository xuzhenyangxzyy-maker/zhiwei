# -*- coding: utf-8 -*-
"""分别生成两份修改方案：演讲稿 / PPT"""
import sys
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

sys.stdout.reconfigure(encoding="utf-8")

RED = RGBColor(0x8F, 0x2F, 0x1D)
GREY = RGBColor(0x7A, 0x6E, 0x60)
GREEN = RGBColor(0x2F, 0x54, 0x45)
FONT = "微软雅黑"


def new_doc(title, subtitle):
    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(10.5)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    st.paragraph_format.space_after = Pt(4)
    st.paragraph_format.line_spacing = 1.25
    for name, size in (("Heading 1", 15), ("Heading 2", 12.5), ("Heading 3", 11)):
        s = doc.styles[name]
        s.font.name = FONT
        s.font.size = Pt(size)
        s.font.color.rgb = RED
        s.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
        s.paragraph_format.space_before = Pt(10)
        s.paragraph_format.space_after = Pt(4)
    sec = doc.sections[0]
    sec.left_margin = sec.right_margin = Cm(2.2)
    sec.top_margin = sec.bottom_margin = Cm(2.0)

    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(title)
    r.font.size = Pt(20)
    r.bold = True
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    p2 = doc.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p2.add_run(subtitle)
    r.font.size = Pt(10)
    r.font.color.rgb = GREY
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    doc.add_paragraph()
    return doc


def para(doc, text, bold=False, color=None, indent=False, size=None):
    p = doc.add_paragraph()
    if indent:
        p.paragraph_format.left_indent = Cm(0.6)
    r = p.add_run(text)
    r.bold = bold
    if color:
        r.font.color.rgb = color
    if size:
        r.font.size = Pt(size)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def rich(doc, parts, indent=False):
    p = doc.add_paragraph()
    if indent:
        p.paragraph_format.left_indent = Cm(0.6)
    for text, bold, color in parts:
        r = p.add_run(text)
        r.bold = bold
        if color:
            r.font.color.rgb = color
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def bullet(doc, text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def table(doc, headers, rows, widths=None):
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
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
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
            r.font.name = FONT
            r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    if widths:
        total = sum(widths)
        scale = (17.0 / total) if total > 17.0 else 1.0
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w * scale)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


# =====================================================================
# 文档一：演讲稿
# =====================================================================
d1 = new_doc("《决赛演讲稿》修改方案",
             "对象：黑客送五味知食决赛演讲稿.docx（5 分钟 / 含 54 秒视频）\n"
             "立场：这是 AI 黑客松，不是通用创业赛")

d1.add_heading("一、先看三个硬伤", level=1)

table(d1, ["#", "硬伤", "后果"], [
    ["1", "AI 只出现一句「AI 统一处理生成结构化词典」，且是被动语态",
     "AI 黑客松里，评委听不出你们的技术含量"],
    ["2", "写着「链接失效则对应食谱自动删除」——产品实际不自动删",
     "被追问「凭什么删用户看过的内容」就是硬伤"],
    ["3", "980 字 ÷ 246 秒 = 239 字/分钟（正常 180–200）",
     "现场会赶、会秃噜，重点句读不出来"],
], widths=[1.2, 8.5, 7.3])

para(d1, "另外还有一处一致性问题：稿子里叫「五味知食」，产品界面叫「知味 ZhiWei」。"
         "评委打开 demo 会看到另一个名字。", color=GREY)

d1.add_heading("二、时间账（必须压缩）", level=1)
table(d1, ["项", "数值", "说明"], [
    ["总时长", "300 秒", ""],
    ["视频", "54 秒", "不可压缩"],
    ["口播余量", "246 秒", ""],
    ["现稿字数", "约 980 字", ""],
    ["按 246 秒读完", "≈ 239 字/分钟", "太快，重点句会糊"],
    ["建议压到", "760–820 字", "190 字/分钟，留 15 秒给停顿和翻页"],
    ["删哪里", "P7 四大模块整段 + P9 一半", "共约 180 字，见第三节"],
], widths=[4.2, 5.5, 7.3])

d1.add_heading("三、逐段修改（10 处）", level=1)

segs = [
    ("① 开场（P1）",
     "今天带来的产品叫做五味知食，一款面向海外用户的跨文化中医食疗适配助手。",
     "我们的产品叫知味 ZhiWei，项目名五味知食。它只做一件事：把知乎上的中医食疗经验，"
     "换成海外用户楼下超市买得到、厨房做得出的做法。",
     "补品牌一致性；「只做一件事」比「跨文化适配助手」好懂十倍。"),
    ("② 三座大山（P3）",
     "外国人想学食疗，面临三座大山：看不懂……做不了……信不过……",
     "三座大山：看不懂——脾虚、湿气像天书；做不了——买不到薏米、用不惯砂锅；"
     "信不过——短视频碎片化、带货混杂。我们一个一个拆：翻译术语、替换食材、每条附原帖。",
     "问题段结尾就把解法抛出去，后面不再重复铺陈。"),
    ("③ 社会数据（P5）",
     "海外华侨超过 6000 万……占海外中医养生市场 50%+……",
     "海外华侨华人超过六千万——他们听得懂「上火」，却在当地买不到薏米。"
     "同时海外 Z 世代对东方养生的兴趣在涨。这两群人是同一件事的两端：都需要一次翻译。",
     "去掉来源不明的 50%（评委一问就露），换成可感的对比。"),
    ("④ 定位（P6）",
     "我们设置两条通道……四大核心模块……最终输出一张包含认知转化、本地化实操和溯源避坑的食疗科普卡片。",
     "两条通道：华侨通道直接给本地超市的平替；探索通道为零基础用户准备科普卡。"
     "定位始终是——只做日常饮食科普，不看病、不开方、不涉医疗。",
     "删掉四大模块（交给 PPT 画面），口播只留定位。这句省 90 字。"),
    ("⑤ 升级段（最关键，P11）",
     "三层质量保障：三源词典、定时更新、人工审查……链接失效则对应食谱自动删除。",
     "决赛我们把质量做成了四道闸门，每一道都留痕：规则抽检六项、AI 复核五项、"
     "AI 自己返修、最后人工签字。特别说一句：AI 判不过的我们不直接丢，"
     "先让它按审核意见改一版再判一次——27 条返修里有 10 条就是这么救回来的。"
     "死链也不自动删，降级进队列等人补。",
     "① 删掉「自动删除」这句风险话；② 四道闸门替代三层；"
     "③ 说出「AI 自己改稿」这个别人没有的动作——这是全场最值钱的 40 秒。"),
    ("⑥ 用户反馈（P8 后）",
     "用户拿到食谱后可以点赞反馈，高频使用的食谱反过来升级我们的数据库和推荐算法。",
     "用户点赞、评论、分享之后，热度高的方子会自动排到人工复检队列的前面——"
     "用得越多，它被审得越严。我们还做了按地区的热榜，没不舒服的人也能进来逛。",
     "把「反馈闭环」落成具体动作（排队优先级 + 热榜），并补上新增的无症状入口。"),
    ("⑦ 为什么知乎（P9）",
     "为什么非知乎不可？知乎长文沉淀了答主完整的推理论证……对比翻译软件和通用大模型，"
     "我们在海外可执行性和合规安全性上全面占优。",
     "为什么非知乎不可？只有知乎的问答机制逼着答主把「为什么这么吃、什么体质会踩雷」写完整。"
     "技术上我们是检索接口取原帖、直答模型抽成条目、再调官方接口复核原帖还在不在。"
     "翻译软件只换词，通用模型会编，我们每条都能点回去。",
     "把「非知乎不可」从内容偏好升级成技术依赖；这里点出三个知乎 AI 接口。"),
    ("⑧ AI 主张（必须新增，约 15 秒）",
     "（原文没有）",
     "还有一句想说清楚：AI 在我们这里不是作者，是编辑。它抽取、它复核、它改稿，"
     "但最后签字的永远是人。所以我们的 AI 内容不是终点，只是初稿。",
     "AI 黑客松的必答题：AI 会胡说，你们怎么办。这 15 秒是直接给答案。"),
    ("⑨ 结尾（P12）",
     "五味五人，能力互补。中医出海不能只靠翻译。",
     "五味五人，能力互补。中医出海不能只靠翻译——要靠翻译之后还能被验证。"
     "知味 ZhiWei，用外国人的语言理解中医，用外国人的食材实践中医。",
     "结尾把「可验证」再钉一次。"),
    ("⑩ 收尾",
     "我们是五味队，谢谢大家。",
     "我们是五味队，谢谢大家。（停顿一秒，指一下屏幕）现在这个链接就能试。",
     "给评委一个散会后可以做的动作。"),
]
for where, old, new, why in segs:
    d1.add_heading(where, level=3)
    rich(d1, [("原文　", True, GREY), ("「" + old + "」", False, None)])
    rich(d1, [("改成　", True, GREEN), ("「" + new + "」", False, None)])
    rich(d1, [("理由　", True, RED), (why, False, None)])

d1.add_heading("四、改写后的完整稿（可直接粘贴，共约 800 字）", level=1)
para(d1, "【标记说明】[翻页] 指提示切换 PPT；[视频] 播放 54 秒；〔〕内为秒数与时控提示，不念出来。",
     color=GREY)

script = [
    ("[P1 封面] 〔0:00–0:15〕", ""),
    ("各位评委老师好，我是澳城大五味队队长朱品丞。我们的产品叫知味 ZhiWei，项目名五味知食。", ""),
    ("它只做一件事：把知乎上的中医食疗经验，换成海外用户楼下超市买得到、厨房做得出的做法。", ""),

    ("[P3 三座大山] 〔0:15–0:45〕", ""),
    ("中医食疗出海，最大障碍不在药材，在认知。三座大山：看不懂——脾虚、湿气像天书；"
     "做不了——买不到薏米，也用不惯砂锅；信不过——短视频碎片化，带货混杂。", ""),
    ("我们一个一个拆：翻译术语、替换食材、每条附原帖。", ""),

    ("[P5 市场] 〔0:45–1:05〕", ""),
    ("这不是个例。海外华侨华人超过六千万——他们听得懂「上火」，却在当地买不到薏米。"
     "同时海外 Z 世代对东方养生的兴趣在涨。这两群人是同一件事的两端：都需要一次翻译。", ""),

    ("[P6 定位] 〔1:05–1:25〕", ""),
    ("所以产品里是两条通道：华侨通道直接给本地超市的平替；探索通道为零基础用户准备科普卡。"
     "定位始终是——只做日常饮食科普，不看病、不开方、不涉医疗。", ""),

    ("[P4 视频] 〔1:25–2:19〕", ""),
    ("这样的困境具体什么样？看一位伦敦用户。", ""),
    ("[视频 54 秒]", ""),
    ("她看到了价值，却卡在语言和食材上。这就是我们要解的那道题。", ""),

    ("[P8 四步真实案例] 〔2:19–3:19〕", ""),
    ("举个真实的例子。用户输入：「每天都很累，爬两层楼就喘，说话都没什么力气。」", ""),
    ("系统先听懂——这不是某个病，是气虚方向；再找依据——去知乎检索原帖并抽成结构；"
     "然后换食材——把「黄芪」换成当地买得到的燕麦和山药；最后过合规——不说疗效、不留剂量、附上原帖。", ""),
    ("四步走完，是一张能直接照着买的卡片，不是一段读起来很美的话。", ""),

    ("[P11 四道闸门] 〔3:19–3:59〕", ""),
    ("怎么保证它不胡说？我们做了四道闸门，每道都留痕。", ""),
    ("第一，规则抽检六项：能不能点回原帖、有没有医疗红线、食材在不在目录里。"
     "第二，AI 复核五项：引用对不对得上、有没有重复、禁忌写没写够。"
     "第三，AI 自己返修——判不过的我们不直接丢，让模型按审核意见改一版再判，27 条返修里有 10 条就是这么救回来的。"
     "第四，人工签字：改文字、换来源、驳回都行，不署名不能上线。", ""),

    ("[P9 为什么知乎] 〔3:59–4:19〕", ""),
    ("为什么非知乎不可？只有知乎的问答机制，逼着答主把「为什么这么吃、什么体质会踩雷」写完整。"
     "技术上我们是：检索接口取原帖、直答模型抽成条目、再调官方接口复核原帖还在不在。", ""),

    ("[P10 对比] 〔4:19–4:39〕", ""),
    ("翻译软件只换词，通用模型会编，内容平台真假难辨。我们这一列多一样东西：可验证。"
     "目前 64 条方案、29 个证型、44 条来源，每条都能点回去，也都有抽检记录。", ""),

    ("[AI 主张] 〔4:39–4:52〕", ""),
    ("最后一句想说清楚：AI 在我们这里不是作者，是编辑。它抽取、它复核、它改稿，"
     "但最后签字的永远是人。所以我们的 AI 内容不是终点，只是初稿。", ""),

    ("[P12 结尾] 〔4:52–5:00〕", ""),
    ("五味五人，能力互补。中医出海不能只靠翻译——要靠翻译之后还能被验证。"
     "知味 ZhiWei，用外国人的语言理解中医，用外国人的食材实践中医。谢谢大家。", ""),
]

for line, _ in script:
    if line.startswith("["):
        p = d1.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        r = p.add_run(line)
        r.bold = True
        r.font.color.rgb = RED
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    elif line:
        para(d1, line, indent=True)

d1.add_heading("五、必须说到位的三句（评委只记得住三句）", level=1)
for s in [
    "「我们不翻译病名，我们翻译一种能被验证的吃法。」",
    "「AI 不是作者，是编辑——它抽取、复核、改稿，最后签字的永远是人。」",
    "「别人的 AI 内容是终点，我们的 AI 内容只是初稿。」",
]:
    rich(d1, [("· ", True, RED), (s, True, GREEN)])

d1.add_heading("六、口播禁用词与替换", level=1)
table(d1, ["别说", "改成"], [
    ["治疗 / 疗效 / 治愈 / 根治", "饮食方向 / 调理思路 / 有人反馈"],
    ["处方 / 剂量 / 一天几克", "怎么吃 / 多少量（烹饪口径）"],
    ["药 / 药材（泛指时）", "食材 / 药食同源食材"],
    ["包治 / 一定有效 / 立刻见效", "传统上认为 / 很多人觉得"],
    ["代替就医", "有不适请就医，我们只做饮食参考"],
    ["中医理论（口播少用）", "传统饮食经验"],
], widths=[8.0, 9.0])

d1.add_heading("七、临场提示", level=1)
for t in [
    "不要在开场念产品全称，先念「知味」两个字，评委会更容易记住。",
    "讲到「四道闸门」时放慢，这是全场唯一别人抄不走的内容。",
    "视频前那句「看一位伦敦用户」要提前半秒说，别等画面出来才开口。",
    "如果时间已经超了：砍掉「为什么知乎」那段，直接跳 AI 主张和结尾。",
    "被问到答不上来的技术细节，就说「这块是我们同学负责的，他今天在，可以会后详细给您」——不要硬编。",
]:
    bullet(d1, t)

d1.save(r"D:\黑客松\docs\演讲稿修改方案.docx")
print("已生成：演讲稿修改方案.docx")
