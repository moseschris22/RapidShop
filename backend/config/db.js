const mongoose = require('mongoose');
const connectDB = async () => {
    try {
        if (!process.env.MONGO_URL) {
            throw new Error('MONGO_URL is missing in environment variables');
        }
        await mongoose.connect(process.env.MONGO_URL, {
            serverSelectionTimeoutMS: 10000
        });
        console.log('MONGODB CONNECTED SUCCESSFULLY');
        console.log(
            `DATABASE NAME: ${mongoose.connection.name}`
        );
    } catch (error) {
        console.error(
            'MONGODB CONNECTION FAILED:',
            error.message
        );
        throw error;
    }
};
module.exports = connectDB;
