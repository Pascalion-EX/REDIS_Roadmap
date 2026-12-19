import mongoose from "mongoose";
import 'dotenv/config';

export async function connectMongo(){
    await mongoose.connect(process.env.MONGODB_URI,{
        serverSelectionTimeoutMS: 5000
    });
    console.log('MongoDB CONNECTEEED!');
}

mongoose.connection.on('error', (err)=>{
    console.error("MONGODB FAILED TO CONNECT: ", err.message);
});

mongoose.connection.on('disconnected', ()=>{
    console.log("MONGO IS DEAD");
});