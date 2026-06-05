## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React SPA 应用"]
        B["路由管理 (React Router)"]
        C["状态管理 (Zustand)"]
        D["3D渲染 (Three.js)"]
        E["图表可视化 (Recharts)"]
    end

    subgraph "数据层"
        F["Mock数据服务"]
        G["本地状态持久化 (localStorage)"]
        H["文件上传处理"]
    end

    subgraph "工具层"
        I["状态机引擎 (任务流转)"]
        J["预警规则引擎"]
        K["推荐算法引擎"]
        L["PDF生成 (jsPDF)"]
        M["数据导出 (CSV/PNG)"]
    end

    A --> B
    A --> C
    A --> D
    A --> E
    A --> F
    C --> G
    A --> H
    A --> I
    A --> J
    A --> K
    A --> L
    A --> M
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite
- **样式方案**：Tailwind CSS@3 + CSS Modules（复杂动画）
- **路由**：React Router@6
- **状态管理**：Zustand（轻量级全局状态）
- **3D渲染**：Three.js + @react-three/fiber + @react-three/drei
- **图表**：Recharts
- **PDF生成**：jsPDF + html2canvas
- **数据导出**：PapaParse（CSV）
- **动画**：Framer Motion
- **图标**：Lucide React
- **后端**：无（纯前端，Mock数据模拟全部后端逻辑）
- **数据库**：无（使用 localStorage 持久化 + 内存Mock数据）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 工作台首页 - 核心指标、预警摘要、快速操作 |
| `/simulation` | 模拟中心 - 任务列表、创建任务 |
| `/simulation/create` | 创建新模拟任务 - 上传文件、配置参数 |
| `/simulation/:id` | 任务详情 - 状态进度、参数信息、操作日志 |
| `/monitor/:id` | 实时监控 - 热流密度、壁面温度、收敛曲线 |
| `/warning` | 预警与审批 - 预警列表、复核操作、审批流程 |
| `/recommendation` | 智能推荐 - 材料推荐、厚度分布、历史案例 |
| `/report` | 报告与导出 - 报告列表、生成报告、数据导出 |
| `/dashboard` | 性能看板 - 完成率、热流裕度、预测准确度 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    SimulationTask ||--o{ StatusLog : "状态流转记录"
    SimulationTask ||--o{ Warning : "预警记录"
    SimulationTask ||--o{ Approval : "审批记录"
    SimulationTask ||--o{ Report : "模拟报告"
    SimulationTask }o--|| VehicleModel : "关联飞行器"
    SimulationTask }o--|| TrajectoryParams : "关联轨迹参数"
    Warning }o--|| MaterialThreshold : "触发阈值"
    Approval }o--|| User : "审批人"
    Recommendation }o--|| Material : "推荐材料"
    Recommendation }o--|| VehicleModel : "关联飞行器"
    DailyStats ||--o{ SimulationTask : "统计来源"

    SimulationTask {
        string id PK
        string name
        string vehicleId FK
        string trajectoryId FK
        string status
        number machNumber
        number angleOfAttack
        number reynoldsNumber
        number stagnationHeatFlux
        number wallTemperature
        number createdAt
        number updatedAt
    }

    VehicleModel {
        string id PK
        string name
        string fileName
        string fileType
        number fileSize
        string uploadedAt
    }

    TrajectoryParams {
        string id PK
        string name
        string fileName
        number machMin
        number machMax
        number altitudeMin
        number altitudeMax
        number angleOfAttack
    }

    StatusLog {
        string id PK
        string taskId FK
        string fromStatus
        string toStatus
        number timestamp
        string message
    }

    Warning {
        string id PK
        string taskId FK
        string level
        number heatFluxValue
        number thresholdValue
        number exceedRatio
        string designerReviewStatus
        string designerReviewComment
        number designerReviewAt
        number createdAt
    }

    Approval {
        string id PK
        string taskId FK
        string level
        string approverId FK
        string status
        string comment
        number timestamp
    }

    Report {
        string id PK
        string taskId FK
        string pdfUrl
        number generatedAt
        string status
    }

    Material {
        string id PK
        string name
        string category
        number maxTempThreshold
        number heatFluxThreshold
        number ablationRate
        number density
        object properties
    }

    MaterialThreshold {
        string id PK
        string materialId FK
        number heatFluxLimit
        number temperatureLimit
        string level
    }

    Recommendation {
        string id PK
        string vehicleId FK
        string taskId FK
        object materialCombo
        object thicknessDistribution
        number confidence
        string reasoning
        number createdAt
    }

    DailyStats {
        string id PK
        number date
        number completionRate
        number avgHeatFluxMargin
        number ablationPredictionAccuracy
        number totalSimulations
        number completedSimulations
    }

    User {
        string id PK
        string name
        string role
        string avatar
    }
```

### 4.2 关键TypeScript类型定义

```typescript
type TaskStatus =
  | "pending"
  | "mesh_generating"
  | "flow_initializing"
  | "aero_thermal_computing"
  | "thermal_coupling"
  | "completed"
  | "error";

type WarningLevel = "yellow" | "orange" | "red";

type ApprovalLevel = "engineer" | "chief";

type ApprovalStatus = "pending" | "approved" | "rejected";

interface SimulationTask {
  id: string;
  name: string;
  vehicleId: string;
  trajectoryId: string;
  status: TaskStatus;
  machNumber: number;
  angleOfAttack: number;
  reynoldsNumber: number;
  stagnationHeatFlux: number;
  wallTemperature: number;
  thermalProtectionThickness: number;
  consecutiveExceedances: number;
  isPaused: boolean;
  createdAt: number;
  updatedAt: number;
}

interface MonitoringData {
  timestamp: number;
  stagnationHeatFlux: number;
  wallTemperature: number;
  residual: number;
  machContour: string;
  temperatureField: string;
}
```

## 5. 状态机设计

任务状态流转采用有限状态机模型：

```mermaid
stateDiagram-v2
    [*] --> 待提交
    待提交 --> 网格生成: 提交任务
    网格生成 --> 流场初始化: 网格生成完成
    网格生成 --> 异常: 网格质量不合格
    流场初始化 --> 气动热计算: 流场初始化完成
    气动热计算 --> 热响应耦合: 计算收敛
    气动热计算 --> 异常: 计算发散
    热响应耦合 --> 完成: 耦合收敛
    热响应耦合 --> 异常: 耦合失败
    异常 --> 待提交: 重新提交
    完成 --> [*]
```

## 6. 预警规则引擎

| 预警级别 | 触发条件 | 推送目标 | 处理动作 |
|----------|----------|----------|----------|
| 黄色 | 热流密度 > 阈值 × 1.0 且 ≤ 1.2 | 热防护设计师 | 提示关注 |
| 橙色 | 热流密度 > 阈值 × 1.2 且 ≤ 1.5 | 热防护设计师 + 总师 | 建议调整 |
| 红色 | 热流密度 > 阈值 × 1.5 | 设计师 + 总师 + 首席科学家 | 强制复核 |

## 7. 推荐引擎逻辑

1. 从历史模拟结果中提取相似飞行条件（马赫数±0.5、攻角±2°、雷诺数量级相同）
2. 筛选热流裕度 > 20% 且无超标记录的成功案例
3. 按烧蚀预测准确度加权排序，取Top5
4. 基于相似案例的材料组合和厚度分布生成推荐
5. 计算推荐置信度（案例相似度 × 成功率 × 准确度加权）

## 8. 项目目录结构

```
src/
├── components/          # 通用组件
│   ├── Layout/          # 布局组件（侧边栏、顶栏）
│   ├── Charts/          # 图表组件
│   ├── ThreeViewer/     # 3D可视化组件
│   ├── StatusFlow/      # 状态流转组件
│   ├── WarningBadge/    # 预警徽章组件
│   └── FileUpload/      # 文件上传组件
├── pages/               # 页面组件
│   ├── Dashboard/       # 工作台首页
│   ├── Simulation/      # 模拟中心
│   ├── Monitor/         # 实时监控
│   ├── Warning/         # 预警与审批
│   ├── Recommendation/  # 智能推荐
│   ├── Report/          # 报告与导出
│   └── Performance/     # 性能看板
├── stores/              # Zustand状态管理
│   ├── simulationStore.ts
│   ├── warningStore.ts
│   ├── approvalStore.ts
│   └── statsStore.ts
├── services/            # Mock数据服务
│   ├── mockData.ts
│   ├── simulationService.ts
│   ├── warningService.ts
│   └── recommendationService.ts
├── engines/             # 核心引擎
│   ├── stateMachine.ts  # 任务状态机
│   ├── warningEngine.ts # 预警规则引擎
│   ├── recommendEngine.ts # 推荐引擎
│   └── reportGenerator.ts # 报告生成
├── types/               # TypeScript类型定义
│   └── index.ts
├── utils/               # 工具函数
│   ├── export.ts
│   └── format.ts
├── App.tsx
├── main.tsx
└── index.css
```
