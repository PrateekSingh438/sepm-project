const path = require('path');
const dotenv = require('dotenv');
// A local demo profile can coexist with the user's existing configuration.
dotenv.config({ path: path.join(__dirname, '../../.env.local') });
dotenv.config({ path: path.join(__dirname, '../../.env') });
