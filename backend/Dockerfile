# Use Debian-based image for better compatibility with native modules (Canvas, Prisma)
FROM node:22

WORKDIR /app

# Install system dependencies for Canvas and Prisma
RUN apt-get update && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    openssl \
    python3 \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies (including devDependencies for build)
RUN npm ci --legacy-peer-deps

COPY . .

# Generate Prisma Client and Build
RUN npx prisma generate
RUN npm run build

EXPOSE 4000

# Run migrations and start
CMD ["npm", "run", "start:prod"]
