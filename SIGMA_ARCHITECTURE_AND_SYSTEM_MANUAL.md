# SIGMA Platform: Comprehensive Architecture, System Design & Technical Manual

> **Document Version:** 1.0.0  
> **Target Repository:** `D:\sigma-main` (Sigma Main Ecosystem)  
> **Platform Scope:** ASP.NET Core 10 Clean Architecture Backend, React Native (Expo) Mobile Client, Python FastAPI Media Processing Engine, Playwright E2E Test Suite, Azure Bicep IaC & GitLab CI/CD.

---

## Table of Contents

1. [Executive Overview & Vision](#1-executive-overview--vision)
2. [High-Level System Architecture](#2-high-level-system-architecture)
3. [Repository Directory & File Taxonomy](#3-repository-directory--file-taxonomy)
4. [Backend Architecture (.NET 10 Clean Architecture)](#4-backend-architecture-net-10-clean-architecture)
   - 4.1. Domain Layer (`Panacee.Sigma.Domain`)
   - 4.2. Application Layer (`Panacee.Sigma.Application`)
   - 4.3. Infrastructure Layer (`Panacee.Sigma.Infrastructure`)
   - 4.4. Web API Layer (`Panacee.Sigma.Web`)
   - 4.5. Cloud Orchestration (`Panacee.Sigma.AppHost` & `ServiceDefaults`)
5. [Complete Data Model & Database Schema](#5-complete-data-model--database-schema)
   - 5.1. Entity Relationships & Aggregates
   - 5.2. Enumerations & Value Objects
   - 5.3. Database Migrations & Multi-DB Strategy
6. [Comprehensive Web API Endpoint Reference](#6-comprehensive-web-api-endpoint-reference)
7. [Media Processing Engine (`pythonWorker`)](#7-media-processing-engine-pythonworker)
8. [Mobile Client Architecture (`sigma-platform`)](#8-mobile-client-architecture-sigma-platform)
   - 8.1. Tech Stack & State Architecture
   - 8.2. Navigation Structure & Route Hierarchies
   - 8.3. Offline-First WatermelonDB Chat Persistence
   - 8.4. Feature Modules Breakdown
9. [Secondary Web App & Legacy Template Artifacts](#9-secondary-web-app--legacy-template-artifacts)
10. [Testing & Quality Assurance Suites](#10-testing--quality-assurance-suites)
11. [DevOps, Cloud Infrastructure & CI/CD Pipelines](#11-devops-cloud-infrastructure--cicd-pipelines)
12. [470-Item Roadmap Audit & Maturity Assessment](#12-470-item-roadmap-audit--maturity-assessment)
13. [Server Diagnostics & Operational Runbook](#13-server-diagnostics--operational-runbook)

---

## 1. Executive Overview & Vision

**Sigma** is a comprehensive, mobile-first unified platform combining **social networking, ephemeral stories, short-form reels, real-time messaging, professional connections, e-commerce, and digital learning (LMS)**. 

The platform bridges multiple consumer and enterprise software paradigms:
- **Social Media:** Instagram-like timeline feeds, multi-image/video posts, likes, comments with threaded replies, ephemeral 24-hour stories with viewer insights, and vertical short-form reels.
- **Professional Networking:** LinkedIn-like connection requests (pending, accept, reject, withdraw), mutual connections discovery, employment/company profiles, and role badges.
- **Enterprise Collaboration & Chat:** Ejabberd XMPP-powered real-time direct messaging, group chat, presence tracking, and local on-device SQLite caching.
- **Educational / Creator Economy:** Video courses, modular lessons, progress tracking, user enrollments, draft/publish lifecycle, and creator analytics.
- **E-Commerce & Commercial Offerings:** Product and service listings embedded into posts, company profiles, and subscription paywalls.

```mermaid
flowchart TB
    subgraph Clients["Client Layer"]
        Mobile["React Native / Expo App\n(sigma-platform)"]
        WebPWA["React 19 / Vite Web\n(Panacee.Sigma.MobileApp)"]
        E2E["Playwright E2E\nAutomation"]
    end

    subgraph Gateway["Edge / Gateway"]
        IIS["Windows IIS / Kestrel\n(sigma.trektrail.in:5000/5001)"]
        Scalar["Scalar API Docs (/scalar)"]
    end

    subgraph Backend[".NET 10 Clean Architecture Backend"]
        WebAPI["Panacee.Sigma.Web\n(Minimal APIs & Background Tasks)"]
        App["Panacee.Sigma.Application\n(CQRS MediatR, FluentValidation)"]
        Domain["Panacee.Sigma.Domain\n(Entities, Enums, Rules)"]
        Infra["Panacee.Sigma.Infrastructure\n(EF Core, Auth, AWS, RabbitMQ)"]
    end

    subgraph Workers["Distributed Workers"]
        PyWorker["Python FastAPI Worker\n(FFmpeg, PyVips, OpenCV)"]
        RabbitMQ["RabbitMQ Broker\n(media_image_tasks, media_video_tasks)"]
        Publisher["ScheduledPostsPublisher\n(Hosted Service)"]
    end

    subgraph Datastores["Data & Storage Tier"]
        PG["PostgreSQL / SQLite / SQL Server"]
        S3["AWS S3 / ImageKit CDN"]
        Ejabberd["Ejabberd XMPP Server"]
        Watermelon["WatermelonDB\n(On-Device SQLite)"]
    end

    Mobile -->|HTTPS / REST| WebAPI
    Mobile -->|Offline Cache| Watermelon
    WebPWA -->|HTTPS / REST| WebAPI
    E2E -->|Chromium/Firefox/WebKit| Mobile
    WebAPI --> App
    App --> Domain
    App --> Infra
    Infra --> PG
    Infra --> S3
    Infra --> Ejabberd
    Infra --> RabbitMQ
    RabbitMQ --> PyWorker
    PyWorker -->|Transcoded Media| S3
    Publisher -->|Activate Scheduled Posts| PG
```

---

## 2. High-Level System Architecture

The Sigma backend is built on **Clean Architecture** (Jason Taylor template evolved to .NET 10) emphasizing separation of concerns and testability:

1. **Domain Layer:** Pure C# containing business entities, domain events, value objects, and domain exceptions. It has **zero dependencies** on external packages, frameworks, or databases.
2. **Application Layer:** Encapsulates application business logic using the **CQRS (Command Query Responsibility Segregation)** pattern implemented with **MediatR**. Defines interfaces for infrastructure, validation pipelines via **FluentValidation**, and cross-cutting pipeline behaviors.
3. **Infrastructure Layer:** Implements data persistence with **Entity Framework Core 10** (supporting PostgreSQL, SQLite, and SQL Server), ASP.NET Core Identity with Bearer tokens, AWS S3 / ImageKit SDK integrations, RabbitMQ messaging publishers/consumers, and Ejabberd XMPP chat client bridges.
4. **Web Presentation Layer:** Uses ASP.NET Core Minimal APIs grouped by logical domains, rate limiters, global exception handling envelopes, Serilog file/console logging, and Scalar interactive OpenAPI documentation.
5. **Worker Tier:** A decoupled Python worker powered by **FastAPI**, **PyVips**, **FFmpeg**, and **RabbitMQ** for CPU/GPU-intensive media processing (image resizing, 9:16 smart-cropping for reels, video transcoding, and AWS S3 uploads).
6. **Mobile Client:** A cross-platform **React Native (Expo SDK 54)** application featuring **WatermelonDB** for offline-first chat synchronization, TanStack Query for server state caching, and native media player modules.

---

## 3. Repository Directory & File Taxonomy

Below is the authoritative mapping of every directory and root-level file in `D:\sigma-main`:

```
D:\sigma-main\
├── .azdo\                              # Azure DevOps CI/CD pipeline definitions
│   └── pipelines\
│       └── azure-dev.yml              # azd-driven pipeline configuration
├── .devcontainer\                      # VS Code / Codespaces Dev Container configuration
│   ├── devcontainer.json              # Docker container environment definition
│   └── README.md
├── .template.config\                   # .NET template engine metadata
│   ├── dotnetcli.host.json
│   ├── ide.host.json
│   └── template.json                  # Template parameters for 'dotnet new ca-sln'
├── build\                              # Automation & build scripts
│   ├── build.ps1                      # Solution build and pack script
│   ├── repack.ps1                     # Template package repacking utility
│   └── test.ps1                       # Test suite runner
├── infra\                              # Infrastructure as Code (Azure Bicep / azd)
│   ├── abbreviations.json             # Azure resource naming conventions
│   ├── main.bicep                     # Root Azure deployment template
│   ├── main.parameters.json           # Environment parameter definitions
│   ├── core\                          # Modular Bicep definitions (monitoring, keyvault, host, db)
│   └── services\
│       └── web.bicep                  # App Service deployment spec for Web API
├── playWright\                         # Playwright End-to-End Automation Framework
│   ├── playwright.config.ts           # Multi-browser E2E runner configuration
│   ├── package.json                   # Playwright dependencies
│   ├── env.e2e.example                # Example environment variables for E2E
│   └── tests\
│       ├── auth.spec.ts               # Splash, login, signup, forgot-password E2E tests
│       ├── feedscreen.spec.ts         # Feed rendering and post creation tests
│       └── helpers\e2eLogin.ts        # Reusable authenticated session fixture
├── pythonWorker\                       # Python Media Processing Microservice
│   ├── main.py                        # FastAPI server + multithreaded RabbitMQ worker
│   ├── awsprovider.py                 # Boto3 AWS S3 upload and signing utility
│   ├── requirements.txt               # PyVips, FFmpeg-python, Pika, Pillow, FastAPI dependencies
│   ├── vips_processor\
│   │   └── vips_handler.py            # PyVips image compression & 9:16 smart-crop for reels
│   └── ffmpeg_processor\
│       └── video_handler.py           # FFmpeg video compression, scaling, H.264 & AAC encoding
├── scripts\                            # Utility scripts
│   └── generate-roadmap-audit.mjs     # Node.js generator for the 470-item roadmap audit
├── sigma-platform\                     # Primary React Native / Expo Mobile Application
│   ├── app.json                       # Expo application manifest
│   ├── App.tsx                        # Root React Native application entry point
│   ├── index.ts                       # Entry point registering root component
│   ├── package.json                   # Expo SDK 54, React Native 0.81.5, WatermelonDB, TanStack Query
│   ├── db\                            # WatermelonDB offline storage
│   │   ├── schema.ts                  # SQLite schema definition (chat_messages)
│   │   ├── chatMessageRepository.ts   # CRUD operations for local on-device messaging
│   │   └── sigmaDatabase.native.ts    # Native SQLite database adapter
│   ├── features\                      # Domain-driven feature modules
│   │   ├── admin\                     # Admin dashboards, reports, audit logs, user management
│   │   ├── auth\                      # Sign in, Sign up, OTP verification, Profile Setup wizard
│   │   ├── create\                    # Post composer, camera capture, media attachment
│   │   ├── discover\                  # Search, hashtags, trending creators, public profiles
│   │   ├── engagement\                # Like buttons, share sheets, comments overlay
│   │   ├── feed\                      # Home timeline, stories viewer, chat & inbox screens
│   │   ├── learning\                  # Course catalog, video lesson player, instructor studio
│   │   ├── moderator\                 # Moderator queue, report actioning, moderation logs
│   │   ├── profile\                   # Personal/Business profiles, edit profile, role switch, settings
│   │   ├── reels\                     # Full-screen vertical video player with reel overlays
│   │   ├── shared\                    # UI components (DiamondAvatar, loaders, toasts, skeletons)
│   │   └── social\                    # Connection requests, network search, mutual connections
│   ├── navigation\                    # React Navigation stacks & tab bars
│   │   ├── RootNavigator (`index.tsx`)# Auth check and stack dispatcher
│   │   ├── AuthStack.tsx              # Authentication navigation flows
│   │   ├── MainTabs.tsx               # Bottom tab navigation (Home, Discover, Create, Reels, Learning, Profile)
│   │   ├── AdminStack.tsx             # System administration screen stack
│   │   └── ModeratorStack.tsx         # Content moderation screen stack
│   └── services\                      # HTTP & WebSocket service clients
│       ├── ApiClient.tsx              # Axios instance with JWT interceptor & auto-refresh
│       ├── RestAuthService.tsx        # Authentication API methods
│       ├── EjabberdChatService.ts     # Chat integration methods (message send, polling, roster)
│       └── mediaService.ts            # S3/RabbitMQ media upload handlers
├── src\                                # Core Backend .NET Solution
│   ├── Application\                   # Template-generated use cases (historical artifacts)
│   ├── Panacee.Sigma.AppHost\         # .NET Aspire Distributed Application Host
│   │   ├── Program.cs                 # PostgreSQL / SQL Server container orchestration
│   │   └── Panacee.Sigma.AppHost.csproj
│   ├── Panacee.Sigma.Application\     # Application Layer (CQRS MediatR, DTOs, Behaviors)
│   │   ├── AuditLogs\                 # Auditing queries & commands
│   │   ├── Auth\                      # Password reset, OTP, change password commands
│   │   ├── Comments\                  # Post comments, replies, and comment likes
│   │   ├── Common\                    # MediatR behaviours, exceptions, interfaces, models
│   │   ├── CompanyDetails\            # Business company profile management
│   │   ├── CompanyMembers\            # Company team membership & employment
│   │   ├── Connections\               # LinkedIn-style connection requests & acceptance
│   │   ├── Courses\                   # Courses, lessons, enrollments, and progress tracking
│   │   ├── Ejabberd\                  # XMPP chat proxy commands
│   │   ├── Follows\                   # Social follow/unfollow and request approval
│   │   ├── Hashtags\                  # Hashtag search, trending, and post-hashtag sync
│   │   ├── Identity\                  # RBAC, user role assignment
│   │   ├── OTP\                       # Email/SMS OTP generation and validation
│   │   ├── Posts\                     # Feed query, post CRUD, likes, views, scheduling
│   │   ├── ProfileViews\              # Profile view tracking and analytics insights
│   │   ├── Reports\                   # User/Post/Comment abuse reporting
│   │   ├── RolePermissions\          # Dynamic RBAC permission management
│   │   ├── SavedPostCollections\      # Bookmark folders & saved posts
│   │   ├── Sessions\                  # Active user login sessions & revocation
│   │   ├── Social\                    # User block and mute capabilities
│   │   ├── StoriesTables\             # Ephemeral 24-hr stories, story views, and reactions
│   │   ├── UserDetails\               # Extended profile details, bio, avatar, account deletion
│   │   └── UserPreferences\           # Notification settings, category interests
│   ├── Panacee.Sigma.Domain\          # Enterprise Domain Model (Zero dependencies)
│   │   ├── Common\                    # BaseEntity, BaseAuditableEntity, BaseEvent, ValueObject
│   │   ├── Constants\                 # Roles, Policies constants
│   │   ├── Entities\                  # 33 Domain entity classes
│   │   ├── Enums\                     # PostType, Visibility, Status, Severity enums
│   │   └── ValueObjects\              # Colour value object
│   ├── Panacee.Sigma.Infrastructure\  # Infrastructure Implementations
│   │   ├── Data\                      # ApplicationDbContext, configurations, seed initialiser
│   │   ├── Identity\                  # ApplicationUser, IdentityService
│   │   ├── Persistence\Migrations\    # EF Core migration history
│   │   ├── Ejabberd\                  # Ejabberd HTTP REST API client
│   │   ├── rabbitmq\                  # RabbitMQ connection, MediaPublisher, NotificationQueue
│   │   └── Services\                  # AwsS3MediaService, ImageKitService, EmailService, Chat
│   ├── Panacee.Sigma.MobileApp\       # Web client template (.esproj + React 19 + Vite)
│   ├── Panacee.Sigma.ServiceDefaults\ # Aspire resilience, OpenTelemetry, health checks
│   └── Panacee.Sigma.Web\             # ASP.NET Core Web API Host
│       ├── Endpoints\                 # 28 Minimal API route modules
│       ├── Infrastructure\            # CustomExceptionHandler, envelope filters, transformers
│       ├── Services\                  # CurrentUser, ScheduledPostsPublisher background service
│       └── Program.cs                 # Kestrel config, middleware pipeline, Scalar API docs
├── templates\                          # 'dotnet new' ca-usecase template source
├── tests\                              # Test Projects
│   ├── Application.FunctionalTests\   # Integration tests with SQLite/Testcontainers
│   ├── Application.UnitTests\         # Unit tests for MediatR behaviours, mappings, validators
│   ├── Domain.UnitTests\              # Unit tests for Domain entities and Value Objects
│   ├── Infrastructure.IntegrationTests\# Infrastructure integration tests
│   └── Web.AcceptanceTests\           # SpecFlow BDD acceptance tests with Playwright/Selenium
├── .editorconfig                       # Code style conventions
├── .gitignore                          # Git exclusions
├── .gitlab-ci.yml                      # Production deployment CI/CD to Windows IIS
├── azure.yaml                          # Azure Developer CLI (azd) application manifest
├── CleanArchitecture.nuspec            # NuGet packaging specification for template
├── Directory.Build.props               # Solution-wide C# build properties (.NET 10)
├── Directory.Packages.props            # Central Package Management (CPM) package versions
├── global.json                         # .NET SDK 10 pinning
├── LICENSE                             # MIT License
├── PROJECT_STRUCTURE.md                # Comprehensive architectural roadmap document
├── README.md                           # Quickstart and overview documentation
├── renovate.json                       # Automated dependency update configuration
├── roadmap-470-audit.csv               # 470-item feature completion audit matrix
├── server_crash_log.txt                # Diagnostic crash log from IIS / Kestrel port collision
└── Sigma.slnx                          # Visual Studio solution XML definition
```

---

## 4. Backend Architecture (.NET 10 Clean Architecture)

### 4.1. Domain Layer (`Panacee.Sigma.Domain`)

The Domain project holds the core enterprise logic and state representations. All entities inherit from either `BaseEntity` (providing an integer `Id` and domain events collection) or `BaseAuditableEntity` (adding `Created`, `CreatedBy`, `LastModified`, and `LastModifiedBy` audit timestamps).

Key Architectural Components:
- **`BaseEntity` & `BaseEvent`:** Every entity can emit in-memory domain events that are intercepted during EF Core `SaveChangesAsync` calls via `DispatchDomainEventsInterceptor`.
- **Value Objects:** Implemented using `ValueObject` base class which overrides equality operators based on structural property matching (e.g., `Colour.cs`).
- **Security Constants:** Defines platform roles (`Administrator`, `User`, `SigmaGeneral`, `SigmaGold`, `SigmaEnterprise`) and policy names (`CanPurge`).

### 4.2. Application Layer (`Panacee.Sigma.Application`)

Implements all application use cases through **MediatR** using **CQRS**.

#### Pipeline Behaviors
When a request is sent through `ISender`, it passes through a 5-stage pipeline registered in `DependencyInjection.cs`:
1. `LoggingBehaviour<TRequest>`: Captures request names, authenticated user IDs, and parameters.
2. `UnhandledExceptionBehaviour<TRequest, TResponse>`: Traps unhandled exceptions and logs critical error traces.
3. `AuthorizationBehaviour<TRequest, TResponse>`: Enforces `[Authorize]` attributes and role policies before executing handlers.
4. `ValidationBehaviour<TRequest, TResponse>`: Executes all registered **FluentValidation** validators for the request model; throws `ValidationException` with field-level error dictionaries if invalid.
5. `PerformanceBehaviour<TRequest, TResponse>`: Measures execution duration and logs warning alerts if execution exceeds 500ms.

#### Core Application Interfaces
- `IApplicationDbContext`: Exposes `DbSet<T>` for all 33 entities and `SaveChangesAsync`.
- `IIdentityService`: Manages user authentication, password hashing, and role claims.
- `IAwsMediaService`: Handles S3 pre-signed upload URLs and direct byte streams.
- `IMediaPublisher`: Dispatches jobs to RabbitMQ queues for asynchronous video/image processing.
- `IEjabberdService`: HTTP REST client interacting with the Ejabberd daemon.
- `IChatService`: Manages in-memory polling and message delivery queues.
- `IEmailSender`: Dispatches transactional verification codes and password reset OTPs.

### 4.3. Infrastructure Layer (`Panacee.Sigma.Infrastructure`)

The Infrastructure layer provides real-world implementations of the interfaces defined in Application:
- **EF Core Database Engine:** Configures entity mappings via Fluent API (`IEntityTypeConfiguration<T>`) in `Data/Configurations`. Supports automated migration execution and fallback connection strings.
- **Interceptors:**
  - `AuditableEntityInterceptor`: Automatically stamps current user ID and UTC timestamps on create/update.
  - `DispatchDomainEventsInterceptor`: Emits domain events to MediatR handlers immediately after database transaction commits.
- **Identity & Tokens:** ASP.NET Core Identity with EF Core stores, configured for Bearer token generation, email OTP tokens (`OtpEmailProvider`), and password hashing.
- **RabbitMQ Bus:** Implemented in `rabbitmq/RabbitMqConnection.cs`, providing thread-safe pooled channels for publishing media transcoding messages to durable queues (`media_image_tasks`, `media_video_tasks`).
- **Ejabberd Bridge:** Connects to the Ejabberd server via its administrative HTTP XML-RPC / REST API to register users, change passwords, create MUC (Multi-User Chat) rooms, and adjust user affiliations.

### 4.4. Web API Layer (`Panacee.Sigma.Web`)

Built as an ASP.NET Core 10 Minimal API application:
- **Modular Route Groups:** Endpoints are organized into classes deriving from `EndpointGroupBase`. Each group maps its routes with prefixes such as `/api/Posts`, `/api/Auth`, etc.
- **Standardized Response Envelope:** Uses `ApiResponseEnvelopeFilter` and custom middleware to format responses as `{ succeeded: true, data: T, message: string, errors: [] }`.
- **Global Error Handling:** Implements `CustomExceptionHandler` and `GlobalExceptionMiddleware` mapping `ValidationException` (400), `NotFoundException` (404), `UnauthorizedAccessException` (401), and `ForbiddenAccessException` (403) to RFC 7807 ProblemDetails.
- **Rate Limiting:** Configured with three fixed-window IP-based limiters:
  - `auth-credentials`: 30 requests/minute.
  - `auth-otp`: 20 requests/minute.
  - `auth-recovery`: 10 requests/minute.
- **Background Workers:** Hosts `ScheduledPostsPublisher`, a `BackgroundService` polling every 30 seconds to publish drafts whose `ScheduledForUtc <= DateTimeOffset.UtcNow`.
- **Interactive Documentation:** Uses Microsoft OpenAPI + **Scalar UI** mounted at `/scalar` with Bearer auth token authorization.

### 4.5. Cloud Orchestration (`Panacee.Sigma.AppHost` & `ServiceDefaults`)

Sigma is wired for **.NET Aspire**:
- `Panacee.Sigma.AppHost`: Programmatically provisions dependencies. When configured with `UsePostgreSQL`, it spawns a PostgreSQL container (`Panacee.SigmaDb`), ties it to the `web` project, and manages container startup lifecycles.
- `Panacee.Sigma.ServiceDefaults`: Configures OpenTelemetry metrics, distributed tracing with OTLP exporters, and ASP.NET Core health check endpoints (`/health` and `/alive`).

---

## 5. Complete Data Model & Database Schema

### 5.1. Entity Relationships & Aggregates

Sigma's database model contains **33 distinct DbSets** mapped in `ApplicationDbContext`:

```mermaid
erDiagram
    ApplicationUser ||--o| UserDetail : "has profile"
    ApplicationUser ||--o{ UserSession : "active sessions"
    ApplicationUser ||--o{ UserPreference : "preferences"
    ApplicationUser ||--o{ UserInterest : "interests"
    ApplicationUser ||--o{ Post : "authors"
    ApplicationUser ||--o{ Comment : "writes"
    ApplicationUser ||--o{ Course : "creates"
    ApplicationUser ||--o{ CourseEnrollment : "enrolls"

    UserDetail ||--o{ CompanyMember : "employed as"
    CompanyDetail ||--o{ CompanyMember : "employs"

    Post ||--o{ Comment : "has comments"
    Post ||--o{ PostLike : "liked by"
    Post ||--o{ PostMedia : "attaches media"
    Post ||--o{ PostUserTag : "tags users"
    Post ||--o{ PostCollaborator : "collaborators"
    Post ||--o{ PostHashtag : "tagged with"
    Post ||--o{ PostEditHistory : "tracks edits"
    Post ||--o{ StoriesTable : "ephemeral story"
    Course ||--o{ Lesson : "contains"
    Course ||--o{ CourseEnrollment : "has students"
    CourseEnrollment ||--o{ LessonProgress : "tracks completion"

    Hashtag ||--o{ PostHashtag : "references"
    Comment ||--o{ CommentLike : "liked by"
```

#### Detailed Entity Specifications:

| Entity Name | Primary Key | Key Attributes / Relationships | Business Purpose |
| :--- | :--- | :--- | :--- |
| **`ApplicationUser`** | `string` (GUID) | Identity properties, Email, PasswordHash, SecurityStamp | ASP.NET Core Identity root account. |
| **`UserDetail`** | `int` | `UserId`, `FirstName`, `LastName`, `UserName`, `Bio`, `ProfileImage`, `AccountType`, `IsVerified`, `WebsiteUrl` | Extended public profile details. |
| **`UserSession`** | `Guid` | `UserId`, `DeviceId`, `DeviceName`, `IpAddress`, `LastActiveAt`, `IsRevoked` | Active login sessions and device tracking. |
| **`UserPreference`**| `int` | `UserId`, `EmailNotifications`, `PushNotifications`, `Language`, `DarkMode` | Granular user configuration settings. |
| **`UserInterest`**  | `int` | `UserId`, `InterestKey` | Selected user interests for feed recommendations. |
| **`CompanyDetail`** | `int` | `OwnerUserId`, `CompanyName`, `Industry`, `WebsiteUrl`, `LogoUrl`, `Verified` | Organization / Business profiles. |
| **`CompanyMember`** | `int` | `CompanyDetailId`, `UserId`, `JobTitle`, `IsPublicTeamMember` | Links users to business employers. |
| **`Post`** | `int` | `UserId`, `Content`, `Location`, `MediaUrl`, `PostType`, `Visibility`, `IsDraft`, `ScheduledForUtc`, `PinnedAt`, `LikesCount`, `ViewCount` | Timeline posts, reels, announcements, product showcases. |
| **`PostMedia`** | `int` | `PostId`, `MediaUrl`, `MediaType` (Image/Video), `SortOrder`, `ThumbnailUrl` | Carousel images and multi-media attachments. |
| **`PostLike`** | `int` | `PostId`, `UserId`, `Created` | Post likes with composite unique constraint `(PostId, UserId)`. |
| **`PostView`** | `int` | `PostId`, `ViewerUserId`, `ViewedAt` | Unique view count tracking. |
| **`PostHashtag`** | `int` | `PostId`, `HashtagId` | Many-to-many relationship for discoverability. |
| **`Hashtag`** | `int` | `Tag` (unique normalized), `UsageCount` | Tag indexing and discovery ranking. |
| **`PostUserTag`** | `int` | `PostId`, `TaggedUserId`, `XCoordinate`, `YCoordinate` | Image photo tags for users. |
| **`PostCollaborator`**| `int` | `PostId`, `CollaboratorUserId`, `Status` (Accepted/Pending) | Shared co-authored posts. |
| **`PostEditHistory`**| `int` | `PostId`, `PreviousContent`, `EditedAt` | Audit trail of edited post captions. |
| **`Comment`** | `int` | `PostId`, `UserId`, `Content`, `ParentCommentId`, `IsRemoved`, `LikesCount` | Threaded post comments with soft deletion. |
| **`CommentLike`** | `int` | `CommentId`, `UserId`, `Created` | Comment likes tracking. |
| **`StoriesTable`** | `int` | `PostId`, `ViewersId` (JSON), `Replies`, `Reaction`, `Expiration` | 24-hour ephemeral stories with expiration date. |
| **`SavedPostCollection`**| `int` | `UserId`, `Name`, `CoverImageUrl`, `PostIds` | User bookmarks and saved collection folders. |
| **`UserFollow`** | `int` | `FollowerUserId`, `FollowedUserId`, `Created` | Unidirectional social following graph. |
| **`FollowRequest`** | `int` | `RequesterUserId`, `TargetUserId`, `Status` (Pending/Accepted/Rejected) | Follow approval requests for private profiles. |
| **`ConnectionRequest`**| `int` | `SenderUserId`, `ReceiverUserId`, `Status`, `SentAt` | LinkedIn-style mutual networking connections. |
| **`UserBlock`** | `int` | `BlockerUserId`, `BlockedUserId`, `Created` | Hard blocking preventing messaging and visibility. |
| **`UserMute`** | `int` | `MuterUserId`, `MutedUserId`, `Created` | Soft muting filtering users from timeline feeds. |
| **`ProfileView`** | `int` | `ViewedUserId`, `ViewerUserId`, `ViewedAt` | Profile analytics for "Who viewed your profile". |
| **`Course`** | `int` | `CreatorUserId`, `Title`, `Description`, `ThumbnailUrl`, `Price`, `IsFree`, `Status` (Draft/Published), `Version` | Educational course listing. |
| **`Lesson`** | `int` | `CourseId`, `Title`, `VideoUrl`, `DurationSeconds`, `SortOrder` | Individual course video chapters. |
| **`CourseEnrollment`**| `int` | `CourseId`, `StudentUserId`, `EnrolledAt`, `IsCompleted` | Student course enrollments. |
| **`LessonProgress`** | `int` | `CourseEnrollmentId`, `LessonId`, `WatchedSeconds`, `IsCompleted` | Real-time video lesson playback position and completion. |
| **`CourseUserView`** | `int` | `CourseId`, `ViewerUserId`, `ViewedAt` | Course listing view analytics. |
| **`Report`** | `int` | `ReporterUserId`, `TargetType` (User/Post/Comment), `TargetId`, `Reason`, `Status`, `Severity` | Trust & safety abuse reports. |
| **`RolePermission`** | `int` | `RoleName`, `Permission` | Dynamic RBAC permission matrix. |
| **`AuditLog`** | `int` | `UserId`, `Action`, `EntityName`, `EntityId`, `OldValues`, `NewValues`, `Level` | System-wide administrative audit logging. |

### 5.2. Enumerations & Value Objects

- **`PostType`:** `Post` (0), `Story` (1), `Reel` (2), `Announcement` (3), `ProductShowcase` (4).
- **`PostVisibility`:** `Public` (0), `FollowersOnly` (1), `ConnectionsOnly` (2), `Private` (3).
- **`AccountType`:** `General` (0), `Creator` (1), `Business` (2).
- **`CourseStatus`:** `Draft` (0), `Published` (1), `Archived` (2).
- **`ConnectionRequestStatus`:** `Pending` (0), `Accepted` (1), `Rejected` (2), `Cancelled` (3).
- **`ReportTargetType`:** `Post` (0), `User` (1), `Comment` (2).
- **`ReportStatus`:** `Pending` (0), `UnderReview` (1), `Resolved` (2), `Dismissed` (3).
- **`ReportSeverity`:** `Low` (0), `Medium` (1), `High` (2), `Critical` (3).
- **`Colour` (Value Object):** Enforces hexadecimal RGB color strings, throwing `UnsupportedColourException` on invalid values.

### 5.3. Database Migrations & Multi-DB Strategy

The backend dynamically selects database providers in `DependencyInjection.cs`:
1. If the connection string contains `server=` or `initial catalog=`, it initializes **SQL Server** via `options.UseSqlServer(...)` with automated retries.
2. Otherwise, it configures **SQLite** via `options.UseSqlite(...)` for local development.
3. Dedicated environment configurations (`appsettings.PostgreSQL.json`, `appsettings.SQLite.json`, `appsettings.SQLServer.json`) provide drop-in configurations for PostgreSQL in production and Docker containers.

EF Core Migrations track all historical changes:
- `20260418104140_Initial_Create`
- `20260418110643_AddUserPreferencesAndInterests`
- `20260418111527_Phase2_SessionsSocialProfileCache`
- `20260418114021_SocialConnectionsProfileSocial`
- `20260418124758_PostFeedExtensions_Apr2026`
- `20260418141249_RemoveIsPublicFromUserDetails`
- `20260418142217_AddCommentLikes`
- `20260418151938_AddCoursesAndLessons`
- `20260419043023_AddPostLikesAndCourseUserViews`
- `20260424120000_AddFollowRequests`
- `20260425123800_AddUserGroupMemberships`

---

## 6. Comprehensive Web API Endpoint Reference

All endpoints are mapped via ASP.NET Core Minimal APIs grouped by domain. All routes are prefixed with `/api/`:

### Authentication & Account Security (`/api/Auth/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/Auth/login` | Anonymous | Authenticates credentials and returns JWT access + refresh tokens. |
| `POST` | `/api/Auth/register` | Anonymous | Registers a new user account with ASP.NET Identity. |
| `POST` | `/api/Auth/refresh` | Anonymous | Issues a new access token using a valid refresh token. |
| `POST` | `/api/Auth/logout` | Authorized | Invalidates current user session tokens. |
| `POST` | `/api/Auth/logout-all` | Authorized | Rotates security stamp, terminating all active logins across devices. |
| `POST` | `/api/Auth/send-otp` | Rate Limited (20/min) | Generates and sends a 6-digit OTP code to email. |
| `POST` | `/api/Auth/verify-otp` | Rate Limited (20/min) | Verifies submitted OTP against cache/token provider. |
| `POST` | `/api/Auth/forgot-password` | Rate Limited (10/min) | Triggers account recovery email with reset token. |
| `POST` | `/api/Auth/reset-password` | Rate Limited (10/min) | Resets account password using recovery token/OTP. |
| `POST` | `/api/Auth/change-password` | Authorized | Changes password using old and new password inputs. |
| `POST` | `/api/Auth/me/password-reset-otp` | Authorized | Requests password reset OTP for currently signed-in user. |
| `POST` | `/api/Auth/me/password-reset-otp/confirm`| Authorized | Confirms OTP and applies password change for active user. |

### User Profiles & Preferences (`/api/UserDetails/*` & `/api/UserPreferences/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/UserDetails/me` | Authorized | Fetches profile of currently logged-in user. |
| `GET` | `/api/UserDetails/{userId}` | Authorized | Fetches public user details by user GUID. |
| `GET` | `/api/UserDetails/search` | Authorized | Searches users by name or username query. |
| `GET` | `/api/UserDetails/all` | Authorized | Lists all users (paged administrative directory). |
| `POST` | `/api/UserDetails/me` | Authorized | Creates initial user profile record. |
| `PATCH`| `/api/UserDetails/me` | Authorized | Partial update of bio, avatar URL, names, website. |
| `POST` | `/api/UserDetails/me/delete-account` | Authorized | Soft/hard delete user account and anonymize data. |
| `GET` | `/api/UserPreferences/me` | Authorized | Fetches user UI/notification preferences. |
| `PATCH`| `/api/UserPreferences/me` | Authorized | Updates theme, language, and notification toggles. |
| `GET` | `/api/UserPreferences/me/interests` | Authorized | Retrieves user selected interest tags. |
| `PUT` | `/api/UserPreferences/me/interests` | Authorized | Replaces user interest tags list. |

### Posts, Timeline & Feed (`/api/Posts/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Posts` | Authorized | Fetches ranked feed posts (supports `userId`, `postType`, `skip`, `take`). |
| `GET` | `/api/Posts/drafts` | Authorized | Fetches author's saved draft posts. |
| `GET` | `/api/Posts/{id}` | Authorized | Retrieves single post details including media attachments. |
| `GET` | `/api/Posts/{id}/collaborators`| Authorized | Fetches confirmed co-authors of a post. |
| `POST` | `/api/Posts` | Authorized | Creates a standard post, reel, or story. |
| `POST` | `/api/Posts/with-media` | Authorized | Uploads multipart media and creates post atomically. |
| `PATCH`| `/api/Posts/{id}` | Authorized | Updates post caption, hashtags, and visibility. |
| `DELETE`| `/api/Posts/{id}` | Authorized | Soft/hard deletes a post. |
| `PATCH`| `/api/Posts/{id}/like` | Authorized | Toggles post like status and increments/decrements counter. |
| `POST` | `/api/Posts/{id}/repost` | Authorized | Reposts content to current user's profile feed. |
| `POST` | `/api/Posts/{id}/view` | Authorized | Records unique post view event. |

### Comments (`/api/Comments/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Comments/post/{postId}` | Authorized | Retrieves comments list for a post. |
| `POST` | `/api/Comments` | Authorized | Creates top-level comment or threaded reply. |
| `PATCH`| `/api/Comments/{id}` | Authorized | Updates comment body text. |
| `PATCH`| `/api/Comments/{id}/like` | Authorized | Toggles like status on a comment. |
| `DELETE`| `/api/Comments/{id}` | Authorized | Soft deletes a comment (`IsRemoved = true`). |

### Ephemeral Stories (`/api/StoriesTables/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/StoriesTables` | Authorized | Fetches active (non-expired) stories from followed users. |
| `GET` | `/api/StoriesTables/{id}` | Authorized | Fetches single story metadata. |
| `GET` | `/api/StoriesTables/{id}/insights`| Authorized | Fetches viewer user list and view statistics. |
| `POST` | `/api/StoriesTables` | Authorized | Publishes a new 24-hour story. |
| `POST` | `/api/StoriesTables/{id}/view` | Authorized | Appends current user to story viewer list. |
| `POST` | `/api/StoriesTables/{id}/reply` | Authorized | Sends direct message reply in response to a story. |
| `PUT` | `/api/StoriesTables/{id}` | Authorized | Full update of story properties. |
| `PATCH`| `/api/StoriesTables/{id}` | Authorized | Partial update of reactions or story state. |
| `DELETE`| `/api/StoriesTables/{id}` | Authorized | Deletes an active story. |

### Social Graph, Follows & Connections (`/api/Follows/*`, `/api/Connections/*`, `/api/Social/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/Follows/{userId}` | Authorized | Follows a user (or creates follow request if private). |
| `DELETE`| `/api/Follows/{userId}` | Authorized | Unfollows a user. |
| `GET` | `/api/Follows/{userId}/followers`| Authorized | Lists followers of target user. |
| `GET` | `/api/Follows/{userId}/following`| Authorized | Lists users followed by target user. |
| `GET` | `/api/Follows/{userId}/followers/count`| Anonymous | Returns total follower count. |
| `GET` | `/api/Follows/{userId}/following/count`| Anonymous | Returns total following count. |
| `GET` | `/api/Follows/check/{userId}` | Authorized | Checks if current user follows target user. |
| `GET` | `/api/Follows/{userId}/mutual` | Authorized | Computes mutual connections between users. |
| `GET` | `/api/Follows/trending` | Authorized | Lists trending creator profiles. |
| `GET` | `/api/Follows/suggested` | Authorized | Recommends accounts based on common interests. |
| `POST` | `/api/Connections/{userId}/request` | Authorized | Sends LinkedIn-style connection request. |
| `POST` | `/api/Connections/requests/{id}/accept`| Authorized | Accepts pending connection request. |
| `POST` | `/api/Connections/requests/{id}/reject`| Authorized | Rejects pending connection request. |
| `DELETE`| `/api/Connections/requests/{id}` | Authorized | Withdraws sent connection request. |
| `DELETE`| `/api/Connections/partner/{userId}` | Authorized | Removes existing bidirectional connection. |
| `GET` | `/api/Connections/status/{userId}` | Authorized | Checks mutual connection status. |
| `GET` | `/api/Connections/pending` | Authorized | Lists incoming pending connection requests. |
| `POST` | `/api/Social/block/{userId}` | Authorized | Blocks user. |
| `DELETE`| `/api/Social/block/{userId}` | Authorized | Unblocks user. |
| `GET` | `/api/Social/blocked` | Authorized | Lists blocked users. |
| `POST` | `/api/Social/mute/{userId}` | Authorized | Mutes user from feed without unfollowing. |
| `DELETE`| `/api/Social/mute/{userId}` | Authorized | Unmutes user. |

### Chat & Ejabberd XMPP Bridge (`/api/Chat/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/Chat/register-ejabberd` | Anonymous | Registers a user node in the Ejabberd XMPP server. |
| `POST` | `/api/Chat/change-password-ejabberd`| Anonymous | Synchronizes Ejabberd user password with account password. |
| `POST` | `/api/Chat/message-ejabberd` | Anonymous | Dispatches direct message packet via Ejabberd HTTP API. |
| `POST` | `/api/Chat/add-contact-ejabberd` | Anonymous | Establishes bidirectional contact roster relationship. |
| `POST` | `/api/Chat/create-group-ejabberd`| Anonymous | Provisions MUC (Multi-User Chat) room on Ejabberd. |
| `POST` | `/api/Chat/add-member-ejabberd` | Anonymous | Adds user to MUC chat room roster. |
| `POST` | `/api/Chat/kick-member-ejabberd`| Anonymous | Removes user from MUC chat room. |
| `POST` | `/api/Chat/delete-group-ejabberd`| Anonymous | Destroys an existing MUC chat room. |
| `POST` | `/api/Chat/set_room_affiliation` | Anonymous | Configures MUC roles (owner, admin, member, outcast). |
| `GET` | `/api/Chat/registered-users-ejabberd`| Anonymous | Lists registered usernames in the XMPP cluster. |
| `GET` | `/api/Chat/groups` | Authorized | Lists active group chat rooms for current user. |
| `POST` | `/api/Chat/groups/join` | Authorized | Joins an existing group chat room. |
| `POST` | `/api/Chat/groups/leave` | Authorized | Leaves a group chat room. |
| `POST` | `/api/Chat/groups/assign` | Authorized | Assigns administrative permissions in group chat. |
| `GET` | `/api/Chat/group-membership/events`| Authorized | Long-polling event stream for group roster updates. |
| `POST` | `/api/Chat/connect` | Anonymous | Validates user connection credentials. |
| `POST` | `/api/Chat/send` | Authorized | Sends message through in-memory chat service. |
| `POST` | `/api/Chat/send-image` | Authorized | Uploads image attachment and sends formatted chat wire payload. |
| `GET` | `/api/Chat/messages` | Authorized | Polls queued inbound direct messages for current user. |

### Learning Platform & Courses (`/api/Courses/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Courses` | Authorized | Lists published course catalog. |
| `GET` | `/api/Courses/mine` | Authorized | Lists courses authored by current user (Creator Studio). |
| `GET` | `/api/Courses/enrolled` | Authorized | Lists courses enrolled by current user. |
| `GET` | `/api/Courses/{id}` | Authorized | Fetches course details, chapters, and lessons. |
| `GET` | `/api/Courses/{id}/analytics` | Authorized | Fetches enrollment counts, completion rates, and revenue. |
| `POST` | `/api/Courses` | Authorized | Creates new course draft. |
| `PATCH`| `/api/Courses/{id}` | Authorized | Updates course title, description, pricing, and thumbnail. |
| `POST` | `/api/Courses/{id}/publish` | Authorized | Publishes draft course to catalog. |
| `POST` | `/api/Courses/{id}/enroll` | Authorized | Enrolls student in course. |
| `POST` | `/api/Courses/{id}/lessons` | Authorized | Appends video lesson chapter to course. |
| `PATCH`| `/api/Courses/lessons/{id}` | Authorized | Updates lesson title, duration, and video URL. |
| `POST` | `/api/Courses/lessons/{id}/progress`| Authorized | Updates lesson watch progress (timestamp / completed). |

### Media Uploads & Processing (`/api/AwsMedia/*`, `/api/RabbitMqMedia/*`, `/api/LinkPreviews/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/AwsMedia/upload` | Anonymous | Multipart file upload directly to AWS S3 bucket. |
| `POST` | `/api/AwsMedia/upload-base64` | Anonymous | Uploads Base64 encoded image directly to S3. |
| `GET` | `/api/AwsMedia/get/{*key}` | Anonymous | Streams media content from S3 key. |
| `POST` | `/api/RabbitMqMedia/process` | Anonymous | Enqueues raw media file to RabbitMQ for asynchronous worker processing. |
| `POST` | `/api/RabbitMqMedia/fetch-remote`| Anonymous | Fetches remote media URL and enqueues processing task. |
| `GET` | `/api/LinkPreviews/preview` | Authorized | Scrapes OpenGraph meta tags from URL for rich link previews. |

### Company & Business Directory (`/api/CompanyDetails/*` & `/api/CompanyMembers/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/CompanyDetails/me` | Authorized | Retrieves company profile owned by current user. |
| `GET` | `/api/CompanyDetails/{userId}` | Authorized | Retrieves company profile for a specified owner. |
| `POST` | `/api/CompanyDetails/me` | Authorized | Creates company profile. |
| `PATCH`| `/api/CompanyDetails/me` | Authorized | Updates company description, logo, and website. |
| `DELETE`| `/api/CompanyDetails/me` | Authorized | Removes company profile. |
| `GET` | `/api/CompanyMembers/user/{userId}`| Authorized | Retrieves employment record of a user. |
| `GET` | `/api/CompanyMembers/{companyDetailId}/public-team`| Authorized | Lists public team members of an organization. |
| `GET` | `/api/CompanyMembers/{companyDetailId}`| Authorized | Full team member list with administrative roles. |
| `POST` | `/api/CompanyMembers/{companyDetailId}`| Authorized | Assigns member to company roster. |
| `DELETE`| `/api/CompanyMembers/{companyDetailId}/user/{userId}`| Authorized | Removes user from company roster. |

### Moderation, Roles & Audit Logging (`/api/Reports/*`, `/api/RolePermissions/*`, `/api/AuditLogs/*`, `/api/Sessions/*`)
| Verb | Endpoint | Authorization | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/Reports` | Authorized | Moderation queue listing reported posts/users. |
| `POST` | `/api/Reports` | Authorized | Submits abuse or violation report. |
| `PATCH`| `/api/Reports/{id}/status` | Authorized | Updates report status (`UnderReview`, `Resolved`, `Dismissed`). |
| `GET` | `/api/RolePermissions` | Authorized | Fetches RBAC permission matrix. |
| `PUT` | `/api/RolePermissions` | Authorized | Upserts permissions for a role. |
| `DELETE`| `/api/RolePermissions/{id}` | Authorized | Removes permission from role. |
| `GET` | `/api/AuditLogs` | Authorized | Lists system audit trail entries. |
| `POST` | `/api/AuditLogs` | Authorized | Creates explicit audit log entry. |
| `GET` | `/api/Sessions/me` | Authorized | Lists active device sessions for current user. |
| `POST` | `/api/Sessions/me/register` | Authorized | Registers or updates active device heartbeat. |
| `DELETE`| `/api/Sessions/{sessionId}` | Authorized | Revokes specific session token. |

---

## 7. Media Processing Engine (`pythonWorker`)

The `pythonWorker` is an independent Python service designed to offload heavy image and video manipulation from the ASP.NET Core backend.

```mermaid
sequenceDiagram
    autonumber
    actor User as Mobile App / Web
    participant API as .NET Web API (/api/RabbitMqMedia/process)
    participant RMQ as RabbitMQ Broker
    participant Worker as Python Worker (main.py)
    participant S3 as AWS S3 Bucket

    User->>API: Upload raw image / video (multipart)
    API->>S3: Upload temporary raw asset
    API->>RMQ: Publish task to 'media_image_tasks' or 'media_video_tasks'
    API-->>User: Return 202 Accepted { taskId, rawUrl }
    RMQ->>Worker: Consume message (prefetch = 1)
    Worker->>Worker: Download asset to /rawImages or /rawVideos
    alt Image Processing
        Worker->>Worker: PyVips smartcrop (attention) to 9:16 & resize 1080x1920
        Worker->>Worker: JPEG compression (Quality=50-70, optimize coding)
    else Video Processing
        Worker->>Worker: FFmpeg scale/crop to 9:16 (1080x1920)
        Worker->>Worker: Transcode libx264 (CRF 23, faststart) + AAC audio
    end
    Worker->>S3: Upload processed asset to target s3_key
    Worker->>RMQ: basic_ack delivery tag
```

### Technical Implementation Details:
1. **FastAPI Lifespan Management (`main.py`):**
   - Launches a dedicated daemon thread `start_rabbitmq_consumer()` on startup.
   - Declares durable queues `media_image_tasks` and `media_video_tasks` with `prefetch_count=1` to prevent worker memory exhaustion.
   - Gracefully closes connections on server shutdown.
2. **PyVips Image Pipeline (`vips_handler.py`):**
   - Opens image stream via libvips C-bindings.
   - Calculates aspect ratio; applies `smartcrop(new_width, new_height, interesting="attention")` to intelligently keep human faces and salient subjects centered.
   - Scales to standard 1080x1920 reel canvas dimensions.
   - Strips EXIF metadata to ensure privacy and compresses JPEG quality to optimal mobile streaming sizes.
3. **FFmpeg Video Pipeline (`video_handler.py`):**
   - Executes non-blocking subprocess with complex filter:
     `scale='if(gt(a,1080/1920),-2,1080)': 'if(gt(a,1080/1920),1920,-2)', crop=1080:1920`
   - Encodes with `libx264`, constant rate factor `crf=23`, and preset `medium`.
   - Audio is transcoded to AAC stereo at 128 kbps.
   - Sets `-movflags +faststart` to move the MP4 index (`moov` atom) to the beginning of the file, allowing instant video playback on mobile devices without downloading the entire file first.
4. **AWS S3 Provider (`awsprovider.py`):**
   - Direct multipart uploads via `boto3` client with custom ContentType parameters.
   - Resolves public CDN URLs using `AWS_PUBLIC_BASE_URL` or S3 bucket regional domains.

---

## 8. Mobile Client Architecture (`sigma-platform`)

### 8.1. Tech Stack & State Architecture

The primary mobile client resides in `sigma-platform/` and is built with modern React Native conventions:
- **Framework:** Expo SDK 54 (~54.0.33), React Native 0.81.5, React 19.1.0, TypeScript 5.9.2.
- **Server State & Caching:** **TanStack React Query v5** (`@tanstack/react-query`) handles query caching, pagination, optimistic updates, and background refetching.
- **Client Storage & Auth:** `@react-native-async-storage/async-storage` for tokens, coupled with `expo-secure-store` for sensitive cryptographic key storage.
- **Media Drivers:** `expo-video` and `expo-av` for reels and audio playback; `expo-image-picker` and `expo-image-manipulator` for device camera capture and pre-upload compression.
- **Offline Persistence:** **WatermelonDB v0.28.0** with SQLite native drivers on Android/iOS and LokiJS on Web.

### 8.2. Navigation Structure & Route Hierarchies

Navigation is powered by **React Navigation v7**:

```mermaid
graph TD
    Root[Root Navigator - index.tsx]
    Auth[AuthStack]
    Main[MainTabs]
    Admin[AdminStack]
    Moderator[ModeratorStack]

    Root -->|Not Authenticated| Auth
    Root -->|Role == User| Main
    Root -->|Role == Admin| Admin
    Root -->|Role == Moderator| Moderator

    subgraph Auth Screens
        Auth --> Splash[SplashScreen]
        Auth --> Login[LoginScreen]
        Auth --> Signup[SignupScreen]
        Auth --> Forgot[ForgotPasswordScreen]
        Auth --> OTP[OtpVerificationScreen]
        Auth --> Setup[CreateProfileScreen]
        Auth --> BusinessSetup[BusinessCreateProfileScreen]
        Auth --> Paywall[BusinessPaywallScreen]
    end

    subgraph Main Bottom Tabs
        Main --> TabHome[Feed / Home]
        Main --> TabDiscover[Discover]
        Main --> TabCreate[Create]
        Main --> TabReels[Reels]
        Main --> TabLearning[Learning]
        Main --> TabProfile[Profile]
    end

    TabHome --> StoryViewer[StoryViewerScreen]
    TabHome --> PostDetails[PostDetailsScreen]
    TabHome --> Comments[CommentsThreadScreen]
    TabHome --> Inbox[InboxScreen]
    Inbox --> Chat[ChatScreen]
    Inbox --> GroupChat[GroupChatScreen]
    Inbox --> NewGroup[NewGroupScreen]
```

### 8.3. Offline-First WatermelonDB Chat Persistence

To guarantee real-time performance and offline resilience, chat messages are cached locally using **WatermelonDB**:
- **Schema (`db/schema.ts`):** Defines `chat_messages` table with indexed fields: `owner_id`, `peer_id`, `direction`, `body`, `image_url`, `status`, `created_at`, `sender_label`.
- **Repository (`db/chatMessageRepository.ts`):** 
  - Manages atomic SQLite transactions on device.
  - Queries messages filtered by `owner_id` and `peer_id` ordered by `created_at ASC`.
  - Supports bidirectional offline reading; when connectivity is restored, unsent messages are dispatched and server deltas are merged.
- **Cross-Platform Storage Adapter:** `sigmaDatabase.native.ts` utilizes the JSI SQLite adapter on physical devices, while `sigmaDatabase.web.ts` falls back to LokiJS memory/IndexedDB for browser preview.

### 8.4. Feature Modules Breakdown

1. **`auth`:** Handles multi-step registration, JWT token persistence, refresh token rotation via Axios interceptors (`ApiClient.tsx`), and role selection onboarding.
2. **`feed`:** Timeline feed supporting text posts, media carousels, and stories row. Implements pull-to-refresh, endless pagination via TanStack Query, and real-time like/comment optimistic increments.
3. **`reels`:** Full-screen vertical swipe feed mimicking TikTok/Instagram Reels using `FlatList` with `pagingEnabled`, tracking visible item index to play/pause `expo-video` streams automatically.
4. **`create`:** Post composition engine supporting camera capture, album picker, multi-image preview, caption tagging (`#hashtag`, `@mention`), scheduling pickers, and direct upload.
5. **`discover`:** Search engine by username and hashtag, trending account showcases, and grid explore view.
6. **`learning`:** Education marketplace displaying course catalogs, lesson video players with timestamp persistence, course enrollments, and an instructor creation studio.
7. **`social`:** Professional networking interface for connection requests, status checks, pending lists, and mutual connection graphs.
8. **`admin` & `moderator`:** Back-office administrative tools for viewing audit logs, managing role permissions, reviewing user abuse reports, and taking moderation actions.

---

## 9. Secondary Web App & Legacy Template Artifacts

During repository inspection, two historical artifacts were identified:

1. **`src/Panacee.Sigma.MobileApp`:**
   - A React 19 + Vite web application configured as a Visual Studio `.esproj` inside `Sigma.slnx`.
   - Contains a boilerplate counter application. It serves as a placeholder created by the Clean Architecture SPA template before mobile efforts were consolidated into `sigma-platform`.
2. **`src/Application/` vs `src/Panacee.Sigma.Application/`:**
   - `src/Application/` contains commands and queries generated when developers ran `dotnet new ca-usecase` inside that directory.
   - The primary, fully-referenced application layer is `src/Panacee.Sigma.Application/`.

---

## 10. Testing & Quality Assurance Suites

The repository contains automated testing coverage across all tiers:

```mermaid
graph LR
    subgraph Unit Tests
        AppUnit["Panacee.Sigma.Application.UnitTests\n(Behaviours, Exceptions, Mappings)"]
        DomainUnit["Panacee.Sigma.Domain.UnitTests\n(Value Objects, Entity Logic)"]
    end

    subgraph Functional & Integration Tests
        FuncTests["Panacee.Sigma.Application.FunctionalTests\n(CustomWebApplicationFactory, Testcontainers, SQLite)"]
        InfraTests["Infrastructure.IntegrationTests\n(EF Core & External Bridges)"]
    end

    subgraph Acceptance & E2E Tests
        WebAccept["Panacee.Sigma.Web.AcceptanceTests\n(SpecFlow BDD + Selenium)"]
        PlaywrightE2E["Playwright E2E Suite\n(Cross-Browser Expo Web Automation)"]
    end
```

### Test Suites Breakdown:
1. **`playWright/` (End-to-End Suite):**
   - Configured in `playwright.config.ts` to spin up Expo Web on port 8082 (`pnpm exec expo start --web`).
   - Executes multi-browser tests (Chromium, Firefox, WebKit).
   - Validates user signup, login authentication journeys, splash transitions, and home feed post creation.
2. **`Application.FunctionalTests`:**
   - Leverages `Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactory`.
   - Uses `Testcontainers` for spinning up real PostgreSQL/SQL Server instances during automated test execution.
   - Tests user detail updates, account deletion workflows, and company detail upserts.
3. **`Application.UnitTests`:**
   - Tests `ValidationBehaviour`, `RequestLogger`, and AutoMapper profile projections.
4. **`Domain.UnitTests`:**
   - Validates domain logic, value object equality (e.g., `ColourTests`), and exception throwing.
5. **`Web.AcceptanceTests`:**
   - Implements Behavior-Driven Development (BDD) using **SpecFlow** scenarios and Page Object models (`LoginPage.cs`, `BasePage.cs`).

---

## 11. DevOps, Cloud Infrastructure & CI/CD Pipelines

### 11.1. GitLab CI/CD Pipeline (`.gitlab-ci.yml`)

The production pipeline deploys directly to a Windows Server hosting IIS:

```mermaid
flowchart LR
    Commit[Git Push to main] --> BuildStage[Stage: Build]
    BuildStage --> TestStage[Stage: Test]
    BuildStage --> DeployStage[Stage: Deploy]

    subgraph BuildStage [Build Job]
        DotnetBuild[dotnet build & publish -c Release]
        ArtifactZip[Create sigma-publish.zip]
    end

    subgraph DeployStage [Deploy Job - Alpine Runner]
        SCP[SCP zip to Windows C:\Temp]
        RemoteSSH[SSH Remote PowerShell Execution]
        StopIIS[Stop IIS Site & AppPool]
        KillW3WP[Kill orphan w3wp processes]
        Unzip[Expand zip to C:\HostingSpaces\admin\sigma.trektrail.in\wwwroot]
        StartIIS[Start IIS AppPool & Site]
    end
```

- **Production Domain:** `http://sigma.trektrail.in`
- **Target Path:** `C:\HostingSpaces\admin\sigma.trektrail.in\wwwroot`
- **Deployment Process:** Safely stops IIS website and AppPool, forces termination of locked worker processes (`w3wp`), extracts new binaries, and restarts the web application.

### 11.2. Azure Developer CLI & Bicep (`infra/` & `azure.yaml`)

Provisioning for Azure is managed via Bicep modules:
- `infra/main.bicep`: Subscription-level orchestrator.
- `infra/core/security/keyvault.bicep`: Azure Key Vault for secret management.
- `infra/core/monitor/monitoring.bicep`: Application Insights and Log Analytics workspace.
- `infra/services/web.bicep`: Azure App Service plan and Linux/Windows Web App hosting containerized or standalone ASP.NET Core applications.

---

## 12. 470-Item Roadmap Audit & Maturity Assessment

A 470-item product audit matrix is maintained in `roadmap-470-audit.csv` and generated by `scripts/generate-roadmap-audit.mjs`.

### Status Summary Across All 9 Functional Domains:

```
┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
│ Section      │ Total Items  │ Done         │ Partial      │ Missing      │
├──────────────┼──────────────┼──────────────┼──────────────┼──────────────┤
│ AUTH         │ 40           │ 18           │ 19           │ 3            │
│ PROFILE      │ 40           │ 12           │ 18           │ 10           │
│ POSTS        │ 60           │ 14           │ 26           │ 20           │
│ FEED         │ 40           │ 4            │ 16           │ 20           │
│ COMMENTS     │ 30           │ 7            │ 13           │ 10           │
│ MESSAGING    │ 50           │ 0            │ 20           │ 30           │
│ COMMERCE     │ 80           │ 0            │ 12           │ 68           │
│ LEARNING     │ 80           │ 0            │ 15           │ 65           │
│ ANALYTICS    │ 50           │ 0            │ 2            │ 48           │
├──────────────┼──────────────┼──────────────┼──────────────┼──────────────┤
│ TOTALS       │ 470          │ 55 (11.7%)   │ 141 (30.0%)  │ 274 (58.3%)  │
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────┘
```

### Key Gap Analysis & Roadmap Priorities:
1. **Commerce Integration:** The catalog data model exists in domain entities, but shopping cart checkout, Stripe/Shopify webhooks, and seller storefronts remain to be completed.
2. **Video Streaming & Learning:** Basic course and lesson entities are implemented; video transcoded playback via HLS/DASH and certificate generation are the next milestones.
3. **Advanced Analytics & Feed ML:** Basic post view and profile view counters are operational; vector embeddings, graph algorithms, and Redis caching layers are planned for subsequent phases.

---

## 13. Server Diagnostics & Operational Runbook

### Resolving Port Collisions (`server_crash_log.txt`)
The root directory records a known operational issue in `server_crash_log.txt`:
```
System.IO.IOException: Failed to bind to address http://127.0.0.1:5000: address already in use.
SocketException (10048): Only one usage of each socket address is normally permitted.
```

#### Remediation Procedure:
1. Locate the process occupying port 5000:
   ```powershell
   Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess
   ```
2. Terminate the rogue process:
   ```powershell
   Stop-Process -Id <ProcessId> -Force
   ```
3. Alternatively, launch Kestrel on dynamic ports via `launchSettings.json` or specify `ASPNETCORE_URLS=http://localhost:5050`.

### Standard Local Developer Startup Routine:

```powershell
# 1. Start RabbitMQ (Docker)
docker run -d --name sigma-rabbit -p 5672:5672 -p 15672:15672 rabbitmq:3-management

# 2. Start Python Media Worker
cd pythonWorker
.\venv\Scripts\activate
python main.py

# 3. Start .NET 10 Web API
cd src/Panacee.Sigma.Web
dotnet run

# 4. Start Expo Mobile Client
cd sigma-platform
pnpm install
pnpm start
```

---

*This document was generated from a comprehensive audit of all source files, schemas, configurations, and deployment pipelines in `D:\sigma-main`.*
