FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

CMD sh -c "npx drizzle-kit generate && npx drizzle-kit migrate && npm run start:dev"