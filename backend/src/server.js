require('./config/loadEnv');
const app = require('./app');

const port = process.env.PORT || 5000;
app.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log(`Hostel API listening on port ${port}`)
);
