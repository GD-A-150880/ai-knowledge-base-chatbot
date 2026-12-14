# Start from an official Node.js 22 image (small Alpine Linux version)
FROM node:22-alpine

# All app files go in /app inside the container
WORKDIR /app

# Install packages first (Docker caches this step, so rebuilds are faster)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the rest of the code
COPY . .

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]