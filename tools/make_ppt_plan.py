# -*- coding: utf-8 -*-
"""生成《PPT 修改方案》"""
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


def para(text, bold=False, color=None, indent=False, size=None):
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


def rich(parts, indent=False):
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


def bullet(text):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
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
doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("《决赛 PPT》修改方案")
r.font.size = Pt(20)
r.bold = True
r.font.name = FONT
r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
p2 = doc.add_paragraph()
p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p2.add_run("对象：五味知食_知乎黑客松S3_Pitch.pptx（12 页 · 13.33×7.5 in · 含 1 段视频）\n"
               "立场：AI 黑客松 · AI 出海赛道 —— 评委先看「用了什么 AI」，再看「讲得好不好」")
r.font.size = Pt(10)
r.font.color.rgb = GREY
r.font.name = FONT
r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
doc.add_paragraph()

doc.add_heading("一、整体判断", level=1)
para("故事线是完整的：问题 → 场景 → 市场 → 定位 → 能力 → 流程 → 为什么知乎 → 对比 → 合规 → 结尾。", bold=True)
para("但有四个结构性问题，不解决会在决赛扣分：")
table(["#", "问题", "为什么扣分"], [
    ["1", "全片只有一句 AI「AI 统一处理生成结构化词典」，且是被动语态",
     "AI 黑客松里，评委找不到技术含量"],
    ["2", "P6 / P7 / P8 三页在讲同一件事（三层翻译 / 四模块 / 四步闭环）",
     "5 分钟里连续三页同构，注意力在第三页掉，且吃掉 90 秒"],
    ["3", "品牌名与产品不一致：PPT 写「五味知食 FiveFlavors AI」，产品界面写「知味 ZhiWei」",
     "评委打开 demo 会以为拿错东西"],
    ["4", "页码混乱（03 页标 02、09 页标 08、缺 01/07），每页还挂着一个空 TABLE 形状",
     "细节暴露完成度"],
], widths=[1.2, 9.3, 6.5])

doc.add_heading("二、建议的新页序（12 页 → 11 页 + 3 张备用）", level=1)
table(["新序", "页", "原页", "动作"], [
    ["1", "封面", "P1", "改副标题 + 补「知味 ZhiWei」+ 补「现场可试用」"],
    ["2", "目录", "P2", "六章重排，页码统一"],
    ["3", "三座大山", "P3", "改错字，每条下面加一句解法"],
    ["4", "三层翻译（定位）", "P6 前移", "从第 6 位提到第 4 位：问题之后立刻给定位"],
    ["5", "市场与时机", "P5", "换标题，换证据（海外侧），数字标来源"],
    ["6", "视频", "P4", "加标题条，视频页前后各留一句口播"],
    ["7", "一条真实输入走完四步", "P8 改写", "换成真实案例走查"],
    ["8", "AI 四道闸门", "P11 拆出", "把质量保障升级为 AI 治理页（新增内容）"],
    ["9", "技术架构", "新增", "四层架构图，标清「模型 / 规则 / 人」"],
    ["10", "为什么非知乎不可", "P9", "补一行技术实现"],
    ["11", "对比 + 实测数字", "P10 合并", "加「可验证性」列 + 数字"],
    ["12", "三不三必", "P11 原", "合规页保留，滤镜项与产品对齐"],
    ["13", "结尾", "P12", "口号 + 现场动作"],
    ["备用", "四大模块 / 抽检明细截图 / Q&A 备份", "P7", "评委追问技术时翻"],
], widths=[1.6, 6.0, 4.0, 5.4])
para("注：上表是 13 主 + 备用，比现在多一页。若压回 12 页，把「对比 + 实测数字」并进「为什么非知乎不可」。", color=GREY)

doc.add_heading("三、逐页修改建议", level=1)
pages = [
    ("P1 封面", "改", [
        ("副标题 26pt 压成一句：「用 AI 把知乎上的食疗经验，换成你楼下超市买得到的做法」", GREEN),
        ("加一行「知味 ZhiWei · 五味队出品」，解决品牌不一致", GREEN),
        ("右下角加「现场可打开链接试用」——评委记住的是「有真东西」", GREEN),
        ("删掉 19pt 那行长说明（信息过载），或并进副标题", GREY),
    ]),
    ("P2 目录", "改", [
        ("六章：01 问题 / 02 定位 / 03 市场 / 04 一条输入走完 / 05 为什么非知乎不可 / 06 护栏与实测", GREEN),
        ("「功能构想」全部改成「产品实现」——决赛还写「构想」等于说没做", RED),
        ("页码统一重排", GREEN),
    ]),
    ("P3 三大问题", "小改", [
        ("「难道只有药材可以达到条理的效果吗」→ 错字改「调理」，并改成陈述句", RED),
        ("三座大山每条下面加一行灰字解法：「→ 我们做术语翻译」「→ 我们做本地平替」「→ 我们每条附原帖」", GREEN),
        ("Emma 场景保留，这是全片最好的一段叙事", GREEN),
    ]),
    ("P4 视频", "小改", [
        ("加标题条：「一位伦敦用户的 30 秒」", GREEN),
        ("视频最后 3 秒加字幕：「她需要的不是药，是能执行的替代」", GREEN),
        ("删掉这页上的空 TABLE 形状", RED),
    ]),
    ("P5 市场", "改", [
        ("标题「当今时代人们对健康更加重视」太空，换「六千万人懂上火，却买不到薏米」", GREEN),
        ("证据换成海外侧：海外中医诊所数量 / 亚超增长 / 知乎话题浏览量，三选一并标来源", RED),
        ("「占海外中医养生市场 50%+」来源不明 —— 删掉或标「据公开报道」", RED),
    ]),
    ("P6 三层翻译", "前移 + 小改", [
        ("位置从第 6 提到第 4（问题之后马上给定位）", GREEN),
        ("加一句口号：「我们不翻译病名，我们翻译生活方式」", GREEN),
        ("底部「不看病·不开方·不涉医疗」保留 —— 这是护身符", GREEN),
    ]),
    ("P7 四大模块", "降级为备用页", [
        ("与 P8 重复，正文不要它", RED),
        ("「五维结构化抽取」这种技术文档式表述观众记不住，若保留改成「听懂 → 找依据 → 换食材 → 过合规」", GREY),
    ]),
    ("P8 四步闭环", "重写", [
        ("换成真实走查：左边用户原话截图「每天都很累，爬两层楼就喘……」", GREEN),
        ("中间：判定「气虚方向」+ 三条本地替代（燕麦 / 山药 / 红枣）", GREEN),
        ("右边：依据条（知乎原帖 × N、已抽检）", GREEN),
        ("底部一行小字：「这条链路现场可以跑一遍」", GREEN),
    ]),
    ("P9 为什么知乎", "小改", [
        ("论证方向对，但只停在「知乎内容好」", RED),
        ("加一行技术实现：检索接口取原帖 → 直答模型抽成结构化条目 → 官方接口复核原帖是否还在", GREEN),
        ("这一行把「非知乎不可」从内容偏好升级成技术依赖", GREEN),
    ]),
    ("P10 对比表", "改", [
        ("加一列「可验证性」：别人「无」，我们「每条可点回原帖 + 出示抽检记录」", GREEN),
        ("「极高 / 中低」这类形容词换成可数数字（例：可引用来源 50 / 63）", GREEN),
        ("表格 30 个单元格文字 12–14pt 偏小，建议砍到 3 个维度", GREY),
    ]),
    ("P11 三不三必", "小改", [
        ("这是第二强的一页，几乎不动", GREEN),
        ("过敏原滤镜写的是 Gluten / Nut / Halal，产品实际是「素食 / 清真 / 不吃牛肉 / 坚果过敏」——对齐", RED),
        ("可加一句实话：「库里没有坚果类食材时，我们会直接告诉用户这项不影响结果」", GREEN),
    ]),
    ("P12 结尾", "小改", [
        ("口号保留「让东方五味走进世界厨房」", GREEN),
        ("加一行下一步动作：「现在扫码/打开链接就能试，后台抽检记录也开放给评委看」", GREEN),
    ]),
]
for name, tag, items in pages:
    doc.add_heading(name + "　（" + tag + "）", level=3)
    for text, color in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(text)
        if color == RED:
            r.font.color.rgb = RED
        elif color == GREEN:
            r.font.color.rgb = GREEN
        else:
            r.font.color.rgb = GREY
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

doc.add_heading("四、必须新增的三页（AI 黑客松的硬通货）", level=1)

doc.add_heading("新增页 A：技术架构（放在「为什么知乎」之前）", level=2)
table(["层", "做什么", "谁在做"], [
    ["数据层", "知乎站内检索取原帖；官方接口核验原帖存活", "API（不是模型）"],
    ["抽取层", "直答模型把长文抽成结构化条目（食材/做法/禁忌/来源，JSON）", "模型"],
    ["审核层", "规则抽检六项 → AI 复核五项 → AI 返修 → 人工签字", "规则 + 模型 + 人"],
    ["产品层", "中英双语、地区替代、饮食过滤、热榜", "规则 + 数据"],
], widths=[2.6, 10.4, 4.0])
rich([("版式建议：一条自上而下的四层漏斗，右侧用三种颜色标「模型 / 规则 / 人」。", False, GREY)])
rich([("一句话解说：「模型只在第二层和第三层出现，且每次都要被规则和人夹住。」", True, GREEN)])

doc.add_heading("新增页 B：AI 四道闸门（替代现在笼统的「质量保障」）", level=2)
table(["闸门", "判什么", "真实数字（可当场展示）"], [
    ["① 规则抽检六项", "可点回原帖 / 医疗红线 / 安全性 / 可信度 / 重复 / 完整性", "89 条：56 过 / 26 待看 / 7 不过"],
    ["② AI 复核五项", "引用对不对得上 / 合规 / 重复 / 禁忌够不够 / 可信", "22 过 / 41 待看 / 26 不过"],
    ["③ AI 自我返修", "判不过的让模型按意见改一版，只许改文本，不许动食材和用量", "27 条返修，10 条翻盘"],
    ["④ 人工签字", "改文字 / 换来源 / 驳回；不署名不能发布", "76 条待审，驳回即永久拦截"],
], widths=[3.4, 9.2, 4.4])
rich([("这一页是决赛唯一的护城河展示。别人的「AI 生成」是终点，我们的只是初稿。", True, RED)])

doc.add_heading("新增页 C：实测数字（可并入对比页）", level=2)
table(["指标", "数值", "怎么来的"], [
    ["方案 / 证型 / 来源", "64 / 29 / 44", "生产库（每条都过四道闸门）"],
    ["来源可用性", "可引用 50 / 不可引用 13", "调知乎官方接口逐条核验存活"],
    ["会话理解覆盖", "35 / 35 条中文口语说法命中", "「爬两层楼就喘」这类生活话"],
    ["英文理解覆盖", "18 / 20 条英文说法命中", "另 2 条判到更贴的体质方向"],
    ["地区食材替代", "31 / 52 个食材 × 6 个地区", "北美/欧洲/亚太/日本/中东/通用"],
    ["AI 调用成本", "全量复核 8 次直答；缓存后日常 0–2 次", "内容指纹缓存 + 429 退避"],
], widths=[4.0, 6.4, 6.6])

doc.add_heading("五、视觉与版式规范（一眼能看出的完成度）", level=1)
table(["项", "现状", "改成"], [
    ["正文字号", "正文 16–20pt，部分 9–10pt 页脚与标注", "正文 ≥20pt，副文 ≥16pt，页脚 ≥10pt"],
    ["每页字数", "P3/P6/P7 单页 150+ 字", "每页 ≤80 字，剩下交给口播"],
    ["空形状", "12 页每页挂一个空 TABLE", "全部删除（投影时会露出边框）"],
    ["页码", "混乱（缺 01/07）", "统一右下，1–13 连续"],
    ["页脚品牌", "每页都有长署名，占一行", "缩成「五味知食 · 知乎黑客松 S3」"],
    ["配色", "品牌红 #B03E27 已统一", "保持；但对比页 5 列建议减少到 4 列"],
], widths=[3.2, 7.6, 6.2])

doc.add_heading("六、备用页清单（放在正片之后，评委追问才翻）", level=1)
for t in [
    "四大核心模块（P7 原文）——被问技术细节时翻",
    "抽检明细截图（一条方案：规则六项 + AI 五项 + 来源存活）——被问「你们怎么保证准确」时翻",
    "后台截图（AI 抽取 + 人工复检 + 签字）——被问「能演示吗」时翻",
    "热榜截图（分地区排序不同）——被问「没有症状的人怎么用」时翻",
]:
    bullet(t)

doc.add_heading("七、和演讲稿的对齐表", level=1)
table(["PPT 页", "演讲稿对应段", "秒数"], [
    ["P1 封面", "开场自我介绍 + 一句话产品", "15"],
    ["P3 三座大山", "三座大山 + 三句解法", "30"],
    ["P5 市场", "六千万华侨 + Z 世代", "20"],
    ["P6 定位", "两条通道 + 只做科普", "20"],
    ["P4 视频", "「看一位伦敦用户」+ 54 秒", "54"],
    ["P8 四步", "真实输入走完四步", "60"],
    ["P11 四道闸门", "四道闸门 + 27 条返修里的 10 条", "40"],
    ["P9 为什么知乎", "非知乎不可 + 三接口", "20"],
    ["P10 对比", "可验证性 + 64/29/44", "20"],
    ["P12 结尾", "口号 + 现场可试", "20"],
], widths=[4.6, 9.4, 2.4])

doc.save(r"D:\黑客松\docs\PPT修改方案.docx")
print("已生成：PPT修改方案.docx")
