# 智能办公agent

[公开工作台](https://pansy666.github.io/diyun-office/)

## 体验报销审批

1. 在右上角打开「配置模型」，默认使用 DeepSeek 的 deepseek-flash，输入个人 DeepSeek API 密钥后测试连接。API 地址和模型名可改为其他支持浏览器跨域请求的 Chat Completions 服务。密钥只保存在当前页面的 JavaScript 内存中，可手动清除，刷新即失效。使用受信任的端点与虚构数据。
2. 员工在办公助手输入「去北京出差，住宿一晚花了 680 元」，或在报销弹窗里描述费用。点击「提取表单信息」，预览并采用确认字段。凭证状态由本人核对。
3. 点击「核对报销条件」，页面根据制度算出超额 180 元并列出应备凭证。选择「仅有发票」时，页面提示补交住宿清单。确认后提交审批。
4. 同一浏览器切换到主管视角，在待办审批中打开单据，查看制度条款和模拟案例。点击「获取审批建议」可生成有据可查的核对摘要。主管确认实际缺项、采用或修改起草的补交说明，再决定批准或驳回。
5. 如需识别住宿发票，展开报销弹窗的图片识别，使用支持图片及 JSON 输出的模型。图片在主动点击识别后发给所配置的模型服务，金额与开票日期须确认后才填入表单。

未连接模型时，仍可使用基础提取、规则预检、条款检索和模板起草。模型接入后，语义提取、据证作答、审批摘要及草稿由模型生成。此版本是演示，真实企业数据与密钥接入需要组织批准。

## 知识库与 Word

- [办公制度与凭证清单](knowledge/office-policies.docx)
- [模拟历史审批案例](knowledge/office-cases.docx)

知识库按条款检索 `knowledge.json`，返回文件名、版本、条款号和对应 Word，案例均为虚构。审批规则和 Word 使用同一数据源。修改后运行 `python -m pip install python-docx` 和 `python build_knowledge.py` 重新生成 Word。知识库使用项目内资料。

## 本机部署

GitHub Pages 直接托管静态前端。也可以运行 `python -m http.server 8000 --bind 127.0.0.1` 并打开 http://localhost:8000 。

如需运行已有 FastAPI 服务，在仓库根目录创建 .env，配置 MODEL_API_KEY。默认模型为 deepseek-flash、地址为 https://api.deepseek.com，可通过 MODEL_NAME 和 MODEL_BASE_URL 覆盖，再运行 `docker compose up -d --build`。FastAPI 提供服务端草稿、内部检索与生成接口，原会话 API 可接 Redis。浏览器端配置的模型优先用于当前页面的模型功能。
