# Vettd flows

How the system is organised: one account can buy and sell, buyers and firms each have one dashboard, and everyone has one inbox. These diagrams are the source of truth for navigation; change them first, then the code.

Shareable version: open `docs/Vettd-System-Flowchart.pdf`.

## 1. System map

Where every page lives, and who sees it. Sign-in sends firm owners to the firm dashboard and everyone else to the buyer dashboard; firm owners switch between the two from the header.

```mermaid
flowchart LR
  subgraph PUBLIC["Public: anyone"]
    H["Home"] --> D["Directory"]
    H --> HIW["How it works"]
    D --> P["Firm profile"]
    D --> C["Compare"]
    D --> A["AI Assistant"]
    C --> P
    A --> P
    M["How we rank"]
  end
  P --> SI{"Signed in?"}
  SI -- "no" --> L["Sign in / Sign up<br/>returns to same page"]
  L --> SI
  SI -- "yes" --> R{"Owns a firm?"}
  R -- "no" --> BUY
  R -- "yes" --> SELL
  subgraph BUY["Buying: /dashboard/buyer"]
    B1["Next steps"] --> B2["Shortlist"]
    B1 --> B3["My projects"]
    B1 --> B4["Reviews I wrote"]
  end
  subgraph INBOX["One inbox: /messages"]
    I1["Conversations"]
    I2["Project invitations"]
    I3["Responses to my projects"]
  end
  subgraph SELL["Your firm: /dashboard"]
    F1["Next steps"] --> F2["Edit profile"]
    F1 --> F3["Case studies"]
    F1 --> F4["Reviews"]
    F1 --> F5["Leads + CSV"]
    F1 --> F6["Performance"]
    F1 --> F7["Team, billing, FAQ"]
  end
  BUY <-. "switch" .-> SELL
  BUY --> INBOX
  SELL --> INBOX
  subgraph ADM["Admin"]
    X1["Approve firms"]
    X2["Moderate reviews"]
    X3["Sponsored slots"]
  end
  SELL -. "new listing" .-> X1
  X2 -. "published" .-> P
```

## 2. Buyer finds and contacts a firm

"Request a quote" always means one firm. The reply continues as a conversation in the inbox, never by email only.

```mermaid
flowchart LR
  A["Home or Directory"] --> B["Filter and sort"]
  B --> C["Firm profile"]
  B --> CP["Compare up to 3"] --> C
  C --> S["Save to shortlist"]
  C --> Q["Request a quote"]
  Q --> SI{"Signed in?"}
  SI -- "no" --> E["Sent by email<br/>firm sees it in Leads"]
  SI -- "yes" --> T["Conversation opens<br/>/quotes/id"]
  T --> IN["Inbox: Conversations"]
  IN --> FR["Firm replies in the same thread"]
```

## 3. Buyer posts a project and gets matched

The header's main button. Matching suggests firms, the buyer invites up to three, and each response can be answered.

```mermaid
flowchart LR
  A["Post a project"] --> B["Describe the brief"]
  B --> SI{"Signed in?"}
  SI -- "no" --> L["Sign in, back to brief"] --> C
  SI -- "yes" --> C["SmartMatch suggests firms"]
  C --> D["Invite up to 3"]
  D --> E["Firm: Inbox, Project invitations"]
  E --> F{"Firm decides"}
  F -- "Pass" --> G["Archived"]
  F -- "Respond" --> H["Buyer: Inbox, Responses"]
  H --> I["Reply opens a conversation"]
  I --> J["Hire, then close the project"]
  J --> K["Write a review"]
```

## 4. A firm lists itself

"List your firm" shows only to people without a firm. Owners see "Your firm" instead.

```mermaid
flowchart LR
  A["List your firm"] --> SI{"Signed in?"}
  SI -- "no" --> L["Sign up, back to wizard"] --> W
  SI -- "yes" --> W["5-step wizard<br/>Basics, Services, Locations, Pricing, Contact"]
  W --> X["Save and exit any time"] --> DR["Dashboard: Draft"]
  W --> S["Submit"] --> IR["Dashboard: In review"]
  IR --> AD["Admin approves"]
  AD --> LIVE["Profile is live"]
  LIVE --> N["Next steps: profile, case study, first review, leads"]
```

## 5. Firm adds a case study and asks for a review

Case studies replace the old separate "Portfolio" and "Projects" pages. Each one can carry a review request.

```mermaid
flowchart LR
  A["Your firm: Case studies"] --> B["Add case study"]
  B --> C{"How"}
  C -- "Upload document" --> D["Extract details"]
  C -- "From a URL" --> D
  C -- "Enter manually" --> E["Form and images"]
  D --> E
  E --> F["Saved, shown on profile"]
  F --> G["Copy review link"]
  G --> H["Send to the client"]
  H --> R["Client writes the review"]
```

## 6. Someone writes a review

"Write a review" opens the directory in review mode, so the reviewer picks the firm first.

```mermaid
flowchart LR
  A["Write a review<br/>header or firm's link"] --> B["Pick the firm"]
  B --> C{"Form or chat"}
  C -- "Form" --> D["Ratings and text"]
  C -- "Chat" --> E["AI interview"]
  D --> SI{"Signed in?"}
  E --> SI
  SI -- "no" --> L["Sign in, back to review"] --> F
  SI -- "yes" --> F["Submitted: pending"]
  F --> G["Admin checks it"]
  G --> H["Published on profile"]
  H --> I["Firm replies publicly"]
```

## 7. Admin moderation

Paying never changes a score: sponsored slots are labelled and kept apart from ranking.

```mermaid
flowchart LR
  A["Admin"] --> B["New listings"]
  A --> C["Review queue"]
  A --> D["Sponsored slots"]
  B --> B1["Publish firm"]
  C --> C1["Publish as verified"]
  C --> C2["Publish unverified"]
  C --> C3["Reject"]
  C1 --> R["Ranking updates"]
  C2 --> R
  D --> D1["Labelled slot, score unchanged"]
```

## What changed

| Before | After | Why |
|---|---|---|
| Five places to read messages | One inbox at /messages with three tabs | Every conversation lives in one place |
| Buyers can't answer a firm's project response | Each response has Reply, which opens a conversation | Removes a dead end |
| "Get a quote" means three things | "Post a project" (header) and "Request a quote" (one firm) | One meaning per button |
| "Projects" and "Portfolio" for firms | "Case studies", one page | Not confused with buyer projects |
| Firm dashboard mixes in buyer content | Two dashboards, switch in the header | Clear role at all times |
| Sign-in always lands on /dashboard | Firm owners: firm dashboard. Others: buyer dashboard | Lands where the user works |
| Signed-out Save or Message loses the action | Sign-in returns to the same page | No lost work |
| "Leave a review" just opens the directory | Directory in review mode with a "pick the firm" banner | The link does what it says |
| "List your firm" shown to owners | Owners see "Your firm" | No accidental second listing |
| No guidance on what to do next | "Next steps" strip on both dashboards, plus a How it works page | Users always know the next step |

## Where things live

| Need | Route |
|---|---|
| Buyer home | `/dashboard/buyer` |
| Firm home | `/dashboard` (redirects to `/dashboard/buyer` if you have no firm) |
| Inbox: conversations | `/messages` |
| Inbox: responses to my projects | `/messages?tab=responses` |
| Inbox: project invitations (firms) | `/dashboard/inquiries` |
| Post a project | `/get-a-quote` → `/projects/new` |
| Request a quote from one firm | `/provider/[slug]#quote` |
| Write a review | `/directory?review=1` → `/review/new?provider=` |
| Case studies | `/dashboard/projects` (old `/dashboard/portfolio` redirects here) |
| Account settings | `/account` |
| How it works (public) | `/how-it-works` |
