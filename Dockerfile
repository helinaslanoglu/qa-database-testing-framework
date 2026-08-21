FROM node:20-slim

# Install system dependencies required for native compilation and Playwright runner
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package manifests
COPY package.json package-lock.json ./

# Install dependencies strictly via npm ci
RUN npm ci

# Copy application and test code
COPY . .

# Set environment variables
ENV NODE_ENV=test
ENV CI=true

# Use non-root node user
USER node

# Default container entrypoint command
CMD ["npm", "run", "test"]
