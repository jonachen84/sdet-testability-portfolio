FROM node:20-alpine
WORKDIR /app
COPY package.json /app/package.json
COPY ../package.json /app/root-package.json
RUN npm install
COPY . /app
EXPOSE 3000
CMD ["node","--loader","ts-node/esm","src/server.ts"]
