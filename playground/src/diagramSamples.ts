export const diagramSamples = {
  Flowchart:
    "flowchart LR\n  A[Draft] --> B{Review}\n  B -->|Approved| C[Publish]\n  B -->|Revise| A",
  Sequence:
    "sequenceDiagram\n  Client->>API: Request\n  API->>Store: Read\n  Store-->>API: Data\n  API-->>Client: Response",
  State:
    "stateDiagram-v2\n  [*] --> Draft\n  Draft --> Review\n  Review --> Published\n  Published --> [*]",
  Class:
    'classDiagram\n  Project "1" --> "*" Task\n  class Task {\n    +String name\n    +complete()\n  }',
  ER: "erDiagram\n  TEAM ||--o{ PROJECT : manages\n  PROJECT ||--o{ TASK : contains",
  Architecture:
    "architecture-beta\n  service api(server)[API]\n  service db(database)[Database]\n  api:R -- L:db"
}
