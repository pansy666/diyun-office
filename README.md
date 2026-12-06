# 智能办公agent

[公开工作台](https://pansy666.github.io/diyun-office/)

## 体验报销审批

1. 在右上角打开「配置模型」，默认使用 DeepSeek 的 deepseek-flash，输入个人 DeepSeek API 密钥后测试连接。API 地址和模型名可改为其他支持浏览器跨域请求的 Chat Completions 服务。密钥只保存在当前页面的 JavaScript 内存中，可手动清除，刷新即失效。使用受信任的端点与虚构数据。
2. 在员工视角打开报销。填报 Agent 从费用描述或发票图片提取字段。上传原始凭证，核对金额、数量和公务事由，查看制度检查及缺件提示，再确认提交。
3. 审批 Agent 独立读取提交的原图并匹配适用条款。工作流校验结构化结果并执行授权决定。
4. 员工在「我的申请」查看结果、逐份核对项和审批记录。自动驳回可补件或申请人工复核。同一浏览器切到主管视角，在「待办审批」查看转交原因与原图，选择批准、驳回或要求补件。员工补件后沿用原编号并生成新版本。

报销表单可下载 280 元住宿发票和住宿清单。试用时填写一晚住宿和虚构公务事由，上传两份图片以体验自动批准。只上传发票，确认继续提交，即可体验自动驳回。

| 条件 | 处理 |
| --- | --- |
| 经提示确认提交，必交图片对应的上传位置为空 | 自动驳回，记录缺件和条款 |
| 原始凭证和表单核验一致、符合类别标准、有公务事由、总额不超过 300 元 | 自动批准 |
| 超过授权额度、超标准、材料模糊、信息冲突或模型不可用 | 转主管 |

300 元授权额度由 `knowledge.json` 中的 BX-05 控制，类别标准（例如住宿 500 元/晚）由对应费用条款控制。原图和记录保存在本浏览器。点击识别、确认提交后触发预审，或人工发起复核凭证时，相关图片会发送到当前配置的模型服务。公开版请使用虚构数据。

材料预审参考[微软 Copilot Studio 报销审批实操](https://microsoft.github.io/mcs-labs/labs/human-in-the-loop/)。

## 知识库与 Word

- [办公制度与凭证清单](knowledge/office-policies.docx)
- [模拟历史审批案例](knowledge/office-cases.docx)

知识库按条款检索 `knowledge.json`，返回文件名、版本、条款号和对应 Word，案例均为虚构。审批规则和 Word 使用同一数据源。修改后运行 `python -m pip install python-docx` 和 `python build_knowledge.py` 重新生成 Word。知识库使用项目内资料。

## 本机部署

GitHub Pages 直接托管静态前端。也可以运行 `python -m http.server 8000 --bind 127.0.0.1` 并打开 http://localhost:8000 。

如需运行已有 FastAPI 服务，在仓库根目录创建 .env，配置 MODEL_API_KEY。默认模型为 deepseek-flash、地址为 https://api.deepseek.com，可通过 MODEL_NAME 和 MODEL_BASE_URL 覆盖，再运行 `docker compose up -d --build`。FastAPI 提供服务端草稿、内部检索与生成接口，原会话 API 可接 Redis。浏览器端配置的模型优先用于当前页面的模型功能。
