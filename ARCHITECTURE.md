# AI არქიტექტურა — claim CRM

## საერთო პრინციპი
Angular (UI) → Node (AI აგენტი, tool-ები) → .NET (მონაცემები, მომხმარებლის Bearer ტოკენით)

- API key მხოლოდ Node-ზე; AI-ს .NET-ზე პირდაპირი წვდომა არ აქვს
- tool-ები მხოლოდ კითხულობენ; AI-ს ეგზავნება ჯამები/ცნობარები, არა კლიენტების ჩანაწერები
- მოდელი: Claude Haiku 5.5; ლიმიტები: 5 მოთხოვნა/წთ, 300 სიმბოლო, Console-ის თვიური ლიმიტი

## 1. AI ფილტრი (მზადაა)
- Angular: ✨ / Enter → `POST /ai/search`
- Node: Anthropic SDK, Tool Runner; tool-ები: get_active_managers, get_statuses, apply_filters, out_of_scope
- პასუხი: ფილტრები (JSON) → Angular ადებს ცხრილზე
- ქეშირება, usage ლოგი, evals
- ექსპორტი: ელოდება .NET-ის ფილტრებიან ექსპორტის მეთოდს

## 2. AI ჩატი (გეგმა)
- Angular: ჩატის UI, HTTP `POST /ai/chat` (websocket არ სჭირდება)
- Node: Vercel AI SDK (`ai` + `@ai-sdk/anthropic`), სისტემ პრომპტები, tool-ები = .NET-ის მეთოდები
- ანალიტიკა: ციფრებს ითვლის .NET/Node, AI ირჩევს რა დათვალოს და ხსნის; გრაფიკს ხატავს Angular (popup)
- პასუხი: დასაწყისში ერთიანი JSON + "AI წერს...", მოგვიანებით stream (SSE)

## ისტორია (.NET-ის ბაზაში)
- მეთოდები: CreateConversation, SaveChatMessages, GetChatHistory, (GetConversations)
- ინახება ყოველი კითხვა-პასუხის შემდეგ, Node-დან, პასუხის დაბრუნების მერე
- UserId — ტოკენიდან (.NET), AI-ს ეგზავნება ბოლო 10–20 მესიჯი, შენახვის ვადა ~90 დღე

## Node-ის სტრუქტურა
```
src/shared/  config, dotnet-client, rate-limit, usage
src/search/  AI ფილტრი
src/chat/    AI ჩატი
```

## Production-მდე
HTTPS + deploy (DevOps), ALLOWED_ORIGIN, /health, timeout-ები, ლოგში ტექსტის გამორთვა,
tsc build, ახალი API key, უსაფრთხოების თანხმობა, eval-ები, test → პილოტი → prod
