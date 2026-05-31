# Build Stage
FROM node:20-alpine AS build

WORKDIR /app

# Copy dependency configuration
COPY package*.json ./

# Install packages
RUN npm ci

# Copy client codebase
COPY . .

# Set API URL at build time (compiled into static assets by Vite)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

# Build for production
RUN npm run build

# Serve Stage
FROM nginx:alpine

# Copy Nginx proxy configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build files to server directory
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
