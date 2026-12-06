# 智能办公agent

[公开工作台](https://pansy666.github.io/diyun-office/)

## 体验报销审批

1. 在右上角打开「配置模型」，默认使用 DeepSeek 的 deepseek-flash，输入个人 DeepSeek API 密钥后测试连接。API 地址和模型名可改为其他支持浏览器跨域请求的 Chat Completions 服务。密钥只保存在当前页面的 JavaScript 内存中，可手动清除，刷新即失效。使用受信任的端点与虚构数据。
2. 员工在办公助手输入「去北京出差，住宿一晚花了 680 元」，或在报销弹窗里描述费用。点击「提取表单信息」，预览并采用确认字段。凭证状态由本人核对。
3. 在「报销凭证」中分别上传票据和清单图片。可点「识别发票」辅助填写金额和开票日期。点「核对报销条件」查看确定性算额和缺件提示，确认后提交。
4. 同一浏览器切换到主管视角，打开待办单据。在「报销材料与制度预审」中查看原图、缺件和制度，点「AI 预审凭证」让模型逐份核对。主管核实原件后批准或驳回，员工可在「我的申请」查看结果。

材料预审参考[微软 Copilot Studio 报销审批实操](https://microsoft.github.io/mcs-labs/labs/human-in-the-loop/)。本项目通过 DeepSeek 读取凭证，程序计算超额并核对附件是否已上传，主管作出最终决定。原图与申请保存在当前浏览器，图片仅在主动点击识别或 AI 预审时送往配置的模型服务。无模型时也能查看原图并人工审批。公开版请使用虚构数据。

## 知识库与 Word

- [办公制度与凭证清单](knowledge/office-policies.docx)
- [模拟历史审批案例](knowledge/office-cases.docx)

知识库按条款检索 `knowledge.json`，返回文件名、版本、条款号和对应 Word，案例均为虚构。审批规则和 Word 使用同一数据源。修改后运行 `python -m pip install python-docx` 和 `python build_knowledge.py` 重新生成 Word。知识库使用项目内资料。

## 本机部署

GitHub Pages 直接托管静态前端。也可以运行 `python -m http.server 8000 --bind 127.0.0.1` 并打开 http://localhost:8000 。

如需运行已有 FastAPI 服务，在仓库根目录创建 .env，配置 MODEL_API_KEY。默认模型为 deepseek-flash、地址为 https://api.deepseek.com，可通过 MODEL_NAME 和 MODEL_BASE_URL 覆盖，再运行 `docker compose up -d --build`。FastAPI 提供服务端草稿、内部检索与生成接口，原会话 API 可接 Redis。浏览器端配置的模型优先用于当前页面的模型功能。
