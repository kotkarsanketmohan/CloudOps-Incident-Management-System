import mongoose from "mongoose";
import { app } from "./app.js";
import { uri } from "./config.js";
await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
app.listen(process.env.PORT || 5000, () => console.log("CloudOps API ready"));
