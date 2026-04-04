# Nina Front — WhatsApp Conversational AI Platform · Dashboard

> Panel de administración para gestionar bots, flujos conversacionales, conversaciones en tiempo real y base de conocimiento.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [Installation & Setup](#installation--setup)
- [Build & Deployment](#build--deployment)
- [API Integration](#api-integration)
- [UI Decisions](#ui-decisions)
- [Diagrams](#diagrams)

---

## Overview

**Nina Front** es el dashboard de operaciones de la plataforma. Permite a equipos de soporte y administradores:

- Gestionar múltiples **bots de WhatsApp** y sus integraciones
- Diseñar **flujos conversacionales** con un editor visual drag-and-drop (nodos y conexiones)
- Operar el **inbox de conversaciones** en tiempo real con toma de control humano
- Importar y gestionar la **base de conocimiento FAQ** desde CSV
- Monitorear **analytics** de mensajes, conversaciones y tiempos de respuesta
- Administrar **tickets**, agentes y empresas multi-tenant

### Comunicación con el backend

El frontend se comunica exclusivamente con `backend` vía REST API (`/api/*`). En desarrollo usa el proxy de Vite para evitar CORS. En producción apunta directamente al dominio del backend mediante variables de entorno.

---

## Architecture

### Pattern: Feature-based SPA

La aplicación es un **Single Page Application** organizado por features de negocio. Cada sección del producto tiene su propia vista, y los componentes de UI se separan por reutilización.

```
src/
├── views/          ← Una carpeta por feature (página)
├── components/     ← Componentes reutilizables por dominio
├── services/       ← Capa de acceso a la API (axios)
├── composables/    ← Lógica reactiva reutilizable (Vue Composition API)
├── router/         ← Definición de rutas SPA
└── assets/         ← Estilos globales, fuentes
```

### Manejo de estado

No se usa Pinia ni Vuex. El estado se maneja con el patrón **composable + ref local por vista**:

- El estado de cada pantalla vive en el `<script setup>` de su vista
- El estado compartido (sesión, permisos) se extrae en composables (`usePermissions`)
- El token JWT se persiste en `localStorage` y se inyecta automáticamente en cada request via interceptor de axios

Esta decisión reduce la complejidad para un dashboard de backend-office donde el estado cross-vista es mínimo.

### Permisos

El composable `usePermissions` provee `can('create' | 'edit' | 'delete')` en cada vista. Los botones de acción se ocultan declarativamente con `v-if="can('edit')"`.

---

## Tech Stack

| Categoría | Tecnología | Versión |
|---|---|---|
| Framework | Vue 3 (Composition API) | 3.x |
| Lenguaje | TypeScript | 5 |
| Build tool | Vite | 5 |
| HTTP Client | Axios | 1.x |
| Router | Vue Router | 4 |
| Editor de flujos | VueFlow (`@vue-flow/core`) | — |
| Estilos | CSS scoped (sin framework CSS externo) | — |

---

## Project Structure

```
frontend/
├── src/
│   ├── main.ts                    # Bootstrap Vue + Router
│   ├── App.vue                    # Layout raíz con sidebar y router-view
│   ├── router/
│   │   └── index.ts               # Rutas SPA con guards de autenticación
│   ├── services/
│   │   └── api.ts                 # Instancia axios centralizada + todos los endpoints
│   ├── composables/
│   │   └── usePermissions.ts      # Control de permisos por rol
│   ├── components/
│   │   └── flow/
│   │       ├── FlowNodeCard.vue   # Tarjeta visual de nodo en el canvas
│   │       └── NodeConfigPanel.vue # Panel lateral de configuración de nodo
│   └── views/
│       ├── auth/
│       │   └── LoginView.vue
│       ├── dashboard/
│       │   └── DashboardView.vue
│       ├── bots/
│       │   ├── BotsView.vue       # Lista de bots
│       │   └── BotDetailView.vue  # Detalle: flujos + integraciones
│       ├── conversations/
│       │   ├── InboxView.vue      # Chat en tiempo real + toma de control
│       │   └── ConversationsView.vue
│       ├── flows/
│       │   └── FlowEditorView.vue # Editor visual con VueFlow
│       ├── knowledge-base/
│       │   └── KnowledgeBaseView.vue # Import CSV + lista FAQ
│       ├── tickets/
│       │   └── TicketsView.vue
│       ├── analytics/
│       │   └── AnalyticsView.vue
│       ├── settings/
│       │   └── AiSettingsView.vue # Config OpenAI por bot
│       ├── users/
│       │   └── UsersView.vue
│       ├── categories/
│       │   └── CategoriasView.vue
│       └── companies/
│           └── CompaniesView.vue
├── .env.development               # Variables para desarrollo (excluido de git)
├── .env.production                # Variables para producción (excluido de git)
├── .env.example                   # Plantilla pública sin valores sensibles
├── vite.config.ts                 # Config Vite: proxy dev, alias @, env
├── .gitignore
└── package.json
```

---

## Environment Variables

Vite expone al cliente únicamente variables con prefijo `VITE_`.

| Variable | Descripción | Dev | Prod |
|---|---|---|---|
| `VITE_BACKEND_URL` | URL del backend para el proxy de Vite (solo dev) | `http://localhost:4000` | `https://api.tudominio.com` |
| `VITE_API_BASE_URL` | URL base que axios usa para los requests | `""` (vacío → proxy relativo) | `https://api.tudominio.com` |

### Lógica de routing por entorno

```
┌─────────────────────────────────────────────────────────────┐
│ DESARROLLO                                                    │
│                                                               │
│  Browser → GET /api/bots                                     │
│         → Vite proxy → http://localhost:4000/api/bots        │
│                                                               │
│  VITE_API_BASE_URL = ""  →  axios baseURL = "/api"           │
│  VITE_BACKEND_URL = "http://localhost:4000"  (proxy target)  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ PRODUCCIÓN                                                    │
│                                                               │
│  Browser → GET https://api.tudominio.com/api/bots            │
│         → directo al servidor backend                        │
│                                                               │
│  VITE_API_BASE_URL = "https://api.tudominio.com"             │
│  → axios baseURL = "https://api.tudominio.com/api"          │
└─────────────────────────────────────────────────────────────┘
```

Copia la plantilla y completa los valores:

```bash
cp .env.example .env.development   # para desarrollo
cp .env.example .env.production    # para producción
```

---

## Installation & Setup

### Prerrequisitos

- Node.js 18+
- npm 9+
- Backend `backend` corriendo (local o remoto)

### Desarrollo local

```bash
# 1. Clonar repositorio
git clone https://github.com/tu-org/frontend.git
cd frontend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.development
# Editar VITE_BACKEND_URL con la URL de tu backend local

# 4. Iniciar servidor de desarrollo
npm run dev
```

Disponible en `http://localhost:3000`.

---

## Build & Deployment

### Build de producción

```bash
npm run build
```

Genera la carpeta `dist/` con archivos estáticos optimizados.

### Deployment en servidor (nginx)

```nginx
server {
    listen 80;
    server_name app.tudominio.com;

    root /var/www/frontend/dist;
    index index.html;

    # SPA fallback — todas las rutas devuelven index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

> El backend NO debe correr en el mismo servidor nginx. Cada proyecto se despliega de forma independiente.

### Deployment en Vercel / Netlify

```bash
# Vercel
vercel --prod

# Netlify
netlify deploy --prod --dir=dist
```

Configurar las variables de entorno en el dashboard de la plataforma:

- `VITE_API_BASE_URL` = `https://api.tudominio.com`
- `VITE_BACKEND_URL` = `https://api.tudominio.com`

---

## API Integration

### Capa de servicio centralizada

Todos los accesos al backend pasan por `src/services/api.ts`. Nunca se hace `fetch` o `axios` directamente en los componentes.

```typescript
// api.ts — instancia única compartida
const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL ?? '') + '/api',
  timeout: 15000,
})

// Interceptor: inyecta token en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Interceptor: redirige a /login en 401
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err.response?.data || err)
  },
)
```

### Uso en vistas

```typescript
// Ejemplo en BotDetailView.vue
import { flowsApi, botsApi } from '@/services/api'

const [bot, flows] = await Promise.all([
  botsApi.getOne(botId),
  flowsApi.getByBot(botId),
])
```

### Endpoints disponibles

| Export | Recursos |
|---|---|
| `authApi` | login, me, register |
| `botsApi` | CRUD bots, toggle active |
| `conversationsApi` | inbox, take/release, send message, priority |
| `messagesApi` | historial por conversación |
| `flowsApi` | CRUD flujos, save canvas |
| `integrationsApi` | canales WhatsApp por bot |
| `aiSettingsApi` | configuración OpenAI por bot |
| `knowledgeBaseApi` | import CSV, list, delete FAQ flows |
| `ticketsApi` | CRUD tickets, comentarios, asignación |
| `analyticsApi` | métricas de conversaciones y mensajes |
| `categoriasApi` | categorías y subcategorías |
| `companiesApi` | multi-tenant: apps y usuarios |
| `mediaApi` | upload de archivos |

---

## UI Decisions

### CSS propio sin framework

Se eligió CSS scoped por componente en lugar de Tailwind o Bootstrap. Motivo: el dashboard tiene un design system propio con pocas variantes de componentes. Agregar un framework de utilidades generaría más ruido que valor en este contexto.

Variables CSS globales definen la paleta de colores y spacing, permitiendo theming futuro sin refactoring.

### Editor de flujos con VueFlow

`@vue-flow/core` provee el canvas interactivo con drag-and-drop, zoom, pan y conexión de nodos. Los tipos de nodo personalizados (`FlowNodeCard`) se registran como templates de VueFlow, manteniendo el renderizado desacoplado de la lógica de negocio.

### Mensajes formato WhatsApp

Los mensajes enviados al usuario vía flujos usan formato WhatsApp nativo: `*negrita*`, `_cursiva_`. El dashboard los muestra en texto plano — la representación visual la hace WhatsApp, no el dashboard.

### Permisos declarativos

```vue
<button v-if="can('delete')" @click="deleteFlow(flow.id)">🗑</button>
```

Los botones de acción destructiva se ocultan en el template con `v-if` basado en el rol. Sin lógica de permisos dispersa en handlers.

---

## Diagrams

### Flujo de datos — Inbox de conversaciones

```mermaid
sequenceDiagram
    participant Agent as Agente (Browser)
    participant FE as frontend
    participant BE as backend
    participant WA as WhatsApp

    Agent->>FE: Abre inbox del bot
    FE->>BE: GET /api/conversations/bot/:botId?status=active
    BE-->>FE: [ { id, contactPhone, status, lastMessageAt, ... } ]
    FE->>Agent: Muestra lista de conversaciones

    Agent->>FE: Selecciona conversación
    FE->>BE: GET /api/conversations/:id (con messages)
    BE-->>FE: { conversation, messages: [...] }
    FE->>Agent: Muestra historial del chat

    Agent->>FE: Click "Tomar control"
    FE->>BE: POST /api/conversations/:id/take
    BE-->>FE: { mode: 'human', assignedAgentId: X }
    FE->>Agent: Habilita input de texto

    Agent->>FE: Escribe y envía mensaje
    FE->>BE: POST /api/conversations/:id/message { text }
    BE->>WA: Envía mensaje vía integración
    BE-->>FE: { sent: true }
```

### Comunicación frontend ↔ backend

```mermaid
graph LR
    subgraph frontend ["frontend (Vue 3)"]
        V[Views] --> S[api.ts\nAxios]
        C[Components] --> V
    end

    subgraph backend ["backend (NestJS)"]
        CT[Controllers] --> SV[Services]
        SV --> DB[(MySQL)]
        SV --> OAI[OpenAI API]
        SV --> WA[WhatsApp\nMeta / YCloud]
    end

    S -- "REST /api/*\nBearer JWT" --> CT
```

### Flujo de autenticación

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as frontend
    participant BE as backend

    U->>FE: POST /login { email, password }
    FE->>BE: POST /api/auth/login
    BE-->>FE: { access_token, user }
    FE->>FE: localStorage.setItem('token', ...)
    FE->>U: Redirect → /dashboard

    Note over FE,BE: Cada request siguiente incluye<br/>Authorization: Bearer <token>

    U->>FE: Navega a ruta protegida
    FE->>FE: router guard: token existe?
    alt Sin token
        FE->>U: Redirect → /login
    else Con token
        FE->>BE: GET /api/auth/me
        BE-->>FE: { id, email, role }
        FE->>U: Renderiza vista
    end
``` 

## 👤 Credits

<div align="center">

Architect & Lead Engineer — **Ing. Juan Pablo Guamán Rodríguez**

Built and maintained by [**CLIPP Ecuador S.A.S**](https://clipp.app/)

<p>
  <a href="https://play.google.com/store/apps/details?id=com.kradac.clipp_maas">
    <img src="https://img.shields.io/badge/Google%20Play-Available-34A853?style=flat-square&logo=google-play&logoColor=white" alt="Google Play" />
  </a>
  <a href="https://apps.apple.com/ec/app/clipp-movilidad-delivery/id1462115136">
    <img src="https://img.shields.io/badge/App%20Store-Available-0D96F6?style=flat-square&logo=apple&logoColor=white" alt="App Store" />
  </a>
  <img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

</div>
