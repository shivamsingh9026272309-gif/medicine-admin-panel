
import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    const connection = await mongoose.connect(mongoURI);

    console.log(
      `MongoDB Connected: ${connection.connection.host}`
    );

  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error("MongoDB Error:", error.message);
    } else {
      console.error("MongoDB Error:", error);
    }

    process.exit(1);
  }
};

export default connectDB;
