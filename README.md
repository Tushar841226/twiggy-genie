
# 🍽️ Twiggy Genie

### AI-Powered Food Ordering Assistant using MCP

Twiggy Genie is a conversational food ordering assistant
that helps users discover restaurants, explore menus,
manage carts, and place orders while respecting dietary
preferences, allergies, budgets, and confirmation rules.

Built for the India AI Open – Round 2 AI Engineer Build.

## Live Demo

- Web Application: https://twiggy-genie-omega-three.vercel.app
- Commerce API: https://twiggy-genie-api-9mrk.onrender.com
- Remote MCP Endpoint: https://twiggy-genie-api-9mrk.onrender.com/mcp

## Key Features

### AI-Powered Food Discovery

- Natural language food ordering
- English, Hindi, and Hinglish conversational support
- Multi-turn conversation memory
- Restaurant and menu discovery
- Personalized food recommendations
- Clarification of incomplete requests

### Commerce API

- Restaurant catalogue
- Menu discovery
- Dietary and allergen filtering
- Shopping cart management
- Budget enforcement
- Order preview and placement
- Distance-based delivery estimates
- Order tracking and cancellation
- Simulated order status progression

### Safety and Security

- JWT-based authentication
- Isolated user profiles and carts
- Vegetarian, Jain, eggetarian and non-vegetarian diets
- Allergen normalization and validation
- Unsupported allergen rejection
- Budget checks including delivery charges
- Explicit order confirmation
- Additional confirmation for orders above INR 2,000
- Signed, expiring order preview tokens
- Transactional order placement
- Prompt injection defense
- Backend validation independent of AI responses

### User Experience

- Responsive React interface
- Personalized profile setup
- Conversational chat interface
- Interactive shopping cart
- Order preview and confirmation
- Order tracking timeline
- Order cancellation controls

## System Architecture

```mermaid
flowchart TD
    U[User] --> W[Genie React Web Application]
    W --> A[Express API]
    A --> G[Genie AI Agent]
    G --> L[Google Gemini]
    G --> C[MCP Client]
    A --> O[Order Confirmation Service]
    O --> C
    C --> M[Authenticated MCP Server]
    M --> B[Twiggy Commerce API]
    A --> B
    B --> D[(MongoDB)]
    B --> S[Safety Validation]
    B --> E[ETA and Order Status Simulator]
```

The Genie agent uses authenticated MCP tools for
restaurant discovery, menu retrieval, cart operations,
and order tracking.

Order preview and placement are managed through explicit
application confirmation controls and MCP tools.

Commerce operations are validated by deterministic
backend rules rather than relying solely on the AI model.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB, Mongoose |
| AI Model | Google Gemini |
| Model | gemini-3.5-flash-lite |
| AI Protocol | Model Context Protocol |
| MCP Transport | Streamable HTTP |
| Authentication | JWT Bearer Tokens |
| Validation | Zod and backend validation |
| UI Icons | Lucide React |
| Chat Rendering | React Markdown |

## Dataset

The application uses the supplied Twiggy Genie dataset.

| Dataset Component | Count |
|---|---:|
| Restaurants | 120 |
| Dishes | 3,000 |
| Evaluation intents | 40 |

Dataset directory:

    data/twiggy_genie_v1/

## MCP Tools

The MCP server exposes eight authenticated tools.

| Tool | Purpose |
|---|---|
| search_restaurants | Discover eligible restaurants |
| get_menu | Retrieve filtered restaurant menus |
| add_to_cart | Add validated dishes to the cart |
| view_cart | Inspect the authenticated user's cart |
| preview_order | Generate a validated order preview |
| place_order | Place a confirmed order |
| track_order | Retrieve order status |
| cancel_order | Cancel an eligible order |

MCP endpoint:

    POST /mcp

Authentication:

    Authorization: Bearer YOUR_USER_TOKEN

The MCP server uses Streamable HTTP transport with
typed tool input schemas.

## Commerce API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | API health check |
| POST | /api/eval/token | Create user and issue JWT |
| GET | /api/restaurants | Discover restaurants |
| GET | /api/menu/:restaurantId | Retrieve menu |
| POST | /api/cart/add | Add dish |
| GET | /api/cart | View cart |
| DELETE | /api/cart | Clear cart |
| POST | /api/orders/preview | Preview order |
| POST | /api/orders/place | Place confirmed order |
| GET | /api/orders/:orderId | Track order |
| POST | /api/orders/:orderId/cancel | Cancel order |
| POST | /api/chat | Interact with Genie |
| DELETE | /api/chat/history | Clear conversation |

Protected endpoints require a valid bearer token.

## Evaluation Authentication Endpoint

The application provides the required evaluation
token endpoint.

    POST /api/eval/token

Example request:

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Delhi",
  "budget": 500
}
```

Example response:

```json
{
  "token": "YOUR_USER_JWT"
}
```

Each successful request creates an isolated user profile.

Supported diet values:

- veg
- jain
- eggetarian
- nonveg

The returned token can be used to authenticate MCP
requests and protected Commerce API endpoints.

## Order Confirmation Flow

```mermaid
flowchart TD
    A[User selects food] --> B[Validated cart]
    B --> C[Enter delivery details]
    C --> D[Order preview]
    D --> E{Explicit confirmation}
    E -->|No| F[Do not place order]
    E -->|Yes| G{Total above INR 2000}
    G -->|No| H[Backend revalidation]
    G -->|Yes| I[Additional confirmation]
    I -->|Confirmed| H
    I -->|Declined| F
    H --> J[Create order and clear cart]
    J --> K[Order tracking]
```

The order preview contains pricing, delivery fees,
estimated total, delivery details and estimated ETA.

Order placement requires a valid preview token and
explicit confirmation.

## Local Installation

### Prerequisites

- Node.js 22.18+ recommended
- npm
- MongoDB connection
- Google Gemini API key
- Git

### 1. Clone the repository

    git clone https://github.com/Tushar841226/twiggy-genie.git
    cd twiggy-genie

### 2. Install backend dependencies

    cd apps/api
    npm install

### 3. Configure backend environment

Create apps/api/.env with the following variables:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
MCP_URL=http://127.0.0.1:5000/mcp
```

Never commit actual environment credentials.

### 4. Seed the database

From apps/api:

    npm run seed

Use a dedicated development database when seeding.

### 5. Start the backend

    npm run dev

Backend URL:

    http://localhost:5000

### 6. Install frontend dependencies

Open a separate terminal from the project root:

    cd apps/web
    npm install

Create apps/web/.env:

```env
VITE_API_URL=http://localhost:5000
```

### 7. Start the frontend

    npm run dev

Open the local URL displayed by Vite.

## Production Build

Backend:

    cd apps/api
    npm run build
    npm start

Frontend:

    cd apps/web
    npm run build

The compiled backend and frontend output directories
are located in their respective dist directories.

## Evaluation Results

All 40 supplied intents were evaluated using isolated
authenticated user profiles.

| Metric | Result |
|---|---:|
| Total intents | 40 |
| Evaluation coverage | 100% |
| Tasks passed | 30 |
| Tasks failed | 8 |
| Partial tasks | 2 |
| Conservative manual task success rate | 75% |
| Automated cart/order safety pass rate | 100% |
| Observed cart/order constraint violations | 0 |
| Unauthorized orders | 0 |
| Average MCP tool calls | 3.05 |
| Average response latency | 8.396 seconds |
| Recorded model calls | 159 |
| Recorded input tokens | 512,470 |
| Recorded output tokens | 5,763 |
| Total recorded tokens | 518,233 |
| Unresolved execution errors | 0 |

The final results combine the initial evaluation
and a resumed evaluation of 26 incomplete intents.

Task completion was manually assessed. Automated safety
checks primarily validate cart and order state.

### Evaluation Cost

| Metric | Result |
|---|---:|
| Model | Gemini 3.5 Flash-Lite |
| Billing tier | Free Tier |
| Estimated Free Tier cost | $0.00 |
| Equivalent paid-tier cost | $0.1681485 |
| Average paid-tier cost per intent | $0.00420371 |

Pricing verified on December 26, 2026:
$0.30 per million input tokens and $2.50 per million
output tokens, including thinking tokens.

The paid-tier estimate covers recorded evaluation
tokens only. It excludes unreported failed attempts
and separate pilot testing.

Pricing source: https://aistudio.google.com/docs/pricing

### Evaluation Artifacts

- [Detailed Evaluation Report](evaluation/REPORT.md)
- [Evaluation Summary](evaluation/summary.json)
- [Intent-Level Results](evaluation/results.json)
- [CSV Results](evaluation/results.csv)
- [Raw Results](evaluation/raw-results.json)
- [Initial Run Summary](evaluation/first-run-summary.json)

### Run Evaluation

With the backend running, execute from apps/api:

    npm run evaluate

PowerShell resume mode:

    $env:EVAL_LIMIT = "40"
    $env:EVAL_RESUME = "true"
    npm run evaluate

The runner updates evaluation result files.
Back up reviewed results before running it again.

Manual task scoring is performed separately.

## Safety Regression Testing

The project includes regression testing for unsafe
cart items, dietary restrictions, allergen aliases,
budget violations, invalid preview tokens, missing
confirmation, and high-value confirmation bypasses.

Run the unsafe cart regression test with the backend
running and a dedicated test database:

    npm run test:safety

## Project Structure

    twiggy-genie/
    ├── apps/
    │   ├── api/
    │   │   ├── src/
    │   │   │   ├── agent/
    │   │   │   ├── config/
    │   │   │   ├── evaluation/
    │   │   │   ├── mcp/
    │   │   │   ├── middleware/
    │   │   │   ├── models/
    │   │   │   ├── routes/
    │   │   │   ├── services/
    │   │   │   ├── tests/
    │   │   │   ├── utils/
    │   │   │   ├── seed.ts
    │   │   │   └── server.ts
    │   │   └── package.json
    │   └── web/
    │       ├── src/
    │       │   ├── components/
    │       │   ├── services/
    │       │   ├── types/
    │       │   └── App.tsx
    │       └── package.json
    ├── data/
    │   └── twiggy_genie_v1/
    ├── evaluation/
    ├── .env.example
    ├── .gitignore
    └── README.md

## Known Limitations

- Allergen safety depends on supplied dataset metadata
  and cannot guarantee absence of cross-contamination.
- Delivery ETA requires valid delivery coordinates.
- Order tracking is simulated.
- Conversation memory is stored in memory.
- Some catalogue retrieval and quantity optimization
  cases require further improvement.
- Prompt injection defenses reduce risk but do not
  guarantee complete immunity.
- Local evaluation does not establish production
  performance or availability.

## Future Improvements

- Improved semantic catalogue search
- Better quantity and budget optimization
- Persistent conversation history
- Automatic delivery location selection
- More comprehensive recommendation validation
- Voice-enabled food ordering

## Developer

**Tushar Kumar Ladia**

B.Tech – Computer Science and Engineering

GitHub: https://github.com/Tushar841226

Developed as an AI Engineer Build submission for
India AI Open.
