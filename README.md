# 智能办公agent

[公开工作台](https://pansy666.github.io/diyun-office/)

在「我的申请」可以发起请假、会议或报销申请。主管发起会议或报销时，可在弹窗切换为员工，完成核对后点击「提交审批」。主管在「待办审批」打开申请，查看制度与业务核对项，填写意见后批准或驳回。员工在「我的申请」查看结果。同一浏览器保存演示数据，访问者分别体验两种身份。旧版会议和预检记录可在员工的「办公记录」补交审批。

公开版使用 HTML、CSS、JavaScript 和浏览器存储。「制度问答与联网搜索」默认从 policies.json 检索示例条款，可连续追问。模板整理支持预览与采用。GitHub Pages 只托管静态页面。

## 在本机启用服务端

安装 Docker Compose，在仓库根目录创建 .env，按需填写 MODEL_API_KEY、MODEL_NAME、MODEL_BASE_URL（兼容 Chat Completions 的服务地址）和 TAVILY_API_KEY。密钥只在服务端使用。运行 `docker compose up -d --build`，在浏览器访问 http://localhost:8000 。

- FastAPI 提供同源接口。LangGraph 编排制度检索、依据不足时结合前文补搜和生成回答。LangChain 的 ChatOpenAI 接口调用模型，生成带出处的答复和润色草稿。
- Redis 按随机会话标识保存制度问答，保留最近八轮，24 小时过期。员工和主管分别使用独立会话。普通业务记录仍保存在浏览器。
- 在制度问答中明确选择「Tavily 联网搜索」才将查询发往搜索服务。来源可点击。联网结果供参考，公司制度由内部知识库提供。
- 模型与搜索密钥可分别配置。仅启用 Redis 时可体验基于检索的多轮回答。该配置绑定本机端口，面向本地演示。
