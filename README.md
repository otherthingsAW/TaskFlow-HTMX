# TaskFlow-HTMX

一个现代化的任务协作控制台，采用 React 前端 + FastAPI 后端架构，提供看板式任务管理体验。

## 功能特性

- **看板管理**：支持多个泳道（待办、进行中、已完成），任务卡片拖拽移动
- **状态流转**：任务卡片在不同状态间的平滑移动，自动记录操作轨迹
- **用户设置**：可配置提醒频率（不提醒、即时提醒、每日汇总、每周汇总）
- **活动轨迹**：完整记录所有操作历史，支持瀑布流展示和游标分页查询
- **权限控制**：基于用户身份的权限校验，确保数据安全

## 技术栈

### 后端
- **框架**: FastAPI
- **数据库**: SQLite (默认) / PostgreSQL / MySQL
- **ORM**: SQLAlchemy
- **认证**: JWT (python-jose)
- **密码哈希**: passlib (bcrypt)
- **测试**: pytest

### 前端
- **框架**: React 18
- **构建工具**: Vite
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **状态管理**: TanStack Query (React Query)
- **拖拽**: @dnd-kit
- **路由**: React Router v6
- **图标**: Lucide React

## 项目结构

```
TaskFlow-HTMX/
├── backend/                          # 后端代码
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                   # 应用入口
│   │   ├── config.py                 # 配置管理
│   │   ├── database.py               # 数据库连接
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── models.py             # 数据模型
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── schemas.py            # Pydantic 模型
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py               # 认证接口
│   │   │   ├── lists.py              # 泳道接口
│   │   │   ├── cards.py              # 任务卡片接口
│   │   │   ├── settings.py           # 用户设置接口
│   │   │   └── activities.py         # 活动轨迹接口
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   ├── security.py           # 安全工具
│   │   │   └── permissions.py        # 权限校验
│   │   └── tests/
│   │       ├── __init__.py
│   │       ├── conftest.py           # 测试配置
│   │       ├── test_card_status_flow.py  # 状态流转测试
│   │       ├── test_permissions.py       # 权限测试
│   │       └── test_activities.py        # 活动轨迹测试
│   ├── run.py                        # 启动脚本
│   ├── requirements.txt              # Python 依赖
│   └── .env.example                  # 环境变量示例
├── frontend/                         # 前端代码
│   ├── src/
│   │   ├── main.tsx                  # 入口文件
│   │   ├── App.tsx                   # 主应用组件
│   │   ├── index.css                 # 全局样式
│   │   ├── types/
│   │   │   └── index.ts              # TypeScript 类型定义
│   │   ├── api/
│   │   │   └── index.ts              # API 服务
│   │   ├── context/
│   │   │   └── AuthContext.tsx       # 认证上下文
│   │   ├── components/
│   │   │   ├── Layout.tsx            # 布局组件
│   │   │   ├── ProtectedRoute.tsx    # 路由保护
│   │   │   └── kanban/
│   │   │       ├── KanbanCard.tsx    # 任务卡片组件
│   │   │       └── KanbanList.tsx    # 泳道组件
│   │   └── pages/
│   │       ├── Login.tsx             # 登录页
│   │       ├── Register.tsx          # 注册页
│   │       ├── Kanban.tsx            # 看板页
│   │       ├── Settings.tsx          # 设置页
│   │       └── Activities.tsx        # 活动轨迹页
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── postcss.config.js
├── .gitignore
└── README.md
```

## 快速开始

### 环境要求

- Python 3.8+
- Node.js 18+
- npm 或 yarn

### 后端安装

1. 进入后端目录并创建虚拟环境：

```bash
cd backend

# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

2. 安装依赖：

```bash
pip install -r requirements.txt
```

3. 配置环境变量：

```bash
# 复制环境变量示例
copy .env.example .env
# 或在 macOS/Linux 上
cp .env.example .env

# 编辑 .env 文件，修改 SECRET_KEY 等配置
```

4. 启动后端服务：

```bash
python run.py
```

后端服务将在 `http://localhost:8000` 启动。

API 文档地址：
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### 前端安装

1. 进入前端目录并安装依赖：

```bash
cd frontend
npm install
```

2. 启动开发服务器：

```bash
npm run dev
```

前端服务将在 `http://localhost:5173` 启动。

### 运行测试

#### 后端测试

```bash
cd backend

# 运行所有测试
pytest

# 运行特定测试文件
pytest app/tests/test_card_status_flow.py -v

# 运行测试并生成覆盖率报告
pytest --cov=app
```

## API 接口概览

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息

### 泳道管理
- `GET /api/lists/` - 获取所有泳道
- `GET /api/lists/{id}` - 获取单个泳道详情
- `POST /api/lists/` - 创建泳道
- `PUT /api/lists/{id}` - 更新泳道
- `DELETE /api/lists/{id}` - 删除泳道

### 任务卡片
- `GET /api/cards/kanban` - 获取看板数据
- `GET /api/cards/{id}` - 获取卡片详情
- `POST /api/cards/` - 创建卡片
- `PUT /api/cards/{id}` - 更新卡片
- `POST /api/cards/{id}/move` - 移动卡片
- `DELETE /api/cards/{id}` - 删除卡片

### 用户设置
- `GET /api/settings/` - 获取用户设置
- `PUT /api/settings/` - 更新用户设置

### 活动轨迹
- `GET /api/activities/` - 获取活动列表（支持游标分页）
- `GET /api/activities/{id}` - 获取活动详情

## 权限模型

系统采用基于用户身份的权限控制：

| 操作 | 创建者 | 被分配者 | 其他用户 |
|------|--------|----------|----------|
| 查看卡片 | ✅ | ✅ | ✅ |
| 更新卡片 | ✅ | ✅ | ❌ |
| 删除卡片 | ✅ | ❌ | ❌ |
| 移动卡片 | ✅ | ✅ | ❌ |
| 管理泳道 | ✅（所有登录用户） | - | - |

## 提醒频率设置

用户可以在设置中选择以下提醒频率：

- **不提醒**：不会收到任何任务提醒
- **即时提醒**：任务有更新时立即收到提醒
- **每日汇总**：每天一次汇总所有任务提醒
- **每周汇总**：每周一次汇总所有任务提醒

## 数据库模型

主要实体关系：

```
┌─────────────┐       ┌─────────────┐
│    User     │       │UserSettings │
├─────────────┤       ├─────────────┤
│ id          │◄──────│ user_id     │
│ username    │  1:1  │ reminder_...│
│ email       │       └─────────────┘
│ hashed_pwd  │
└──────┬──────┘
       │
       │ 1:N
       ▼
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│    Card     │◄──────│  Activity   │──────►│    User     │
├─────────────┤  1:N  ├─────────────┤  N:1  ├─────────────┤
│ id          │       │ id          │       │ id          │
│ title       │       │ activity_...│       │ ...         │
│ list_id     │◄──┐   │ card_id     │       └─────────────┘
│ position    │   │   │ user_id     │
│ assignee_id │   │   └─────────────┘
│ creator_id  │   │
│ status      │   │
└─────────────┘   │
                  │
                  │ N:1
                  ▼
           ┌─────────────┐
│    List     │
           ├─────────────┤
           │ id          │
           │ title       │
           │ position    │
           │ status      │
           └─────────────┘
```

## 开发说明

### 添加新的 API 端点

1. 在 `backend/app/api/` 下创建新的路由文件
2. 定义 Pydantic schema (如果需要)
3. 在 `backend/app/main.py` 中注册路由

### 前端组件开发

1. 在 `frontend/src/pages/` 或 `frontend/src/components/` 创建组件
2. 使用 `@tanstack/react-query` 进行数据获取和缓存
3. 使用 `@dnd-kit` 实现拖拽功能

## 生产部署

### 后端部署

```bash
# 使用 gunicorn + uvicorn
pip install gunicorn
gunicorn -w 4 -k uvicorn.workers.UvicornWorker app.main:app --bind 0.0.0.0:8000
```

### 前端构建

```bash
cd frontend
npm run build

# 构建产物在 dist/ 目录
# 使用 nginx 或其他静态文件服务器托管
```

## 许可证

MIT License
