# -*- coding: utf-8 -*-
"""生成《产品说明计划书》提交版 v4 —— 对齐作品广场必交项：
   「阐述核心创作思路、整体技术实现方案，特别是项目与知乎社区生态的契合度与场景价值」"""
import sys
from docx import Document
from docx.shared import Pt, RGBColor, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

sys.stdout.reconfigure(encoding="utf-8")
OUT = r"D:\黑客松\docs\知味_产品说明计划书_提交版.docx"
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
for name, size in (("Heading 1", 15.5), ("Heading 2", 12.5), ("Heading 3", 11)):
    s = doc.styles[name]
    s.font.name = FONT
    s.font.size = Pt(size)
    s.font.color.rgb = RED
    s.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    s.paragraph_format.space_before = Pt(11)
    s.paragraph_format.space_after = Pt(4)

sec = doc.sections[0]
sec.left_margin = sec.right_margin = Cm(2.2)
sec.top_margin = sec.bottom_margin = Cm(2.0)


def rich(parts, indent=False, align=None, size=None, before=None):
    p = doc.add_paragraph()
    if indent:
        p.paragraph_format.left_indent = Cm(0.7)
    if align:
        p.alignment = align
    if before is not None:
        p.paragraph_format.space_before = Pt(before)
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


def para(text, bold=False, color=None, indent=False):
    return rich([(text, bold, color)], indent=indent)


def bullet(text, color=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    if color:
        r.font.color.rgb = color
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


# ---------------- 封面 ----------------
doc.add_paragraph()
rich([("知味 ZhiWei · 产品说明计划书", True, RED)], align=WD_ALIGN_PARAGRAPH.CENTER, size=24)
rich([("把知乎上的中医食疗经验，换成海外用户买得到、做得出的做法", False, GREY)],
     align=WD_ALIGN_PARAGRAPH.CENTER, size=11)
doc.add_paragraph()
table(["项", "内容"], [
    ["项目名称", "知味 ZhiWei（项目名：五味知食）"],
    ["参赛赛道", "AI × 出海"],
    ["参赛团队", "五味 Five Flavors（澳门城市大学）"],
    ["赛事", "知乎黑客松 S3 · 湾区共创季（澳门高校站）"],
    ["文档类型", "作品说明计划书（提交版）"],
    ["版本", "v4 · 对应 2026 年 12 月可运行版本"],
], widths=[3.4, 13.6])
rich([("体验链接见作品广场提交页；本文所有数字均来自当前可运行版本的实际数据。", False, GREY)], size=9)
doc.add_page_break()

# ---------------- 一 ----------------
doc.add_heading("一、核心创作思路", level=1)
para("知味把「知乎上的中医食疗经验」翻译成「海外用户今天就能执行的一顿饭」。", bold=True)
rich([("用户说　", True, GREY), ("「每天都很累，爬两层楼就喘，说话都没什么力气」", False, None)])
rich([("系统懂　", True, GREY), ("这不是某个病，是一类状态（气虚方向）；并告诉用户「我们为什么这么理解」", False, None)])
rich([("用户拿到　", True, GREY), ("三道用当地超市食材就能做的方子，每条附依据与原帖链接", False, None)])

doc.add_heading("1.1 一个判断：障碍不在药材，在翻译", level=2)
para("做中医出海，最常见的思路是「把药材卖出去」或「把术语翻译成英文」。"
     "但我们访谈下来，真正的卡点不是词，也不是货，而是三件连在一起的事：")
table(["断层", "用户的原话", "我们的做法"], [
    ["语言", "「他们说我是 dampness，那到底是什么意思？」", "把生活话翻译成一个方向，并解释依据"],
    ["食材", "「Tesco 里没有茯苓，也没有银耳」", "每个方向配当地替代品，写明买不到用什么"],
    ["信任", "「网上说法互相矛盾，还敢吃吗？」", "每条结论回链知乎原帖，每条方案有抽检记录"],
], widths=[2.2, 7.6, 7.2])
rich([("所以我们不做「翻译病名」，我们做「翻译一种能被验证的吃法」。", True, GREEN)])

doc.add_heading("1.2 一个取舍：AI 不创作，只做抽取与判定", level=2)
para("绝大多数 AI 内容产品的路径是：让模型直接生成。这条路在健康场景里走不通——模型会编，而用户会照着吃。")
para("我们的做法是把它反过来：模型只从知乎原帖里抽取、只按规则判定；判不过就让它自己改一稿；"
     "最后一步永远由人签字。这样 AI 是「编辑」，不是「作者」。")
rich([("这条原则决定了后面所有的技术选择，也是我们与同类作品最主要的区别。", True, RED)])

# ---------------- 二 ----------------
doc.add_heading("二、场景价值", level=1)
doc.add_heading("2.1 两类用户，同一个需求", level=2)
table(["通道", "用户", "他们缺什么", "我们给什么"], [
    ["华侨通道", "懂「上火」「湿气」，但买不到地道食材的海外华人",
     "不是理念，是替代品", "原名 + 当地替代 + 在哪个货架"],
    ["探索通道", "对 wellness / clean eating 感兴趣、但零基础的本地年轻人",
     "不是替代品，是解释", "现代生活语言的科普卡 + 适配当地厨房的做法"],
], widths=[2.4, 6.4, 4.2, 4.0])

doc.add_heading("2.2 从「读到」到「做到」", level=2)
para("知乎上的食疗内容质量很高，但它是「读的」——一段长文读完，用户依然不知道自己明天该买什么。"
     "知味做的最后一步转化，是把长文变成一张可以照着买的清单。")
para("这一步看起来很小，但它决定了内容有没有用：读完还得自己查、自己换算、自己找替代，绝大多数人就放弃了。", color=GREY)

doc.add_heading("2.3 为什么这件事值得投", level=2)
bullet("需求真实存在：海外华人基数大，且对「吃得对」的付费意愿高于对「养生概念」")
bullet("内容供给已经存在：知乎沉淀了大量长文论证，缺的只是转化层")
bullet("合规上可控：只做饮食科普，不涉诊断用药，红线清晰可守")
bullet("可复用：换掉「食疗」这个领域，审核层与抽取层可以整体复用到其他跨境内容场景")

# ---------------- 三 ----------------
doc.add_heading("三、产品怎么用（一条真实路径）", level=1)
table(["步", "用户看到什么", "系统做了什么"], [
    ["① 说状态", "输入框，写人话就行（中英皆可）", "把口语映射到一个饮食方向，并给出「为什么这么理解」"],
    ["② 拿方案", "2–3 道方子，带食材、做法、频次", "从库里检索该方向的方案，按地区替换食材"],
    ["③ 看得懂", "每道方子都有「为什么这么吃」", "抽取自原帖的核心逻辑，用人话重写"],
    ["④ 查得到", "每条结论下方的依据与知乎原帖", "标注依据等级，附可点击的原帖地址"],
    ["⑤ 避得开", "慎用食材提示、什么情况别吃、红旗症状转就医", "合规过滤 + 人群禁忌检查"],
], widths=[2.2, 7.4, 7.4])
para("另外还有三个入口，覆盖「没有具体不适」的人：")
bullet("热榜：按地区分的「大家最近在吃什么」，每道标明属于哪一类、谁要慎用")
bullet("地区切换：9 个国家 + 其他国家，直接改变食材替代说法")
bullet("饮食过滤：素食 / 清真 / 不吃牛肉 / 坚果过敏 / 自定义忌口，过滤后明确告知过滤了几条")

# ---------------- 四 ----------------
doc.add_heading("四、整体技术实现方案", level=1)
doc.add_heading("4.1 四层结构", level=2)
table(["层", "职责", "由谁承担"], [
    ["数据层", "知乎站内检索取原帖；调官方接口核验原帖是否还在", "知乎开放能力（非模型）"],
    ["抽取层", "把长文抽成结构化条目：食材、做法、频次、禁忌、来源", "知乎直答模型"],
    ["审核层", "规则抽检六项 → AI 复核五项 → AI 返修 → 人工签字", "规则 + 模型 + 人"],
    ["产品层", "双语界面、地区替代、饮食过滤、热榜、打印", "规则与数据"],
], widths=[2.4, 10.2, 4.4], note="设计原则：模型只在第二、三层出现，且每次都被规则与人夹住。")

doc.add_heading("4.2 用到的知乎能力", level=2)
table(["能力", "在本项目里的用途", "为什么不可替代"], [
    ["站内检索", "按主题取原帖（作者、赞同、正文）", "只有站内检索能拿到社区原始讨论，且带质量信号"],
    ["直答模型\n（zhida-fast-1p5）", "把长文抽成结构化 JSON 条目", "长文逻辑密度高，需要能读完整篇再结构化"],
    ["问答接口", "逐条核验原帖是否还存在", "用官方数据判死链，而不是靠猜或爬"],
], widths=[3.4, 6.6, 7.0])

doc.add_heading("4.3 工程细节（成本、稳定性、可替换）", level=2)
bullet("复核按批处理（每批 8 条），避免单次请求过长导致结构化输出截断")
bullet("遇到接口限流（HTTP 429）自动退避 15 秒 → 40 秒重试，不中断整轮")
bullet("内容指纹缓存：内容没变的条目不重判；当前缓存 82 条")
bullet("因此一轮全量复核约 8 次模型调用，日常维护只需 0–2 次")
bullet("模型层做了抽象：知乎直答与任意 OpenAI 兼容端点可一键切换，避免被单一供应商锁死")
bullet("全站零外部依赖：前端纯静态，后端 Node 原生 http，无需安装任何 npm 包")

doc.add_heading("4.4 AI 治理：四道闸门", level=2)
table(["闸门", "判什么", "当前数据"], [
    ["① 规则抽检（六项）", "可点回原帖 / 医疗红线 / 安全性 / 可信度 / 重复 / 完整性", "89 条：56 过 / 26 待看 / 7 不过"],
    ["② AI 复核（五项）", "引用对不对得上 / 合规 / 重复 / 禁忌够不够 / 可信", "22 过 / 41 待看 / 26 不过"],
    ["③ AI 自动返修", "按审核意见改一版（只许改文本，不许动食材与用量），改完再审", "27 条返修，10 条转为通过"],
    ["④ 人工签字", "可改文字、可换来源、可驳回；不署名不能发布", "待审 76 条；驳回即永久拦截"],
], widths=[3.4, 9.2, 4.4])
rich([("每一道都留痕：抽检明细可以逐条查看「原来的问题是什么、AI 改了什么、依据链接在哪、谁签的字」。", False, GREY)], size=9)

# ---------------- 五（重点） ----------------
doc.add_heading("五、与知乎社区生态的契合度", level=1)
para("这一节回答一个问题：为什么这个产品长在知乎上，而不是别的地方。", bold=True)

doc.add_heading("5.1 内容层：只能从知乎长文里长出来", level=2)
table(["平台", "内容形态", "能不能支撑本产品"], [
    ["短视频", "几十秒结论，没有推理过程", "不能：抽不出配伍逻辑与禁忌条件"],
    ["电商评论", "用过/没用过，缺少适用人群", "不能：无法判断「什么体质会踩雷」"],
    ["图文种草", "好看的做法，缺少依据", "不能：形似而无法溯源"],
    ["知乎问答", "体感成因 → 配伍逻辑 → 操作细节 → 避坑禁忌", "**能：四段俱全，且可回链**"],
], widths=[2.6, 7.0, 7.4])
para("知乎的问答机制天然要求答主把「为什么」写完整。这种逻辑密度是抽取结构化条目的前提——"
     "没有完整体感描述的结论，抽取出来就是一条无法验证的建议。")

doc.add_heading("5.2 使用层：真正调用知乎开放能力，而不是抓取", level=2)
table(["我们的用法", "对应的社区价值"], [
    ["用站内检索取原帖，按作者与赞同信号筛选", "把社区里的高质量讨论，变成可检索的结构化知识"],
    ["用直答模型做结构化抽取", "把长文的推理链保留下来，变成条目里的「为什么这么吃」"],
    ["用问答接口核验原帖存活", "让每一条对外内容都指向一个仍然存在的社区讨论"],
    ["每条结论回链原帖（不搬运全文）", "满足引用的正当性，同时把使用流量带回知乎"],
], widths=[7.0, 10.0])
rich([("我们不是把知乎内容搬走，而是把「读得完」变成「做得出来」——每一次使用，都会回到原帖。", True, GREEN)])

doc.add_heading("5.3 反哺层：用户的实际使用可以回流社区", level=2)
para("产品收集的不是「评价」，而是「可执行性」信号：某道方子被收藏、被照着做、被评论「我照这个做了」。")
table(["信号", "回流价值"], [
    ["哪类体感描述最常出现", "反映真实用户在生活里怎么表达不适，可作为社区健康话题的选题参考"],
    ["哪些方子被反复使用", "说明哪些做法真正可执行，可反哺答案作者的实操建议"],
    ["哪些食材在当地买不到", "形成「海外食材可得性」的观察，帮助社区内容补上跨境视角"],
], widths=[6.4, 10.6])
para("这一层我们目前只做到「收集与排队」，还没有对外回馈——但在设计上留了口子，"
     "因为它决定了产品是不是真的长在社区里，而不是只消费社区。", color=GREY)

doc.add_heading("5.4 治理层：与社区规则同构", level=2)
table(["社区里好的内容长什么样", "我们的闸门怎么对应"], [
    ["有出处、可点击验证", "规则抽检第一项就是「能不能点回原帖」"],
    ["不夸大、不承诺疗效", "医疗红线检测 + 禁用 Cure / Treatment"],
    ["说清适用人群与禁忌", "合规复核中的「禁忌写没写够」"],
    ["不导流、不带货", "产品层面不做任何加微信、代购、下单入口"],
], widths=[7.4, 9.6])

doc.add_heading("5.5 场景价值总结", level=2)
bullet("对用户：把「读完还得自己研究」变成「照着买就行」")
bullet("对知乎：长文内容第一次被变成可执行动作，且每次使用都回链原帖")
bullet("对生态：产出一套可复用的「跨境内容 → 本地可执行」的方法与工具链")

# ---------------- 六 ----------------
doc.add_heading("六、数据与评测", level=1)
table(["维度", "数值", "说明"], [
    ["内容库", "64 方案 / 29 证型 / 44 来源", "全部已发布，可溯源"],
    ["来源可用性", "审计 63 条：可引用 50 / 不可引用 13", "调官方接口逐条核验存活"],
    ["中英完整度", "64 / 64", "英文不是机翻，是人工校过的口径"],
    ["中文口语覆盖", "35 / 35 条测试说法命中", "含「爬两层楼就喘」这类生活表达"],
    ["英文口语覆盖", "18 / 20", "另 2 条判到更贴的状态方向"],
    ["地区替代覆盖", "52 个在用食材中 31 个有本地替代", "北美 / 欧洲 / 亚太 / 日本 / 中东 / 通用"],
    ["人工待审", "76 条", "队列可查，含驳回记录"],
], widths=[3.6, 7.4, 6.0])

doc.add_heading("6.1 已知边界（主动说明）", level=2)
bullet("热榜中的点赞与评论为演示数据，真实版本依赖线上用户累积")
bullet("知乎专栏文章无法用官方接口核验存活，界面标注「无法核验」，需人工点开")
bullet("英文覆盖的是常见说法，俚语仍会漏；需用线上日志持续补词")
bullet("内容规模仍偏小（64 条），策略是「少而可审」，不做「多而不可审」的库")

# ---------------- 七 ----------------
doc.add_heading("七、与同类方案的区别", level=1)
table(["维度", "翻译软件", "通用大模型", "内容平台", "知味 ZhiWei"], [
    ["核心逻辑", "字面替换", "泛化生成", "娱乐化带货", "长文抽取 + 跨文化重构"],
    ["海外可执行", "低：译出名字仍买不到", "中低：理想化食谱", "低：默认国内电商", "高：对齐当地超市与厨具"],
    ["可信与溯源", "无", "幻觉风险", "广告混杂", "每条回链原帖"],
    ["合规", "易直译病名", "无去医疗化", "夸大功效常见", "内置滤镜 + 免责声明"],
    ["可验证性", "无", "无", "无", "可出示抽检明细与签字人"],
], widths=[3.0, 3.4, 3.4, 3.4, 3.8])

# ---------------- 八 ----------------
doc.add_heading("八、合规与边界", level=1)
table(["原则", "落地做法"], [
    ["不就诊", "急重症与红旗症状（发麻、心悸、便血等）直接提示就医，不给饮食建议"],
    ["不开方", "不出现处方、剂量、疗程；只给食材与烹饪做法"],
    ["不涉医疗", "全站中英双语免责声明；定位为饮食科普与生活工具"],
    ["不导流", "不做加微信、代购、下单、扫码；不接电商"],
    ["必溯源", "每条结论附原帖；依据分级标注（官方目录 / 团队资料 / 社区经验）"],
    ["必留痕", "四道闸门逐条记录，人工签字后才发布，可追到人"],
], widths=[3.2, 13.8])

# ---------------- 九 ----------------
doc.add_heading("九、团队与后续计划", level=1)
table(["角色", "分工", "对应产出"], [
    ["队长 / 产品与路演", "产品定义、对外口径、路演", "本计划书、PPT、演讲稿"],
    ["中医顾问", "状态判定、禁忌与人群风险、终审签字", "抽检结论与返修意见"],
    ["数据与后端", "抽取流水线、审核链路、数据治理", "64 条可溯源内容库"],
    ["前端与体验", "双语界面、地区适配、热榜、打印", "可运行的产品 Demo"],
    ["内容与设计", "文案、来源整理、视觉", "内容质量与呈现"],
], widths=[3.8, 7.4, 5.8])

doc.add_heading("9.1 后续三个月", level=2)
bullet("内容库扩到 150–200 条，重点补地区替代与英文口语覆盖")
bullet("把「内容流水线」抽成可复用工具链，验证换领域（如茶饮、汤谱）的迁移成本")
bullet("与海外中医诊所、亚超做小范围真实使用，收集可执行性反馈")
bullet("把用户使用信号做成社区可用的观察报告（对应 5.3 的反哺层）")

# ---------------- 附录 ----------------
doc.add_heading("附录 A：依据分级与术语", level=1)
table(["说法", "含义"], [
    ["方向 / 状态", "中医对一类身体状态的归类；本项目只做饮食方向，不做诊断"],
    ["L1 / L3 / L4", "L1 官方目录、L3 团队整理资料、L4 社区经验（知乎原帖）"],
    ["抽检六项", "可点回原帖、医疗红线、安全性、可信度、重复、完整性"],
    ["四道闸门", "规则抽检 → AI 复核 → AI 返修 → 人工签字"],
    ["可执行性", "用户在当地能否买到食材、能否用现有厨具做出来"],
], widths=[4.0, 13.0])

doc.add_heading("附录 B：可运行形态", level=1)
bullet("在线体验：作品广场提交的体验链接（纯静态，打开即用，无需注册）")
bullet("本地演示版：零依赖压缩包，双击启动脚本即可运行，含内容治理后台（AI 抽取 + 人工复检 + 签字）")
bullet("开源仓库：代码结构与工程规范可在代码仓库查看")

doc.save(OUT)
print("已生成:", OUT)
