# Innoviliaria Backend — Alexandra AI

Backend para el chatbot Alexandra de Innoviliaria.com

## Deploy en Render.com

1. Sube este repositorio a GitHub
2. En Render.com → New → Web Service → conecta tu repo
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment Variables: agrega `ANTHROPIC_API_KEY` con tu clave

## Endpoint

POST /chat
Body: { "messages": [...], "role": "client" | "realtor" }
