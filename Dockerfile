# FishTracker production image
# Multi-stage: Expo web export → nginx static serve
# Build:  docker build -t fishtracker:local .
# Run:    docker run --rm -p 8080:80 fishtracker:local

# ---- build ----
FROM node:22-bookworm-slim AS build

WORKDIR /app

# Optional public AI keys (baked into the static JS bundle — not private secrets)
ARG EXPO_PUBLIC_GEMINI_API_KEY=
ARG EXPO_PUBLIC_OPENROUTER_API_KEY=
ARG EXPO_PUBLIC_GEMINI_MODEL=
ARG EXPO_PUBLIC_OPENROUTER_MODEL=
ENV EXPO_PUBLIC_GEMINI_API_KEY=$EXPO_PUBLIC_GEMINI_API_KEY \
    EXPO_PUBLIC_OPENROUTER_API_KEY=$EXPO_PUBLIC_OPENROUTER_API_KEY \
    EXPO_PUBLIC_GEMINI_MODEL=$EXPO_PUBLIC_GEMINI_MODEL \
    EXPO_PUBLIC_OPENROUTER_MODEL=$EXPO_PUBLIC_OPENROUTER_MODEL \
    CI=1 \
    EXPO_NO_TELEMETRY=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx expo export --platform web

# ---- runtime ----
FROM nginx:1.27-alpine AS runtime

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
