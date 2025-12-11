FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/


RUN apk add --no-cache openssl build-base g++ cairo-dev jpeg-dev pango-dev giflib-dev
RUN npm ci --legacy-peer-deps

COPY . .

RUN npx prisma generate
RUN npm run build
RUN ls -R dist

EXPOSE 4000

CMD ["npm", "run", "start:prod"]
