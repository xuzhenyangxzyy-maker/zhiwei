# -*- coding: utf-8 -*-
"""生成《知味 ZhiWei 项目计划书》DOCX —— 作为路演 PPT 与演讲稿的事实底稿"""
import sys
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

sys.stdout.reconfigure(encoding="utf-8")
OUT = r"D:\黑客松\docs\知味_项目计划书_v3.docx"
FONT = "微软雅黑"
RED = RGBColor(0x8F, 0x2F, 0x1D)
GREY = RGBColor(0x7A, 0x6E, 0x60)
GREEN = RGBColor(0x2F, 0x54, 0x45)

doc = Document()
st = doc.styles["Normal"]
st.font.name = FONT
st.font.size = Pt(10.5)
st.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
st.paragraph_format.space_after = Pt(4)
st.paragraph_format.line_spacing = 1.3

for name, size in (("Heading 1", 16), ("Heading 2", 13), ("Heading 3", 11.5)):
    s = doc.styles[name]
    s.font.name = FONT
    s.font.size = Pt(size)
    s.font.color.rgb = RED
    s.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    s.paragraph_format.space_before = Pt(12)
    s.paragraph_format.space_after = Pt(5)

sec = doc.sections[0]
sec.left_margin = sec.right_margin = Cm(2.2)
sec.top_margin = sec.bottom_margin = Cm(2.0)


def rich(parts, indent=False, align=None, space_before=None, size=None):
    p = doc.add_paragraph()
    if indent:
        p.paragraph_format.left_indent = Cm(0.7)
    if align:
        p.alignment = align
    if space_before is not None:
        p.paragraph_format.space_before = Pt(space_before)
    for text, bold, color in parts:
        r = p.add_run(text)
        r.bold = bold
        if color:
            r.font.color.rgb = color
        if size:
            r.font.size = Pt(size)
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def para(text, bold=False, color=None, indent=False, size=None):
    return rich([(text, bold, color)], indent=indent, size=size)


def bullet(text, color=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    if color:
        r.font.color.rgb = color
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def numbered(text):
    p = doc.add_paragraph(style="List Number")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.font.name = FONT
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return p


def table(headers, rows, widths=None, note=None):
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
    if note:
        p = doc.add_paragraph()
        r = p.add_run(note)
        r.font.size = Pt(8.5)
        r.font.color.rgb = GREY
        r.font.name = FONT
        r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


# =====================================================================
# 封面
# =====================================================================
doc.add_paragraph()
doc.add_paragraph()
rich([("知味 ZhiWei", True, RED)], align=WD_ALIGN_PARAGRAPH.CENTER, size=30)
rich([("项目计划书", True, None)], align=WD_ALIGN_PARAGRAPH.CENTER, size=20)
doc.add_paragraph()
rich([("把知乎上的中医食疗经验，换成海外用户买得到、做得出的做法", False, GREY)],
     align=WD_ALIGN_PARAGRAPH.CENTER, size=11)
doc.add_paragraph()
doc.add_paragraph()
table(["项", "内容"], [
    ["项目名称", "知味 ZhiWei（项目名：五味知食）"],
    ["参赛赛事", "知乎黑客松 S3 · 湾区共创季 · 澳门高校站"],
    ["参赛赛道", "AI 出海 · 出海工具箱"],
    ["团队", "五味 Five Flavors（5 人）"],
    ["文档版本", "v3.0 · 与当前可运行产品一致"],
    ["文档用途", "决赛路演 PPT 与演讲稿的事实底稿；对外统一的数字口径"],
], widths=[3.4, 13.6])
doc.add_page_break()

# =====================================================================
doc.add_heading("一、项目摘要", level=1)
para("知味是一个「中医食疗经验的跨文化适配产品」。用户用中文或英文说一句自己的状态，"
     "系统把它翻译成一套可执行的日常饮食做法——用的是他在当地超市买得到的食材，"
     "而且每一条结论都能点回知乎原帖。", bold=True)

doc.add_heading("1.1 一句话讲清", level=2)
rich([("输入　", True, GREY), ("「每天都很累，爬两层楼就喘，说话都没什么力气」", False, None)])
rich([("理解　", True, GREY), ("不是某个病，是「气虚方向」；并且告诉用户「为什么这么理解」", False, None)])
rich([("输出　", True, GREY), ("三道用当地买得到的食材就能做的方子 + 每条的依据与原帖链接", False, None)])

doc.add_heading("1.2 三个数字", level=2)
table(["指标", "当前值", "含义"], [
    ["内容库", "64 条方案 / 29 个证型 / 44 条来源", "全部过抽检、可溯源"],
    ["理解覆盖", "中文口语 35/35 命中；英文 18/20", "用户不必会说中医词"],
    ["地区适配", "52 个在用食材中 31 个有本地替代", "覆盖北美 / 欧洲 / 亚太 / 日本 / 中东"],
], widths=[3.4, 7.6, 6.0])

doc.add_heading("1.3 与常见做法的区别", level=2)
para("市面上做「AI + 健康内容」的路径基本是：让模型直接生成。我们的做法相反——"
     "模型只做抽取与判定，不做创作；判定不通过时让它自己改一稿，然后永远由人签字。")
rich([("一句话：AI 在我们这里不是作者，是编辑。", True, GREEN)])

# =====================================================================
doc.add_heading("二、问题与机会", level=1)
doc.add_heading("2.1 三道断层", level=2)
table(["断层", "具体表现", "我们的解法"], [
    ["语言断层", "「湿气重」「上火」直译过去没人懂；用户也不知道自己属于哪一类", "把生活话翻译成方向，并解释「为什么这么理解」"],
    ["食材断层", "鲜淮山、茯苓、陈皮、银耳——Tesco / Whole Foods 货架上没有", "每个方向给当地替代品，并注明去哪买、买不到用什么"],
    ["信任断层", "短视频娱乐化、带货混杂；通用模型会编", "每条结论附知乎原帖；每条方案有抽检记录与签字人"],
], widths=[2.8, 8.2, 6.0])

doc.add_heading("2.2 机会窗口", level=2)
bullet("存量：海外华侨华人数量以千万计，他们听得懂「上火」，却买不到薏米")
bullet("增量：海外 Z 世代对 wellness / clean eating / 草本茶饮的兴趣上升，但读不懂中医术语")
bullet("技术：长文语料的抽取能力 + 结构化输出，第一次让「隐性经验」可以低成本规模化")

doc.add_heading("2.3 为什么是现在、为什么是知乎", level=2)
para("知乎的问答机制迫使答主把「体感成因 → 配伍逻辑 → 操作细节 → 避坑禁忌」写完整，"
     "这种长文论证密度是抽取结构化条目的前提。短视频给不了，电商评论给不了，通用模型的语料里也没有。")

# =====================================================================
doc.add_heading("三、产品方案", level=1)
doc.add_heading("3.1 两条用户通道", level=2)
table(["通道", "给谁", "给什么"], [
    ["华侨通道", "懂理念、缺食材的海外华人", "直接给本地超市的平替方案（原名 + 替代 + 去哪买）"],
    ["探索通道", "零基础、想尝试东方养生的本地用户", "用人话解释 + 适配当地厨房（烤箱、破壁机、不煲汤）的做法"],
], widths=[2.8, 6.4, 7.8])

doc.add_heading("3.2 四个入口（都已上线可跑）", level=2)
table(["入口", "场景", "说明"], [
    ["描述状态", "有具体不适，或只是「状态不对」", "说人话即可，中文英文都行"],
    ["热榜", "没什么不舒服，就想看看别人吃什么", "按地区分榜，每道标明属于哪一类、谁要慎用"],
    ["地区切换", "关心「我在哪、买得到什么」", "9 个国家 + 其他国家可选；影响食材替代"],
    ["饮食过滤", "素食 / 清真 / 不吃牛肉 / 坚果过敏 / 自定义", "过滤后明确告知「已过滤掉几条」"],
], widths=[2.8, 6.6, 7.6])

doc.add_heading("3.3 输出长什么样", level=2)
para("每条方案包含：为什么这么吃、食材与用量、做法步骤、频次、什么情况别吃、"
     "什么情况该就医、慎用食材提示、以及分级的依据（L1 目录 / L3 团队资料 / L4 知乎原帖）。")
rich([("设计原则：宁可少给一条，也不给一条说不清出处的。", True, GREEN)])

# =====================================================================
doc.add_heading("四、技术架构", level=1)
table(["层", "做什么", "谁在做"], [
    ["数据层", "知乎站内检索取原帖；官方接口核验原帖是否还在", "API（不是模型）"],
    ["抽取层", "直答模型把长文抽成结构化条目（食材 / 做法 / 禁忌 / 来源）", "模型"],
    ["审核层", "规则抽检六项 → AI 复核五项 → AI 返修 → 人工签字", "规则 + 模型 + 人"],
    ["产品层", "中英双语、地区替代、饮食过滤、热榜、打印", "规则 + 数据"],
], widths=[2.6, 10.4, 4.0])

doc.add_heading("4.1 用到的知乎能力（三个接口，各司其职）", level=2)
table(["接口", "用途", "为什么必须是它"], [
    ["zhihu_search", "按主题取 5 条原帖（作者、点赞、正文）", "只有站内检索能拿到社区原始讨论"],
    ["chat/completions（zhida-fast-1p5）", "把长文抽成结构化 JSON 条目", "长文理解 + 稳定结构化输出"],
    ["question_answers", "逐条核验原帖是否还存在", "**不靠猜、不靠爬**，用官方数据判死链"],
], widths=[4.4, 6.6, 6.0])

doc.add_heading("4.2 工程细节（成本与稳定性）", level=2)
bullet("复核每批 8 条，避免单次请求过长导致输出截断")
bullet("被限流（HTTP 429）时退避 15 秒 → 40 秒重试，不中断整轮")
bullet("内容指纹缓存：内容没变过的条目不重判；当前缓存 82 条")
bullet("因此一轮全量复核约 8 次模型调用，日常维护只需 0–2 次")
bullet("模型层可替换：知乎直答或任意 OpenAI 兼容端点，一个环境变量切换")

# =====================================================================
doc.add_heading("五、AI 治理（本项目最核心的差异）", level=1)
doc.add_heading("5.1 四道闸门", level=2)
table(["闸门", "判什么", "当前数据"], [
    ["① 规则抽检（六项）", "可点回原帖 / 医疗红线 / 安全性 / 可信度 / 重复 / 完整性", "89 条：56 过 / 26 待看 / 7 不过"],
    ["② AI 复核（五项）", "引用对不对得上 / 合规 / 重复 / 禁忌够不够 / 可信", "22 过 / 41 待看 / 26 不过"],
    ["③ AI 自动返修", "按审核意见改一版（只许改文本，不许动食材与用量），改完再审", "27 条返修，其中 10 条转为通过"],
    ["④ 人工签字", "可改文字、可换来源、可驳回；不署名不能发布", "待审 76 条；驳回即永久拦截"],
], widths=[3.4, 9.0, 4.6])

doc.add_heading("5.2 三条不可越的线", level=2)
rich([("三不：", True, RED), ("不就诊、不开方、不涉医疗。急重症与红旗症状（发麻、心悸、便血等）直接提示就医。", False, None)])
rich([("三必：", True, RED), ("定位必降级为科普；输出必过合规滤镜（医疗词 + 饮食禁忌）；结论必附原帖溯源。", False, None)])
rich([("一条自我约束：", True, RED), ("死链不自动删方案，降级为「待补」并进入人工队列——用户可以接受内容有更新，不能接受内容悄悄消失。", False, None)])

doc.add_heading("5.3 为什么这套治理是护城河", level=2)
para("所有「AI 生成内容」的产品都会遇到同一个问题：模型会胡说，你怎么办？"
     "我们的答案是把它关进四道闸门，并且每一道都留痕、可复查、可追到签字人。"
     "这不是成本，这是别人无法在短时间内复制的能力。")

# =====================================================================
doc.add_heading("六、数据与评测", level=1)
table(["维度", "数值", "说明"], [
    ["内容库", "64 方案 / 29 证型 / 44 来源", "全部已发布，可溯源"],
    ["来源可用性", "审计 63 条：可引用 50 / 不可引用 13", "用官方接口逐条核验存活"],
    ["中英完整度", "64/64 条方案字段齐全", "英文不是机翻，是人工校过的口径"],
    ["中文理解覆盖", "35 / 35 条口语说法命中", "「爬两层楼就喘」这类生活话"],
    ["英文理解覆盖", "18 / 20", "另 2 条判到更贴的体质方向，属正确性可接受偏差"],
    ["地区替代覆盖", "52 个在用食材中 31 个有本地替代", "6 个地区桶"],
    ["人工待审", "76 条", "队列公开，随时可查"],
], widths=[3.6, 7.2, 6.2])

doc.add_heading("6.1 已知边界（主动交代）", level=2)
bullet("热榜中的点赞与评论为演示数据，真实版本依赖线上用户累积")
bullet("知乎专栏文章无法用官方接口核验存活，界面标注「无法核验」，需人工点开")
bullet("英文理解覆盖的是常见说法，俚语仍会漏；需用线上日志持续补词")
bullet("内容规模仍偏小（64 条），策略是「少而可审」，不做「多而不可审」的库")

# =====================================================================
doc.add_heading("七、竞争分析", level=1)
table(["对比维度", "翻译软件", "通用大模型", "内容平台", "知味 ZhiWei"], [
    ["核心逻辑", "字面替换", "泛化生成", "娱乐化带货", "从长文抽取 + 跨文化重构"],
    ["海外可执行", "低（译出名字也买不到）", "中低（理想化食谱）", "低（默认国内电商）", "高（对齐当地超市与厨具）"],
    ["可信与溯源", "无", "幻觉风险", "广告混杂", "每条附原帖 + 抽检记录"],
    ["合规", "易直译病名", "无去医疗化", "夸大功效常见", "内置合规闸门 + 免责声明"],
    ["可验证性", "无", "无", "无", "**可出示抽检明细与签字人**"],
], widths=[3.2, 3.4, 3.4, 3.4, 3.6])

# =====================================================================
doc.add_heading("八、落地路径与商业可能", level=1)
doc.add_heading("8.1 近期（0–3 个月）", level=2)
bullet("把内容库扩到 150–200 条，重点补地区替代与英文口语覆盖")
bullet("邀请海外中医诊所/健康机构试用，收集真实使用反馈")
bullet("把「内容流水线」抽成可复用工具链（换领域即可复用审核层）")

doc.add_heading("8.2 中期（3–12 个月）", level=2)
table(["路径", "对象", "交付形态"], [
    ["B 端白标", "海外中医诊所、健康管理机构、亚超", "内容中台：他们缺的不是流量，是能审过的内容"],
    ["选品数据合作", "本地亚超 / 生鲜电商", "只输出「哪些食材被需求」的数据，不做出货与导流"],
    ["订阅/增值", "C 端高频用户", "地区包、体质档案、家庭多账号"],
], widths=[3.2, 6.4, 7.4])
para("我们坚持不做电商导流：不加微信、不带货、不做代购。产品的价值在「可验证的内容」，不在流量变现。",
     color=GREY)

# =====================================================================
doc.add_heading("九、团队", level=1)
table(["角色", "负责", "对应交付"], [
    ["队长 / 产品与演讲", "产品定义、路演、对外口径", "计划书、PPT、演讲稿"],
    ["中医顾问", "证型判定、禁忌与人群风险、终审签字", "抽检结论、返修意见"],
    ["数据与后端", "抽取流水线、审核链路、数据治理", "64 条可溯源内容库"],
    ["前端与体验", "双语界面、地区适配、热榜", "可运行的产品 demo"],
    ["内容与设计", "文案、来源整理、视觉", "内容质量与呈现"],
], widths=[3.6, 7.4, 6.0])

# =====================================================================
doc.add_heading("十、风险与应对", level=1)
table(["风险", "应对"], [
    ["AI 幻觉 / 内容出错", "四道闸门 + 人工签字 + 可追到人；错误可回滚（保留上一版）"],
    ["数据授权与版权", "只引用公开讨论并回链原帖，不搬全文；走知乎开放平台接口"],
    ["医疗合规", "三不三必；红旗症状直接转就医提示；不做诊断、不给剂量"],
    ["内容规模不足", "先做深（少而可审），再由 AI 抽取+人工复检扩量，不牺牲审核"],
    ["用户从哪来", "先服务华侨与亚超场景，再做 B 端白标；不做投放驱动的增长"],
], widths=[4.6, 12.4])

# =====================================================================
doc.add_heading("附录 A：术语与口径说明", level=1)
table(["说法", "含义"], [
    ["方向 / 证型", "中医对一类身体状态的归类，本项目只做饮食方向，不做诊断"],
    ["L1 / L3 / L4 依据", "L1 官方目录、L3 团队整理资料、L4 社区经验（知乎原帖）"],
    ["抽检六项", "可点回原帖、医疗红线、安全性、可信度、重复、完整性"],
    ["四道闸门", "规则抽检 → AI 复核 → AI 返修 → 人工签字"],
], widths=[4.4, 12.6])

doc.add_heading("附录 B：这份计划书怎么用", level=1)
table(["用于", "怎么取"], [
    ["PPT 的「问题页」", "取 2.1 三道断层（每条配一句解法）"],
    ["PPT 的「定位页」", "取 3.1 两条通道 + 三不原则"],
    ["PPT 的「技术架构页」", "取第四章四层 + 三个知乎接口"],
    ["PPT 的「AI 治理页」", "取 5.1 四道闸门的表（含数字）"],
    ["PPT 的「实测数字页」", "取第六章表"],
    ["演讲稿", "按第一章摘要 + 第五章治理 + 第六章数字组织，5 分钟"],
    ["Q&A", "第七、八、十章可直接作为竞品、商业、风险问题的答案"],
], widths=[5.0, 12.0])

doc.save(OUT)
print("已生成:", OUT)
