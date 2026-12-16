const mongoose = require('mongoose');
const connectDB =async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("MONGODB CONNECTED SUCCESSFUL");
    }
    catch(error) {
        console.log("MABGODB CONNECTION FAILED:",error.message);
        process.exit(1);
    }
};
module.exports = connectDB; 